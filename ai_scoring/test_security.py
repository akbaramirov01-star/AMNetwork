"""No provider calls: real Flask client and real SQLite budgets, mocked AI."""
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

_temp = tempfile.TemporaryDirectory()
os.environ['SECURITY_DB_PATH'] = os.path.join(_temp.name, 'initial.sqlite3')
# These tests exercise the rate limiter behind the paid routes, which are
# switched off by default in production (see live_ai_gate in api.py).
os.environ['LIVE_AI_ENABLED'] = '1'
import api
import security


class SecurityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.budget = security.RequestBudget(os.path.join(self.temp.name, 'limits.sqlite3'))
        self.replace = patch.object(security, 'budget', self.budget)
        self.replace.start()
        self.client = api.app.test_client()

    def tearDown(self):
        self.replace.stop()
        self.temp.cleanup()

    def test_all_billable_routes_share_a_budget(self):
        self.budget.daily = 1
        with patch.object(api, 'get_reply', return_value='test') as ai:
            self.assertEqual(self.client.post('/chat', json={'message':'hello'}).status_code, 200)
            for endpoint in ['/chat','/academy/explain','/academy/chrome','/academy/apply']:
                r = self.client.post(endpoint, json={'message':'again'})
                self.assertEqual(r.status_code, 429)
                self.assertGreater(int(r.headers['Retry-After']),0)
                self.assertEqual(r.headers['Cache-Control'],'no-store')
            ai.assert_called_once()

    def test_per_client_limit_ignores_forged_forwarded_header(self):
        self.budget.client_minute = 1
        with patch.object(api, 'get_reply', return_value='test') as ai:
            for i, status in [(1,200),(2,429)]:
                response = self.client.post('/chat', json={'message':'hello'}, headers={'X-Forwarded-For':f'192.0.2.{i}'})
                self.assertEqual(response.status_code,status)
            ai.assert_called_once()

    def test_malformed_inputs_never_call_ai(self):
        with patch.object(api, 'get_reply') as chat, patch.object(api, 'apply_to_case') as apply:
            for body in [[], ['x'], 'x', 42, None]:
                self.assertEqual(self.client.post('/chat', json=body).status_code,400)
            cases = [('/chat',{'message':{}}),('/academy/chrome',{'lang':[]}),
                     ('/academy/explain',{'core':'hi','audience':[]}),
                     ('/academy/apply',{'core':'hi','situation':[]})]
            for url, body in cases:
                self.assertEqual(self.client.post(url,json=body).status_code,400)
            chat.assert_not_called(); apply.assert_not_called()

    def test_oversize_body_rejected(self):
        self.assertEqual(self.client.post('/chat',json={'message':'x'*40000}).status_code,413)

    def test_database_failure_fails_closed(self):
        with patch.object(self.budget, 'acquire', side_effect=security.sqlite3.OperationalError), patch.object(api,'get_reply') as ai:
            self.assertEqual(self.client.post('/chat',json={'message':'hi'}).status_code,503)
            ai.assert_not_called()

    def test_emergency_switch(self):
        with patch.dict(os.environ, {'AI_ENABLED':'false'}), patch.object(api,'get_reply') as ai:
            self.assertEqual(self.client.post('/chat',json={'message':'hi'}).status_code,503)
            ai.assert_not_called()

    def test_parallel_global_limit_is_atomic_and_survives_recreation(self):
        self.budget.daily=4; self.budget.concurrent=50
        with ThreadPoolExecutor(max_workers=10) as pool:
            results=list(pool.map(lambda n:self.budget.acquire(f'192.0.2.{n}',now=100000),range(20)))
        self.assertEqual(sum(lease is not None for lease,_ in results),4)
        other = security.RequestBudget(self.budget.path);other.daily=4
        self.assertIsNone(other.acquire('192.0.2.90',now=100001)[0])

    def test_concurrency_release_and_expired_worker(self):
        self.budget.concurrent=1
        lease,_=self.budget.acquire('192.0.2.1',now=100000)
        self.assertIsNone(self.budget.acquire('192.0.2.2',now=100000)[0])
        self.budget.release(lease)
        self.assertIsNotNone(self.budget.acquire('192.0.2.2',now=100000)[0])
        self.assertIsNotNone(self.budget.acquire('192.0.2.3',now=100091)[0])

    def test_provider_failure_releases_concurrency(self):
        self.budget.concurrent=1
        with patch.object(api,'get_reply',side_effect=RuntimeError('not configured')):
            self.assertEqual(self.client.post('/chat',json={'message':'hi'}).status_code,503)
        with patch.object(api,'get_reply',return_value='ok'):
            self.assertEqual(self.client.post('/chat',json={'message':'hi'}).status_code,200)

    def test_trusted_proxy_hops_separates_clients_but_ignores_spoofing(self):
        """Behind exactly one proxy,
        each visitor must get their own bucket, and a forged leftmost entry
        must be ignored — the proxy appends the address it actually saw."""
        with patch.dict(os.environ, {'TRUSTED_PROXY_HOPS': '1'}):
            with api.app.test_request_context('/', headers={'X-Forwarded-For': '198.51.100.7'},
                                              environ_base={'REMOTE_ADDR': '10.0.0.1'}):
                self.assertEqual(security.client_address(), '198.51.100.7')
            # client forges a hop; the proxy's own entry is still rightmost
            with api.app.test_request_context('/', headers={'X-Forwarded-For': '203.0.113.9, 198.51.100.7'},
                                              environ_base={'REMOTE_ADDR': '10.0.0.1'}):
                self.assertEqual(security.client_address(), '198.51.100.7')

    def test_render_behind_cloudflare(self):
        """Live chain on Render: '<forged...>, <caller>, <Cloudflare edge>' with TRUSTED_PROXY_HOPS=2."""
        def who(xff):
            with api.app.test_request_context('/', headers={'X-Forwarded-For': xff} if xff else {},
                                              environ_base={'REMOTE_ADDR': '10.0.0.1'}):
                return security.client_address()
        with patch.dict(os.environ, {'TRUSTED_PROXY_HOPS': '2'}):
            self.assertEqual(who('198.51.100.7, 172.71.146.118'), '198.51.100.7')
            self.assertEqual(who('198.51.100.7, 172.71.99.1'), '198.51.100.7')      # another edge, same caller
            self.assertEqual(who('203.0.113.9,198.51.100.7, 172.71.146.118'), '198.51.100.7')  # forged
            self.assertEqual(who('172.71.146.118'), '10.0.0.1')                     # too short: trust nothing
            self.assertEqual(who('2001:db8:1:2:aaaa::1, 172.71.1.1'), who('2001:db8:1:2:bbbb::9, 172.71.1.2'))
            self.assertNotEqual(who('2001:db8:1:2::1, 172.71.1.1'), who('2001:db8:1:3::1, 172.71.1.1'))
        docker = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Dockerfile')).read()
        self.assertIn('ENV TRUSTED_PROXY_HOPS=2', docker)

    def test_push_endpoints_are_real_push_services_only(self):
        for ok in ('https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x',
                   'https://web.push.apple.com/QK', 'https://wns2-par02p.notify.windows.com/w/?token=x'):
            self.assertTrue(api.is_push_endpoint(ok), ok)
        for bad in ('http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://169.254.169.254/latest/meta-data',
                    'https://localhost/x', 'https://fcm.googleapis.com.evil.example/x', 'https://notify.windows.com.evil.io/',
                    'https://user@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x',
                    'https://evil.example\\@fcm.googleapis.com/x', 'https://evilnotify.windows.com/x', ''):
            self.assertFalse(api.is_push_endpoint(bad), bad)

    def test_localhost_is_not_an_allowed_origin_in_production(self):
        r = self.client.get('/health', headers={'Origin': 'http://localhost:8000'})
        self.assertNotIn('localhost', r.headers.get('Access-Control-Allow-Origin', ''))

    def test_cheap_limiter_caps_unpaid_requests_per_client(self):
        limiter = security.CheapLimiter(3)
        self.assertEqual([limiter.allow('a') for _ in range(4)], [True, True, True, False])
        self.assertTrue(limiter.allow('b'))  # a flood from one client never blocks another


if __name__ == '__main__':
    unittest.main()
