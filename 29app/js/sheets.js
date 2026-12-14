'use strict';
/* ===== 彈出面板：示範控制、撥打電話、確認對話框 ===== */
function sheetDemo() {
  const t = now();
  return `<div class="sheet-bg" data-act="backdrop"><div class="sheet">
    <div class="sheet-head"><h2>示範控制</h2><button class="icon-btn" data-act="closeSheet" aria-label="關閉">${I('x')}</button></div>
    <div class="sheet-body">
      <div class="demo-clock"><span>目前模擬時間</span><b>${fmtTs(t)}</b><span>${fmtDate(dk(t))}</span></div>
      <div class="sec-title">時間快轉</div>
      <div class="demo-grid">
        <button class="btn btn-soft btn-sm" data-act="ff" data-v="1">+1 分鐘</button>
        <button class="btn btn-soft btn-sm" data-act="ff" data-v="5">+5 分鐘</button>
        <button class="btn btn-soft btn-sm" data-act="ff" data-v="30">+30 分鐘</button>
        <button class="btn btn-soft btn-sm" data-act="ff" data-v="60">+1 小時</button>
      </div>
      <button class="btn ${clock.rate > 1 ? 'btn-ok' : 'btn-outline'} btn-sm" style="margin-top:10px" data-act="autoFF">${I('play', 20)} ${clock.rate > 1 ? '自動快轉中（1 秒 = 1 分鐘），點此停止' : '自動快轉（1 秒 = 1 分鐘）'}</button>
      <div class="sec-title">模擬情境</div>
      <button class="btn btn-ok scn" data-act="simComplete">${I('check')}<span>模擬服藥完成<small>快轉到下一次服藥，長者準時取杯</small></span></button>
      <button class="btn btn-warn scn" data-act="simOverdue">${I('warn')}<span>模擬服藥超時<small>長者沒取杯，觸發超時通知</small></span></button>
      <button class="btn btn-outline scn" data-act="elderTake">${I('pill')}<span>模擬長者取杯<small>取出目前提醒中的藥杯</small></span></button>
      <button class="btn btn-outline scn" data-act="simDrop">${I('bt')}<span>模擬藍牙意外中斷<small>連線中斷並通知照護者</small></span></button>
      <div class="sec-title">資料</div>
      <button class="btn btn-outline-warn btn-sm" data-act="askReset">${I('sync', 20)} 重設示範資料</button>
    </div></div></div>`;
}

function sheetCall() {
  const c = ui.calling, live = c.phase === 'live';
  const m = pad(Math.floor(c.sec / 60)), s = pad(c.sec % 60);
  return `<div class="sheet-bg" data-act="backdrop"><div class="sheet">
    <div class="sheet-body" style="padding-top:26px"><div class="call">
      <div class="av ${live ? 'live' : ''}">${ELDER.name[0]}</div>
      <h3>${ELDER.name}</h3>
      <p>${live ? `通話中 ${m}:${s}` : ELDER.phone}</p>
      ${live ? `<button class="btn btn-warn" data-act="endCall">${I('phone')} 結束通話</button>`
             : `<div class="muted small" style="margin:-8px 0 16px">確認長者是否需要協助，或請身邊的人代為查看。</div>
                <button class="btn btn-ok" data-act="startCall" style="margin-bottom:10px">${I('phone')} 撥打電話</button>
                <button class="btn btn-outline" data-act="closeSheet">取消</button>`}
    </div></div></div></div>`;
}

function renderDialog() {
  const d = ui.dialog;
  return `<div class="dialog-bg" data-act="backdrop"><div class="dialog">
    <h3>${esc(d.title)}</h3><p>${esc(d.msg)}</p>
    <div class="row"><button class="btn btn-outline" data-act="closeDialog">取消</button>
      <button class="btn btn-warn" data-act="okDialog">${esc(d.ok)}</button></div></div></div>`;
}

function renderOverlay() {
  let h = '';
  const s = ui.sheet;
  if (s) {
    if (s.type === 'schedule') h += sheetSchedule();
    else if (s.type === 'demo') h += sheetDemo();
    else if (s.type === 'detail') h += sheetDetail();
    else if (s.type === 'call') h += sheetCall();
  }
  if (ui.dialog) h += renderDialog();
  const o = $('#overlay');
  const body = o.querySelector('.sheet-body'), st = body ? body.scrollTop : 0;
  const same = o.dataset.key === (s ? s.type : '');
  o.innerHTML = h;
  o.dataset.key = s ? s.type : '';
  const nb = o.querySelector('.sheet-body');
  if (nb && same) nb.scrollTop = st;
  if (nb && same) { const bg = o.querySelector('.sheet-bg'); if (bg) bg.style.animation = 'none'; const sh = o.querySelector('.sheet'); if (sh) sh.style.animation = 'none'; }
}

function askDialog(title, msg, ok, onOk) {
  ui.dialog = { title, msg, ok, onOk };
  renderOverlay();
}
