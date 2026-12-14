'use strict';
/* ===== 頁面二：服藥時間設定 ===== */
function schedWhen(s) {
  if (s.repeat) return '每日重複提醒';
  return s.onceDate < todayKey() ? '僅一次（已過期）' : `僅一次：${relDay(s.onceDate, todayKey()) || fmtDate(s.onceDate)}`;
}

function pageSchedule() {
  const list = S.schedules.slice().sort((a, b) => a.time.localeCompare(b.time));
  return `
  <button class="btn btn-ok" data-act="newSched" style="min-height:64px;font-size:21px">${I('plus', 28)} 新增服藥時間</button>
  <div class="note-card">${I('info', 24)}<div>藥杯需由照護者<b>手動裝藥</b>，再放入取杯器。App 只負責設定提醒時間，不會自動補藥。</div></div>
  ${list.length ? list.map(s => `
    <div class="card sch ${s.enabled ? '' : 'off'}">
      <div class="sch-top">
        <div><span class="chip wait" style="margin-bottom:6px">${s.tag}</span>
          <div class="sch-time">${fmtHM(s.time)}</div></div>
        <button class="sw ${s.enabled ? 'on' : ''}" data-act="toggleSched" data-id="${s.id}" aria-label="${s.enabled ? '關閉提醒' : '開啟提醒'}"></button>
      </div>
      <div class="sch-med">${I('pill', 22)} ${esc(s.med)}</div>
      ${s.note ? `<div class="sch-note">備註：${esc(s.note)}</div>` : ''}
      <div class="sch-meta">
        <span class="chip off">${I('sync', 16)} ${schedWhen(s)}</span>
        <span class="chip warn">${I('clock', 16)} ${s.overdueMin} 分鐘未取杯算超時</span>
        ${s.enabled ? '' : '<span class="chip off">提醒已關閉</span>'}
      </div>
      <div class="btn-row">
        <button class="btn btn-outline btn-sm" data-act="editSched" data-id="${s.id}">${I('edit', 20)} 修改</button>
        <button class="btn btn-outline-warn btn-sm" data-act="askDelSched" data-id="${s.id}">${I('trash', 20)} 刪除</button>
      </div>
    </div>`).join('') : `<div class="empty">${I('clock')}<br>還沒有服藥時間<br>點上方「新增服藥時間」開始設定</div>`}`;
}

/* ----- 編輯表單（底部彈出） ----- */
function newDraft(s) {
  return s ? { id: s.id, tag: s.tag, time: s.time, med: s.med, note: s.note, repeat: s.repeat, overdueMin: s.overdueMin }
           : { id: null, tag: '早上', time: '08:00', med: '', note: '', repeat: true, overdueMin: 10 };
}

function timePicker(time) {
  const [h, m] = time.split(':').map(Number), pm = h >= 12;
  return `<div class="tp">
    <div class="tp-big">${fmtHM(time)}</div>
    <div class="seg">
      <button class="${pm ? '' : 'on'}" data-act="dAP" data-v="am">上午</button>
      <button class="${pm ? 'on' : ''}" data-act="dAP" data-v="pm">下午</button>
    </div>
    <div class="steppers">
      <div class="stepper"><small>小時</small><div class="srow">
        <button data-act="dH" data-v="-1" aria-label="減少小時">${I('minus', 28)}</button><span class="sv">${pad(h % 12 || 12)}</span>
        <button data-act="dH" data-v="1" aria-label="增加小時">${I('plus', 28)}</button></div></div>
      <div class="stepper"><small>分鐘</small><div class="srow">
        <button data-act="dM" data-v="-5" aria-label="減少分鐘">${I('minus', 28)}</button><span class="sv">${pad(m)}</span>
        <button data-act="dM" data-v="5" aria-label="增加分鐘">${I('plus', 28)}</button></div></div>
    </div>
  </div>`;
}

function sheetSchedule() {
  const d = ui.draft, edit = !!d.id;
  return `<div class="sheet-bg" data-act="backdrop"><div class="sheet" style="max-height:95%">
    <div class="sheet-head"><h2>${edit ? '修改服藥時間' : '新增服藥時間'}</h2>
      <button class="icon-btn" data-act="closeSheet" aria-label="關閉">${I('x')}</button></div>
    <div class="sheet-body">
      <div class="field"><label>1. 服藥時段</label>
        <div class="tagchips">${TAGS.map(t => `<button class="opt ${d.tag === t ? 'on' : ''}" data-act="dTag" data-v="${t}">${t}</button>`).join('')}</div></div>
      <div class="field"><label>2. 服藥時間</label>${timePicker(d.time)}</div>
      <div class="field"><label for="f-med">3. 藥物名稱</label>
        <input id="f-med" class="input" data-field="med" maxlength="20" placeholder="例如：降血壓藥" value="${esc(d.med)}">
        ${ui.err ? `<div class="err">${esc(ui.err)}</div>` : ''}</div>
      <div class="field"><label for="f-note">備註（選填）</label>
        <textarea id="f-note" class="input" data-field="note" maxlength="60" placeholder="例如：飯後服用，搭配溫水">${esc(d.note)}</textarea></div>
      <div class="field"><label>4. 每日重複提醒</label>
        <div class="card" style="box-shadow:none;background:var(--bg);display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0;padding:14px 16px">
          <div><b>${d.repeat ? '每天都會提醒' : '只提醒一次'}</b><div class="muted small">${d.repeat ? '每天相同時間重複' : '只在下一次該時間提醒'}</div></div>
          <button class="sw ${d.repeat ? 'on' : ''}" data-act="dRepeat" aria-label="每日重複"></button></div></div>
      <div class="field"><label>5. 超時判定時間</label>
        <div class="tagchips">${[5, 10, 15, 30, 60].map(v => `<button class="opt ${d.overdueMin === v ? 'on' : ''}" data-act="dOver" data-v="${v}">${v} 分鐘</button>`).join('')}</div>
        <div class="muted small" style="margin-top:8px;line-height:1.5">提醒後超過這段時間仍未取出藥杯，App 會通知您。</div></div>
      ${edit ? `<button class="btn btn-outline-warn" data-act="askDelSched" data-id="${d.id}">${I('trash')} 刪除這個服藥時間</button>` : ''}
    </div>
    <div class="sheet-foot">
      <button class="btn btn-outline" data-act="closeSheet">取消</button>
      <button class="btn btn-ok" data-act="saveSched">${I('check')} 儲存</button>
    </div>
  </div></div>`;
}

function stepTime(unit, delta) {
  let [h, m] = ui.draft.time.split(':').map(Number);
  if (unit === 'H') {
    const pm = h >= 12, h12 = (((h % 12 || 12) - 1 + delta + 12) % 12) + 1;
    h = (h12 % 12) + (pm ? 12 : 0);
  } else m = (m + delta + 60) % 60;
  ui.draft.time = `${pad(h)}:${pad(m)}`;
}

function saveSched() {
  const d = ui.draft, med = d.med.trim();
  if (!med) { ui.err = '請輸入藥物名稱'; renderOverlay(); const f = $('#f-med'); if (f) f.focus(); return; }
  const dup = S.schedules.find(s => s.id !== d.id && s.enabled && s.time === d.time && (s.repeat || d.repeat));
  if (dup) { ui.err = `${fmtHM(d.time)} 已有「${dup.med}」，請選擇不同時間`; renderOverlay(); return; }
  const t = now(), today = todayKey(), future = dueTs(today, d.time) > t;
  let s = d.id && S.schedules.find(x => x.id === d.id);
  const fields = { tag: d.tag, time: d.time, med, note: d.note.trim(), repeat: d.repeat, overdueMin: d.overdueMin };
  if (s) Object.assign(s, fields); else { s = { id: uid(), enabled: true, onceDate: null, ...fields }; S.schedules.push(s); }
  s.onceDate = s.repeat ? null : (future ? today : addDays(today, 1));
  const passed = syncSched(s);
  markDirty(); save();
  ui.sheet = null; ui.err = '';
  toast(passed ? `已儲存。今天 ${fmtHM(s.time)} 已過，明天開始提醒` : (S.device.connected ? '已儲存並同步到取杯器' : '已儲存，連線後會同步到取杯器'), 'ok');
  tick(); render();
}

function delSched(id) {
  const s = S.schedules.find(x => x.id === id); if (!s) return;
  S.schedules = S.schedules.filter(x => x.id !== id);
  const list = S.days[todayKey()] || [];
  S.days[todayKey()] = list.filter(e => !(e.sid === id && e.status === 'pending'));
  markDirty(); save();
  ui.sheet = null; ui.dialog = null;
  toast(`已刪除 ${fmtHM(s.time)} 的服藥時間`);
  render();
}

function toggleSched(id) {
  const s = S.schedules.find(x => x.id === id); if (!s) return;
  s.enabled = !s.enabled;
  syncSched(s); markDirty(); save();
  toast(s.enabled ? `已開啟 ${fmtHM(s.time)} 的提醒` : `已關閉 ${fmtHM(s.time)} 的提醒`);
  render();
}
