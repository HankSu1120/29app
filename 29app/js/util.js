'use strict';
const MIN = 60000, DAY = 86400000;
const WEEK = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const TAGS = ['早上', '中午', '下午', '晚上', '睡前'];
const TAG_TIME = { '早上': '08:00', '中午': '12:00', '下午': '14:00', '晚上': '18:00', '睡前': '21:30' };
const ELDER = { name: '王奶奶', phone: '0912-345-678' };

const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const dk = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dayStart = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dk(new Date(y, m - 1, d + n).getTime()); };
const dueTs = (key, hhmm) => {
  const [y, m, d] = key.split('-').map(Number), [h, mi] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi).getTime();
};

function fmtHM(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h < 12 ? '上午' : '下午'} ${pad(h % 12 || 12)}:${pad(m)}`;
}
const fmtTs = ts => { const d = new Date(ts); return fmtHM(`${d.getHours()}:${d.getMinutes()}`); };
const shortClock = ts => { const d = new Date(ts); return `${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`; };
function fmtDur(min) {
  if (min < 60) return `${min} 分鐘`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} 小時 ${m} 分鐘` : `${h} 小時`;
}
function fmtDate(key) {
  const d = new Date(dayStart(key));
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}`;
}
function relDay(key, todayKey) {
  if (key === todayKey) return '今天';
  if (key === addDays(todayKey, -1)) return '昨天';
  if (key === addDays(todayKey, 1)) return '明天';
  return '';
}
function dayLabelTs(ts, todayKey) {
  const k = dk(ts), r = relDay(k, todayKey);
  return r || `${new Date(ts).getMonth() + 1}月${new Date(ts).getDate()}日`;
}

const P = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M9 12h6M9 16h6"/>',
  bell: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  sync: '<path d="M20 11a8 8 0 00-14-4L4 9M4 4v5h5M4 13a8 8 0 0014 4l2-2M20 20v-5h-5"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pill: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 8a5 5 0 010 8"/>',
  batt: '<rect x="3" y="7" width="15" height="10" rx="2"/><path d="M21 10v4"/><path d="M6 10v4M9 10v4"/>'
};
const I = (n, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

function beep(times = 3) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      o.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      o.start(t0); o.stop(t0 + 0.32);
    }
  } catch (e) { /* 瀏覽器不支援音訊時略過 */ }
}
