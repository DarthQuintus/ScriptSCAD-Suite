// ScriptSCAD Slicer – KI-Reiter für den Mac (nur in ScriptX). Global "SlicerKI".
// slicer-main.js lädt diese Datei nur, wenn der Slicer in ScriptX läuft und die KI dort verfügbar ist; in Scriptable (iPad/iPhone)
// gibt es den Reiter nicht. Die KI bekommt bei jeder Nachricht den ganzen Stand (Drucker, Material, alle Einstellungen, Start-/End-G-Code,
// Druckplatte, letztes Slicen) und darf Einstellungen über einen Block ```scriptscad-slicer {…}``` selbst ändern. Jeder Wert wird gegen
// slicer-settings.js geprüft (Bereich, Auswahl); Ungültiges wird nicht übernommen. Jede Änderung lässt sich rückgängig machen.
// Anfragen gehen als Aktionen kiAsk / kiStop / kiReset / kiPickImage / kiDropFile / kiProvider / kiCopy an slicer-main.js,
// Antworten kommen über App.ki(name, json).
(function (root) {
  'use strict';
  const BLOCK = 'scriptscad-slicer';
  const LIST_MAX = 14; // so viele Änderungen sichtbar, der Rest zugeklappt

  // ---------- Reine Hilfen (ohne Seite, auch in Node getestet) ----------
  // Antwort zerlegen: Text- und Codestücke für den Chat, Änderungsblock (JSON) getrennt; pending = Block wird gerade geschrieben
  function parse(full) {
    const pieces = String(full || '').split('```');
    const parts = [];
    let block = null, blockErr = null, pending = false;
    pieces.forEach((p, i) => {
      const last = i === pieces.length - 1;
      if (i % 2 === 0) {
        const t = last ? p.replace(/`{1,2}$/, '') : p;
        if (t.trim()) parts.push({ type: 'text', text: t.replace(/\n{3,}/g, '\n\n').trim() });
        return;
      }
      const nl = p.indexOf('\n');
      const lang = (nl < 0 ? p : p.slice(0, nl)).trim().toLowerCase();
      const body = nl < 0 ? '' : p.slice(nl + 1);
      if (lang === BLOCK || (last && (nl < 0 ? BLOCK.startsWith(lang) : lang === BLOCK))) {
        if (last) { pending = true; return; }
        try { block = JSON.parse(body); } catch (e) { blockErr = e.message; }
        return;
      }
      parts.push({ type: 'code', lang, text: body.replace(/\n$/, ''), open: last });
    });
    return { parts, block, blockErr, pending };
  }

  const NO = ['false', 'aus', 'off', 'nein', 'no', '0'];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Änderungen der KI prüfen und auf eine Kopie des Zustands anwenden.
  // env: { items: [Regler mit group 'values' | 'machine'], materials: [Namen], materialValues(m), clean(item, v) }
  // cur: { material, machine, values, gcode: { start, end } (wirksamer Start-/End-G-Code) }
  // → { next, list: [{ group, key, from, to }], rejected: [{ key, value, why, range }], machineChanged }
  function plan(env, cur, ch) {
    const next = JSON.parse(JSON.stringify(cur));
    const rejected = [];
    if (!ch || typeof ch !== 'object' || Array.isArray(ch)) return { next, list: [], rejected: [{ key: '', value: '', why: 'format' }], machineChanged: false };
    if (ch.material != null) {
      const m = env.materials.find((x) => x.toLowerCase() === String(ch.material).trim().toLowerCase());
      if (m) { if (m !== next.material) { next.material = m; Object.assign(next.values, env.materialValues(m)); } } else rejected.push({ key: 'material', value: ch.material, why: 'choice', range: env.materials.join(', ') });
    }
    // Werte: values/machine, dazu Schlüssel, die die KI versehentlich oben oder in der falschen Gruppe angibt
    const wanted = [];
    for (const g of ['machine', 'values']) if (ch[g] && typeof ch[g] === 'object') for (const [k, v] of Object.entries(ch[g])) wanted.push([g, k, v]);
    for (const [k, v] of Object.entries(ch)) if (!['machine', 'values', 'material', 'startGcode', 'endGcode', 'slice', 'objects', 'arrange'].includes(k)) wanted.push([null, k, v]);
    for (const [g, k, v] of wanted) {
      const item = env.items.find((it) => it.key === k && it.group === g) || env.items.find((it) => it.key === k);
      if (!item) { rejected.push({ key: k, value: v, why: 'unknown' }); continue; }
      let val = v;
      if (item.type === 'toggle') val = typeof v === 'string' ? !NO.includes(v.trim().toLowerCase()) : !!v;
      const c = env.clean(item, val);
      if (c === null) {
        rejected.push({ key: k, value: v, why: item.type === 'num' ? 'range' : 'choice',
          range: item.type === 'num' ? (item.auto ? '0 / ' + item.autoMin : item.min) + '–' + item.max + (item.unit ? ' ' + item.unit : '') : (item.options || []).join(', ') });
        continue;
      }
      next[item.group][k] = c;
    }
    if (typeof ch.startGcode === 'string') next.gcode.start = ch.startGcode.replace(/\s+$/, '');
    if (typeof ch.endGcode === 'string') next.gcode.end = ch.endGcode.replace(/\s+$/, '');
    if (ch.startGcode != null && typeof ch.startGcode !== 'string') rejected.push({ key: 'startGcode', value: '…', why: 'format' });
    if (ch.endGcode != null && typeof ch.endGcode !== 'string') rejected.push({ key: 'endGcode', value: '…', why: 'format' });
    // Unterschiede
    const list = [];
    if (next.material !== cur.material) list.push({ group: 'material', key: 'material', from: cur.material, to: next.material });
    for (const g of ['machine', 'values']) for (const k of Object.keys(next[g])) if (!same(next[g][k], cur[g][k])) list.push({ group: g, key: k, from: cur[g][k], to: next[g][k] });
    if (next.gcode.start.replace(/\s+$/, '') !== cur.gcode.start.replace(/\s+$/, '')) list.push({ group: 'gcode', key: 'startGcode', from: cur.gcode.start, to: next.gcode.start });
    if (next.gcode.end.replace(/\s+$/, '') !== cur.gcode.end.replace(/\s+$/, '')) list.push({ group: 'gcode', key: 'endGcode', from: cur.gcode.end, to: next.gcode.end });
    return { next, list, rejected, machineChanged: list.some((e) => e.group === 'machine') };
  }

  // ---------- Oberfläche ----------
  const CSS = `
    #aiPane { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--solid); border: 1px solid var(--line); }
    #aiPane .kiHead { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--line); }
    #aiPane .kiHead button { min-height: 34px; padding: 4px 10px; font-size: 13px; }
    #kiProvider { flex: 1 1 auto; min-width: 0; min-height: 34px; padding: 4px 8px; font: inherit; font-size: 14px; color: var(--fg); background: var(--field); border: 1px solid var(--line); border-radius: 8px; }
    #kiScroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px; }
    .kiMsg { margin: 0 0 10px; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; -webkit-user-select: text; user-select: text; }
    .kiMsg .kiText { white-space: pre-wrap; }
    .kiMsg.user { margin-left: 24px; padding: 8px 10px; background: var(--fill); white-space: pre-wrap; }
    .kiMsg.note { color: var(--muted); font-size: 13px; white-space: pre-wrap; }
    .kiMsg.error { color: var(--err); background: var(--errSoft); padding: 8px 10px; white-space: pre-wrap; }
    .kiMsg .kiLive { color: var(--muted); font-size: 13px; }
    .kiCode { position: relative; margin: 6px 0; border: 1px solid var(--line); background: var(--field); }
    .kiCode pre { margin: 0; padding: 8px 10px; font: 12px/1.4 var(--mono); overflow-x: auto; white-space: pre; -webkit-user-select: text; user-select: text; }
    .kiCode button { position: absolute; top: 4px; right: 4px; min-height: 26px; padding: 2px 8px; font-size: 12px; }
    .kiChanges { margin: 4px 0 10px; padding: 8px 10px; border: 1px solid var(--line); border-left: 3px solid var(--ok); background: var(--okSoft); font-size: 13px; }
    .kiChanges.undone { border-left-color: var(--muted); background: transparent; color: var(--muted); }
    .kiChanges h5 { margin: 0 0 4px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; }
    .kiChanges ul { margin: 0; padding-left: 16px; }
    .kiChanges li { margin: 1px 0; }
    .kiChanges .rej { color: var(--warn); }
    .kiChanges .kiBtns { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    .kiChanges button { min-height: 30px; padding: 3px 10px; font-size: 13px; }
    .kiChanges details summary { cursor: pointer; color: var(--muted); }
    #aiPane .kiFoot { flex: 0 0 auto; max-height: 55%; overflow-y: auto; padding: 8px 10px 10px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 6px; }
    #kiPrompt { width: 100%; box-sizing: border-box; min-height: 64px; max-height: 220px; resize: none; font: inherit; font-size: 14px; padding: 8px 10px; color: var(--fg); background: var(--field); border: 1px solid var(--line); border-radius: 10px; }
    #aiPane .kiRow { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    #aiPane .kiRow button { min-height: 36px; padding: 5px 10px; }
    #kiSend { margin-left: auto; min-width: 90px; }
    #kiFiles { display: flex; gap: 6px; flex-wrap: wrap; }
    #kiFiles:empty { display: none; }
    #kiFiles span { display: inline-flex; align-items: center; gap: 4px; padding: 2px 4px 2px 8px; font-size: 12px; border: 1px solid var(--line); background: var(--fill); }
    #kiFiles button { min-height: 22px; padding: 0 6px; font-size: 12px; }
    #kiInfo { font-size: 12px; color: var(--muted); margin: 0; }
    #kiInfo:empty { display: none; }
  `;

  function create(c) {
    const { $, fmt } = c;
    const T = () => c.T();
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const safe = (what, fn) => (...a) => { try { const r = fn(...a); if (r && r.catch) r.catch((e) => c.logError('KI ' + what, e)); } catch (e) { c.logError('KI ' + what, e); } };
    const A = root.ScriptSCADKIAnbieter;
    let providers = null; // null = Liste von ScriptX kommt noch
    let agent = null; // gespeicherte Wahl (settings.json → aiAgentMac, gemeinsam mit Studio); „scriptx“ = wie in ScriptX
    let chat = []; // [{ role: 'user' | 'ai' | 'note' | 'error' | 'changes', text, live, change }]
    let files = []; // [{ id, name }]
    let seq = 0;
    let running = null; // { ask, prompt, msg, stopping }
    let limits = {}; // Abo-Verbrauch je Anbieter

    const style = el('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    // Reiter und Fläche rechts neben „Objekte“
    const tab = el('button', 'seg');
    tab.id = 'tabAi';
    $('paneTabs').appendChild(tab);
    const pane = el('div', 'hidden');
    pane.id = 'aiPane';
    $('codePane').appendChild(pane);
    tab.addEventListener('click', () => c.setTab('ai'));

    const scrollDown = () => { const s = $('kiScroll'); if (s) s.scrollTop = s.scrollHeight; };
    const send = (a) => c.queue(a);

    // ---------- Aufbau ----------
    function build() {
      tab.textContent = T().tabAi;
      const keep = $('kiPrompt') ? $('kiPrompt').value : '';
      pane.textContent = '';
      const head = el('div', 'kiHead');
      const sel = el('select');
      sel.id = 'kiProvider';
      sel.setAttribute('aria-label', T().kiProvider);
      sel.addEventListener('change', () => {
        const before = agent;
        agent = sel.value;
        send({ type: 'kiProvider', id: agent });
        // Neuer Anbieter = neues Gespräch dort; der Stand des Slicers geht ohnehin mit jeder Nachricht mit
        if (agent !== before && chat.some((m) => m.role === 'user')) {
          const last = chat[chat.length - 1];
          if (last && last.switched) chat.pop(); // mehrfach umgeschaltet: nur der letzte Hinweis zählt
          add('note', fmt(T().kiSwitched, { name: A.name(providers, agent, texts()) }), { switched: true });
        }
        info();
      });
      const bNew = el('button', null, T().kiNew);
      bNew.id = 'kiNew';
      bNew.title = T().kiNewTitle;
      bNew.addEventListener('click', safe('neu', reset));
      head.append(sel, bNew);

      const scroll = el('div');
      scroll.id = 'kiScroll';
      const list = el('div');
      list.id = 'kiChat';
      scroll.appendChild(list);

      const foot = el('div', 'kiFoot');
      const ta = el('textarea');
      ta.id = 'kiPrompt';
      ta.rows = 3;
      ta.placeholder = T().kiPlaceholder;
      ta.value = keep;
      ta.addEventListener('input', () => grow(ta));
      ta.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        e.preventDefault();
        e.stopPropagation();
        safe('senden', sendNow)();
      });
      const fl = el('div');
      fl.id = 'kiFiles';
      const row = el('div', 'kiRow');
      const bImg = el('button', 'small', T().kiPhoto);
      bImg.id = 'kiPhoto';
      bImg.title = T().kiPhotoTitle;
      bImg.addEventListener('click', () => { if (files.length < 4) send({ type: 'kiPickImage' }); else c.toast(T().kiPhotoMax); });
      const go = el('button', 'primary');
      go.id = 'kiSend';
      go.addEventListener('click', safe('senden', () => (running ? stop() : sendNow())));
      row.append(bImg, go);
      const inf = el('p');
      inf.id = 'kiInfo';
      foot.append(ta, fl, row, inf);
      pane.append(head, scroll, foot);
      fillProviders();
      drawFiles();
      draw();
      sync();
    }
    function grow(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(220, ta.scrollHeight + 2) + 'px'; }

    const texts = () => {
      const t = T();
      return { auto: t.kiAuto, autoNone: t.kiAutoNone, loading: t.kiLoading, unavailable: t.kiUnavailable, test: t.kiTest,
        usage: t.kiUsage, local: t.kiLocal, errLogin: t.kiErrLogin, errLimit: t.kiErrLimit, errNetwork: t.kiErrNetwork };
    };
    function fillProviders() {
      const sel = $('kiProvider');
      if (!sel) return;
      agent = A.pick(providers, agent);
      sel.textContent = '';
      for (const p of A.options(providers, agent, texts())) {
        const o = el('option', null, p.label);
        o.value = p.id;
        sel.appendChild(o);
      }
      sel.value = agent;
      info();
    }
    // Zeile unter „Senden“: was am Anbieter fehlt, sonst Abo-Verbrauch oder Hinweis auf lokale KI
    function info() {
      const box = $('kiInfo');
      if (box) box.textContent = A.info(providers, agent, limits, texts());
    }
    function sync() {
      const b = $('kiSend');
      if (!b) return;
      b.textContent = running ? T().kiStop : T().kiSend;
      b.disabled = !!(running && running.stopping);
      b.classList.toggle('primary', !running);
      $('kiProvider').disabled = !!running;
      $('kiNew').disabled = !!running;
      $('kiPhoto').disabled = !!running;
    }
    function drawFiles() {
      const box = $('kiFiles');
      if (!box) return;
      box.textContent = '';
      for (const f of files) {
        const s = el('span', null, f.name);
        const x = el('button', null, '×');
        x.title = T().kiRemove;
        x.addEventListener('click', () => { files = files.filter((g) => g !== f); send({ type: 'kiDropFile', id: f.id }); drawFiles(); });
        s.appendChild(x);
        box.appendChild(s);
      }
    }

    // ---------- Chat ----------
    function fillAi(node, m) {
      node.textContent = '';
      const r = parse(m.text);
      for (const p of r.parts) {
        if (p.type === 'text') { node.appendChild(el('div', 'kiText', p.text)); continue; }
        const box = el('div', 'kiCode');
        box.appendChild(el('pre', null, p.text));
        if (!p.open) {
          const b = el('button', null, T().kiCopy);
          b.addEventListener('click', () => { send({ type: 'kiCopy', text: p.text }); c.toast(T().kiCopied); });
          box.appendChild(b);
        }
        node.appendChild(box);
      }
      if (m.live && r.pending) node.appendChild(el('div', 'kiLive', T().kiPreparing));
      else if (m.live && !r.parts.length) node.appendChild(el('div', 'kiLive', T().kiThinking));
    }
    function fillChanges(node, m) {
      const ch = m.change;
      node.textContent = '';
      node.classList.toggle('undone', !!ch.undone);
      const label = (e) => c.label(e.group, e.key);
      if (ch.list.length) {
        node.appendChild(el('h5', null, ch.undone ? T().kiUndone : fmt(T().kiApplied, { n: ch.list.length })));
        const ul = el('ul');
        const more = el('ul');
        ch.list.forEach((e, i) => {
          const text = e.group === 'object' ? e.text : e.group === 'gcode' ? fmt(T().kiGcodeChanged, { what: label(e) }) : label(e) + ': ' + c.show(e.group, e.key, e.from) + ' → ' + c.show(e.group, e.key, e.to);
          (i < LIST_MAX ? ul : more).appendChild(el('li', null, text));
        });
        node.appendChild(ul);
        if (more.children.length) {
          const d = el('details');
          d.appendChild(el('summary', null, fmt(T().kiMore, { n: more.children.length })));
          d.appendChild(more);
          node.appendChild(d);
        }
      } else if (!ch.rejected.length) node.appendChild(el('div', null, T().kiNoChange));
      if (ch.rejected.length) {
        const ul = el('ul');
        for (const r of ch.rejected) {
          const what = r.why === 'object' ? fmt(T().kiRejObject, { key: r.key }) : r.why === 'noObjects' ? T().kiRejNoObjects : r.why === 'unknown' ? fmt(T().kiRejUnknown, { key: r.key }) : r.why === 'format' ? fmt(T().kiRejFormat, { key: r.key || BLOCK })
            : fmt(T().kiRejRange, { key: c.label(null, r.key), value: String(r.value), range: r.range || '' });
          ul.appendChild(el('li', 'rej', what));
        }
        node.appendChild(ul);
      }
      if (ch.warn) node.appendChild(el('div', 'rej', ch.warn));
      const btns = el('div', 'kiBtns');
      if (ch.list.length && !ch.undone) {
        const b = el('button', null, T().kiUndo);
        b.addEventListener('click', safe('rückgängig', () => undo(m)));
        btns.appendChild(b);
      }
      if (ch.sliced) btns.appendChild(el('span', null, ch.sliced));
      if (btns.children.length) node.appendChild(btns);
    }
    function fill(node, m) {
      if (m.role === 'ai') fillAi(node, m);
      else if (m.role === 'changes') fillChanges(node, m);
      else node.textContent = m.text || '';
    }
    function draw() {
      const list = $('kiChat');
      if (!list) return;
      list.textContent = '';
      if (!chat.length) list.appendChild(el('div', 'kiMsg note', T().kiIntro));
      for (const m of chat) {
        m.node = el('div', m.role === 'changes' ? 'kiChanges' : 'kiMsg ' + m.role);
        fill(m.node, m);
        list.appendChild(m.node);
      }
      scrollDown();
    }
    function add(role, text, extra) {
      const m = Object.assign({ role, text }, extra || {});
      chat.push(m);
      draw();
      return m;
    }

    // ---------- Anfragen ----------
    function sendNow() {
      if (running) return;
      const ta = $('kiPrompt');
      const wish = ta.value.trim();
      if (!wish) { c.toast(T().kiEmpty); ta.focus(); return; }
      ta.value = '';
      grow(ta);
      add('user', wish + (files.length ? '\n📎 ' + files.map((f) => f.name).join(', ') : ''));
      running = { ask: ++seq, prompt: wish, msg: add('ai', '', { live: true }) };
      sync();
      c.status(T().kiWorking);
      // Lokale KI (kleines Modell, wenig Kontext): knapperer Stand ohne „Weitere Einstellungen“
      const local = A.local(providers, agent);
      send({ type: 'kiAsk', ask: running.ask, provider: agent, local, prompt: c.context(local ? { compact: true, wish } : null) + '\n\n' + fmt(T().kiWish, { wish }), files: files.map((f) => f.id) });
    }
    function stop() {
      if (!running) return;
      running.stopping = true;
      send({ type: 'kiStop', ask: running.ask });
      sync();
    }
    function reset() {
      if (running) return;
      chat = [];
      send({ type: 'kiReset' });
      draw();
      $('kiPrompt').focus();
    }

    // ---------- Änderungen übernehmen / rückgängig ----------
    async function apply(block) {
      for (let i = 0; i < 300 && c.busy(); i++) await new Promise((r) => setTimeout(r, 200)); // Slicen läuft → abwarten
      if (c.saveVersion) c.saveVersion(); // Stand vor der KI-Änderung als Version sichern (wie Studio)
      const res = plan(c.env(), c.current(), block);
      const change = { list: res.list, rejected: res.rejected, undone: false, sliced: '', warn: '' };
      // ein Schritt für ↶: Einstellungen, dann Objekte (Lage, Drehung, Größe, Anordnen) – nach den Einstellungen, damit ein neues Bett schon gilt
      const ob = c.undoStep(() => {
        if (res.list.length) c.commit(res.next, res.machineChanged);
        return c.objects(block || {});
      });
      change.list = change.list.concat(ob.list);
      change.rejected = change.rejected.concat(ob.rejected);
      if (ob.warn) change.warn = ob.warn;
      const m = add('changes', '', { change });
      if (change.list.length) c.toast(fmt(T().kiApplied, { n: change.list.length }));
      if (block && block.slice === true) {
        const r = await c.slice();
        change.sliced = r;
        fill(m.node, m);
        scrollDown();
      }
    }
    // Nur zurücksetzen, was seitdem niemand anders geändert hat
    function undo(m) {
      const ch = m.change;
      if (ch.undone || c.busy()) return;
      const cur = c.current();
      const next = JSON.parse(JSON.stringify(cur));
      let n = 0, machine = false;
      const objs = ch.list.filter((e) => e.group === 'object');
      for (const e of ch.list) {
        if (e.group === 'object') continue;
        if (e.group === 'material') { if (cur.material === e.to) { next.material = e.from; n++; } continue; }
        if (e.group === 'gcode') {
          const k = e.key === 'startGcode' ? 'start' : 'end';
          if (cur.gcode[k].replace(/\s+$/, '') === e.to.replace(/\s+$/, '')) { next.gcode[k] = e.from; n++; }
          continue;
        }
        if (same(cur[e.group][e.key], e.to)) { next[e.group][e.key] = e.from; n++; if (e.group === 'machine') machine = true; }
      }
      c.undoStep(() => {
        if (objs.length) n += c.objectsUndo(objs);
        c.commit(next, machine);
      });
      ch.undone = true;
      fill(m.node, m);
      c.toast(n === ch.list.length ? T().kiUndone : fmt(T().kiUndonePart, { n, all: ch.list.length }));
    }

    // ---------- Antworten von slicer-main.js ----------
    function delta(r) {
      if (!running || r.ask !== running.ask || !running.msg.node) return;
      const m = running.msg;
      m.text = r.text;
      const box = $('kiScroll');
      const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
      fill(m.node, m);
      if (atEnd) scrollDown();
    }
    function result(r) {
      if (!running || r.ask !== running.ask) return;
      const run = running;
      running = null;
      sync();
      if (r.limits && r.provider) limits[r.provider] = r.limits;
      info();
      const m = run.msg;
      m.live = false;
      if (!r.ok) {
        if (!m.text) chat.splice(chat.indexOf(m), 1);
        const err = A.error(r.errCode, r.error, texts());
        add(r.cancelled ? 'note' : 'error', r.cancelled ? T().kiStopped : err);
        if (!$('kiPrompt').value) { $('kiPrompt').value = run.prompt; grow($('kiPrompt')); }
        c.status(r.cancelled ? T().kiStopped : err.split('\n')[0], !r.cancelled);
        return;
      }
      files = [];
      drawFiles();
      m.text = r.text || '';
      if (r.skipped && r.skipped.length) chat.push({ role: 'note', text: fmt(T().kiSkipped, { list: r.skipped.join(', ') }) });
      const p = parse(m.text);
      draw();
      c.status(p.block ? T().kiStatusApplied : T().kiAnswered);
      if (p.blockErr) add('error', fmt(T().kiBlockBroken, { msg: p.blockErr }));
      if (p.block) apply(p.block).catch((e) => { c.logError('KI übernehmen', e); add('error', String(e.message || e)); });
    }
    function file(f) {
      if (f.error) { c.toast(f.error); return; }
      files.push({ id: f.id, name: f.name });
      drawFiles();
    }

    build();
    return {
      build,
      shown: () => { scrollDown(); setTimeout(() => { const t = $('kiPrompt'); if (t) t.focus({ preventScroll: true }); }, 50); },
      setAgent: (id) => { agent = id || null; fillProviders(); },
      setProviders: (list) => { providers = Array.isArray(list) ? list : null; fillProviders(); },
      calls: { delta, result, file, providers: (list) => { providers = Array.isArray(list) ? list : []; fillProviders(); } },
    };
  }

  root.SlicerKI = { create, parse, plan, BLOCK };
})(typeof window !== 'undefined' ? window : globalThis);
