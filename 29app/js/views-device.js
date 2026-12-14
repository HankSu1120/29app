'use strict';
/* ===== 頁面五：裝置連線 ===== */
function deviceSvg() {
  const d = S.device, alarm = d.connected ? (d.alarm.length > 0 || d.testing) : d.alarm.length > 0;
  const led = alarm ? '#F28C0F' : d.connected ? '#34D399' : '#98A2B3';
  const cup = !d.cupOut && d.cups > 0
    ? '<path d="M128 112h44l-5 36h-34z" fill="#fff" stroke="#2E5BBA" stroke-width="3" stroke-linejoin="round"/><circle cx="143" cy="132" r="4" fill="#E8820C"/><circle cx="154" cy="136" r="4" fill="#2E5BBA"/>' : '';
  return `<svg viewBox="0 0 300 200" class="devsvg ${alarm ? 'alarm' : ''}" role="img" aria-label="智慧取杯器">
    <rect x="35" y="25" width="230" height="124" rx="26" fill="#12295C"/>
    <rect x="62" y="48" width="176" height="12" rx="6" fill="${led}" class="led"/>
    <g fill="#fff" opacity=".35"><circle cx="100" cy="86" r="3.5"/><circle cx="120" cy="86" r="3.5"/><circle cx="140" cy="86" r="3.5"/><circle cx="160" cy="86" r="3.5"/><circle cx="180" cy="86" r="3.5"/><circle cx="200" cy="86" r="3.5"/></g>
    <g class="drawer" style="transform:translateY(${d.cupOut ? 24 : 0}px)">
      <rect x="70" y="104" width="160" height="50" rx="12" fill="#E8EEFB" stroke="#9DB1DB" stroke-width="3"/>${cup}
    </g>
    <g class="wave" fill="none" stroke="#E8820C" stroke-width="5" stroke-linecap="round">
      <path d="M278 52q14 12 0 24"/><path d="M290 42q22 22 0 44"/><path d="M22 52q-14 12 0 24"/><path d="M10 42q-22 22 0 44"/></g>
  </svg>`;
}

function deviceStatus() {
  const d = S.device;
  if (!d.connected) return { txt: '無法取得（未連線）', cls: 'off' };
  if (d.testing) return { txt: '測試中：聲音與燈光', cls: 'warn' };
  if (d.alarm.length) return { txt: '提醒中：聲音與燈光', cls: 'warn' };
  return { txt: d.cupOut ? '待機中，藥杯已取出' : '待機中', cls: 'ok' };
}

function pageDevice() {
  const d = S.device, st = deviceStatus();
  const sensor = !d.connected ? '無法取得' : d.cupOut ? '藥杯已取出' : d.cups > 0 ? '藥杯在位' : '沒有藥杯';
  const alarmOn = d.alarm.length > 0 || d.testing;
  const canTake = d.alarm.length > 0;
  return `
  <div class="card devbox">${deviceSvg()}</div>
  <div class="card">
    <div class="connrow">
      <div class="devic ${d.connected ? '' : 'off'}" style="width:62px;height:62px">${I('bt', 32)}</div>
      <div style="flex:1"><div class="big ${d.connecting ? 'scan' : ''}" style="color:${d.connecting ? 'var(--navy)' : d.connected ? 'var(--green-d)' : 'var(--orange-d)'}">
        ${d.connecting ? '搜尋連線中…' : d.connected ? '藍牙：已連線' : '藍牙：未連線'}</div>
        <div class="muted small">智慧取杯器 MC-01</div></div>
    </div>
    <button class="btn ${d.connected ? 'btn-outline' : 'btn-ok'}" data-act="toggleConn" ${d.connecting ? 'disabled' : ''}>
      ${I('bt')} ${d.connecting ? '連線中…' : d.connected ? '中斷藍牙連線' : '連線取杯器'}</button>
  </div>
  <div class="health ${d.connected ? (d.cups > 0 ? 'ok' : 'warn') : 'off'}">
    ${I(d.connected ? (d.cups > 0 ? 'check' : 'warn') : 'info', 28)}
    ${d.connected ? (d.cups > 0 ? '裝置運作正常' : '運作正常，但藥杯存量不足') : '無法檢測，請先連線'}</div>
  <div class="card list">
    <div><span>運作狀態</span><b>${st.txt}</b></div>
    <div><span>藥杯感應器</span><b>${sensor}</b></div>
    <div><span>聲音與燈光</span><b>${d.connected || alarmOn ? (alarmOn ? '<i class="dot warn"></i>提醒中' : '<i class="dot ok"></i>正常') : '無法取得'}</b></div>
    <div><span>電量</span><b>${d.connected ? d.battery + '%' : '無法取得'}</b></div>
    <div><span>最後同步時間</span><b>${fmtTs(d.lastSync)}</b></div>
    <div><span>待同步項目</span><b>${d.pending.length + (d.dirty ? 1 : 0) ? `<span style="color:var(--orange-d)">${d.pending.length} 筆取杯紀錄${d.dirty ? '、時間設定' : ''}</span>` : '無'}</b></div>
  </div>
  <div class="card">
    <h2>藥杯存量</h2>
    <div class="cupstep">
      <button data-act="cups" data-v="-1" aria-label="減少藥杯">${I('minus', 30)}</button>
      <div style="text-align:center"><span class="sv">${d.cups}</span><div class="muted small">杯已放入取杯器</div></div>
      <button data-act="cups" data-v="1" aria-label="增加藥杯">${I('plus', 30)}</button>
    </div>
    <div class="note-card" style="margin:0">${I('info', 24)}<div>藥杯由照護者<b>手動裝藥</b>後放入取杯器，放入後請在這裡更新杯數。App 不會自動補藥。</div></div>
  </div>
  <div class="btn-row" style="margin-bottom:12px">
    <button class="btn btn-soft btn-sm" data-act="syncNow">${I('sync', 22)} 立即同步</button>
    <button class="btn btn-soft btn-sm" data-act="testDevice">${I('vol', 22)} 測試提醒</button>
  </div>
  <button class="btn btn-warn ${canTake ? '' : 'dis'}" data-act="elderTake">${I('pill')} 模擬長者抽出藥杯</button>
  <p class="muted small" style="margin-top:8px;text-align:center;line-height:1.5">${canTake ? '取杯器正在提醒，點上方按鈕模擬長者取杯。' : '取杯器沒有提醒時，這個按鈕不會有作用。'}</p>
  ${d.connected ? '' : `<div class="note-card">${I('warn', 24)}<div>未連線時取杯器仍會依上次同步的時間提醒，但 App 無法即時更新服藥狀態。重新連線後會自動補同步。</div></div>`}`;
}
