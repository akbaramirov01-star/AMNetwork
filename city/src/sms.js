// Offline conversations. No parser action can spend money, set a quest or change trust.
export const SMS_LIMIT = 180, HISTORY = 32;
const contacts = /^(mom|dad|gran|pal[12]|neigh|cuz|half|sib|mate|teach|old|pupil|c\d)$/;
const answers = ['night','eat','step','care','smile','think','glad','see','thanks','drops','well','wise',
  'smsMom','smsDad','smsFriend','smsSchool','smsWork','smsAsk','smsHome','smsPark','smsThanks'];
export function cleanText(input) {
  if (typeof input !== 'string') return '';
  const t = input.slice(0, 2048).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ')
    .replace(/[\ud800-\udfff]/gu,'').trim();
  return /[^\s\p{Cf}\p{Mn}]/u.test(t) ? Array.from(t).slice(0,SMS_LIMIT).join('').trim() : '';
}
export const contact = w => typeof w === 'string' && contacts.test(w);
export function restoreSMS(records) {
  if (!Array.isArray(records)) return [];
  return records.slice(-HISTORY).flatMap(m => {
    const text=cleanText(m?.text);
    if (!text || !contact(m.w) || !answers.includes(m.reply) || !Number.isInteger(m.d) ||
        m.d<0 || m.d>100000 || !Number.isFinite(m.t) || m.t<0 || m.t>24) return [];
    // An interrupted reply is already determined. Deliver once, unread, on load.
    return [{w:m.w,text,d:m.d,t:m.t,reply:m.reply,r:m.r && !m.pending ? 1 : 0}];
  });
}
function reaction(s,w,text,ctx) {
  const t=text.toLowerCase(), family=/^(mom|dad|gran|half|sib|c\d)$/.test(w);
  if (/спасиб|рахмат|раҳмат|ташаккур|thank|danke/.test(t)) return 'smsThanks';
  if (/груст|плохо|ғамгин|sad|traurig|сложно|душвор/.test(t)) return 'step';
  if (s.t<7 || s.t>=22 || /спокойной ночи|шаб ба хайр|good night|gute nacht/.test(t)) return 'night';
  if (family && (s.food<25 || /голод|гурусна|hungry|hunger/.test(t))) return 'eat';
  if (w==='mate' && ctx.duty && s.t>=ctx.start && !ctx.off) return 'smsWork';
  if (w==='teach' || /школ|урок|мактаб|дарс|school|schule/.test(t)) return 'smsSchool';
  if (family && /домой|дома|хона|home|hause/.test(t)) return 'smsHome';
  if (/парк|гуля|сайр|боғ|park|walk|spazier/.test(t)) return 'smsPark';
  if (/как дела|чӣ хел|how are|wie geht/.test(t)) return family ? 'well' : 'smsFriend';
  if (/[?؟？]/.test(t)) return 'smsAsk';
  if (w==='mom') return 'smsMom';
  if (w==='dad') return 'smsDad';
  if (w==='gran') return 'care';
  if (family) return s.fam>=65 ? 'glad' : 'smile';
  if (w==='pal1' || w==='pal2') return s.trust>=65 ? 'smsFriend' : 'smile';
  return w==='old' ? 'think' : 'see';
}
export function compose(s,w,value,ctx) {
  const text=cleanText(value);
  if (!contact(w) || !text || s.ph.sms.some(m=>m.w===w && m.pending)) return null;
  const m={w,text,d:s.days,t:s.t,reply:reaction(s,w,text,ctx),pending:true,r:1};
  s.ph.sms.push(m);
  if (s.ph.sms.length>HISTORY) s.ph.sms.shift();
  return m;
}
export function deliver(s,m,reading) {
  if (!m.pending || !s.ph?.sms?.includes(m)) return false;
  delete m.pending;
  m.r=reading ? 1 : 0;
  return true;
}
