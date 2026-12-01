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

// ================= CHAT 3: extra pretty =================
// soft dreamy background, glossy bubbles, pop-in messages, double-tap ❤️ on Mochi's replies,
// "Mochi is typing…" with a bouncing Mochi, little hearts when you send, an evil red look for Evil Mochi.
let _chatSeen = 0;
const EMOJI_ONLY = /^(\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s){1,12}$/u;
const _renderChat3 = renderChat;
renderChat = function () {
  _renderChat3();
  const card = $('.chatcard'); if (card) card.classList.toggle('evil', S.persona === 'evil');
  const shown = S.chat.slice(-60), rows = $('#chatLog').querySelectorAll('.mrow');
  rows.forEach((row, i) => {
    const m = shown[i], b = row.querySelector('.msg'); if (!m || !b) return;
    if (EMOJI_ONLY.test(m.text.trim()) && !/\d/.test(m.text)) b.classList.add('emoji-big');
    if (m.heart) b.insertAdjacentHTML('beforeend', '<span class="m-heart">❤️</span>');
    if (m.who === 'bot') b.ondblclick = () => { m.heart = !m.heart; save(); renderChat(); if (m.heart) heartBurst(b); };
  });
  const isNew = S.chat.length > _chatSeen && _chatSeen > 0; _chatSeen = S.chat.length;
  if (isNew && rows.length) rows[rows.length - 1].classList.add('pop');
};
// double tap on phones
let _lastTap = 0;
document.addEventListener('touchend', e => {
  const b = e.target.closest('#chatLog .msg.bot'); if (!b) return;
  const now = Date.now(); if (now - _lastTap < 300) { if (b.ondblclick) b.ondblclick(); e.preventDefault(); } _lastTap = now;
}, { passive: false });
function heartBurst(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 7; i++) {
    const h = document.createElement('span'); h.className = 'h-fly'; h.textContent = ['💖', '💕', '✨', '💗'][i % 4];
    h.style.left = (r.left + r.width / 2) + 'px'; h.style.top = (r.top + r.height / 2) + 'px';
    h.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px'); h.style.setProperty('--dy', (-40 - Math.random() * 70) + 'px');
    document.body.appendChild(h); setTimeout(() => h.remove(), 900);
  }
}
// pretty typing bubble + bouncing Mochi while waiting
new MutationObserver(() => {
  const t = $('#typing'), face = $('#buddyFace'), st = $('#chatStatus');
  if (t && !t.dataset.pretty) { t.dataset.pretty = 1; t.innerHTML = '<span class="tdots"><i></i><i></i><i></i></span>'; }
  if (face) face.classList.toggle('is-typing', !!t);
  if (st) {
    if (t) { st.dataset.prev = '1'; st.textContent = (S.persona === 'evil' ? 'plotting a roast' : 'typing') + '…'; }
    else if (st.dataset.prev) { delete st.dataset.prev; st.textContent = mochiStatus(); }
  }
}).observe($('#chatLog'), { childList: true });
// little hearts when you send
$('#chatForm').addEventListener('submit', () => { const s = $('.c-send'); if (s) { s.classList.remove('boop'); void s.offsetWidth; s.classList.add('boop'); heartBurst(s); } });
renderChat();

(function () {
const HEARTS = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='%23ff8fb8' fill-opacity='0.10'%3E%3Cpath d='M20 24c-3-6-12-4-12 2 0 5 7 9 12 13 5-4 12-8 12-13 0-6-9-8-12-2z'/%3E%3Cpath d='M88 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3z'/%3E%3Ccircle cx='70' cy='18' r='3'/%3E%3Ccircle cx='24' cy='92' r='2.5'/%3E%3Cpath d='M100 104c-2-4-8-3-8 1 0 3 5 6 8 9 3-3 8-6 8-9 0-4-6-5-8-1z'/%3E%3C/g%3E%3C/svg%3E\")";
const FLAMES = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='%23ff3045' fill-opacity='0.10'%3E%3Cpath d='M24 40c-8-6-6-16 2-22-1 6 4 8 6 12 2-3 2-6 1-9 6 4 8 12 4 18-3 4-9 5-13 1z'/%3E%3Cpath d='M88 100c-8-6-6-16 2-22-1 6 4 8 6 12 2-3 2-6 1-9 6 4 8 12 4 18-3 4-9 5-13 1z'/%3E%3Ccircle cx='80' cy='22' r='3'/%3E%3Ccircle cx='20' cy='96' r='2.5'/%3E%3C/g%3E%3C/svg%3E\")";
const css = `
.chatcard { background: linear-gradient(170deg, color-mix(in srgb, var(--accent) 10%, var(--card)), var(--card) 45%, color-mix(in srgb, #b78bff 10%, var(--card)));
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent); box-shadow: 0 12px 40px color-mix(in srgb, var(--accent) 18%, transparent); }
.chatcard .chat { background-image: ${HEARTS}; background-size: 120px 120px; }
.chat-head { position: relative; background: color-mix(in srgb, var(--card) 70%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.chat-head::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: -1px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 60%, transparent), transparent); }
.chat-head .buddy { background: radial-gradient(circle at 35% 30%, #fff, color-mix(in srgb, var(--accent) 18%, #fff)); box-shadow: 0 0 0 2px var(--card), 0 0 0 4px color-mix(in srgb, var(--accent) 55%, #c38bff), 0 6px 16px color-mix(in srgb, var(--accent) 30%, transparent); animation: mochiFloat 3.5s ease-in-out infinite; }
.chat-head .buddy.is-typing { animation: mochiHop .6s ease-in-out infinite; }
@keyframes mochiFloat { 50% { transform: translateY(-3px) rotate(-3deg); } }
@keyframes mochiHop { 50% { transform: translateY(-6px) scale(1.04); } }
.c-online { animation: onlinePulse 2s ease-in-out infinite; }
@keyframes onlinePulse { 50% { box-shadow: 0 0 0 4px rgba(61, 220, 132, .25); } }
.chat-head .buddy-name { background: linear-gradient(90deg, var(--accent), #a06bff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.c-hbtn { background: color-mix(in srgb, var(--accent) 10%, var(--card)); transition: transform .2s; }
.c-hbtn:active { transform: scale(.9); }
.mrow .msg.bot { background: linear-gradient(160deg, color-mix(in srgb, var(--bubble-bot) 70%, #fff), var(--bubble-bot)); border: 1px solid color-mix(in srgb, var(--accent) 14%, transparent); box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 10%, transparent); }
.mrow .msg.me { position: relative; box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 30%, transparent); }
.mrow .msg.me::before { content: ''; position: absolute; inset: 1px 1px 50% 1px; border-radius: inherit; background: linear-gradient(180deg, rgba(255,255,255,.28), transparent); pointer-events: none; }
.mrow .msg.bot b { color: color-mix(in srgb, var(--accent) 75%, var(--text)); }
.msg-list li::marker { color: var(--accent); }
.mrow.last .mav { background: radial-gradient(circle at 35% 30%, #fff, color-mix(in srgb, var(--accent) 15%, #fff)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 35%, transparent); }
.mrow .msg.emoji-big { background: none; border: 0; box-shadow: none; font-size: 2.4rem; line-height: 1.1; padding: 2px 4px; }
.mrow .msg.emoji-big::before { display: none; }
.mrow.pop .msg { animation: msgPop .45s cubic-bezier(.2, 1.4, .4, 1) both; }
.mrow.pop.me .msg { transform-origin: bottom right; } .mrow.pop.bot .msg { transform-origin: bottom left; }
@keyframes msgPop { from { opacity: 0; transform: translateY(10px) scale(.8); } to { opacity: 1; transform: none; } }
.m-heart { position: absolute; right: -6px; bottom: -10px; font-size: .8rem; background: var(--card); border-radius: 99px; padding: 1px 4px; box-shadow: 0 2px 6px rgba(0,0,0,.12); animation: msgPop .4s cubic-bezier(.2, 1.6, .4, 1) both; }
.h-fly { position: fixed; z-index: 9999; pointer-events: none; font-size: 1rem; transform: translate(-50%, -50%); animation: hFly .9s ease-out forwards; }
@keyframes hFly { to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.3); opacity: 0; } }
.chat > .msg.typing { background: linear-gradient(160deg, color-mix(in srgb, var(--bubble-bot) 70%, #fff), var(--bubble-bot)); padding: 12px 16px; animation: msgPop .35s ease both; }
.tdots { display: flex; gap: 5px; }
.tdots i { width: 8px; height: 8px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), #a06bff); animation: typing 1.1s infinite; }
.tdots i:nth-child(2) { animation-delay: .15s; } .tdots i:nth-child(3) { animation-delay: .3s; }
.c-day span { background: color-mix(in srgb, var(--card) 80%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent); box-shadow: 0 2px 8px rgba(0,0,0,.05); }
.c-day span::before { content: '♡ '; color: var(--accent); }
.c-start button { background: linear-gradient(160deg, var(--card), color-mix(in srgb, var(--accent) 8%, var(--card))); box-shadow: 0 4px 12px color-mix(in srgb, var(--accent) 10%, transparent); transition: transform .2s; }
.c-start button:active { transform: scale(.96); }
.quick button { background: linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(90deg, var(--accent), #a06bff) border-box; border: 1.5px solid transparent; color: var(--text); box-shadow: 0 3px 10px color-mix(in srgb, var(--accent) 12%, transparent); transition: transform .2s; animation: msgPop .4s ease both; }
.quick button:nth-child(2) { animation-delay: .05s; } .quick button:nth-child(3) { animation-delay: .1s; } .quick button:nth-child(4) { animation-delay: .15s; }
.quick button:active { transform: scale(.95); }
.chat-input { margin: 0 10px 10px; padding: 6px; border-radius: 99px; background: color-mix(in srgb, var(--card) 85%, transparent); backdrop-filter: blur(8px); border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent); box-shadow: 0 6px 20px color-mix(in srgb, var(--accent) 14%, transparent); }
.chat-input input { border: 0; background: transparent; box-shadow: none; padding: 10px 12px; }
.chat-input input:focus { outline: none; }
.chat-input .iconbtn { border: 0; background: color-mix(in srgb, var(--accent) 10%, transparent); width: 38px; height: 38px; }
.c-send { width: 40px; height: 40px; }
.c-send.boop { animation: boop .35s ease; }
@keyframes boop { 40% { transform: scale(.82) rotate(-12deg); } 100% { transform: none; } }
.chatcard.evil { --accent: #e0283c; --bubble-bot: #2a1013; background: linear-gradient(170deg, #1b0b0d, #120708 60%, #22090c); border-color: #5a1a20; color: #f6dfe1; box-shadow: 0 12px 40px rgba(224, 40, 60, .25); }
.chatcard.evil .chat { background-image: ${FLAMES}; }
.chatcard.evil .chat-head { background: rgba(30, 8, 10, .7); }
.chatcard.evil .buddy-name { background: linear-gradient(90deg, #ff4d5e, #ff9a3c); -webkit-background-clip: text; background-clip: text; }
.chatcard.evil .mrow .msg.bot, .chatcard.evil .chat > .msg.typing { color: #f6dfe1; background: linear-gradient(160deg, #3a1418, #24090c); border-color: #5a1a20; }
.chatcard.evil .mrow .msg.me { background: linear-gradient(135deg, #e0283c, #8a0f1c); color: #fff; }
.chatcard.evil .mrow .msg.bot b { color: #ff8a95; }
.chatcard.evil .c-start button, .chatcard.evil .chat-input, .chatcard.evil .c-day span, .chatcard.evil .c-hbtn { background: #1e0a0c; color: #f6dfe1; border-color: #5a1a20; }
.chatcard.evil .quick button { background: linear-gradient(#1e0a0c, #1e0a0c) padding-box, linear-gradient(90deg, #ff4d5e, #ff9a3c) border-box; color: #f6dfe1; }
.chatcard.evil .chat-input input { color: #f6dfe1; }
.chatcard.evil .mtime, .chatcard.evil .c-status { color: #b88a8e; }
.chatcard.evil .mrow .msg.emoji-big, .mrow .msg.me.emoji-big { background: none; box-shadow: none; border: 0; }
.chatcard.evil .tdots i { background: linear-gradient(135deg, #ff4d5e, #ff9a3c); }
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

// ================= CHAT 4: centered header icons + live moving background =================
(function () {
  ['#switchMochi', '#mochiMem'].forEach(s => { const b = $(s); if (b) b.removeAttribute('style'); });
  const card = $('.chatcard'); if (!card || $('.c-live')) return;
  const live = document.createElement('div'); live.className = 'c-live'; live.setAttribute('aria-hidden', 'true');
  const floaters = Array.from({ length: 10 }, (_, i) => {
    const left = (i * 37 + 7) % 92 + 2, dur = 9 + (i * 7) % 8, delay = -((i * 3.1) % dur), size = .7 + ((i * 5) % 6) / 10;
    return `<span class="c-float" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;--s:${size}"></span>`;
  }).join('');
  live.innerHTML = `<i class="c-blob b1"></i><i class="c-blob b2"></i><i class="c-blob b3"></i>${floaters}`;
  card.prepend(live);
})();
(function () {
  const css = `
.c-hbtn { padding: 0 !important; line-height: 1; font-size: 1.1rem; text-align: center; display: grid; place-items: center; }
.c-hbtn img { width: 20px; height: 20px; display: block; margin: 0; }
.chatcard { position: relative; isolation: isolate; }
.chatcard > *:not(.c-live) { position: relative; z-index: 1; }
.c-live { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; border-radius: inherit; }
.c-blob { position: absolute; width: 60%; aspect-ratio: 1; border-radius: 50%; filter: blur(40px); opacity: .45; }
.c-blob.b1 { background: color-mix(in srgb, var(--accent) 60%, #fff); top: -10%; left: -15%; animation: blobA 18s ease-in-out infinite; }
.c-blob.b2 { background: #c9a6ff; bottom: 5%; right: -20%; animation: blobB 22s ease-in-out infinite; }
.c-blob.b3 { background: #9ed8ff; top: 40%; left: 20%; width: 45%; opacity: .3; animation: blobC 26s ease-in-out infinite; }
@keyframes blobA { 50% { transform: translate(35%, 45%) scale(1.15); } }
@keyframes blobB { 50% { transform: translate(-40%, -35%) scale(.9); } }
@keyframes blobC { 33% { transform: translate(30%, -30%) scale(1.2); } 66% { transform: translate(-25%, 20%) scale(.85); } }
.c-float { position: absolute; bottom: -24px; width: calc(14px * var(--s)); height: calc(14px * var(--s)); opacity: 0;
  animation: cFloat var(--dur) linear var(--delay) infinite;
  background: center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ff7eb0' d='M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z'/%3E%3C/svg%3E"); }
.c-float:nth-child(3n) { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23b48cff' d='M12 2l2.4 7.2H22l-6 4.4 2.3 7.4L12 16.6 5.7 21l2.3-7.4-6-4.4h7.6z'/%3E%3C/svg%3E"); }
.c-float:nth-child(4n) { background-image: none; border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--accent) 50%, #fff); }
@keyframes cFloat { 0% { transform: translate(0, 0) rotate(0); opacity: 0; } 10% { opacity: .55; } 50% { transform: translate(18px, -45vh) rotate(20deg); } 90% { opacity: .35; } 100% { transform: translate(-10px, -95vh) rotate(-15deg); opacity: 0; } }
.chatcard .chat { background-color: transparent; animation: patternDrift 30s linear infinite; }
@keyframes patternDrift { to { background-position: 120px -120px; } }
.chatcard { background: color-mix(in srgb, var(--card) 88%, transparent) !important; }
.chatcard.evil { background: #140709 !important; }
.chatcard.evil .c-blob.b1 { background: #e0283c; opacity: .35; }
.chatcard.evil .c-blob.b2 { background: #ff7a1a; opacity: .25; }
.chatcard.evil .c-blob.b3 { background: #7a0f1c; opacity: .4; }
.chatcard.evil .c-float { background-image: none !important; border: 0; border-radius: 50%; background: radial-gradient(circle, #ffb347, #ff4d2e 55%, transparent 70%) !important; filter: blur(.3px); }
@media (prefers-reduced-motion: reduce) { .c-blob, .c-float, .chatcard .chat { animation: none !important; } .c-float { display: none; } }
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
