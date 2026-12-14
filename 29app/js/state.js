'use strict';
/* ===== 全域狀態、模擬時鐘、示範資料 ===== */
const KEY = 'smart-medcup-proto-v1';
let S;                       // 持久化資料
let clock = { sim: Date.now(), real: Date.now(), rate: 1 };
const ui = { tab: 'home', selDate: null, filter: 'all', nfilter: 'all', sheet: null, dialog: null, draft: null, err: '', calling: null };

const now = () => clock.sim + (Date.now() - clock.real) * clock.rate;
function setClock(simMs, rate) {
  clock = { sim: simMs, real: Date.now(), rate: rate == null ? clock.rate : rate };
}

function save() {
  try {
    S.clock = { sim: now(), rate: clock.rate };
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) { /* 無法儲存時仍可繼續示範 */ }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.v === 1) {
        S = d;
        S.device.connecting = false; S.device.testing = false;
        setClock(S.clock.sim, S.clock.rate);
        return;
      }
    }
  } catch (e) { /* 資料損毀則重建 */ }
  seed();
}

const mkEntry = s => ({ sid: s.id, tag: s.tag, time: s.time, med: s.med, note: s.note, overdueMin: s.overdueMin, status: 'pending', takenTs: null, lateMin: 0 });
const applies = (s, key) => s.enabled && (s.repeat || s.onceDate === key);
const buildDay = key => S.schedules.filter(s => applies(s, key)).map(mkEntry);

function seed() {
  const today = dk(Date.now());
  const start = dueTs(today, '13:55');
  const sch = (tag, time, med, note, overdueMin) => ({ id: uid(), tag, time, med, note, repeat: true, overdueMin, enabled: true, onceDate: null });
  const schedules = [
    sch('早上', '08:00', '降血壓藥', '飯後服用，搭配溫水', 10),
    sch('中午', '12:00', '糖尿病藥', '隨餐服用', 10),
    sch('下午', '14:00', '心血管保養藥', '請搭配一杯溫水', 5),
    sch('晚上', '18:00', '降血壓藥', '飯後服用', 10),
    sch('睡前', '21:30', '睡前保養藥', '上床前服用', 15)
  ];
  S = {
    v: 1, schedules, days: {}, notifs: [], curDay: today,
    clock: { sim: start, rate: 1 },
    device: { connected: true, connecting: false, cups: 3, cupOut: false, alarm: [], lastSync: start - 40000, battery: 86, pending: [], dirty: false, testing: false }
  };
  setClock(start, 1);
  // 過去 14 天的歷史資料（固定亂數，確保每次示範一致）
  for (let i = 14; i >= 1; i--) {
    const key = addDays(today, -i);
    S.days[key] = schedules.map((s, idx) => {
      const e = mkEntry(s), r = ((i * 31 + idx * 17) % 100) / 100, due = dueTs(key, s.time);
      let mode = r < 0.78 ? 'ok' : r < 0.9 ? 'late' : 'miss';
      if (i === 1 && s.time === '14:00') mode = 'late';
      if (i === 2 && s.time === '18:00') mode = 'miss';
      if (i === 1 && s.time !== '14:00') mode = 'ok';
      if (mode === 'ok') { e.status = 'done'; e.takenTs = due + ((i + idx) % 4 + 1) * MIN; }
      else if (mode === 'late') { e.status = 'done'; e.lateMin = s.overdueMin + 3; e.takenTs = due + e.lateMin * MIN; }
      else e.status = 'overdue';
      return e;
    });
  }
  const te = buildDay(today);
  te[0].status = 'done'; te[0].takenTs = dueTs(today, '08:00') + 2 * MIN;
  te[1].status = 'done'; te[1].takenTs = dueTs(today, '12:00') + MIN;
  S.days[today] = te;
  // 示範通知
  const y = addDays(today, -1), ye = S.days[y].find(e => e.time === '14:00');
  S.notifs = [
    { id: uid(), type: 'done', day: today, sid: te[1].sid, ts: te[1].takenTs, read: true, lateMin: 0 },
    { id: uid(), type: 'done', day: today, sid: te[0].sid, ts: te[0].takenTs, read: true, lateMin: 0 },
    { id: uid(), type: 'overdue', day: y, sid: ye.sid, dueTs: dueTs(y, '14:00'), ts: dueTs(y, '14:00') + 5 * MIN, read: true, ack: false, contacted: dueTs(y, '14:00') + 7 * MIN, devText: '已連線，持續提醒中' }
  ];
  save();
}

/* ----- 資料查詢 ----- */
const todayKey = () => dk(now());
const dayEntries = key => (S.days[key] || []).slice().sort((a, b) => a.time.localeCompare(b.time));
const findEntry = (day, sid) => (S.days[day] || []).find(e => e.sid === sid);
const unresolved = () => S.notifs.filter(n => {
  if (n.type !== 'overdue' || n.ack) return false;
  const e = findEntry(n.day, n.sid);
  return !(e && e.status === 'done');
});
const unreadCount = () => S.notifs.filter(n => !n.read).length;
