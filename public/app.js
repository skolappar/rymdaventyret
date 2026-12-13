// app.js – Rymdäventyret: plays a story (story.js, or one the child wrote) and lets the child write their own.
// Everything the child writes stays in localStorage (KEY). Only the built-in story's dice rolls go to the AI
// narrator (Shipholm's /ai/<app>, the instruction is the owner's), never a word the child has typed.
(() => {
  'use strict';
  const APP = 'rymdaventyret';
  const AI_URL = 'https://api.shipholm.com/ai/' + APP;
  const SPEAK_URL = 'https://api.shipholm.com/speak';   // reads text only known at run time; nothing is kept
  const KEY = 'rymdaventyret:v1';
  const LIMITS = { scenes: 40, choices: 4, title: 40, text: 600, choice: 60, name: 40 };
  const $ = (id) => document.getElementById(id);
  const ev = (name, value) => { try { window.skolappar?.event(name, value); } catch { /* the snippet is optional */ } };

  // ---------- what is kept on the device ----------
  const store = (() => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { s = {}; }
    return Object.assign({ endings: [], ai: true, sound: true, read: false, stories: [] }, s);
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* full or private mode */ } };

  // ---------- small helpers ----------
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, '');
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) n.append(kid);
    return n;
  }
  const clip = (t, n) => String(t ?? '').slice(0, n);
  const endingsOf = (story) => Object.keys(story.scenes).filter((id) => story.scenes[id].end);

  // ---------- sound: made in the browser, no files ----------
  let ctx = null;
  function tone(freq, at, len, type = 'sine', vol = 0.12) {
    if (!store.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
    } catch { /* no audio here */ }
  }
  const sounds = {
    tick: () => tone(700 + Math.random() * 400, 0, 0.04, 'square', 0.04),
    win: () => { tone(523, 0, 0.15); tone(784, 0.12, 0.3); },
    miss: () => { tone(392, 0, 0.18, 'triangle'); tone(330, 0.15, 0.3, 'triangle'); },
    end: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35)),
    step: () => { tone(440, 0, 0.06, 'triangle', 0.06); tone(660, 0.05, 0.08, 'triangle', 0.05); },
  };

  // load every scene picture once, so no scene is blank the first time it shows
  try { Object.keys(window.BILDER || {}).forEach((p) => { new Image().src = 'bilder/' + p + '.svg'; }); } catch { /* fine without */ }

  // ---------- reading aloud ----------
  // The built-in story's lines are MP3 files made once (ljud/lines.js: text -> files). Anything else – the
  // child's own story, the AI narrator's words – is read by Shipholm's /speak when asked, and not kept.
  const voice = (() => {
    let audio = null, run = 0, btn = null;
    const mark = (b) => { if (btn) btn.classList.remove('on'); btn = b || null; if (btn) btn.classList.add('on'); };
    function stop() { run++; if (audio) { audio.pause(); audio.src = ''; audio = null; } mark(null); }
    async function playSrc(src, my) {
      if (my !== run) return false;
      audio = new Audio(src);
      await new Promise((done) => { audio.onended = audio.onerror = done; audio.play().catch(done); });
      return my === run;
    }
    async function say(text, b) {
      stop();
      text = String(text || '').trim();
      if (!store.sound || !text) return;
      const my = run; mark(b);
      const files = (window.RYMD_LJUD || {})[text];
      try {
        if (files) { for (const f of files) if (!(await playSrc('ljud/' + f + '.mp3', my))) return; }
        else {
          const res = await fetch(SPEAK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clip(text, 3000), voice: 'omni' }), signal: AbortSignal.timeout(30000) });
          if (!res.ok || my !== run) return;
          const url = URL.createObjectURL(await res.blob());
          await playSrc(url, my); URL.revokeObjectURL(url);
        }
      } catch { /* offline or the voice is away: the text is on the screen */ }
      if (my === run) mark(null);
    }
    return { say, stop, playing: (b) => btn === b };
  })();
  const sceneWords = (s) => `${s.title || ''}. ${s.text || ''}`;

  // ---------- screens ----------
  const screens = ['home', 'play-screen', 'mine', 'story', 'scene-ed'];
  let backTo = null;
  function show(id, back = null) {
    if (id !== 'play-screen') voice.stop();
    for (const s of screens) $(s).hidden = s !== id;
    backTo = back;
    $('back').hidden = !back;
    $('items').hidden = id !== 'play-screen' || game?.own;
    window.scrollTo(0, 0);
    if (id === 'home') renderHome();
  }
  $('back').addEventListener('click', () => backTo && backTo());

  function renderScore() {
    const total = endingsOf(RYMD).length, n = store.endings.filter((e) => RYMD.scenes[e]).length;
    $('score').textContent = '⭐ ' + n + '/' + total;
  }
  function renderHome() {
    const total = endingsOf(RYMD).length, n = store.endings.filter((e) => RYMD.scenes[e]).length;
    $('found').textContent = n ? `Du har hittat ${n} av ${total} slut.` : `Det finns ${total} slut att hitta.`;
    $('ai').textContent = '🤖 AI-berättaren: ' + (store.ai ? 'på' : 'av');
    $('ai').setAttribute('aria-pressed', String(store.ai));
    $('read').textContent = '🗣️ Läs upp själv: ' + (store.read ? 'på' : 'av');
    $('read').setAttribute('aria-pressed', String(store.read));
    renderScore();
  }
  $('sound').addEventListener('click', () => {
    store.sound = !store.sound; save();
    $('sound').textContent = store.sound ? '🔊' : '🔈';
    $('sound').setAttribute('aria-pressed', String(store.sound));
    $('sound').setAttribute('aria-label', store.sound ? 'Ljud på' : 'Ljud av');
    if (!store.sound) { voice.stop(); ev('sound_off'); }
  });
  $('ai').addEventListener('click', () => { store.ai = !store.ai; save(); renderHome(); });
  $('read').addEventListener('click', () => { store.read = !store.read; save(); renderHome(); });
  $('say').addEventListener('click', () => {
    const s = game && game.story.scenes[game.at];
    if (voice.playing($('say'))) return voice.stop();
    if (s) voice.say(sceneWords(s), $('say'));
  });

  // ---------- playing ----------
  let game = null;
  function play(story, own) {
    game = { story, own, items: new Set(), roll: null };
    ev('round_start');
    show('play-screen', own ? () => openStory(own) : () => show('home'));
    go(story.start);
  }
  $('play').addEventListener('click', () => play(RYMD, null));

  function renderItems() {
    const box = $('items'); box.replaceChildren();
    for (const id of game.items) {
      const it = RYMD.items[id];
      if (it) box.append(el('span', { class: 'item', title: it.name, 'aria-label': it.name, text: it.emoji }));
    }
  }

  function go(id) {
    const { story } = game, s = story.scenes[id];
    game.at = id; game.roll = null;
    voice.stop();
    $('roll').hidden = true; $('ending').hidden = true; $('s-got').hidden = true;
    const pic = $('pic'); pic.replaceChildren();
    if (s && s.pic && BILDER[s.pic]) pic.append(el('img', { src: 'bilder/' + s.pic + '.svg', alt: BILDER[s.pic], width: 400, height: 300 }));
    pic.hidden = !pic.firstChild;
    if (!s) {
      $('s-title').textContent = 'Här tar det stopp';
      $('s-text').textContent = 'Valet leder till en scen som inte finns. Gå tillbaka och välj vart valet ska leda.';
      $('choices').replaceChildren();
      return;
    }
    $('s-title').textContent = s.title || 'Utan rubrik';
    $('s-text').textContent = s.text || '';
    if (store.read) voice.say(sceneWords(s), $('say'));
    // items the scene hands over
    const got = (s.gives || []).filter((g) => !game.items.has(g) && RYMD.items[g]);
    for (const g of got) game.items.add(g);
    if (got.length) {
      $('s-got').textContent = 'Du fick: ' + got.map((g) => RYMD.items[g].emoji + ' ' + RYMD.items[g].name).join(', ');
      $('s-got').hidden = false;
    }
    if (!game.own) renderItems();
    if (s.end) return ending(id, s);
    const box = $('choices'); box.replaceChildren(); box.hidden = false;
    const choices = s.choices || [];
    if (!choices.length) {
      box.append(el('p', { class: 'fine', text: 'Här tar äventyret stopp – scenen har inga val än.' }));
      return;
    }
    for (const c of choices) {
      const missing = c.needs && !game.items.has(c.needs) ? RYMD.items[c.needs] : null;
      const b = el('button', { type: 'button', disabled: !!missing, onclick: () => choose(c) },
        el('span', { text: c.text || '…' }),
        c.dice ? el('small', { class: 'dice-tag', text: '🎲 ' + c.dice + ' eller mer' }) : null,
        missing ? el('small', { class: 'needs', text: 'Behöver ' + missing.emoji + ' ' + missing.name.toLowerCase() }) : null);
      box.append(b);
    }
  }

  function choose(c) {
    sounds.step();
    if (!c.dice) return go(c.to);
    game.roll = c;
    $('choices').hidden = true;
    const chance = 21 - c.dice;
    $('need').textContent = `Du behöver ${c.dice} eller mer på tärningen. Chansen är ${chance} av 20 (${Math.round(chance * 5)} %).`;
    $('die').textContent = '🎲'; $('die').className = 'die';
    $('outcome').textContent = ''; $('told').hidden = true;
    $('roll-go').hidden = false; $('roll-on').hidden = true; $('roll-back').hidden = false;
    $('roll').hidden = false;
    $('roll-go').focus();
  }
  $('roll-back').addEventListener('click', () => { $('roll').hidden = true; $('choices').hidden = false; game.roll = null; });

  $('roll-go').addEventListener('click', () => {
    const c = game.roll; if (!c) return;
    $('roll-go').hidden = true; $('roll-back').hidden = true;
    const r = 1 + Math.floor(Math.random() * 20), ok = r >= c.dice;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = still ? 0 : 12;
    const spin = () => {
      if (n-- > 0) { $('die').textContent = String(1 + Math.floor(Math.random() * 20)); sounds.tick(); return setTimeout(spin, 70); }
      $('die').textContent = String(r);
      $('die').className = 'die ' + (ok ? 'ok' : 'no');
      $('outcome').textContent = ok ? `✔ Du slog ${r} – det lyckades!` : `✘ Du slog ${r} – det räckte inte den här gången.`;
      $('outcome').className = 'outcome ' + (ok ? 'ok' : 'no');
      (ok ? sounds.win : sounds.miss)();
      if (!ok) ev('hint');
      tell(c, r, ok);
      game.next = ok ? c.to : (c.fail || game.at);
      $('roll-on').hidden = false; $('roll-on').focus();
    };
    spin();
  });
  $('roll-on').addEventListener('click', () => { sounds.step(); go(game.next); });

  // The narrator: the AI retells the outcome in the built-in story; its own line when the AI is off or away.
  async function tell(c, r, ok) {
    const line = ok ? c.ok : c.no, told = $('told');
    if (game.own || !line) { told.hidden = true; return; }
    told.hidden = false;
    if (!store.ai) { showTold(line); return; }
    told.textContent = '🤖 Berättaren tänker …';
    const s = game.story.scenes[game.at], roll = c;
    const input = `Scen: ${s.title}. ${s.text}\nValet: ${c.text}.\nTärningen visade ${r}, och det behövdes ${c.dice} eller mer: det ${ok ? 'lyckades' : 'misslyckades'}.\nDet här händer: ${line}`;
    let text = null;
    try {
      const res = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input }), signal: AbortSignal.timeout(20000) });
      if (res.ok) text = (await res.json()).text;
    } catch { /* offline, or the AI is away */ }
    if (game.roll !== roll) return;                 // the child has moved on
    if (text && text.trim()) showTold(clip(text.trim(), 400), true);
    else showTold(line);
  }
  // The narrator's line, with its own read-aloud button (read at once when "Läs upp själv" is on).
  function showTold(text, ai = false) {
    const told = $('told');
    const b = el('button', { class: 'icon say-small', type: 'button', 'aria-label': 'Läs upp', text: '🗣️',
      onclick: () => (voice.playing(b) ? voice.stop() : voice.say(text, b)) });
    told.replaceChildren(...(ai ? [el('span', { class: 'ai-tag', text: '🤖 AI-berättaren' }), ' '] : []), text, b);
    if (store.read) voice.say(text, b);
  }

  function ending(id, s) {
    $('choices').replaceChildren();
    const box = $('ending'); box.hidden = false;
    sounds.end();
    if (game.own) {
      $('result').textContent = 'Slut! Så kan ditt äventyr sluta.';
      $('stars').replaceChildren();
      ev('round_done', 100);
      return;
    }
    if (!store.endings.includes(id)) { store.endings.push(id); save(); }
    const all = endingsOf(RYMD), n = all.filter((e) => store.endings.includes(e)).length;
    $('result').textContent = `Slutet ”${s.title}”. Du har hittat ${n} av ${all.length} slut.` + (n < all.length ? ' Vilka val leder till de andra?' : ' Alla! Nu kan du skriva ditt eget äventyr.');
    $('stars').replaceChildren(...all.map((e) => el('span', { class: store.endings.includes(e) ? 'on' : 'off', text: store.endings.includes(e) ? '⭐' : '☆' })));
    renderScore();
    ev('level', n);
    ev('round_done', Math.round((n / all.length) * 100));
  }
  $('again').addEventListener('click', () => play(game.story, game.own));
  $('to-start').addEventListener('click', () => (game.own ? openStory(game.own) : show('home')));

  // ---------- the child's own adventures ----------
  const story = (id) => store.stories.find((s) => s.id === id);
  let sceneN = 0;
  const newSceneId = (st) => { let id; do id = 's' + (++sceneN); while (st.scenes[id]); return id; };
  const blankScene = (title) => ({ title, text: '', pic: '', end: false, choices: [] });

  function renderMine() {
    const list = $('my-list'); list.replaceChildren();
    if (!store.stories.length) list.append(el('p', { class: 'fine', text: 'Du har inga egna äventyr än.' }));
    for (const st of store.stories) {
      const n = Object.keys(st.scenes).length, e = endingsOf(st).length;
      list.append(el('div', { class: 'card' },
        el('b', { text: st.name || 'Utan namn' }),
        el('small', { text: `${n} ${n === 1 ? 'scen' : 'scener'}, ${e} slut` }),
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'secondary', text: 'Ändra', onclick: () => openStory(st.id) }),
          el('button', { type: 'button', class: 'primary', text: '▶ Spela', onclick: () => play(st, st.id) }))));
    }
  }
  function openMine() { renderMine(); show('mine', () => show('home')); }
  $('write').addEventListener('click', openMine);

  $('new-story').addEventListener('click', () => {
    const st = { id: 'a' + Date.now().toString(36), name: 'Mitt äventyr', start: 's1', scenes: { s1: blankScene('Början') } };
    store.stories.unshift(st); save(); openStory(st.id);
  });
  $('copy-story').addEventListener('click', () => {
    const scenes = {};
    for (const [id, s] of Object.entries(RYMD.scenes)) {
      scenes[id] = { title: s.title, text: s.text, pic: s.pic || '', end: !!s.end,
        choices: (s.choices || []).map((c) => ({ text: c.text, to: c.to, dice: c.dice || 0, fail: c.fail || '' })) };
    }
    const st = { id: 'a' + Date.now().toString(36), name: 'Mitt rymdäventyr', start: RYMD.start, scenes };
    store.stories.unshift(st); save(); openStory(st.id);
  });

  // The check: is every scene reachable, does every choice lead somewhere, are there endings?
  function check(st) {
    const ids = Object.keys(st.scenes), seen = new Set(), todo = [st.start], issues = [];
    while (todo.length) {
      const id = todo.pop();
      if (!st.scenes[id] || seen.has(id)) continue;
      seen.add(id);
      for (const c of st.scenes[id].choices || []) { todo.push(c.to); if (c.dice && c.fail) todo.push(c.fail); }
    }
    const name = (id) => '”' + (st.scenes[id]?.title || 'Utan rubrik') + '”';
    for (const id of ids) {
      const s = st.scenes[id];
      if (!seen.has(id)) issues.push({ id, text: `Inget val leder till ${name(id)}.` });
      if (!s.end && !(s.choices || []).length) issues.push({ id, text: `${name(id)} har inga val. Ge den ett val – eller gör den till ett slut.` });
      for (const c of s.choices || []) if (!c.to || !st.scenes[c.to]) issues.push({ id, text: `Ett val i ${name(id)} leder ingenstans.` });
      if (!(s.text || '').trim()) issues.push({ id, text: `${name(id)} har ingen text än.` });
    }
    const ends = ids.filter((id) => st.scenes[id].end && seen.has(id));
    if (!ends.length) issues.push({ id: null, text: 'Äventyret har inget slut som går att nå än.' });
    return { issues, ends: ends.length, scenes: ids.length };
  }

  let open = null;      // the story being edited
  function openStory(id) {
    open = story(id); if (!open) return openMine();
    $('st-name').value = open.name;
    renderStory();
    show('story', openMine);
  }
  $('st-name').addEventListener('input', () => { open.name = clip($('st-name').value, LIMITS.name); save(); });

  function renderStory() {
    const st = open, res = check(st), box = $('check');
    box.replaceChildren(
      el('p', { class: 'shape', text: `Inledning: ”${st.scenes[st.start]?.title || '?'}” · ${res.scenes} ${res.scenes === 1 ? 'scen' : 'scener'} · ${res.ends} slut` }),
      res.issues.length
        ? el('ul', { class: 'issues' }, res.issues.slice(0, 6).map((i) => el('li', { text: '⚠️ ' + i.text })))
        : el('p', { class: 'ok', text: '✔ Alla scener går att nå, alla val leder någonstans och det finns slut.' }));
    const cards = $('cards'); cards.replaceChildren();
    const bad = new Set(res.issues.map((i) => i.id));
    for (const [id, s] of Object.entries(st.scenes)) {
      cards.append(el('button', { type: 'button', class: 'scard' + (bad.has(id) ? ' warn' : ''), onclick: () => openScene(id) },
        s.pic && BILDER[s.pic] ? el('img', { src: 'bilder/' + s.pic + '.svg', alt: '', width: 80, height: 60 }) : null,
        el('span', { class: 'badges' },
          id === st.start ? el('em', { class: 'b-start', text: 'Början' }) : null,
          s.end ? el('em', { class: 'b-end', text: 'Slut' }) : null,
          bad.has(id) ? el('em', { class: 'b-warn', text: '⚠️' }) : null),
        el('b', { text: s.title || 'Utan rubrik' }),
        el('small', { text: clip(s.text, 80) + ((s.text || '').length > 80 ? '…' : '') }),
        (s.choices || []).map((c) => el('small', { class: 'to', text: (c.dice ? '🎲 ' : '→ ') + (c.text || '…') + ' → ' + (st.scenes[c.to]?.title || '?') }))));
    }
    $('add-scene').disabled = Object.keys(st.scenes).length >= LIMITS.scenes;
  }
  $('add-scene').addEventListener('click', () => {
    const id = newSceneId(open); open.scenes[id] = blankScene('Ny scen'); save(); openScene(id);
  });
  $('play-own').addEventListener('click', () => play(open, open.id));
  $('save-file').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ format: 'rymdaventyret', version: 1, story: { name: open.name, start: open.start, scenes: open.scenes } }, null, 1)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: (open.name || 'aventyr').toLowerCase().replace(/[^a-z0-9åäö]+/g, '-').replace(/^-|-$/g, '') + '.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  // removing needs two taps – no dialog
  function twoTaps(btn, label, act) {
    let armed = false, timer = null;
    btn.addEventListener('click', () => {
      if (!armed) { armed = true; btn.textContent = 'Säker? Tryck igen'; timer = setTimeout(() => { armed = false; btn.textContent = label; }, 3000); return; }
      clearTimeout(timer); armed = false; btn.textContent = label; act();
    });
  }
  twoTaps($('del-story'), 'Ta bort äventyret', () => { store.stories = store.stories.filter((s) => s !== open); save(); openMine(); });

  // opening a file a friend saved
  $('open-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f || f.size > 200000) return;
    try {
      const d = JSON.parse(await f.text()), src = d.story || d;
      const st = clean(src);
      store.stories.unshift(st); save(); openStory(st.id);
    } catch { alertLine('Filen gick inte att öppna. Är det en fil från Rymdäventyret?'); }
  });
  function clean(src) {
    if (!src || typeof src.scenes !== 'object') throw new Error('no scenes');
    const scenes = {}, ids = Object.keys(src.scenes).filter((id) => /^[a-z0-9_]{1,30}$/i.test(id)).slice(0, LIMITS.scenes);
    for (const id of ids) {
      const s = src.scenes[id] || {};
      scenes[id] = { title: clip(s.title, LIMITS.title), text: clip(s.text, LIMITS.text), pic: BILDER[s.pic] ? s.pic : '', end: !!s.end,
        choices: (Array.isArray(s.choices) ? s.choices : []).slice(0, LIMITS.choices).map((c) => ({
          text: clip(c?.text, LIMITS.choice), to: ids.includes(c?.to) ? c.to : '',
          dice: Number.isInteger(c?.dice) && c.dice >= 2 && c.dice <= 20 ? c.dice : 0, fail: ids.includes(c?.fail) ? c.fail : '' })) };
    }
    if (!ids.length) throw new Error('empty');
    return { id: 'a' + Date.now().toString(36), name: clip(src.name, LIMITS.name) || 'Ett äventyr', start: ids.includes(src.start) ? src.start : ids[0], scenes };
  }
  function alertLine(text) {
    const p = el('p', { class: 'feedback no', role: 'alert', text });
    $('my-list').before(p); setTimeout(() => p.remove(), 5000);
  }

  // ---------- one scene ----------
  let sid = null;
  function openScene(id) {
    sid = id; const s = open.scenes[id];
    $('sc-title').value = s.title; $('sc-text').value = s.text; $('sc-end').checked = !!s.end;
    renderPics(); renderChoices(); count();
    $('sc-first').disabled = open.start === id;
    show('scene-ed', () => { renderStory(); show('story', openMine); });
  }
  const scene = () => open.scenes[sid];
  const count = () => { $('sc-count').textContent = `${$('sc-text').value.length} av ${LIMITS.text} tecken`; };
  $('sc-title').addEventListener('input', () => { scene().title = clip($('sc-title').value, LIMITS.title); save(); renderChoices(); });
  $('sc-text').addEventListener('input', () => { scene().text = clip($('sc-text').value, LIMITS.text); save(); count(); });
  $('sc-end').addEventListener('change', () => { scene().end = $('sc-end').checked; save(); renderChoices(); });
  $('sc-done').addEventListener('click', () => backTo());
  $('sc-first').addEventListener('click', () => { open.start = sid; save(); $('sc-first').disabled = true; });
  twoTaps($('sc-del'), 'Ta bort scenen', () => {
    if (Object.keys(open.scenes).length <= 1) return;
    delete open.scenes[sid];
    for (const s of Object.values(open.scenes)) for (const c of s.choices || []) { if (c.to === sid) c.to = ''; if (c.fail === sid) c.fail = ''; }
    if (open.start === sid) open.start = Object.keys(open.scenes)[0];
    save(); backTo();
  });

  function renderPics() {
    const grid = $('sc-pics'); grid.replaceChildren();
    const pick = (p) => { scene().pic = p; save(); renderPics(); };
    grid.append(el('button', { type: 'button', class: 'pick none' + (!scene().pic ? ' on' : ''), 'aria-pressed': String(!scene().pic), onclick: () => pick('') }, el('span', { text: 'Ingen bild' })));
    for (const [p, label] of Object.entries(BILDER)) {
      grid.append(el('button', { type: 'button', class: 'pick' + (scene().pic === p ? ' on' : ''), 'aria-pressed': String(scene().pic === p), 'aria-label': label, onclick: () => pick(p) },
        el('img', { src: 'bilder/' + p + '.svg', alt: '', width: 120, height: 90 }), el('small', { text: label })));
    }
  }

  function sceneSelect(value, extra, onpick) {
    const sel = el('select', {});
    sel.append(el('option', { value: '', text: '– välj scen –' }));
    for (const [id, s] of Object.entries(open.scenes)) if (id !== sid || extra === 'self') sel.append(el('option', { value: id, text: (s.title || 'Utan rubrik') + (id === sid ? ' (samma scen)' : '') }));
    if (Object.keys(open.scenes).length < LIMITS.scenes) sel.append(el('option', { value: '+', text: '＋ En ny scen' }));
    sel.value = value && open.scenes[value] ? value : '';
    sel.addEventListener('change', () => {
      let v = sel.value;
      if (v === '+') { v = newSceneId(open); open.scenes[v] = blankScene('Ny scen'); }
      onpick(v); save(); renderChoices();
    });
    return sel;
  }

  function renderChoices() {
    const box = $('sc-choices'), s = scene(); box.replaceChildren();
    $('add-choice').hidden = s.end;
    if (s.end) { box.append(el('p', { class: 'fine', text: 'Ett slut har inga val. Här slutar äventyret.' })); return; }
    s.choices = s.choices || [];
    s.choices.forEach((c, i) => {
      const chance = el('small', { class: 'chance', text: c.dice ? `Chansen är ${21 - c.dice} av 20.` : '' });
      const num = el('select', { 'aria-label': 'Minst på tärningen' }, Array.from({ length: 19 }, (_, k) => el('option', { value: k + 2, text: String(k + 2) })));
      num.value = String(c.dice || 10);
      num.addEventListener('change', () => { c.dice = Number(num.value); save(); chance.textContent = `Chansen är ${21 - c.dice} av 20.`; });
      const text = el('input', { value: c.text || '', maxlength: LIMITS.choice, placeholder: 'Vad väljer man? T.ex. ”Öppna dörren”', 'aria-label': `Val ${i + 1}` });
      text.addEventListener('input', () => { c.text = clip(text.value, LIMITS.choice); save(); });
      const diceBox = el('input', { type: 'checkbox', checked: !!c.dice });
      diceBox.addEventListener('change', () => { c.dice = diceBox.checked ? 10 : 0; if (!c.dice) c.fail = ''; save(); renderChoices(); });
      box.append(el('div', { class: 'choice-ed' },
        el('label', { class: 'field' }, `Val ${i + 1}`, text),
        el('label', { class: 'field' }, c.dice ? 'Om det lyckas, gå till' : 'Gå till', sceneSelect(c.to, null, (v) => { c.to = v; })),
        el('label', { class: 'tick' }, diceBox, ' Tärningen avgör'),
        c.dice ? el('div', { class: 'row' },
          el('label', { class: 'field small' }, 'Minst', num), chance,
          el('label', { class: 'field' }, 'Om det misslyckas, gå till', sceneSelect(c.fail, 'self', (v) => { c.fail = v; }))) : null,
        el('button', { type: 'button', class: 'plain danger', text: 'Ta bort valet', onclick: () => { s.choices.splice(i, 1); save(); renderChoices(); } })));
    });
    $('add-choice').disabled = s.choices.length >= LIMITS.choices;
  }
  $('add-choice').addEventListener('click', () => { scene().choices.push({ text: '', to: '', dice: 0, fail: '' }); save(); renderChoices(); });

  // ---------- start ----------
  const meta = (n) => document.querySelector(`meta[name="skolappar:${n}"]`)?.content;
  for (const v of document.querySelectorAll('[data-version]')) v.textContent = `Version ${meta('version')} · uppdaterad ${meta('updated')}`;
  $('sound').textContent = store.sound ? '🔊' : '🔈';
  $('sound').setAttribute('aria-pressed', String(store.sound));
  for (const st of store.stories) for (const id of Object.keys(st.scenes)) { const n = Number(id.slice(1)); if (id[0] === 's' && n > sceneN) sceneN = n; }
  show('home');
  window.__rymd = { store, check };   // for verify.cjs
})();
