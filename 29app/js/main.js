'use strict';
/* ===== 畫面組合、事件處理、啟動 ===== */
const TABS = [
  { id: 'home', label: '首頁', icon: 'home' },
  { id: 'schedule', label: '時間設定', icon: 'clock' },
  { id: 'records', label: '紀錄', icon: 'list' },
  { id: 'notify', label: '通知', icon: 'bell' },
  { id: 'device', label: '裝置', icon: 'bt' }
];

function heading() {
  const t = now(), today = dk(t);
  return {
    home: [`${ELDER.name}的服藥狀況`, `${fmtDate(today)}・照護者模式`],
    schedule: ['服藥時間設定', `共 ${S.schedules.length} 個服藥時間`],
    records: ['服藥紀錄', '查看每次取杯與服藥狀態'],
    notify: ['通知中心', unresolved().length ? `${unresolved().length} 則超時提醒待處理` : '目前沒有待處理的提醒'],
    device: ['裝置連線', '智慧取杯器 MC-01']
  }[ui.tab];
}

function topbar() {
  const [h, p] = heading();
  return `<header class="topbar">
    <div class="status"><span>${shortClock(now())}</span><span class="island"></span>
      <span class="st-right">${I('bt', 16)}<span>${S.device.battery}%</span></span></div>
    <div class="title-row"><div><h1>${esc(h)}</h1><p>${esc(p)}</p></div>
      <button class="demo-btn" data-act="openDemo">${I('play', 16)}示範</button></div></header>`;
}

function tabbar() {
  const unread = unreadCount();
  return `<nav class="tabbar">${TABS.map(t => `
    <button class="tab ${ui.tab === t.id ? 'on' : ''}" data-act="tab" data-id="${t.id}" aria-label="${t.label}">
      ${I(t.icon, 28)}<span>${t.label}</span>
      ${t.id === 'notify' && unread ? `<span class="badge">${unread}</span>` : ''}</button>`).join('')}</nav>`;
}

const PAGES = { home: pageHome, schedule: pageSchedule, records: pageRecords, notify: pageNotify, device: pageDevice };
let lastTab = null;

function render() {
  const sc = $('.content'), st = sc && lastTab === ui.tab ? sc.scrollTop : 0;
  const ds = $('.datestrip'), dl = ds ? ds.scrollLeft : 0;
  $('#app').innerHTML = topbar() + `<main class="content">${PAGES[ui.tab]()}</main>` + tabbar();
  lastTab = ui.tab;
  $('.content').scrollTop = st;
  const ns = $('.datestrip');
  if (ns) {
    ns.scrollLeft = dl;
    if (ui.centerStrip) {
      const on = ns.querySelector('.on');
      if (on) ns.scrollLeft = on.offsetLeft - ns.clientWidth / 2 + on.offsetWidth / 2;
      ui.centerStrip = false;
    }
  }
  if (!(ui.sheet && ui.sheet.type === 'schedule')) renderOverlay();   // 編輯表單開啟時不重繪，避免輸入中斷
}

/* ----- 動作表 ----- */
const A = {
  tab: id => { ui.tab = id; if (id === 'records') { ui.selDate = ui.selDate || todayKey(); ui.centerStrip = true; } render(); },
  openDemo: () => { ui.sheet = { type: 'demo' }; renderOverlay(); },
  closeSheet: () => {
    if (ui.calling) { clearInterval(ui.calling.timer); ui.calling = null; }
    ui.sheet = null; ui.err = ''; renderOverlay();
  },
  closeDialog: () => { ui.dialog = null; renderOverlay(); },
  okDialog: () => { const f = ui.dialog.onOk; ui.dialog = null; renderOverlay(); f(); },
  backdrop: (id, v, el, ev) => {
    if (ev.target !== el) return;
    if (ui.dialog) A.closeDialog(); else if (ui.sheet && ui.sheet.type !== 'schedule') A.closeSheet();
  },
  openPush: () => { $('#push').classList.remove('show'); A.tab('notify'); },

  /* 首頁 */
  gotoToday: () => { ui.selDate = todayKey(); ui.filter = 'all'; A.tab('records'); },
  syncNow: () => {
    const d = S.device;
    if (!d.connected) return toast('取杯器未連線，請先連線', 'warn');
    d.lastSync = now(); const n = d.pending.length; if (n) flushPending(); d.dirty = false;
    save(); render(); toast(n ? `同步完成，更新 ${n} 筆取杯紀錄` : '同步完成', 'ok');
  },

  /* 服藥時間設定 */
  newSched: () => { ui.draft = newDraft(); ui.err = ''; ui.sheet = { type: 'schedule' }; renderOverlay(); },
  editSched: id => { ui.draft = newDraft(S.schedules.find(s => s.id === id)); ui.err = ''; ui.sheet = { type: 'schedule' }; renderOverlay(); },
  toggleSched: id => toggleSched(id),
  askDelSched: id => {
    const s = S.schedules.find(x => x.id === id);
    askDialog('刪除服藥時間？', `將刪除 ${fmtHM(s.time)}「${s.med}」。刪除後取杯器不會再於這個時間提醒。`, '刪除', () => delSched(id));
  },
  saveSched: () => saveSched(),
  dTag: (id, v) => { ui.draft.tag = v; if (!ui.draft.id) ui.draft.time = TAG_TIME[v]; renderOverlay(); },
  dAP: (id, v) => { let [h, m] = ui.draft.time.split(':').map(Number); h = h % 12 + (v === 'pm' ? 12 : 0); ui.draft.time = `${pad(h)}:${pad(m)}`; renderOverlay(); },
  dH: (id, v) => { stepTime('H', +v); renderOverlay(); },
  dM: (id, v) => { stepTime('M', +v); renderOverlay(); },
  dRepeat: () => { ui.draft.repeat = !ui.draft.repeat; renderOverlay(); },
  dOver: (id, v) => { ui.draft.overdueMin = +v; renderOverlay(); },

  /* 服藥紀錄 */
  pickDay: id => { ui.selDate = id; ui.filter = 'all'; render(); },
  shiftDay: (id, v) => {
    const t = todayKey(), n = addDays(ui.selDate || t, +v);
    if (n > t) return toast('還沒有未來的紀錄');
    ui.selDate = n; ui.centerStrip = true; render();
  },
  filter: (id, v) => { ui.filter = ui.filter === v ? 'all' : v; render(); },
  openDetail: id => { ui.sheet = { type: 'detail', id }; renderOverlay(); },

  /* 通知中心 */
  nfilter: (id, v) => { ui.nfilter = v; render(); },
  readN: id => { const n = S.notifs.find(x => x.id === id); if (n && !n.read) { n.read = true; save(); render(); } },
  readAll: () => { S.notifs.forEach(n => n.read = true); save(); render(); toast('已全部標示為已讀'); },
  ackNotif: id => {
    const n = S.notifs.find(x => x.id === id); if (!n) return;
    n.ack = true; n.read = true; n.devText = deviceText(n.sid); save(); render(); toast(`已確認${ELDER.name}無需協助`, 'ok');
  },
  callNotif: id => { const n = S.notifs.find(x => x.id === id); if (n) n.read = true; openCall(id); },
  callLatest: () => { const n = unresolved()[0]; openCall(n ? n.id : null); },

  /* 撥打電話 */
  startCall: () => { ui.calling.phase = 'live'; ui.calling.sec = 0; renderOverlay(); ui.calling.timer = setInterval(() => { ui.calling.sec++; renderOverlay(); }, 1000); },
  endCall: () => {
    const c = ui.calling; clearInterval(c.timer);
    const n = c.nid && S.notifs.find(x => x.id === c.nid); if (n) n.contacted = now();
    ui.calling = null; ui.sheet = null; save(); render(); toast('通話結束，已記錄聯絡', 'ok');
  },

  /* 裝置 */
  toggleConn: () => {
    const d = S.device; if (d.connecting) return;
    if (d.connected) { d.connected = false; save(); render(); return toast('已中斷藍牙連線', 'warn'); }
    d.connecting = true; render();
    setTimeout(() => {
      if (S.device !== d) return;
      d.connecting = false; d.connected = true; d.lastSync = now();
      const n = flushPending(); d.dirty = false; save(); render();
      toast(n ? `已連線，同步 ${n} 筆取杯紀錄` : '已連線，同步完成', 'ok');
    }, 1600);
  },
  cups: (id, v) => { S.device.cups = Math.max(0, Math.min(9, S.device.cups + +v)); save(); render(); },
  testDevice: () => {
    const d = S.device;
    if (!d.connected) return toast('請先連線取杯器', 'warn');
    d.testing = true; beep(); render(); toast('取杯器正在發出測試聲音與燈光');
    setTimeout(() => { d.testing = false; render(); }, 3000);
  },
  elderTake: () => { elderTake(); },

  /* 示範 */
  ff: (id, v) => { jumpTo(now() + +v * MIN); renderOverlay(); },
  autoFF: () => { setClock(now(), clock.rate > 1 ? 1 : 60); save(); renderOverlay(); },
  simComplete: () => { A.closeSheet(); simComplete(); },
  simOverdue: () => { A.closeSheet(); simOverdue(); },
  simDrop: () => {
    A.closeSheet();
    const d = S.device; if (!d.connected) return toast('取杯器已經是未連線', 'warn');
    d.connected = false;
    S.notifs.unshift({ id: uid(), type: 'device', tone: 'warn', ts: now(), read: false, title: '取杯器連線中斷', body: 'App 與取杯器的藍牙連線中斷，無法即時取得取杯狀態。請確認取杯器電源與距離，再到「裝置」頁重新連線。' });
    showPush('warn', '取杯器連線中斷', '請到「裝置」頁重新連線。'); save(); render();
  },
  askReset: () => askDialog('重設示範資料？', '所有服藥時間、紀錄與通知會回到初始狀態，時間回到下午 01:55。', '重設', () => { localStorage.removeItem(KEY); ui.sheet = null; ui.selDate = null; ui.filter = 'all'; seed(); lastMinute = -1; tick(); render(); toast('已重設示範資料', 'ok'); })
};

function openCall(nid) { ui.calling = { nid, phase: 'ready', sec: 0 }; ui.sheet = { type: 'call' }; renderOverlay(); }

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const f = A[el.dataset.act];
  if (f) f(el.dataset.id, el.dataset.v, el, ev);
});
document.addEventListener('click', ev => {
  const t = ev.target;
  if (t.dataset && t.dataset.field === 'pickDate') { try { t.showPicker(); } catch (e) { /* 瀏覽器不支援時使用內建輸入 */ } }
});
document.addEventListener('input', ev => {
  const f = ev.target.dataset && ev.target.dataset.field;
  if (f === 'med' || f === 'note') { ui.draft[f] = ev.target.value; if (f === 'med' && ui.err) { ui.err = ''; const e = $('.err'); if (e) e.remove(); } }
});
document.addEventListener('change', ev => {
  if (ev.target.dataset && ev.target.dataset.field === 'pickDate' && ev.target.value) {
    ui.selDate = ev.target.value > todayKey() ? todayKey() : ev.target.value; ui.filter = 'all'; ui.centerStrip = true; render();
  }
});

load();
tick();
render();
setInterval(tick, 1000);
