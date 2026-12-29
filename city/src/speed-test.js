import * as T from 'three';
import { Fleet } from './actors.js';
import { RouteStats } from './frame-stats.js';

const words = {
  en: ['Test track', 'Copy', 'Copied', 'Not enough frames'],
  ru: ['Тестовая трасса', 'Копировать', 'Скопировано', 'Недостаточно кадров'],
  tj: ['Роҳи санҷишӣ', 'Нусха гирифтан', 'Нусхабардорӣ шуд', 'Кадрҳо каманд'],
  ar: ['مسار الاختبار', 'نسخ', 'تم النسخ', 'إطارات غير كافية'],
  tr: ['Test pisti', 'Kopyala', 'Kopyalandı', 'Yetersiz kare'],
  id: ['Lintasan uji', 'Salin', 'Disalin', 'Bingkai tidak cukup'],
  ms: ['Litar ujian', 'Salin', 'Disalin', 'Bingkai tidak cukup'],
  zh: ['测试赛道', '复制', '已复制', '帧数不足'],
  fr: ['Circuit de test', 'Copier', 'Copié', 'Pas assez d’images'],
  de: ['Teststrecke', 'Kopieren', 'Kopiert', 'Zu wenige Bilder']
};

// A separate scene in the existing renderer. No street simulation, streaming,
// save slot, second WebGL context or network access. One lap per 15 seconds.
function circuit(model) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .06, 250);
  const sun = new T.DirectionalLight(0xffedcb, 2), sky = new T.HemisphereLight(0xcfeaff, 0x9a8b75, 2);
  sun.position.set(40, 60, -20);
  scene.add(sun, sky, cam);
  scene.background = new T.Color();
  scene.fog = new T.FogExp2(0, .009);
  const materials = new Set(), cube = new T.BoxGeometry(), tau = Math.PI * 2;
  function material(color) {
    const m = new T.MeshStandardMaterial({ color });
    materials.add(m);
    return m;
  }
  function box(parent, mat, x, y, z, w, h, d) {
    const o = new T.Mesh(cube, mat);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  const asphalt = material(0x353c45), line = material(0xffedcf), grass = material(0x456438);
  box(scene, grass, 0, -.2, 0, 400, .3, 400);
  const road = new T.Mesh(new T.RingGeometry(32, 48, 180), asphalt);
  road.rotation.x = -Math.PI / 2;
  scene.add(road);
  const concrete = material(0xcabfae), glass = material(0x49718b);
  for (let i = 0; i < 64; i++) {
    const block = new T.Group();
    block.rotation.y = i * tau / 64;
    scene.add(block);
    box(block, line, 0, .01, 38, 1.9, .015, .12);
    box(block, line, 0, .01, 47, 4.7, .015, .15);
    const h = 12 + (i * 17 % 38);
    box(block, concrete, 0, h / 2, 59, 5, h, 12);
    box(block, glass, 0, h / 2, 52.95, 4, h - 2, .15);
    if (i % 2) box(block, concrete, 0, 4, 23, 4, 8, 8);
  }
  const ledges = new T.InstancedMesh(cube, concrete, 64 * 16);
  const pose = new T.Object3D();
  ledges.count = 0;
  for (let i = 0; i < 64; i++) {
    const angle = i * tau / 64;
    pose.rotation.y = angle;
    pose.scale.set(4.8, .25, .6);
    for (let y = 3; y < 12 + (i * 17 % 38); y += 3) {
      pose.position.set(52.9 * Math.sin(angle), y, 52.9 * Math.cos(angle));
      pose.updateMatrix();
      ledges.setMatrixAt(ledges.count++, pose.matrix);
    }
  }
  scene.add(ledges);
  const shade = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0x05080c, transparent: true, opacity: .6 }));
  materials.add(shade.material);
  shade.scale.set(1.12, 2.6, 1);
  scene.add(shade);
  const fleet = new Fleet(scene, model, 8, 1);
  const cabin = new T.Group(), trim = material(0x20252c);
  cam.add(cabin);
  box(cabin, trim, 0, -.38, -.55, 2, .28, .45);
  const wheel = new T.Mesh(new T.TorusGeometry(.15, .018, 8, 36), trim);
  wheel.position.set(-.08, -.21, -.43);
  cabin.add(wheel);
  for (const side of [-1, 1]) box(cabin, trim, .48 * side, 0, -.66, .05, .92, .08).rotation.z = side * .25;
  const drops = new Float32Array(6000);
  for (let i = 0; i < 1000; i++) {
    const x = (i * 73 % 997) / 50 - 10, y = (i * 37 % 991) / 50 - 6, z = -(i * 61 % 983) / 36 - 1;
    drops.set([x, y, z, x + .03, y - .32, z], i * 6);
  }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(drops, 3)),
    new T.LineBasicMaterial({ color: 0xb7cee7, transparent: true, opacity: .55 }));
  cam.add(rain);
  materials.add(rain.material);
  return {
    render(r, t) {
      const phase = Math.floor(t / 15000), inside = phase % 2 === 1, night = phase >= 2;
      const a = t * tau / 15000, x = 41 * Math.sin(a), z = 41 * Math.cos(a);
      sky.intensity = night ? .38 : 1.9;
      sun.intensity = night ? .2 : 2.2;
      glass.emissive.setHex(night ? 0xd39b57 : 0);
      line.emissive.setHex(night ? 0xb89156 : 0);
      scene.background.setHex(night ? 0x142947 : 0x96cbe6);
      scene.fog.color.copy(scene.background);
      cabin.visible = inside;
      rain.visible = phase === 3;
      rain.position.y = -(t % 400) / 100;
      shade.position.set(x, .025, z);
      shade.rotation.set(-Math.PI / 2, a + Math.PI / 2, 0, 'YXZ');
      shade.visible = !inside;
      fleet.begin();
      for (let i = inside ? 1 : 0; i < 7; i++) {
        const b = a + i * .89, radius = i % 2 ? 35 : 41;
        fleet.add(radius * Math.sin(b), .1, radius * Math.cos(b), b + Math.PI / 2,
          true, { b: i ? [.25, .39, .45] : [.9, .9, .9], n: i }, [0, 0, 0, 0]);
      }
      fleet.end();
      const back = inside ? 0 : 7;
      cam.position.set(x - back * Math.cos(a), inside ? 1.35 : 3.2, z + back * Math.sin(a));
      cam.lookAt(41 * Math.sin(a + .23), .95, 41 * Math.cos(a + .23));
      cam.aspect = r.domElement.width / r.domElement.height;
      cam.updateProjectionMatrix();
      r.render(scene, cam);
    },
    dispose() {
      scene.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (o.geometry !== cube) o.geometry.dispose(); } });
      for (const g of [cube, shade.geometry, wheel.geometry, road.geometry, rain.geometry]) g.dispose();
      for (const m of materials) m.dispose();
    }
  };
}

export function benchmarkButton(life) {
  const { W, st } = life;
  if (!st?.fl || life.inside || life.ap) return;
  const model = (st.fl.sedan || st.fl.camry1 || Object.values(st.fl).find(f => f.v.size[2] < 5.5))?.v;
  if (!model) return;
  const [label, copy, copied, empty] = words[life.lang()] || words.en;
  const button = document.createElement('button');
  button.id = 'speedTest';
  button.className = 'b';
  button.style.width = '100%';
  button.textContent = label + ' · 60 s · FPS';
  document.querySelector('#lPh').parentNode.after(button);
  button.onclick = () => {
    if (W.bench) return;
    const r = W.r, info = r.info, stats = new RouteStats(), track = circuit(model);
    const dlg = document.querySelector('#dlg'), panel = document.createElement('dialog');
    panel.style.cssText = 'background:transparent;border:0;color:white;width:100%;max-width:none;margin:0;padding:0 12px;top:max(14px,env(safe-area-inset-top))';
    panel.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;background:#10261ee8;padding:10px;border-radius:18px;gap:8px"><b></b><button class="b"></button></div>';
    const status = panel.querySelector('b'), exit = panel.querySelector('button');
    exit.textContent = life.t('close');
    document.body.append(panel);
    panel.showModal();
    dlg.hidden = true;
    const hud = ['lhud','lnav','stick','lact','marks','hands','cabin'].map(k => document.getElementById(k)).filter(e => e && !e.hidden);
    hud.forEach(e => e.hidden = true);
    const events = new AbortController(), opts = { signal: events.signal, capture: true };
    let result, size, released = false;
    function release() {
      if (released) return;
      released = true;
      track.dispose();
      W.frames.pause();
    }
    function close() {
      events.abort();
      release();
      W.bench = null;
      panel.close();
      panel.remove();
      hud.forEach(e => e.hidden = false);
      dlg.hidden = false;
      button.focus({ preventScroll: true });
    }
    function finish(line) {
      release();
      result = true;
      status.textContent = line ? label : empty;
      if (!line) return;
      const box = document.createElement('div'), input = document.createElement('textarea'), save = document.createElement('button');
      box.style.cssText = 'margin-top:8px;background:#10261e;border-radius:18px;padding:16px';
      input.style.cssText = 'width:100%;background:#fff;color:#10261e;font:16px monospace;padding:10px;border-radius:10px';
      input.dir = 'ltr';
      input.readOnly = true;
      input.rows = 5;
      input.value = line;
      save.className = 'b gold';
      save.textContent = copy;
      save.onclick = async () => {
        input.select();
        try { await navigator.clipboard.writeText(line); save.textContent = copied; }
        catch { input.focus(); input.select(); }
      };
      box.append(input, save);
      panel.append(box);
    }
    exit.onclick = close;
    panel.oncancel = e => { e.preventDefault(); close(); };
    document.addEventListener('visibilitychange', () => stats.pause(), opts);
    addEventListener('pagehide', close, opts);
    r.domElement.addEventListener('webglcontextlost', close, opts);
    addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      e.stopImmediatePropagation();
    }, opts);
    W.frames.pause();
    W.bench = { close, step(now) {
      if (result) return;
      const t = stats.tick(now);
      const dims = r.domElement.width + '×' + r.domElement.height;
      if (size && dims !== size) return finish(null);
      size = dims;
      if (t >= 60000) {
        const device = /Android/.test(navigator.userAgent) ? 'Android' :
          /iPad|iPhone|iPod/.test(navigator.userAgent) ? 'iOS' : navigator.maxTouchPoints ? 'Touch' : 'Desktop';
        return finish(stats.report(device, size));
      }
      status.textContent = label + ' · ' + (1 + Math.floor(t / 15000)) + '/4 · ' + Math.ceil((60000 - t) / 1000) + ' s';
      const auto = info.autoReset;
      try {
        info.autoReset = false;
        info.reset();
        track.render(r, t);
        stats.draw(info.render.calls);
      } catch (error) {
        console.warn(error);
        close();
      } finally { info.autoReset = auto; }
    }};
  };
}
