'use strict';
/* ===== 取杯器運作邏輯：提醒 → 取杯 → 同步 → 超時通知 ===== */
let lastMinute = -1;

function tick() {
  const t = now(), today = dk(t);
  let changed = false;
  if (S.curDay !== today) { rollover(today); changed = true; }
  if (!S.days[today]) { S.days[today] = buildDay(today); changed = true; }

  for (const e of S.days[today]) {
    const due = dueTs(today, e.time);
    if (e.status === 'pending' && t >= due) { e.status = 'reminding'; startAlarm(e, today); changed = true; }
    if (e.status === 'reminding' && t >= due + e.overdueMin * MIN) { e.status = 'overdue'; raiseOverdue(e, today, due); changed = true; }
  }

  const minute = Math.floor(t / MIN);
  if (minute !== lastMinute) {       // 每分鐘：自動同步、更新倒數
    lastMinute = minute;
    if (S.device.connected) S.device.lastSync = t;
    changed = true;
    save();
  }
  if (changed) render();
}

function rollover(newDay) {
  for (const key of Object.keys(S.days)) {
    if (key < newDay) for (const e of S.days[key]) if (e.status === 'pending' || e.status === 'reminding') e.status = 'overdue';
  }
  S.device.alarm = [];
  S.curDay = newDay;
  S.days[newDay] = buildDay(newDay);
}

function startAlarm(e, day) {
  const d = S.device;
  if (!d.alarm.includes(e.sid)) d.alarm.push(e.sid);
  d.cupOut = false;
  if (d.cups <= 0 && d.connected) {
    S.notifs.unshift({ id: uid(), type: 'device', tone: 'warn', ts: dueTs(day, e.time), read: false,
      title: '取杯器內沒有藥杯', body: `${fmtHM(e.time)} 的服藥時間到了，但取杯器內沒有藥杯。請照護者盡快手動裝藥並放入取杯器。` });
  }
}

function deviceText(sid) {
  const d = S.device;
  if (!d.connected) return '未連線，無法確認是否已取杯';
  return d.alarm.includes(sid) ? '已連線，聲音與燈光持續提醒中' : '已連線';
}

function raiseOverdue(e, day, due) {
  const n = { id: uid(), type: 'overdue', day, sid: e.sid, dueTs: due, ts: due + e.overdueMin * MIN, read: false, ack: false, contacted: null, devText: deviceText(e.sid) };
  S.notifs.unshift(n);
  showPush('warn', '服藥超時提醒', `長者尚未取出${fmtHM(e.time)} 的藥杯，已超時 ${e.overdueMin} 分鐘。`);
  try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) { /* 略過 */ }
}

/* 長者從取杯器底部抽出藥杯（由示範按鈕觸發）。回傳 true 表示成功 */
function elderTake(sid) {
  const d = S.device;
  if (!d.alarm.length) { toast('目前沒有提醒中的藥杯', 'warn'); return false; }
  if (sid && !d.alarm.includes(sid)) { toast('這一杯已經取出，等待連線同步', 'warn'); return false; }
  if (d.cups <= 0) { toast('取杯器內沒有藥杯，無法取出', 'warn'); return false; }
  sid = sid || d.alarm[0];
  d.alarm = d.alarm.filter(x => x !== sid);   // 感測器偵測到取出，立刻停止聲音與燈光
  d.cups--; d.cupOut = true;
  const ts = now();
  if (d.connected) { applyTake(sid, ts); d.lastSync = ts; }
  else { d.pending.push({ day: dk(ts), sid, ts }); toast('已取出藥杯，但取杯器未連線，等連線後才會同步', 'warn'); }
  save(); render();
  return true;
}

function applyTake(sid, ts, day) {
  day = day || dk(ts);
  const e = findEntry(day, sid);
  if (!e || e.status === 'done') return;
  const due = dueTs(day, e.time), late = ts >= due + e.overdueMin * MIN;
  e.status = 'done'; e.takenTs = ts;
  e.lateMin = late ? Math.max(1, Math.floor((ts - due) / MIN)) : 0;
  S.notifs.unshift({ id: uid(), type: 'done', day, sid, ts, read: false, lateMin: e.lateMin });
  showPush('ok', '已取出藥杯', `${ELDER.name}已於 ${fmtTs(ts)} 取出${fmtHM(e.time)} 的藥杯${e.lateMin ? `（超時 ${e.lateMin} 分鐘）` : ''}。`);
}

function flushPending() {
  const list = S.device.pending.sort((a, b) => a.ts - b.ts);
  S.device.pending = [];
  list.forEach(p => applyTake(p.sid, p.ts, p.day));
  return list.length;
}

/* 修改或新增服藥時間後，讓「今天」的項目跟著更新 */
function syncSched(s) {
  const t = now(), today = dk(t);
  const list = S.days[today] || (S.days[today] = []);
  const idx = list.findIndex(e => e.sid === s.id), e = list[idx];
  const ok = applies(s, today), future = dueTs(today, s.time) > t;
  if (e && e.status !== 'pending') return false;      // 已提醒或已完成的項目保留原紀錄
  if (e) {
    if (ok && future) Object.assign(e, { tag: s.tag, time: s.time, med: s.med, note: s.note, overdueMin: s.overdueMin });
    else list.splice(idx, 1);
  } else if (ok && future) list.push(mkEntry(s));
  return ok && !future;                                // true：今天的時間已過
}

function markDirty() {
  if (S.device.connected) S.device.lastSync = now(); else S.device.dirty = true;
}

/* ===== 示範用時間控制 ===== */
function jumpTo(ts) {
  const end = dueTs(todayKey(), '23:59');
  setClock(Math.min(Math.max(ts, now()), end));
  tick();
}
const nextOpen = () => dayEntries(todayKey()).find(e => e.status !== 'done');

function simComplete() {
  const e = nextOpen();
  if (!e) return toast('今天的服藥都已完成', 'ok');
  const due = dueTs(todayKey(), e.time);
  if (now() < due + MIN) jumpTo(due + MIN);
  elderTake(e.sid);
}
function simOverdue() {
  const e = dayEntries(todayKey()).find(x => x.status === 'pending' || x.status === 'reminding');
  if (!e) return toast('目前沒有可以模擬超時的項目', 'warn');
  jumpTo(dueTs(todayKey(), e.time) + e.overdueMin * MIN);
  toast(`已模擬 ${fmtHM(e.time)} 超時未取杯`, 'warn');
}

/* ===== 提示 ===== */
function toast(msg, tone) {
  const el = document.createElement('div');
  el.className = 'toast ' + (tone || '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
let pushTimer;
function showPush(tone, title, body) {
  const p = $('#push');
  p.className = 'push ok-' + tone + ' ' + (tone === 'ok' ? 'ok' : '');
  p.innerHTML = `<div class="nic" style="background:${tone === 'ok' ? 'var(--green)' : 'var(--orange)'};color:#fff;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none">${I(tone === 'ok' ? 'check' : 'bell', 24)}</div>
    <div><b>${esc(title)}</b><span>${esc(body)}</span></div>`;
  requestAnimationFrame(() => p.classList.add('show'));
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => p.classList.remove('show'), 6500);
}
