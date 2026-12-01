// ================= MOCHI CHAT 2: prettier chat + smarter Mochi =================
// Messenger look (avatar, grouped bubbles, times, day labels), starter ideas, smart reply chips,
// a memory Mochi keeps about you (you can see and delete it), and much more context for the AI.

const timeOf = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayLabel = t => { const d = new Date(t), n = new Date(); const k = x => x.toDateString(); if (k(d) === k(n)) return 'Today'; if (k(d) === k(new Date(n - 864e5))) return 'Yesterday'; return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }); };
const mochiFace = () => (BUDDY[S.persona] || BUDDY.sweet).face;

function mochiStatus() {
  if (S.fast) return `🔥 ${fmtDur(fastHours())} into your ${S.fast.goal < 48 ? S.fast.goal + 'h' : Math.round(S.fast.goal / 24) + '-day'} fast`;
  return S.persona === 'evil' ? 'waiting to roast you' : 'here for you, always';
}
function defaultChips() {
  if (S.fast) return ['How am I doing?', "I'm hungry", 'What can I drink?', 'Make my fast longer', S.persona === 'evil' ? 'Roast me 😈' : 'Motivate me'];
  return ['Plan my next fast', 'What should I eat today?', 'Quick workout idea', S.persona === 'evil' ? 'Roast me 😈' : 'Motivate me'];
}
const STARTERS = [['🍽️', 'Break my fast safely', 'How should I break my fast safely?'], ['💧', 'What can I drink?', 'What can I drink while fasting?'],
  ['🔥', 'Am I burning fat?', "What's happening in my body right now?"], ['💪', 'Workout for today', 'What workout should I do today?']];

renderChat = function () {
  if (!S.chat.length) S.chat.push({ who: 'bot', text: mochiHello(), at: Date.now() });
  S.chat.forEach(m => { m.at = m.at || Date.now(); });
  if (window._pendingChips) { const last = S.chat[S.chat.length - 1]; if (last.who === 'bot' && last.ai && !last.quick) last.quick = window._pendingChips; window._pendingChips = null; }
  const shown = S.chat.slice(-60);
  let html = '', lastDay = '';
  shown.forEach((m, i) => {
    const dl = dayLabel(m.at); if (dl !== lastDay) { html += `<div class="c-day"><span>${dl}</span></div>`; lastDay = dl; }
    const prev = shown[i - 1], next = shown[i + 1];
    const first = !prev || prev.who !== m.who || dayLabel(prev.at) !== dl, last = !next || next.who !== m.who || m.at - (next.at || 0) < -300e3;
    const body = `${m.who === 'bot' ? fmtMsg(m.text) : esc(m.text)}${m.call ? `<a class="callbtn" href="tel:${esc(S.settings.emergency)}">📞 Call emergency ${esc(S.settings.emergency)}</a>` : ''}`;
    html += `<div class="mrow ${m.who} ${first ? 'first' : ''} ${last ? 'last' : ''}">
      ${m.who === 'bot' ? `<div class="mav">${last ? mochiFace() : ''}</div>` : ''}
      <div class="msg ${m.who} ${m.alert ? 'alert' : ''}">${body}${m.ai ? `<button class="msg-flag" data-flag="${i}" title="Report this reply">⚑</button>` : ''}</div></div>
      ${last ? `<div class="mtime ${m.who}">${timeOf(m.at)}${m.who === 'me' ? ' ✓✓' : ''}</div>` : ''}`;
  });
  if (shown.length <= 2 && shown.every(m => m.who === 'bot')) html += `<div class="c-start"><p>Ask me anything ✨</p><div>${STARTERS.map(([e, t, q]) => `<button data-ask="${esc(q)}"><span>${e}</span>${t}</button>`).join('')}</div></div>`;
  $('#chatLog').innerHTML = html;
  $('#chatLog').querySelectorAll('[data-flag]').forEach(b => b.onclick = () => { const m = shown[+b.dataset.flag]; reportModal('ai', 'mochi', 'Mochi said: ' + m.text.slice(0, 120)); });
  $('#chatLog').querySelectorAll('[data-ask]').forEach(b => b.onclick = () => sendChat(b.dataset.ask));
  const lastBot = [...S.chat].reverse().find(m => m.who === 'bot');
  const q = (lastBot?.quick && lastBot.quick.length ? lastBot.quick : defaultChips()).slice(0, 5);
  $('#quickReplies').innerHTML = q.map(x => `<button>${esc(x)}</button>`).join('');
  $('#quickReplies').querySelectorAll('button').forEach(b => b.onclick = () => sendChat(b.textContent));
  // header
  const st = $('#chatStatus'); if (st) st.textContent = mochiStatus();
  $('#chatLog').scrollTop = 1e9;
};

// ---------- memory: small facts Mochi keeps (allergies, goals, schedule, likes) ----------
const memList = () => (S.mochiMemory = S.mochiMemory || []);
function memoryModal() {
  const draw = () => {
    const list = memList();
    $('#memList').innerHTML = list.length ? list.map((f, i) => `<li><span>${esc(f.t)}</span><button class="linkbtn" data-del="${i}">✕</button></li>`).join('')
      : '<li class="muted small">Nothing yet. Tell Mochi things like your allergies, your goal date or your work hours and Mochi will remember.</li>';
    $('#memList').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { memList().splice(+b.dataset.del, 1); save(); draw(); });
  };
  openModal(`<h2>🧠 What Mochi remembers</h2><p class="muted small">Mochi uses these to give you personal answers. They stay on your phone and are only sent with your chat messages.</p>
    <ul class="mem-list" id="memList"></ul>
    <div class="row gap"><input id="memAdd" placeholder="Add something, e.g. I'm allergic to nuts"><button class="btn" id="memAddBtn">Add</button></div>
    <div class="row gap" style="margin-top:12px;justify-content:space-between"><button class="linkbtn" id="memClear">Forget everything</button><button class="linkbtn" id="chatClear">Clear chat</button></div>
    <button class="btn big" onclick="closeModal()" style="margin-top:12px">Done</button>`, () => {
    draw();
    $('#memAddBtn').onclick = () => { const t = $('#memAdd').value.trim(); if (!t) return; memList().push({ t: t.slice(0, 140), at: Date.now() }); S.mochiMemory = memList().slice(-25); $('#memAdd').value = ''; save(); draw(); };
    $('#memClear').onclick = () => { if (confirm('Forget everything Mochi remembers?')) { S.mochiMemory = []; save(); draw(); } };
    $('#chatClear').onclick = () => { if (confirm('Clear the whole chat?')) { S.chat = []; save(); closeModal(); renderChat(); } };
  });
}

// ---------- more context so Mochi really knows you ----------
const _aiContextM = aiContext;
aiContext = function () {
  const c = _aiContextM();
  const tod = new Date().getHours();
  c.timeOfDay = tod < 5 ? 'night' : tod < 12 ? 'morning' : tod < 17 ? 'afternoon' : tod < 22 ? 'evening' : 'night';
  c.persona = S.persona;
  c.recentFasts = (S.history || []).slice(0, 6).map(f => ({ hours: Math.round(f.hours), goal: f.goal, done: f.hours >= f.goal, type: f.type, date: new Date(f.start).toISOString().slice(0, 10) }));
  c.fastsCompleted = (S.history || []).filter(f => f.hours >= f.goal).length;
  c.longestFastHours = Math.round(Math.max(0, ...(S.history || []).map(f => f.hours)));
  c.weighIns = (S.weights || []).slice(-6).map(w => ({ kg: w.kg, date: w.date || (w.at ? new Date(w.at).toISOString().slice(0, 10) : undefined) }));
  if (S.fast) c.fasting.finishesAt = new Date(S.fast.start + S.fast.goal * 3600e3).toLocaleString();
  const d = day();
  c.foodToday = (d.food || []).slice(-8).map(f => f.name || f.n).filter(Boolean);
  c.workoutsLoggedToday = (d.workouts || []).map(w => `${w.name} ${w.min} min`);
  c.profile = { sex: S.profile?.sex, age: S.profile?.age, heightCm: S.profile?.height };
  c.memory = memList().map(m => m.t);
  return c;
};

// ---------- AI reply: reads [[chips: ...]] and [[remember: ...]] the AI adds at the end ----------
aiReply = async function (careful) {
  if (Date.now() < aiDown || !navigator.onLine || typeof commInit !== 'function') return null;
  try {
    if (!(await commInit())) return null;
    const body = { persona: careful ? 'sweet' : S.persona, careful: !!careful, messages: S.chat.slice(-24).map(m => ({ who: m.who, text: m.text })), context: aiContext() };
    for (let tryN = 0; tryN < 2; tryN++) {
      const call = sb.functions.invoke('mochi', { body });
      const r = await Promise.race([call, new Promise(res => setTimeout(() => res({ error: 'timeout' }), 25000))]);
      if (r.error || !r.data?.text) continue;
      let text = r.data.text, chips = null;
      text = text.replace(/\[\[\s*chips\s*:([^\]]*)\]\]/gi, (_, x) => { chips = x.split('|').map(s => s.trim()).filter(Boolean).slice(0, 4); return ''; });
      text = text.replace(/\[\[\s*remember\s*:([^\]]*)\]\]/gi, (_, x) => {
        const t = x.trim().slice(0, 140);
        if (t && !memList().some(m => m.t.toLowerCase() === t.toLowerCase())) { memList().push({ t, at: Date.now() }); S.mochiMemory = memList().slice(-25); setTimeout(() => toast('🧠 Mochi will remember that'), 600); }
        return '';
      });
      window._pendingChips = chips;
      return text.replace(/\s*[—–]\s*/g, ', ').trim();
    }
    aiDown = Date.now() + 15000; return null;
  } catch (e) { aiDown = Date.now() + 15000; return null; }
};

// ---------- header: status line + memory button ----------
(function chatHeader() {
  const head = $('.chat-head'); if (!head || $('#chatStatus')) return;
  const sub = head.querySelector('.muted.small'); if (sub) { sub.id = 'chatStatus'; sub.classList.add('c-status'); }
  $('#switchMochi').innerHTML = '🔁'; $('#switchMochi').title = 'Switch Mochi'; $('#switchMochi').className = 'c-hbtn';
  $('#switchMochi').insertAdjacentHTML('beforebegin', '<button class="c-hbtn" id="mochiMem" title="What Mochi remembers">🧠</button>');
  $('#mochiMem').onclick = memoryModal;
  $('#buddyFace').insertAdjacentHTML('beforeend', '<i class="c-online"></i>');
  $('#chatInput').placeholder = 'Message Mochi…';
  $('#chatForm button[type=submit]').innerHTML = '➤'; $('#chatForm button[type=submit]').className = 'c-send'; $('#chatForm button[type=submit]').title = 'Send';
})();
renderChat();
setInterval(() => { const st = $('#chatStatus'); if (st && curView === 'chat') st.textContent = mochiStatus(); }, 60e3);

document.head.insertAdjacentHTML('beforeend', `<style>
.chatcard { padding: 0; overflow: hidden; gap: 0; }
.chat-head { padding: 12px 14px; border-bottom: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 8%, var(--card)); gap: 10px; }
.chat-head .buddy { width: 46px; height: 46px; font-size: 1.8rem; position: relative; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent); }
.c-online { position: absolute; right: 1px; bottom: 1px; width: 12px; height: 12px; border-radius: 50%; background: #3ddc84; border: 2px solid var(--card); }
.chat-head .buddy-name { font-size: 1.05rem; line-height: 1.1; white-space: nowrap; }
.c-status { color: var(--muted); font-size: .78rem; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chat-head > div[style] { min-width: 0; }
.c-hbtn { width: 38px; height: 38px; flex: 0 0 auto; border-radius: 50%; border: 1px solid var(--border); background: var(--card); font-size: 1.05rem; cursor: pointer; display: grid; place-items: center; }
.chat { padding: 10px 12px 6px; gap: 2px; background:
  radial-gradient(circle at 15% 20%, color-mix(in srgb, var(--accent) 7%, transparent) 0 40px, transparent 41px),
  radial-gradient(circle at 85% 70%, color-mix(in srgb, var(--accent) 6%, transparent) 0 60px, transparent 61px); }
.c-day { text-align: center; margin: 10px 0 6px; }
.c-day span { font-size: .72rem; font-weight: 700; color: var(--muted); background: color-mix(in srgb, var(--accent) 10%, var(--card)); padding: 3px 10px; border-radius: 99px; }
.mrow { display: flex; align-items: flex-end; gap: 6px; }
.mrow.me { justify-content: flex-end; }
.mrow.first { margin-top: 6px; }
.mav { width: 28px; height: 28px; flex: 0 0 28px; display: grid; place-items: center; font-size: 1.1rem; border-radius: 50%; }
.mrow.last .mav { background: var(--bg); box-shadow: 0 2px 6px rgba(0,0,0,.08); }
.mav img { width: 22px; height: 22px; }
.mrow .msg { max-width: 80%; padding: 9px 13px; border-radius: 18px; line-height: 1.45; box-shadow: 0 1px 2px rgba(0,0,0,.06); white-space: normal; overflow-wrap: anywhere; }
.mrow .msg.bot { border-radius: 6px 18px 18px 6px; }
.mrow.first .msg.bot { border-top-left-radius: 18px; }
.mrow.last .msg.bot { border-bottom-left-radius: 4px; }
.mrow .msg.me { background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, #a06bff)); color: var(--btn-text, #fff); border-radius: 18px 6px 6px 18px; }
.mrow.first .msg.me { border-top-right-radius: 18px; }
.mrow.last .msg.me { border-bottom-right-radius: 4px; }
.mrow .msg.alert { background: var(--danger); color: #fff; }
.msg a.callbtn { display: block; text-align: center; margin-top: 8px; }
.mtime { font-size: .68rem; color: var(--muted); margin: 2px 0 4px 36px; }
.mtime.me { text-align: right; margin: 2px 4px 4px 0; }
.msg-flag { right: -4px; bottom: -6px; font-size: .62rem; opacity: 0; transition: opacity .2s; }
.mrow:hover .msg-flag, .msg-flag:focus { opacity: .6; }
.chat > .msg.typing { margin: 6px 0 0 34px; border-radius: 18px 18px 18px 4px; }
.c-start { margin: 14px 0 4px 34px; }
.c-start p { margin: 0 0 8px; font-weight: 800; color: var(--muted); font-size: .85rem; }
.c-start > div { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.c-start button { text-align: left; border: 1px solid var(--border); background: var(--card); color: var(--text); border-radius: 16px; padding: 10px; font: inherit; font-size: .82rem; font-weight: 700; cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
.c-start button span { font-size: 1.3rem; }
.quick { padding: 6px 12px; scrollbar-width: none; }
.quick::-webkit-scrollbar { display: none; }
.quick button { background: color-mix(in srgb, var(--accent) 10%, var(--card)); border-color: color-mix(in srgb, var(--accent) 30%, transparent); font-weight: 700; cursor: pointer; }
.chat-input { padding: 8px 10px 12px; gap: 6px; align-items: center; }
.chat-input input { flex: 1; border-radius: 99px; padding: 11px 16px; min-width: 0; }
.chat-input .iconbtn { width: 42px; height: 42px; border-radius: 50%; flex: 0 0 auto; }
.c-send { width: 44px; height: 44px; flex: 0 0 auto; border-radius: 50%; border: 0; cursor: pointer; font-size: 1.1rem; color: var(--btn-text, #fff); background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, #a06bff)); box-shadow: 0 4px 12px color-mix(in srgb, var(--accent) 40%, transparent); }
.mem-list { list-style: none; padding: 0; margin: 10px 0; display: grid; gap: 6px; }
.mem-list li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 8%, transparent); }
</style>`);
