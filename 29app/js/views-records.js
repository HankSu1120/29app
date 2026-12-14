'use strict';
/* ===== 頁面三：服藥紀錄 ===== */
const KIND = e => e.status === 'done' ? 'done' : e.status === 'overdue' ? 'overdue' : 'todo';

function recSub(e, day) {
  if (e.status === 'done') return `取杯時間 ${fmtTs(e.takenTs)}${e.lateMin ? `・超時 ${e.lateMin} 分鐘後取出` : ''}`;
  if (e.status === 'overdue') {
    if (day !== todayKey()) return '超時，未取出藥杯';
    return `已超時 ${fmtDur(Math.max(1, Math.floor((now() - dueTs(day, e.time)) / MIN)))}，尚未取出`;
  }
  return e.status === 'reminding' ? '取杯器提醒中，尚未取出' : '還沒到服藥時間';
}

function dayDot(key) {
  const es = S.days[key] || [];
  if (!es.length) return '';
  if (es.some(e => e.status === 'overdue' || e.lateMin)) return 'warn';
  return es.every(e => e.status === 'done') ? 'ok' : '';
}

function weekRate() {
  const today = todayKey(); let ok = 0, all = 0;
  for (let i = 0; i < 7; i++) for (const e of S.days[addDays(today, -i)] || []) {
    if (e.status === 'pending') continue;
    all++; if (e.status === 'done') ok++;
  }
  return all ? Math.round(ok / all * 100) : 0;
}

function pageRecords() {
  const today = todayKey(), sel = ui.selDate || today;
  const all = dayEntries(sel);
  const cnt = { done: 0, todo: 0, overdue: 0 };
  all.forEach(e => cnt[KIND(e)]++);
  const list = ui.filter === 'all' ? all : all.filter(e => KIND(e) === ui.filter);
  const strip = [];
  for (let i = 13; i >= 0; i--) strip.push(addDays(today, -i));
  const d = new Date(dayStart(sel));
  const tile = (k, cls, label) => `<button class="tile ${cls} ${ui.filter === k ? 'on' : ''}" data-act="filter" data-v="${k}"><b>${cnt[k]}</b><span>${label}</span></button>`;

  return `
  <div class="datenav">
    <button class="icon-btn" data-act="shiftDay" data-v="-1" aria-label="前一天">${I('left')}</button>
    <div class="cur"><b>${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}</b><span>${relDay(sel, today) || '歷史紀錄'}</span></div>
    <button class="icon-btn" data-act="shiftDay" data-v="1" aria-label="後一天" ${sel >= today ? 'style="opacity:.35"' : ''}>${I('right')}</button>
  </div>
  <div class="datestrip">${strip.map(k => { const dd = new Date(dayStart(k)); return `
    <button class="dchip ${k === sel ? 'on' : ''}" data-act="pickDay" data-id="${k}">
      <small>${k === today ? '今天' : WEEK[dd.getDay()]}</small><b>${dd.getDate()}</b><i class="${dayDot(k)}"></i></button>`; }).join('')}</div>
  <label class="btn btn-soft btn-sm datepick" style="margin-bottom:14px">${I('cal', 22)} 選擇其他日期
    <input type="date" data-field="pickDate" max="${today}" value="${sel}"></label>
  <div class="sumtiles">${tile('done', 'ok', '已完成')}${tile('todo', 'wait', '尚未完成')}${tile('overdue', 'warn', '超時')}</div>
  ${list.length ? list.map(e => { const s = entryStatus(e), st = e.status === 'reminding' ? { cls: 'wait', label: '尚未完成' } : e.status === 'pending' ? s : s; return `
    <button class="rec ${st.cls}" data-act="openDetail" data-id="${sel}|${e.sid}">
      <div class="rt">${fmtHM(e.time)}</div>
      <div class="rm"><b>${esc(e.med)}</b><span>${esc(recSub(e, sel))}</span></div>
      <span class="chip ${st.cls}">${st.label}</span>
    </button>`; }).join('')
  : `<div class="empty">${I('list')}<br>${all.length ? '這個分類沒有紀錄' : '這一天沒有服藥紀錄'}</div>`}
  <div class="legend"><span><i class="dot ok"></i>已完成</span><span><i class="dot" style="background:var(--blue)"></i>尚未完成</span><span><i class="dot warn"></i>超時</span></div>
  <p class="muted small" style="text-align:center;margin-top:6px">近 7 天完成率：<b style="color:var(--navy)">${weekRate()}%</b></p>`;
}

function sheetDetail() {
  const [day, sid] = ui.sheet.id.split('|');
  const e = findEntry(day, sid);
  if (!e) return '';
  const due = dueTs(day, e.time), over = due + e.overdueMin * MIN, st = entryStatus(e);
  const reached = now() >= due, overdue = e.status === 'overdue' || e.lateMin > 0;
  const st1 = reached ? 'ok' : '';
  return `<div class="sheet-bg" data-act="backdrop"><div class="sheet">
    <div class="sheet-head"><h2>${fmtHM(e.time)}・${esc(e.med)}</h2>
      <button class="icon-btn" data-act="closeSheet" aria-label="關閉">${I('x')}</button></div>
    <div class="sheet-body">
      <div style="margin-bottom:14px"><span class="chip ${e.status === 'reminding' || e.status === 'pending' ? 'wait' : st.cls}" style="font-size:17px">${e.status === 'reminding' || e.status === 'pending' ? '尚未完成' : st.label}${e.lateMin ? '（超時取出）' : ''}</span></div>
      ${e.note ? `<div class="note-card" style="margin-top:0">${I('info', 22)}<div>備註：${esc(e.note)}</div></div>` : ''}
      <div class="tl">
        <div class="tl-item"><i class="dot ${st1}"></i><div><b>${fmtHM(e.time)} 排定提醒</b><span>${reached ? '取杯器發出聲音與燈光提醒' : '時間到時取杯器會發出聲音與燈光'}</span></div></div>
        <div class="tl-item"><i class="dot ${overdue ? 'warn' : ''}"></i><div><b>${fmtTs(over)} 超時判定（${e.overdueMin} 分鐘）</b><span>${overdue ? '超過判定時間，已通知照護者' : '超過這個時間仍未取杯將通知照護者'}</span></div></div>
        <div class="tl-item"><i class="dot ${e.takenTs ? 'ok' : ''}"></i><div><b>${e.takenTs ? `${fmtTs(e.takenTs)} 取出藥杯` : '尚未取出藥杯'}</b><span>${e.takenTs ? '感測器偵測到藥杯已取出，並停止提醒' : '等待長者從取杯器底部抽出藥杯'}</span></div></div>
      </div>
    </div>
    <div class="sheet-foot">
      ${e.status === 'overdue' && day === todayKey() ? `<button class="btn btn-warn" data-act="callLatest">${I('phone')} 聯絡${ELDER.name}</button>` : ''}
      <button class="btn btn-outline" data-act="closeSheet">關閉</button>
    </div></div></div>`;
}
