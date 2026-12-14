'use strict';
/* ===== 頁面一：首頁 Dashboard ===== */
function entryStatus(e) {
  if (e.status === 'done') return { cls: 'ok', label: '已完成' };
  if (e.status === 'overdue') return { cls: 'warn', label: '超時' };
  return { cls: 'wait', label: e.status === 'reminding' ? '提醒中' : '尚未完成' };
}

function nextTomorrow() {
  const tm = addDays(todayKey(), 1);
  const s = S.schedules.filter(x => applies(x, tm)).sort((a, b) => a.time.localeCompare(b.time))[0];
  return s ? `明天 ${fmtHM(s.time)}・${s.med}` : '尚未設定服藥時間';
}

function heroHtml(next, t, today) {
  if (!next) {
    const none = !dayEntries(today).length;
    return `<div class="hero fin"><div class="lbl">今日服藥總覽</div>
      <div class="big" style="font-size:34px">${none ? '今天沒有排定服藥' : '今天都完成了'}</div>
      <div class="med">${I('check', 26)} ${none ? '可到「時間設定」新增' : '全部藥杯都已取出'}</div>
      <div class="note">下一次：${esc(nextTomorrow())}</div></div>`;
  }
  const due = dueTs(today, next.time), diff = due - t;
  let chip, cls = '', btn;
  if (next.status === 'overdue') {
    cls = 'warn';
    chip = `${I('warn', 20)} 已超時 ${fmtDur(Math.max(1, Math.floor(-diff / MIN)))}`;
    btn = `<button class="btn btn-white" data-act="callLatest">${I('phone')} 聯絡${ELDER.name}</button>`;
  } else {
    chip = next.status === 'reminding'
      ? `<span class="pulse-dot"></span> 取杯器提醒中，等待取杯`
      : `${I('clock', 20)} 還有 ${fmtDur(Math.max(1, Math.ceil(diff / MIN)))}`;
    btn = `<button class="btn btn-ghost" data-act="tab" data-id="device">${I('bt')} 查看取杯器</button>`;
  }
  return `<div class="hero ${cls}"><div class="lbl">下一次服藥時間</div>
    <div class="big">${fmtHM(next.time)}</div>
    <div class="med">${I('pill', 26)} ${esc(next.med)}</div>
    ${next.note ? `<div class="note">備註：${esc(next.note)}</div>` : ''}
    <div class="hchip">${chip}</div>${btn}</div>`;
}

function pageHome() {
  const t = now(), today = dk(t), es = dayEntries(today);
  const done = es.filter(e => e.status === 'done').length;
  const open = es.length - done;
  const od = es.filter(e => e.status === 'overdue').length;
  const next = es.find(e => e.status !== 'done');
  const alerts = unresolved();
  const d = S.device;
  const pct = es.length ? Math.round(done / es.length * 100) : 0;

  return `
  ${alerts.length ? `<button class="alert" data-act="tab" data-id="notify">${I('bell', 28)}<span>有 ${alerts.length} 則服藥超時提醒尚未處理</span>${I('right')}</button>` : ''}
  ${heroHtml(next, t, today)}
  <div class="stats">
    <div class="stat done"><div class="n">${done}<small>次</small></div><div class="t">今日已完成</div></div>
    <div class="stat todo"><div class="n">${open}<small>次</small></div><div class="t">今日尚未完成${od ? `（含超時 ${od}）` : ''}</div></div>
  </div>
  <div class="card">
    <div class="card-head"><h2>今日服藥總覽</h2><span class="chip wait">${done} / ${es.length}</span></div>
    <div class="bar" style="margin-bottom:8px"><i style="width:${pct}%"></i></div>
    ${es.length ? es.map(e => { const s = entryStatus(e); return `
      <button class="trow" data-act="gotoToday">
        <span class="tm">${fmtHM(e.time)}</span>
        <span class="md">${esc(e.med)}</span>
        <span class="chip ${s.cls}">${s.label}</span>
      </button>`; }).join('') : '<div class="empty small">今天沒有排定的服藥時間</div>'}
  </div>
  <div class="card">
    <div class="devrow">
      <div class="devic ${d.connected ? '' : 'off'}">${I('bt', 28)}</div>
      <div class="tx"><b>取杯器：${d.connected ? '已連線' : '未連線'}</b>
        <span class="muted small">最後同步：${fmtTs(d.lastSync)}</span></div>
      <span class="dot ${d.connected ? 'ok' : 'warn'}"></span>
    </div>
    <div class="btn-row" style="margin-top:14px">
      <button class="btn btn-soft btn-sm" data-act="${d.connected ? 'syncNow' : 'tab'}" data-id="device">${I(d.connected ? 'sync' : 'bt', 22)} ${d.connected ? '立即同步' : '前往連線'}</button>
    </div>
  </div>`;
}
