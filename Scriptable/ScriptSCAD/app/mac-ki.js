// KI-Oberfläche für den Mac (nur in ScriptX): Chat im Reiter „KI“ mit laufender Antwort, Stopp und automatischer Reparatur.
// main.js lädt diese Datei nur, wenn das Script in ScriptX läuft; in Scriptable (iPad/iPhone) bleibt das bisherige KI-Fenster.
// Anfragen gehen als Aktionen macAsk / macStop / macReset an main.js, Antworten kommen über App.mac(name, json).
(function () {
  'use strict';
  const REPAIR_MAX = 2; // automatische Reparaturen je Wunsch
  const CSS = `
    #aiPane.mac { display: flex; flex-direction: column; overflow: hidden; padding: 0; }
    #aiPane.mac .macHead { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--line); }
    #aiPane.mac .macHead button { min-height: 34px; padding: 4px 10px; font-size: 13px; }
    #aiPane.mac #macProvider { flex: 1 1 auto; min-width: 0; min-height: 34px; padding: 4px 8px; font-size: 14px; color: var(--fg); }
    #aiPane.mac #macScroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px; }
    #aiPane.mac .macMsg { margin: 0 0 10px; font-size: 14px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; -webkit-user-select: text; user-select: text; }
    #aiPane.mac .macMsg.user { margin-left: 24px; padding: 8px 10px; background: var(--fill); }
    #aiPane.mac .macMsg.note { color: var(--muted); font-size: 13px; }
    #aiPane.mac .macMsg.error { color: var(--err); background: var(--errSoft); padding: 8px 10px; }
    #aiPane.mac .macCode { display: block; margin-top: 4px; font: 12px var(--mono); color: var(--muted); }
    #aiPane.mac .macFoot { flex: 0 0 auto; max-height: 60%; overflow-y: auto; padding: 8px 10px 10px; border-top: 1px solid var(--line); }
    #aiPane.mac #aiPrompt { min-height: 70px; max-height: 220px; }
    #aiPane.mac .aiRow button { min-height: 38px; padding: 6px 10px; }
    #aiPane.mac #macInfo { font-size: 12px; color: var(--muted); margin: 6px 0 0; }
    #aiPane.mac #macInfo:empty { display: none; }
  `;

  // Antworttext ohne Codeblöcke; lines = Zeilen des (auch noch unfertigen) Codes
  function split(full) {
    let text = '';
    let lines = 0;
    full.split('```').forEach((part, i) => {
      if (i % 2 === 0) text += part;
      else lines += Math.max(0, part.split('\n').length - 1);
    });
    return { text: text.replace(/`{1,2}$/, '').replace(/\n{3,}/g, '\n\n').trim(), lines };
  }

  function create(c) {
    const { $, el, fmt, safe } = c;
    const A = window.ScriptSCADKIAnbieter;
    let providers = null; // null = Liste von ScriptX kommt noch
    let choice = A.AUTO; // Wahl in der Liste (settings.json → aiAgentMac, gemeinsam mit dem Slicer)
    let chat = []; // [{ role: 'user' | 'ai' | 'note' | 'error', text, lines }]
    let projectId = null;
    let seq = 0;
    let running = null; // { ask, id, prompt, msg }
    let repairs = 0; // automatische Reparaturen seit dem letzten Wunsch
    let repairOf = null; // Code, für den schon eine Reparatur läuft
    let limits = {}; // Abo-Verbrauch je Anbieter
    let late = null; // Antwort, die ankam, während die Projektliste offen war

    const style = el('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    $('aiPane').classList.add('mac');

    const T = () => c.T();
    const scrollDown = () => { const s = $('macScroll'); if (s) s.scrollTop = s.scrollHeight; };

    // ---------- Aufbau ----------
    function build() {
      const p = c.current();
      const id = p ? p.id : null;
      const changed = id !== projectId;
      if (changed) {
        if (running) send({ type: 'macStop', ask: running.ask });
        running = null;
        chat = [];
        repairs = 0;
        repairOf = null;
        projectId = id;
      }
      const keepState = c.preview() ? $('aiState') : null; // Sprachwechsel während einer Vorschau
      const pane = $('aiPane');
      pane.textContent = '';

      const head = el('div', 'macHead');
      const sel = el('select');
      sel.id = 'macProvider';
      sel.setAttribute('aria-label', T().aiAgentLabel);
      sel.addEventListener('change', () => {
        const before = choice;
        choice = sel.value;
        c.saveSettings({ aiAgentMac: choice });
        // Neuer Anbieter = neues Gespräch dort; der aktuelle Code geht ohnehin mit jeder Nachricht mit
        if (choice !== before && chat.some((m) => m.role === 'user')) {
          const last = chat[chat.length - 1];
          if (last && last.switched) chat.pop(); // mehrfach umgeschaltet: nur der letzte Hinweis zählt
          add('note', fmt(T().macSwitched, { name: A.name(providers, choice, texts()) })).switched = true;
        }
        info();
      });
      const bNew = el('button', null, T().macNew);
      bNew.id = 'macNew';
      bNew.title = T().macNewTitle;
      bNew.addEventListener('click', safe('Neues Gespräch', reset));
      head.append(sel, bNew);

      const scroll = el('div');
      scroll.id = 'macScroll';
      const list = el('div');
      list.id = 'macChat';
      let state = keepState;
      if (!state) { state = el('div'); state.id = 'aiState'; }
      scroll.append(list, state);

      const foot = el('div', 'macFoot');
      const ta = el('textarea');
      ta.id = 'aiPrompt';
      ta.rows = 3;
      ta.placeholder = T().macPlaceholder;
      ta.addEventListener('input', () => c.autoGrow(ta));
      ta.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        e.preventDefault();
        e.stopPropagation();
        safe('KI senden', sendNow)();
      });
      const thumbs = el('div', 'aiAttList');
      thumbs.id = 'aiAtt';
      const check = el('label', 'aiCheck');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.id = 'aiWithView';
      check.append(cb, el('span', null, T().aiWithView));
      const tools = el('div', 'aiRow');
      const ico = (bid, icon, text, fn) => {
        const b = el('button', 'ico');
        b.id = bid;
        b.innerHTML = icon + '<span></span>';
        b.lastChild.textContent = text;
        b.addEventListener('click', safe(bid, fn));
        return b;
      };
      tools.append(ico('aiSketchBtn', c.ICON.sketch, T().aiSketch, c.startSketch),
        ico('aiFileBtn', c.ICON.upload, T().aiUpload, () => send({ type: 'aiPickFile', source: 'files' })));
      const go = el('button', 'primary');
      go.id = 'aiSend';
      go.addEventListener('click', safe('KI senden', () => (running ? stop() : sendNow())));
      const row = el('div', 'aiRow');
      row.append(go);
      const inf = el('p');
      inf.id = 'macInfo';
      foot.append(ta, thumbs, check, tools, row, inf);

      pane.append(head, scroll, foot);
      fillProviders();
      c.renderAttachments();
      c.renderHistory();
      draw();
      sync();
      // Projekt wieder offen: Antwort nachholen, sobald der Code im Editor steht
      if (late && late.id === id) {
        const r = late;
        setTimeout(safe('KI-Antwort', () => { late = null; result(r); }), 300);
      } else if (changed) late = null;
    }
    const send = (a) => c.send(a);

    const texts = () => {
      const t = T();
      return { auto: t.macAuto, autoNone: t.macAutoNone, loading: t.macLoading, unavailable: t.macUnavailable, test: t.macTest,
        usage: t.macUsage, local: t.macLocal, errLogin: t.macErrLogin, errLimit: t.macErrLimit, errNetwork: t.macErrNetwork };
    };
    function fillProviders() {
      const sel = $('macProvider');
      if (!sel) return;
      choice = A.pick(providers, c.settings().aiAgentMac);
      sel.textContent = '';
      for (const p of A.options(providers, choice, texts())) {
        const o = el('option', null, p.label);
        o.value = p.id;
        sel.appendChild(o);
      }
      sel.value = choice;
      info();
    }
    // Zeile unter „Senden“: was am Anbieter fehlt, sonst Abo-Verbrauch oder Hinweis auf lokale KI
    function info() {
      const box = $('macInfo');
      if (box) box.textContent = A.info(providers, choice, limits, texts());
    }
    function sync() {
      const b = $('aiSend');
      if (!b) return;
      b.textContent = running ? T().macStop : T().macSend;
      b.disabled = !!(running && running.stopping);
      b.classList.toggle('primary', !running);
      $('macProvider').disabled = !!running;
      $('macNew').disabled = !!running;
    }

    // ---------- Chat ----------
    function fill(node, m) {
      node.textContent = m.text || '';
      if (m.lines) node.appendChild(el('span', 'macCode', fmt(m.live ? T().macCodeLive : T().macCode, { n: m.lines })));
      else if (m.live && !m.text) node.textContent = T().macThinking;
    }
    function draw() {
      const list = $('macChat');
      if (!list) return;
      list.textContent = '';
      if (!chat.length) list.appendChild(el('div', 'macMsg note', T().macIntro));
      for (const m of chat) {
        m.node = el('div', 'macMsg ' + m.role);
        fill(m.node, m);
        list.appendChild(m.node);
      }
      scrollDown();
    }
    function add(role, text, live) {
      const m = { role, text, live: !!live };
      chat.push(m);
      draw();
      return m;
    }

    // ---------- Anfragen ----------
    function ask(payload, shown) {
      const p = c.current();
      c.saveNow(true); // Stand vor der KI-Anfrage als Version sichern
      $('aiState').textContent = '';
      running = { ask: ++seq, id: p.id, prompt: payload.prompt, mode: payload.mode, msg: add('ai', '', true) };
      c.setBusy(true, shown);
      sync();
      send(Object.assign({ type: 'macAsk', ask: running.ask, id: p.id, provider: choice, local: A.local(providers, choice) }, payload));
    }
    function sendNow() {
      if (!c.current() || running) return;
      const prompt = $('aiPrompt').value.trim();
      if (!prompt) { c.toast(T().aiEmptyPrompt); $('aiPrompt').focus(); return; }
      if (c.preview()) c.endPreview(false, true);
      repairs = 0;
      repairOf = null;
      c.setWish(prompt);
      const a = c.attachments();
      const view = a.sketch || ($('aiWithView').checked ? c.composeView() : null);
      $('aiPrompt').value = '';
      c.autoGrow($('aiPrompt'));
      add('user', prompt);
      ask({ mode: 'chat', prompt, code: c.code(), view, sketch: !!a.sketch, files: a.files }, T().macWorking);
    }
    // Fehlermeldungen zurückgeben (Knopf oder automatisch); der Vorschlag ist dann schon verworfen
    function repair(lastRun, wish, auto) {
      c.setWish(wish);
      repairOf = lastRun.code;
      const text = auto ? fmt(T().macAutoRepair, { n: repairs, max: REPAIR_MAX }) : T().macRepairAsked;
      if (!auto) repairs = REPAIR_MAX; // von Hand angestoßen → nicht zusätzlich automatisch
      add('note', text);
      ask({ mode: 'repair', prompt: wish, code: lastRun.code, errors: lastRun.problems }, text);
    }
    // Nach jedem Rendern: Scheitert der angezeigte Vorschlag, bis zu zweimal selbst reparieren lassen
    function rendered(lastRun) {
      const p = c.preview();
      if (!p || running || !lastRun || !lastRun.preview || !lastRun.failed || lastRun.code !== p.code) return;
      if (!p.mac || repairOf === lastRun.code || repairs >= REPAIR_MAX) return;
      repairs++;
      repairOf = lastRun.code;
      setTimeout(safe('automatische Reparatur', () => {
        if (running || c.preview() !== p) return; // inzwischen verworfen, übernommen oder neu gefragt
        const wish = p.wish || '';
        c.endPreview(false, true);
        repair(lastRun, wish, true);
      }), 0);
    }
    function stop() {
      if (!running) return;
      running.stopping = true;
      repairs = REPAIR_MAX;
      send({ type: 'macStop', ask: running.ask });
      sync();
    }
    function reset() {
      if (running) return;
      if (c.preview()) c.endPreview(false, true);
      chat = [];
      repairs = 0;
      repairOf = null;
      send({ type: 'macReset' });
      $('aiState').textContent = '';
      draw();
      $('aiPrompt').focus();
    }

    // ---------- Antworten von main.js ----------
    function delta(r) {
      if (!running || r.ask !== running.ask || !running.msg.node) return;
      const m = running.msg;
      const s = split(r.text);
      m.text = s.text;
      m.lines = s.lines;
      const box = $('macScroll');
      const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
      fill(m.node, m);
      if (atEnd) scrollDown();
    }
    function result(r) {
      if (!running || r.ask !== running.ask) return;
      const p = c.current();
      if (!p || p.id !== r.id) { late = r; c.toast(T().macLate); return; }
      const run = running;
      running = null;
      c.setBusy(false);
      sync();
      if (r.limits && r.provider) limits[r.provider] = r.limits;
      info();
      const m = run.msg;
      m.live = false;
      if (!r.ok) {
        if (!m.text && !m.lines) chat.splice(chat.indexOf(m), 1);
        const err = A.error(r.errCode, r.error, texts());
        add(r.cancelled ? 'note' : 'error', r.cancelled ? T().macStopped : err);
        if (run.mode === 'chat' && !$('aiPrompt').value) { $('aiPrompt').value = run.prompt; c.autoGrow($('aiPrompt')); }
        c.status(r.cancelled ? T().macStopped : err.split('\n')[0], !r.cancelled);
        return;
      }
      if (run.mode === 'chat') c.clearAttachments();
      m.text = r.text || '';
      m.lines = r.code ? r.code.replace(/\s+$/, '').split('\n').length : 0;
      if (r.skipped && r.skipped.length) chat.push({ role: 'note', text: fmt(T().macSkipped, { list: r.skipped.join(', ') }) });
      draw();
      c.status(r.code ? T().aiPreviewStatus : T().macAnswered);
      if (r.code) {
        if (c.code() !== r.base && run.mode === 'chat') add('note', T().macCodeChanged);
        c.showPreview({ ok: true, reqId: r.reqId, code: r.code, text: '', mac: true });
        scrollDown();
      }
    }

    return {
      build, repair, rendered,
      shown: scrollDown,
      decided: (accepted) => { add('note', accepted ? T().aiAccepted : T().aiDiscarded); },
      // Aufrufe aus main.js über App.mac(name, json)
      calls: { delta, result, providers: (list) => { providers = Array.isArray(list) ? list : []; fillProviders(); } },
      setProviders: (list) => { providers = Array.isArray(list) ? list : null; },
    };
  }

  window.ScriptSCADMacAI = { create, split };
})();
