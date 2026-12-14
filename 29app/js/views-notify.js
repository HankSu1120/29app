'use strict';
/* ===== 頁面四：通知中心 ===== */
function notifCard(n, today) {
  const when = `${dayLabelTs(n.ts, today)} ${fmtTs(n.ts)}`;
  const unread = n.read ? '' : '<i class="unread"></i>';
  if (n.type === 'device') {
    return `<div class="notif ${n.tone === 'warn' ? 'warn' : ''}" data-act="readN" data-id="${n.id}">${unread}
      <div class="nh"><div class="nic">${I(n.tone === 'warn' ? 'warn' : 'bt', 24)}</div><div><h3>${esc(n.title)}</h3><div class="when">${when}</div></div></div>
      <div class="ntext">${esc(n.body)}</div></div>`;
  }
  const e = findEntry(n.day, n.sid);
  if (n.type === 'done') {
    const t = e ? fmtHM(e.time) : '';
    return `<div class="notif ok" data-act="readN" data-id="${n.id}">${unread}
      <div class="nh"><div class="nic">${I('check', 24)}</div><div><h3>已取出藥杯</h3><div class="when">${when}</div></div></div>
      <div class="ntext">${ELDER.name}已於 ${fmtTs(n.ts)} 取出${t} 的藥杯${n.lateMin ? `，比預定時間超時 ${n.lateMin} 分鐘` : '，準時完成'}。</div></div>`;
  }
  // 超時通知
  const done = e && e.status === 'done', open = !done && !n.ack;
  const medName = e ? esc(e.med) : '';
  const timeTxt = e ? fmtHM(e.time) : fmtTs(n.dueTs);
  const over = open ? Math.max(1, Math.floor((now() - n.dueTs) / MIN)) : (done ? e.lateMin : Math.max(1, Math.floor((n.ts - n.dueTs) / MIN)));
  const body = open
    ? `長者尚未取出${timeTxt} 的藥杯。<br>目前已超時 ${fmtDur(over)}。<br>請確認長者是否需要協助。`
    : done ? `${ELDER.name}已於 ${fmtTs(e.takenTs)} 取出${timeTxt} 的藥杯，超時 ${fmtDur(over)}。`
           : `${timeTxt} 的藥杯超時未取。您已確認${ELDER.name}無需協助。`;
  const dev = open ? deviceText(n.sid) : n.devText;
  return `<div class="notif ${open ? 'warn' : ''}" data-act="readN" data-id="${n.id}">${unread}
    <div class="nh"><div class="nic">${I(open ? 'bell' : 'check', 24)}</div>
      <div style="flex:1"><h3>服藥超時提醒</h3><div class="when">${when}</div></div>
      ${open ? '' : `<span class="chip ${done ? 'ok' : 'off'}">${done ? '已取出' : '已確認'}</span>`}</div>
    <div class="ntext">${body}</div>
    <div class="kv">
      <div><span>未完成項目</span><b>${medName}</b></div>
      <div><span>原定服藥時間</span><b>${timeTxt}</b></div>
      <div><span>${open ? '目前已超時' : '超時時間'}</span><b style="color:var(--orange-d)">${fmtDur(over)}</b></div>
      <div><span>取杯器狀態</span><b>${esc(dev)}</b></div>
      ${n.contacted ? `<div><span>聯絡紀錄</span><b style="color:var(--green-d)">${fmtTs(n.contacted)} 已聯絡長者</b></div>` : ''}
    </div>
    ${open ? `<div class="ask">是否需要聯絡長者？</div>
      <button class="btn btn-warn" data-act="callNotif" data-id="${n.id}" style="margin-bottom:10px">${I('phone')} ${n.contacted ? '再次撥打電話' : `撥打電話給${ELDER.name}`}</button>
      <button class="btn btn-outline" data-act="ackNotif" data-id="${n.id}">${I('check')} 已確認，長者沒事</button>` : ''}
  </div>`;
}

function pageNotify() {
  const today = todayKey();
  const pend = unresolved().map(n => n.id);
  const list = ui.nfilter === 'open' ? S.notifs.filter(n => pend.includes(n.id)) : S.notifs;
  return `
  <div class="nbar">
    <div class="seg">
      <button class="${ui.nfilter === 'all' ? 'on' : ''}" data-act="nfilter" data-v="all">全部</button>
      <button class="${ui.nfilter === 'open' ? 'on' : ''}" data-act="nfilter" data-v="open">待處理${pend.length ? `（${pend.length}）` : ''}</button>
    </div>
    <button class="btn btn-soft btn-sm" data-act="readAll">全部已讀</button>
  </div>
  ${list.length ? list.map(n => notifCard(n, today)).join('')
    : `<div class="empty">${I('bell')}<br>${ui.nfilter === 'open' ? '沒有待處理的通知<br>長者都有按時取杯' : '目前沒有通知'}</div>`}`;
}
