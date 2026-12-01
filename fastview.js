// ================= FAST TIMER VIEW: hours or days, plus when you started and when you finish =================

const fmtDays = (ms, always) => {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400);
  const hms = [Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
  return d || always ? `${d}d ${hms}` : hms;
};
// "Today 08:30", "Tomorrow 20:30", "Wed 3 Dec 20:30"
function whenText(t) {
  const d = new Date(t), now = new Date(), day = 864e5;
  const startOf = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(d) - startOf(now)) / day);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Tomorrow ${time}`;
  if (diff === -1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} ${time}`;
}

function fastViewUI() {
  if ($('#fastTimes')) return;
  $('.ring-wrap').insertAdjacentHTML('afterend', `
    <div class="tv-seg" id="tvSeg"><button type="button" data-tv="hours">⏱️ Hours</button><button type="button" data-tv="days">📅 Days</button></div>
    <div class="fast-times" id="fastTimes"></div>`);
  $('#tvSeg').querySelectorAll('[data-tv]').forEach(b => b.onclick = () => { S.settings.timeView = b.dataset.tv; save(); renderFast(); });
  $('#fastTime').onclick = () => { S.settings.timeView = S.settings.timeView === 'days' ? 'hours' : 'days'; save(); renderFast(); };
  $('#fastTimes').onclick = () => S.fast && editFastModal();
}

// tidy fast buttons: Edit + End on top, "Help me stay strong" below, small extras last
function tidyFastControls() {
  const box = $('#fastControls'), end = $('#endFastBtn');
  if (!S.fast || !end || $('#editFastBtn')) return;
  const talk = $('#talkBtn'), check = $('#checkBtn'), share = $('#shareBtn');
  const wrap = document.createElement('div'); wrap.className = 'fc-wrap';
  wrap.innerHTML = '<div class="fc-main"><button class="btn" id="editFastBtn">✏️ Edit fast</button></div><div class="fc-extra"></div>';
  wrap.querySelector('.fc-main').appendChild(end);
  end.className = 'btn ghost'; end.textContent = '⏹ End fast';
  if (talk) { talk.className = 'btn soft fc-talk'; wrap.insertBefore(talk, wrap.querySelector('.fc-extra')); }
  [check, share].filter(Boolean).forEach(b => { b.className = 'linkbtn'; wrap.querySelector('.fc-extra').appendChild(b); });
  box.innerHTML = ''; box.appendChild(wrap);
  $('#editFastBtn').onclick = editFastModal;
}

// change a running fast: make it longer or shorter, fix the start time, switch type
function editFastModal() {
  const f = S.fast; if (!f) return;
  const done = (Date.now() - f.start) / 3600e3;
  let goal = f.goal, type = f.type;
  const local = t => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const lbl = h => h < 48 ? h + 'h' : (h % 24 ? (h / 24).toFixed(1) : h / 24) + ' days';
  const presets = [...new Set([...FAST_GOALS, 240, 288, 360])].filter(h => h <= 360);
  openModal(`<h2>✏️ Edit your fast</h2>
    <p class="muted small">You're <b>${fmtDur(done)}</b> in. Change anything and your timer keeps going.</p>
    <div class="field"><label>Make it longer</label><div class="seg wrap" id="efPlus">
      ${[[12, '+12h'], [24, '+1 day'], [48, '+2 days'], [72, '+3 days']].map(([h, l]) => `<button type="button" data-p="${h}">${l}</button>`).join('')}</div></div>
    <div class="field"><label>Fast length</label><div class="seg wrap" id="efGoal">
      ${presets.map(h => `<button type="button" data-v="${h}">${lbl(h)}</button>`).join('')}</div>
      <div class="row gap" style="margin-top:8px"><label class="small">Days<input type="number" id="efDays" min="0" max="15"></label><label class="small">+ hours<input type="number" id="efHours" min="0" max="23"></label></div>
      <p class="small" id="efEnd"></p></div>
    <div class="field"><label>Type</label><div class="seg" id="efType">${Object.entries(FAST_TYPES).map(([k, v]) => `<button type="button" data-v="${k}">${v.name}</button>`).join('')}</div></div>
    <div class="field"><label>Started at</label><input type="datetime-local" id="efStart" value="${local(f.start)}" max="${local(Date.now())}"></div>
    <div class="field"><label>Why you're fasting</label><input id="efReason" value="${esc(f.reason || '')}"></div>
    <div class="warnbox" id="efWarn" style="display:none"></div>
    <label class="small" id="efLongOk" hidden style="flex-direction:row;align-items:center;gap:8px;margin-bottom:10px"><input type="checkbox" id="efLongChk" style="width:auto"> I'm 18+, I understand fasts over 3 days (max 15) carry real health risks, a doctor's OK is recommended, and I do this at my own risk.</label>
    <button class="btn big" id="efSave">Save changes</button>
    <button class="linkbtn" onclick="closeModal()" style="display:block;margin:8px auto 0">Cancel</button>`, m => {
    const start = () => { const t = new Date($('#efStart').value).getTime(); return t && t <= Date.now() ? t : f.start; };
    const upd = () => {
      goal = Math.min(360, Math.max(1, Math.round(goal)));
      $('#efDays').value = Math.floor(goal / 24); $('#efHours').value = goal % 24;
      m.querySelectorAll('#efGoal button').forEach(b => b.classList.toggle('on', +b.dataset.v === goal));
      m.querySelectorAll('#efType button').forEach(b => b.classList.toggle('on', b.dataset.v === type));
      const end = start() + goal * 3600e3;
      $('#efEnd').innerHTML = end <= Date.now() ? '⚠️ That end time has already passed. Pick a longer fast, or end your fast instead.' : `🏁 New finish: <b>${whenText(end)}</b> (${lbl(goal)} total)`;
      const needOk = goal > 72 && (f.goal <= 72 || !S.longFastAgreed);
      $('#efLongOk').hidden = !needOk;
      $('#efWarn').style.display = goal > 72 ? '' : 'none';
      $('#efWarn').innerHTML = goal > 168 ? `<b>${lbl(goal)} is a very long fast.</b> Past 7 days the risk of electrolyte problems and refeeding syndrome goes up a lot. Please get a doctor's OK, take electrolytes every day and break the fast very slowly.`
        : 'Fasts longer than 3 days: take electrolytes daily (salt, potassium, magnesium), keep workouts gentle from day 3, and break the fast slowly.';
    };
    m.querySelectorAll('#efPlus button').forEach(b => b.onclick = () => { goal += +b.dataset.p; if (goal > 360) { goal = 360; toast('15 days is the maximum'); } upd(); });
    m.querySelectorAll('#efGoal button').forEach(b => b.onclick = () => { goal = +b.dataset.v; upd(); });
    m.querySelectorAll('#efType button').forEach(b => b.onclick = () => { type = b.dataset.v; upd(); });
    $('#efDays').oninput = $('#efHours').oninput = () => { goal = Math.min(15, +$('#efDays').value || 0) * 24 + Math.min(23, +$('#efHours').value || 0); if (goal > 360) goal = 360; upd(); };
    $('#efStart').oninput = upd;
    upd();
    $('#efSave').onclick = () => {
      const st = start();
      if (st < Date.now() - 360 * 3600e3) return toast('The start can\'t be more than 15 days ago');
      if (st + goal * 3600e3 <= Date.now()) return toast('That finish time already passed. Make it longer or end your fast.');
      if (!$('#efLongOk').hidden && !$('#efLongChk').checked) return toast('Please accept the risk agreement first');
      if (goal > 72) S.longFastAgreed = S.longFastAgreed || Date.now();
      const longer = goal > f.goal;
      Object.assign(S.fast, { goal, type, start: st, reason: $('#efReason').value.trim(), lastHour: Math.floor((Date.now() - st) / 3600e3) });
      save(); closeModal(); renderAll();
      if (typeof syncTogether === 'function') syncTogether(true);
      toast(longer ? `Fast extended to ${lbl(goal)}. Beast mode 💪` : 'Fast updated ✨');
    };
  });
}

const _renderFastTV = renderFast;
renderFast = function () {
  _renderFastTV();
  fastViewUI();
  tidyFastControls();
  const f = S.fast, days = S.settings.timeView === 'days';
  $('#tvSeg').querySelectorAll('[data-tv]').forEach(b => b.classList.toggle('on', b.dataset.tv === (days ? 'days' : 'hours')));
  $('#tvSeg').hidden = !f;
  if (!f) { $('#fastTimes').innerHTML = ''; return; }
  const ms = Date.now() - f.start, end = f.start + f.goal * 3600e3, left = end - Date.now();
  $('#fastTime').textContent = days ? fmtDays(ms, true) : fmtHMS(ms);
  $('#fastTime').classList.toggle('days', days);
  const leftTxt = left <= 0 ? '🎉 goal reached' : days ? `${fmtDays(left)} left` : `${fmtHMS(left)} left`;
  $('#fastTimes').innerHTML = `
    <div class="ft-box"><span>🌙 Started</span><b>${whenText(f.start)}</b></div>
    <div class="ft-mid">${leftTxt}</div>
    <div class="ft-box"><span>🏁 Finish</span><b>${whenText(end)}</b></div>`;
};
renderFast();

document.head.insertAdjacentHTML('beforeend', `<style>
.tv-seg { display: flex; gap: 4px; margin: 8px auto 4px; padding: 4px; width: fit-content; border-radius: 999px; background: color-mix(in srgb, var(--accent) 12%, transparent); }
.tv-seg button { border: 0; background: transparent; color: var(--muted); font: inherit; font-size: .82rem; font-weight: 700; padding: 6px 14px; border-radius: 999px; cursor: pointer; }
.tv-seg button.on { background: var(--accent); color: var(--btn-text, #fff); }
.fast-times { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; margin: 8px 0 12px; }
.fast-times:empty { display: none; }
.ft-box { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 6px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 10%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent); }
.ft-box span { font-size: .75rem; color: var(--muted); }
.ft-box b { font-size: .9rem; text-align: center; }
.ft-mid { font-size: .78rem; font-weight: 700; color: var(--accent); text-align: center; font-variant-numeric: tabular-nums; max-width: 90px; }
#fastTime { cursor: pointer; }
.fast-times { cursor: pointer; }
@media (min-width: 900px) { #view-home.active, #view-body.active, #view-move.active { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
.fastcard, .fast-times, .ft-box { min-width: 0; }
.fc-wrap { display: grid; gap: 8px; }
.fc-main { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.fc-main .btn { width: 100%; margin: 0; }
.fc-talk { width: 100%; margin: 0; }
.btn.soft { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--text); border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent); box-shadow: none; }
.fc-extra { display: flex; justify-content: center; gap: 18px; }
.fc-extra .linkbtn { font-size: .85rem; color: var(--muted); }
.seg.wrap { flex-wrap: wrap; }
#fastTime.days { font-size: 1.6rem; }
</style>`);
