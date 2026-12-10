// Objekt-Erkennung für ScriptSCAD Studio: zerlegt OpenSCAD-Code in Anweisungen (Aufrufe wie cube/sphere/translate,
// Blöcke, if/for, Zuweisungen), damit der Objekt-Editor Werte einzelner Funktionen ändern und das gewählte Objekt
// in der 3D-Ansicht hervorheben kann. Läuft in der WebView (window.SCADObjects) und in Node (Tests).
//
// Begriffe:
//  - Objekt   = Aufruf einer Grundform (cube, sphere, cylinder, square, circle …) oder eines eigenen Moduls.
//  - Kette    = Transformationen direkt davor, z. B. translate([…]) rotate([…]) cube(…); → Position/Drehung des Objekts.
//  - Argument = ein Wert im Aufruf; Art: number | bool | string | variable | vector | expr (Ausdruck → nur Anzeige).
(function (g) {
  'use strict';

  // ---------- Zerlegen in Wörter (Token) ----------
  // Beschriftungen (8b): Deutsch als Standard (auch für Node-Tests), Englisch setzt die Oberfläche per setLabels(T.objLabels)
  const LABELS_DE = {
    names: { cube: 'Quader', sphere: 'Kugel', cylinder: 'Zylinder', square: 'Rechteck', circle: 'Kreis', polygon: 'Polygon',
      polyhedron: 'Polyeder', text: 'Text', import: 'Import', surface: 'Fläche',
      fase_wuerfel: 'Quader (Fase)', rund_wuerfel: 'Quader (abgerundet)', fase_zylinder: 'Zylinder (Fase)', rund_zylinder: 'Zylinder (abgerundet)' },
    width: 'Breite', depth: 'Tiefe', height: 'Höhe', edgeLen: 'Kantenlänge', centered: 'zentriert', radius: 'Radius', diameter: 'Durchmesser',
    rBottom: 'Radius unten', rTop: 'Radius oben', dBottom: 'Durchmesser unten', dTop: 'Durchmesser oben', value: 'Wert',
    quality: 'Qualität ($fn)', chamfer: 'Fase', fillet: 'Abrundung', vertOnly: 'nur senkrechte Kanten', top: 'oben', bottom: 'unten',
    errParen: 'Klammer ) fehlt', errBrace: 'Klammer } fehlt', errIncomplete: 'Anweisung unvollständig',
    errSemicolon: 'Semikolon fehlt nach {name}', errUnexpected: 'Unerwartet: „{tok}“',
  };
  let L = LABELS_DE;
  function setLabels(o) {
    L = Object.assign({}, LABELS_DE, o || {}, { names: Object.assign({}, LABELS_DE.names, (o && o.names) || {}) });
  }

  function tokenize(src) {
    const toks = [];
    let i = 0;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      const start = i;
      if (c === '"') {
        i++;
        while (i < n && src[i] !== '"') i += src[i] === '\\' ? 2 : 1;
        i++;
        toks.push({ t: 'str', v: src.slice(start, Math.min(i, n)), from: start, to: Math.min(i, n) });
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(src.slice(i, i + 40));
        i += m[0].length;
        toks.push({ t: 'num', v: m[0], from: start, to: i });
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        while (i < n && /[A-Za-z0-9_$]/.test(src[i])) i++;
        const w = src.slice(start, i);
        toks.push({ t: 'id', v: w, from: start, to: i });
        if (w === 'include' || w === 'use') { // Pfad <…> als ein Token
          let j = i;
          while (j < n && /\s/.test(src[j])) j++;
          if (src[j] === '<') { const e = src.indexOf('>', j); const k = e < 0 ? n : e + 1; toks.push({ t: 'path', v: src.slice(j, k), from: j, to: k }); i = k; }
        }
        continue;
      }
      const two = src.slice(i, i + 2);
      if (['<=', '>=', '==', '!=', '&&', '||'].includes(two)) { toks.push({ t: 'op', v: two, from: i, to: i + 2 }); i += 2; continue; }
      toks.push({ t: 'op', v: c, from: i, to: i + 1 });
      i++;
    }
    return toks;
  }

  // ---------- Anweisungen ----------
  const BOOLEAN = new Set(['union', 'difference', 'intersection', 'hull', 'minkowski', 'render', 'group']);
  const TRANSFORM = new Set(['translate', 'rotate', 'scale', 'mirror', 'multmatrix', 'color', 'resize', 'offset',
    'linear_extrude', 'rotate_extrude', 'projection']);
  const CONTROL = new Set(['for', 'intersection_for', 'let', 'each', 'assign']);
  const NO_OBJECT = new Set(['echo', 'assert', 'children', 'parent_module']);
  const PRIMITIVES = new Set(['cube', 'sphere', 'cylinder', 'polyhedron', 'square', 'circle', 'polygon', 'text', 'import', 'surface']);

  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    let error = null;
    const peek = (o) => toks[p + (o || 0)];
    const isOp = (tk, v) => tk && tk.t === 'op' && tk.v === v;

    // Überspringt einen Ausdruck bis , ) ] ; auf Ebene 0
    function skipExpr(stops) {
      let depth = 0;
      while (p < toks.length) {
        const tk = toks[p];
        if (tk.t === 'op') {
          if (depth === 0 && stops.includes(tk.v)) return;
          if ('([{'.includes(tk.v)) depth++;
          else if (')]}'.includes(tk.v)) { if (depth === 0) return; depth--; }
        }
        p++;
      }
    }
    function value(a, b) { // Token a..b-1 einordnen
      const ts = toks.slice(a, b);
      if (!ts.length) return { kind: 'expr', text: '' };
      const from = ts[0].from;
      const to = ts[ts.length - 1].to;
      const text = src.slice(from, to);
      if (ts.length === 1 && ts[0].t === 'num') return { kind: 'number', value: Number(ts[0].v), from, to, text };
      if (ts.length === 2 && ts[0].t === 'op' && (ts[0].v === '-' || ts[0].v === '+') && ts[1].t === 'num' && ts[1].from === ts[0].to) {
        return { kind: 'number', value: Number(text), from, to, text };
      }
      if (ts.length === 1 && ts[0].t === 'id') {
        if (ts[0].v === 'true' || ts[0].v === 'false') return { kind: 'bool', value: ts[0].v === 'true', from, to, text };
        if (ts[0].v === 'undef') return { kind: 'expr', from, to, text };
        return { kind: 'variable', ref: ts[0].v, from, to, text };
      }
      if (ts.length === 1 && ts[0].t === 'str') return { kind: 'string', from, to, text };
      if (isOp(ts[0], '[') && isOp(ts[ts.length - 1], ']')) {
        // Vektor: Elemente auf Ebene 1 trennen
        const items = [];
        let depth = 0;
        let s = 1;
        let ok = true;
        for (let k = 1; k < ts.length; k++) {
          const tk = ts[k];
          if (tk.t === 'op' && '([{'.includes(tk.v)) depth++;
          else if (tk.t === 'op' && ')]}'.includes(tk.v)) {
            if (depth === 0 && k === ts.length - 1) { if (k > s) items.push([s, k]); break; }
            depth--;
          } else if (tk.t === 'op' && depth === 0 && tk.v === ',') { items.push([s, k]); s = k + 1; } else if (tk.t === 'op' && depth === 0 && tk.v === ':') ok = false;
        }
        if (ok) return { kind: 'vector', items: items.map(([x, y]) => value(a + x, a + y)), from, to, text };
      }
      return { kind: 'expr', from, to, text };
    }
    // ( … ) eines Aufrufs → Argumente
    function args() {
      const open = toks[p++]; // (
      const list = [];
      let pos = 0;
      while (p < toks.length && !isOp(peek(), ')')) {
        let name = null;
        let nameFrom = null;
        if (peek().t === 'id' && isOp(peek(1), '=')) { name = peek().v; nameFrom = peek().from; p += 2; }
        const a = p;
        skipExpr([',', ')']);
        const v = value(a, p);
        if (v.from === undefined) { v.from = toks[p - 1] ? toks[p - 1].to : open.to; v.to = v.from; }
        list.push(Object.assign(v, { name, pos: name ? null : pos++, argFrom: nameFrom != null ? nameFrom : v.from }));
        if (isOp(peek(), ',')) p++;
      }
      const close = toks[p];
      if (!close) throw new Error(L.errParen);
      p++;
      return { list, open: open.from, close: close.from };
    }

    function statement(parent) {
      const tk = peek();
      if (!tk) return null;
      const node = { from: tk.from, parent, children: [] };
      if (isOp(tk, ';')) { p++; node.type = 'empty'; node.to = tk.to; return node; }
      if (isOp(tk, '{')) {
        p++;
        node.type = 'block';
        while (p < toks.length && !isOp(peek(), '}')) { const s = statement(node); if (s) node.children.push(s); }
        if (!peek()) throw new Error(L.errBrace);
        node.to = toks[p++].to;
        return node;
      }
      // Modifikatoren ! # % *
      let modifier = '';
      while (peek() && peek().t === 'op' && '!#%*'.includes(peek().v)) { modifier += peek().v; p++; }
      const t2 = peek();
      if (!t2) throw new Error(L.errIncomplete);
      if (t2.t === 'id' && (t2.v === 'module' || t2.v === 'function')) {
        node.type = t2.v;
        node.name = peek(1) && peek(1).v;
        node.kwFrom = t2.from;
        p += 2;
        if (isOp(peek(), '(')) args();
        if (t2.v === 'function') { skipExpr([';']); node.to = toks[p] ? toks[p].to : src.length; p++; return node; }
        const body = statement(node);
        node.body = body;
        node.to = body ? body.to : t2.to;
        return node;
      }
      if (t2.t === 'id' && (t2.v === 'include' || t2.v === 'use')) {
        node.type = 'include';
        p++;
        if (peek() && peek().t === 'path') p++;
        if (isOp(peek(), ';')) p++;
        node.to = toks[p - 1].to;
        return node;
      }
      if (t2.t === 'id' && isOp(peek(1), '=')) {
        node.type = 'assign';
        node.name = t2.v;
        p += 2;
        const a = p;
        skipExpr([';']);
        node.value = value(a, p);
        if (!isOp(peek(), ';')) throw new Error(L.errSemicolon.replace('{name}', t2.v));
        node.to = toks[p++].to;
        return node;
      }
      if (t2.t === 'id' && t2.v === 'if' && isOp(peek(1), '(')) {
        node.type = 'if';
        node.modifier = modifier;
        node.kwFrom = t2.from;
        p++;
        const ar = args();
        node.headTo = toks[p - 1].to;
        node.cond = src.slice(ar.open + 1, ar.close);
        const then = statement(node);
        node.children.push(then);
        node.thenStmt = then;
        if (peek() && peek().t === 'id' && peek().v === 'else') {
          p++;
          const els = statement(node);
          node.children.push(els);
          node.elseStmt = els;
        }
        node.to = node.children[node.children.length - 1].to;
        return node;
      }
      if (t2.t === 'id' && isOp(peek(1), '(')) {
        node.type = 'call';
        node.modifier = modifier;
        node.name = t2.v;
        node.nameFrom = t2.from;
        node.kwFrom = t2.from;
        p++;
        const ar = args();
        node.args = ar.list;
        node.open = ar.open;
        node.close = ar.close;
        if (isOp(peek(), ';')) { node.to = toks[p++].to; return node; }
        const child = statement(node);
        if (child) node.children.push(child);
        node.child = child;
        node.to = child ? child.to : node.close + 1;
        return node;
      }
      throw new Error(L.errUnexpected.replace('{tok}', t2.v));
    }

    const top = { type: 'root', children: [], from: 0, to: src.length };
    try {
      while (p < toks.length) {
        const s = statement(top);
        if (s) top.children.push(s);
      }
    } catch (e) {
      error = e.message;
    }
    return { root: top, error, src };
  }

  // ---------- Objekte sammeln ----------
  function isObjectCall(n, modules) {
    if (n.type !== 'call') return false;
    if (PRIMITIVES.has(n.name)) return true;
    if (BOOLEAN.has(n.name) || TRANSFORM.has(n.name) || CONTROL.has(n.name) || NO_OBJECT.has(n.name)) return false;
    return modules.has(n.name) || !n.child; // eigenes Modul (oder unbekannter Aufruf ohne Kinder)
  }

  // Liefert { objects, tree, assigns, error }. Objekte nur außerhalb von Modul-Definitionen.
  // tree: für die Anzeige – Knoten { kind: 'object'|'group', label/name, index, depth, subtract }
  function analyze(src) {
    const { root, error } = parse(src);
    const modules = new Set();
    const assigns = new Map(); // Name → letzte Zuweisung (oberste Ebene)
    for (const s of root.children) {
      if (s.type === 'module') modules.add(s.name);
      if (s.type === 'assign') assigns.set(s.name, s);
    }
    const objects = [];
    const tree = [];
    // 10q: mit * deaktivierte Teile werden nicht mehr übersprungen, sondern als hidden markiert (Baum zeigt sie grau)
    function walk(n, depth, subtract, hidden) {
      if (!n) return;
      if (n.type === 'module' || n.type === 'function' || n.type === 'assign' || n.type === 'include' || n.type === 'empty') return;
      if (n.type === 'block') { n.children.forEach((c) => walk(c, depth, subtract, hidden)); return; }
      if (n.modifier && n.modifier.includes('*')) hidden = true;
      if (n.type === 'call' && isObjectCall(n, modules)) {
        const obj = { index: objects.length, node: n, name: n.name, chain: chainOf(n), subtract, hidden };
        objects.push(obj);
        tree.push({ kind: 'object', index: obj.index, depth, subtract, hidden });
        return;
      }
      if (n.type === 'call' && TRANSFORM.has(n.name)) { walk(n.child, depth, subtract, hidden); return; }
      if (n.type === 'call' && BOOLEAN.has(n.name)) {
        tree.push({ kind: 'group', name: n.name, depth, subtract, hidden });
        kidsOfCall(n).forEach((c, i) => walk(c, depth + 1, n.name === 'difference' && i > 0, hidden));
        return;
      }
      if (n.type === 'call' && CONTROL.has(n.name)) {
        tree.push({ kind: 'group', name: n.name, depth, subtract, hidden });
        walk(n.child, depth + 1, subtract, hidden);
        return;
      }
      if (n.type === 'if') {
        tree.push({ kind: 'group', name: 'if', depth, subtract, hidden });
        n.children.forEach((c) => walk(c, depth + 1, subtract, hidden));
        return;
      }
      if (n.type === 'call') walk(n.child, depth, subtract, hidden);
    }
    root.children.forEach((c) => walk(c, 0, false, false));
    return { objects, tree, assigns, modules, error, root };
  }

  // Kinder einer Anweisung mit Block oder einzelnem Kind (leere Anweisungen ausgelassen)
  function kidsOfCall(n) {
    if (!n.child) return [];
    return n.child.type === 'block' ? n.child.children.filter((c) => c.type !== 'empty') : [n.child];
  }

  // Transformationen direkt vor dem Objekt (nur solche, deren einziges Kind die Kette ist), von außen nach innen
  function chainOf(n) {
    const chain = [];
    let cur = n;
    let par = n.parent;
    while (par) {
      if (par.type === 'block') {
        const kids = par.children.filter((c) => c.type !== 'empty');
        if (kids.length !== 1) break;
        cur = par;
        par = par.parent;
        continue;
      }
      if (par.type === 'call' && TRANSFORM.has(par.name) && par.child === cur && !par.modifier) {
        chain.unshift(par);
        cur = par;
        par = par.parent;
        continue;
      }
      break;
    }
    return chain;
  }

  // Argument nach Name oder Position (Positionsnummer unter den unbenannten)
  function getArg(call, name, pos) {
    if (!call || !call.args) return null;
    const named = call.args.find((a) => a.name === name);
    if (named) return named;
    if (pos == null) return null;
    return call.args.find((a) => a.pos === pos) || null;
  }

  // Text zum Einfügen eines benannten Arguments ans Ende der Argumentliste
  function insertArg(call, name, text) {
    const last = call.args.filter((a) => a.text !== '' || a.name).pop();
    if (!last) return { from: call.open + 1, to: call.close, insert: name + ' = ' + text };
    return { from: last.to, to: last.to, insert: ', ' + name + ' = ' + text };
  }

  // Wie oft ein Name als Wort im Code vorkommt (ohne Zuweisungen) – für den Hinweis „wird auch woanders benutzt“
  function usageCount(src, name) {
    return tokenize(src).filter((t, i, all) => t.t === 'id' && t.v === name && !(all[i + 1] && all[i + 1].t === 'op' && all[i + 1].v === '=')).length;
  }

  // ---------- Code nur für das gewählte Objekt (Hervorhebung) ----------
  // Behält Zuweisungen, Modul-/Funktionsdefinitionen und include/use sowie die Transformationen auf dem Weg zum Objekt;
  // Geschwister (z. B. der Körper bei difference) werden weggelassen.
  function highlightCode(src, index) {
    const a = analyze(src);
    const obj = a.objects[index];
    if (!obj) return null;
    return highlightAst(src, a, obj.node);
  }
  // Wie highlightCode, Ziel ist ein beliebiger Knoten (Objekt, Gruppe, if …); a = analyze-Ergebnis (braucht nur root)
  function highlightAst(src, a, target) { // a wird nicht gebraucht (Wurzel über parent), bleibt für Aufrufer gleich
    let top = target;
    while (top.parent && top.parent.type !== 'root') top = top.parent;
    const rootNode = top.parent;
    const path = [];
    for (let n = target; n && n.type !== 'root'; n = n.parent) path.unshift(n);
    const obj = { node: target };
    const out = [];
    for (const s of rootNode.children) {
      if (s === path[0]) continue;
      if (['assign', 'module', 'function', 'include'].includes(s.type)) out.push(src.slice(s.from, s.to));
    }
    function emit(i) {
      const n = path[i];
      if (n === obj.node) return src.slice(n.kwFrom != null ? n.kwFrom : n.from, n.to);
      const next = path[i + 1];
      if (n.type === 'block') return emit(i + 1);
      if (n.type === 'if') {
        const head = 'if (' + n.cond + ')';
        return next === n.thenStmt ? head + ' ' + emit(i + 1) : head + ' {} else ' + emit(i + 1);
      }
      if (n.type === 'call') {
        if (BOOLEAN.has(n.name)) return emit(i + 1);
        return src.slice(n.nameFrom, n.close + 1) + ' ' + emit(i + 1);
      }
      return emit(i + 1);
    }
    out.push(emit(0));
    return out.join('\n') + '\n';
  }

  // ---------- Objekt-Editor: Felder eines Objekts ----------
  const QUALITY = new Set(['sphere', 'cylinder', 'circle', 'fase_zylinder', 'rund_zylinder', 'rund_wuerfel']);

  // ---------- Kanten (7e.2): Quader/Zylinder ↔ Bibliotheksmodule mit Fase oder Abrundung (scriptscad.scad) ----------
  const EDGE = { cube: ['box', 'none'], fase_wuerfel: ['box', 'fase'], rund_wuerfel: ['box', 'rund'],
    cylinder: ['cyl', 'none'], fase_zylinder: ['cyl', 'fase'], rund_zylinder: ['cyl', 'rund'] };
  const EDGE_CALL = { box: { none: 'cube', fase: 'fase_wuerfel', rund: 'rund_wuerfel' }, cyl: { none: 'cylinder', fase: 'fase_zylinder', rund: 'rund_zylinder' } };
  const EDGE_DEF = { box: { fase: 1, rund: 2 }, cyl: { fase: 1, rund: 1 } }; // Standardwerte der Bibliothek
  const LIB_USE = /^[ \t]*(use|include)[ \t]*<[^>]*scriptscad\.scad[ \t]*>/m;

  // Bisherige Form als Texte (für den Umbau); null = nicht umbaubar (z. B. Kegel)
  function edgeShape(n) {
    const e = EDGE[n.name];
    if (!e) return null;
    const [fam, kind] = e;
    const t = (a) => (a ? a.text : null);
    const fn = t(getArg(n, '$fn', null));
    if (fam === 'box') {
      const size = kind === 'none' ? getArg(n, 'size', 0) : getArg(n, 'groesse', 0);
      const amount = kind === 'fase' ? getArg(n, 'fase', 1) : kind === 'rund' ? getArg(n, 'r', 1) : null;
      return { fam, kind, amount, size: t(size) || '1', center: t(getArg(n, 'center', kind === 'none' ? 1 : 2)),
        seiten: kind === 'rund' ? t(getArg(n, 'nur_seiten', 3)) : null, fn };
    }
    if (kind === 'none') {
      if (['r1', 'r2', 'd1', 'd2'].some((k) => getArg(n, k, null)) || n.args.some((a) => a.pos === 1)) return null; // Kegel (cylinder(h, r1, r2))
      const r = getArg(n, 'r', null);
      const d = getArg(n, 'd', null);
      let dt = '2';
      if (d) dt = d.text;
      else if (r) dt = r.kind === 'number' ? fmtNum(2 * r.value) : '2 * ' + (r.kind === 'variable' ? r.text : '(' + r.text + ')');
      return { fam, kind, amount: null, h: t(getArg(n, 'h', 0)) || '1', d: dt, center: t(getArg(n, 'center', 3)), fn };
    }
    return { fam, kind, amount: getArg(n, kind === 'fase' ? 'fase' : 'r', 2), d: t(getArg(n, 'd', 0)) || '2', h: t(getArg(n, 'h', 1)) || '1',
      oben: t(getArg(n, 'oben', 3)), unten: t(getArg(n, 'unten', 4)), center: t(getArg(n, 'center', 5)), fn };
  }
  // Neuer Aufruf als Text (kind = none|fase|rund, amt = Text der Fase bzw. des Radius)
  function edgeCall(sh, kind, amt) {
    const a = [];
    const amtArg = () => { if (kind !== 'none') a.push((kind === 'fase' ? 'fase = ' : 'r = ') + amt); };
    if (sh.fam === 'box') {
      a.push(sh.size);
      amtArg();
      if (sh.center) a.push('center = ' + sh.center);
      if (kind === 'rund' && sh.seiten) a.push('nur_seiten = ' + sh.seiten);
    } else {
      if (kind === 'none') a.push('h = ' + sh.h, 'd = ' + sh.d);
      else a.push('d = ' + sh.d, 'h = ' + sh.h);
      amtArg();
      if (kind !== 'none' && sh.oben) a.push('oben = ' + sh.oben);
      if (kind !== 'none' && sh.unten) a.push('unten = ' + sh.unten);
      if (sh.center) a.push('center = ' + sh.center);
    }
    if (sh.fn) a.push('$fn = ' + sh.fn);
    return EDGE_CALL[sh.fam][kind] + '(' + a.join(', ') + ')';
  }

  function decimals(t) { const i = String(t).indexOf('.'); return i < 0 || /e/i.test(String(t)) ? 0 : String(t).length - i - 1; }
  function fmtNum(x) {
    let s = (Math.round(Number(x) * 1e6) / 1e6).toFixed(6);
    s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  }
  function stepOf(text) { const d = decimals(text); return d ? Math.max(Math.pow(10, -Math.min(d, 2)), 0.01) : 1; }

  // Wert-Knoten → bearbeitbares Ziel (Zahl direkt oder Zahl-Variable oben in der Datei)
  function resolveNum(v, ctx) {
    if (!v) return null;
    if (v.kind === 'number') return { value: v.value, from: v.from, to: v.to, text: v.text };
    if (v.kind === 'bool') return { value: v.value, from: v.from, to: v.to, text: v.text, bool: true };
    if (v.kind === 'variable') {
      const asg = ctx.assigns.get(v.ref);
      if (asg && (asg.value.kind === 'number' || asg.value.kind === 'bool')) {
        const r = resolveNum(asg.value, ctx);
        return Object.assign(r, { varName: v.ref, uses: usageCount(ctx.src, v.ref) });
      }
    }
    return null;
  }
  // Vektor (direkt oder als Variable) → Liste von Elementen
  function resolveVec(v, ctx) {
    if (!v) return null;
    if (v.kind === 'vector') return { items: v.items };
    if (v.kind === 'variable') {
      const asg = ctx.assigns.get(v.ref);
      if (asg && asg.value.kind === 'vector') return { items: asg.value.items, varName: v.ref, uses: usageCount(ctx.src, v.ref) };
    }
    return null;
  }

  // Erzeugt Felder; jedes Feld hat apply(wert) → Liste von Änderungen {from, to, insert}
  function fieldsFor(src, index) {
    const a = analyze(src);
    const obj = a.objects[index];
    if (!obj) return null;
    const ctx = { assigns: a.assigns, src };
    const n = obj.node;
    const groups = [];
    const mk = (key, label, v, opts) => {
      opts = opts || {};
      const r = resolveNum(v, ctx);
      const f = { key, label, step: opts.step || 1, min: opts.min, max: opts.max };
      if (r) {
        Object.assign(f, { value: r.value, type: r.bool ? 'bool' : 'number', editable: true, varName: r.varName || null, uses: r.uses || 0 });
        if (!r.bool && !opts.step) f.step = stepOf(r.text);
        f.apply = (val) => [{ from: r.from, to: r.to, insert: r.bool ? String(!!val) : fmtNum(val) }];
      } else if (v) {
        Object.assign(f, { type: 'number', editable: false, text: v.text });
      } else if (opts.insert) {
        Object.assign(f, { value: opts.def, type: opts.bool ? 'bool' : 'number', editable: true, missing: true, apply: opts.insert });
      } else return null;
      return f;
    };
    const vecFields = (keyBase, labels, v, opts) => {
      const rv = resolveVec(v, ctx);
      if (!rv) return null;
      const out = [];
      rv.items.forEach((it, i) => {
        if (i >= labels.length) return;
        const f = mk(keyBase + '.' + i, labels[i], it, opts);
        if (f) { if (rv.varName) { f.varName = rv.varName; f.uses = rv.uses; } out.push(f); }
      });
      return out;
    };

    // Position und Drehung aus der Kette
    const chain = obj.chain;
    const outer = chain.length ? chain[0] : n;
    const tr = chain.find((c) => c.name === 'translate');
    const ro = chain.find((c) => c.name === 'rotate');
    const XYZ = ['X', 'Y', 'Z'];
    const posFields = [];
    if (tr) {
      const v = getArg(tr, 'v', 0);
      const vf = vecFields('pos', XYZ, v, { step: 1 });
      if (vf) posFields.push(...vf);
      else if (v) posFields.push({ key: 'pos', label: 'XYZ', type: 'number', editable: false, text: v.text });
    } else {
      XYZ.forEach((l, i) => posFields.push({ key: 'pos.' + i, label: l, value: 0, type: 'number', step: 1, editable: true, missing: true,
        apply: (val) => { const p = [0, 0, 0]; p[i] = val; return [{ from: outer.from, to: outer.from, insert: 'translate([' + p.map(fmtNum).join(', ') + ']) ' }]; } }));
    }
    groups.push({ id: 'pos', fields: posFields });
    const rotFields = [];
    if (ro) {
      const v = getArg(ro, 'a', 0);
      const vf = vecFields('rot', XYZ, v, { step: 1 });
      if (vf) rotFields.push(...vf);
      else { const f = mk('rot.2', 'Z', v, { step: 1 }); if (f) rotFields.push(f); }
    } else {
      const at = n.from; // direkt vor dem Objekt
      XYZ.forEach((l, i) => rotFields.push({ key: 'rot.' + i, label: l, value: 0, type: 'number', step: 1, editable: true, missing: true,
        apply: (val) => { const p = [0, 0, 0]; p[i] = val; return [{ from: at, to: at, insert: 'rotate([' + p.map(fmtNum).join(', ') + ']) ' }]; } }));
    }
    groups.push({ id: 'rot', fields: rotFields });

    // Maße je Grundform
    const ins = (name, text) => () => [insertArg(n, name, text)];
    const insNum = (name) => (val) => [insertArg(n, name, fmtNum(val))];
    const dim = [];
    const push = (f) => { if (f) dim.push(f); };
    const sizeLike = (labels3, labelS, argName, centerPos) => {
      argName = argName || 'size';
      const v = getArg(n, argName, 0);
      const vf = vecFields('size', labels3, v, { min: 0 });
      if (vf) dim.push(...vf);
      else push(mk('size', labelS, v, { min: 0, def: 1, insert: insNum(argName) }));
      push(mk('center', L.centered, getArg(n, 'center', centerPos || 1), { bool: true, def: false, insert: (val) => [insertArg(n, 'center', String(!!val))] }));
    };
    const radius = (pos) => {
      const d = getArg(n, 'd', null);
      if (d) push(mk('d', L.diameter, d, { min: 0 }));
      else push(mk('r', L.radius, getArg(n, 'r', pos), { min: 0, def: 1, insert: insNum('r') }));
    };
    if (n.name === 'cube') sizeLike([L.width, L.depth, L.height], L.edgeLen);
    else if (n.name === 'fase_wuerfel' || n.name === 'rund_wuerfel') sizeLike([L.width, L.depth, L.height], L.edgeLen, 'groesse', 2);
    else if (n.name === 'fase_zylinder' || n.name === 'rund_zylinder') {
      push(mk('h', L.height, getArg(n, 'h', 1), { min: 0, def: 1, insert: insNum('h') }));
      const dv = getArg(n, 'd', 0);
      const twice = dv && /^2\s*\*\s*([A-Za-z_]\w*)$/.exec(dv.text); // d = 2 * radius (aus dem Umbau eines Zylinders mit r = Variable)
      const rv = twice && resolveNum({ kind: 'variable', ref: twice[1] }, ctx);
      if (rv && !rv.bool) {
        push({ key: 'd', label: L.diameter, value: 2 * rv.value, type: 'number', step: stepOf(rv.text), min: 0, editable: true,
          varName: rv.varName, uses: rv.uses, apply: (val) => [{ from: rv.from, to: rv.to, insert: fmtNum(val / 2) }] });
      } else push(mk('d', L.diameter, dv, { min: 0, def: 2, insert: insNum('d') }));
      push(mk('center', L.centered, getArg(n, 'center', 5), { bool: true, def: false, insert: (val) => [insertArg(n, 'center', String(!!val))] }));
    }
    else if (n.name === 'square') sizeLike([L.width, L.depth], L.edgeLen);
    else if (n.name === 'sphere' || n.name === 'circle') radius(0);
    else if (n.name === 'cylinder') {
      push(mk('h', L.height, getArg(n, 'h', 0), { min: 0, def: 1, insert: insNum('h') }));
      const named = ['r', 'd', 'r1', 'r2', 'd1', 'd2'].filter((k) => getArg(n, k, null));
      const p1 = getArg(n, 'r1', 1);
      const p2 = getArg(n, 'r2', 2);
      const LBL = { r: L.radius, d: L.diameter, r1: L.rBottom, r2: L.rTop, d1: L.dBottom, d2: L.dTop };
      if (named.length) named.forEach((k) => push(mk(k, LBL[k], getArg(n, k, null), { min: 0 })));
      else if (p1) { push(mk('r1', LBL.r1, p1, { min: 0 })); if (p2) push(mk('r2', LBL.r2, p2, { min: 0 })); }
      else push(mk('r', L.radius, null, { min: 0, def: 1, insert: insNum('r') }));
      push(mk('center', L.centered, getArg(n, 'center', 3), { bool: true, def: false, insert: (val) => [insertArg(n, 'center', String(!!val))] }));
    } else {
      // Allgemein: alle Zahlen-/Variablen-/Vektor-Argumente (z. B. eigene Module)
      n.args.forEach((arg, i) => {
        const label = arg.name || L.value + ' ' + (i + 1);
        if (arg.kind === 'vector' || (arg.kind === 'variable' && resolveVec(arg, ctx))) {
          const vf = vecFields('a' + i, ['1', '2', '3', '4', '5', '6'].map((k) => label + ' ' + k), arg, {});
          if (vf) dim.push(...vf);
        } else if (!/^\$/.test(arg.name || '')) push(mk('a' + i, label, arg, {}));
      });
    }
    groups.push({ id: 'dim', fields: dim });

    // Kanten: Fase / Abrundung (Umbau zu fase_wuerfel, rund_zylinder … + use <scriptscad.scad>)
    const sh = edgeShape(n);
    if (sh) {
      const ef = [];
      const conv = (kind, amt) => {
        const ch = [{ from: n.nameFrom, to: n.close + 1, insert: edgeCall(sh, kind, amt) }];
        if (kind !== 'none' && !LIB_USE.test(src)) ch.push({ from: 0, to: 0, insert: 'use <scriptscad.scad>\n' });
        return ch;
      };
      for (const k of ['fase', 'rund']) {
        const key = 'edge.' + k;
        const label = k === 'fase' ? L.chamfer : L.fillet;
        if (sh.kind === k) {
          const r = resolveNum(sh.amount, ctx);
          if (sh.amount && (!r || r.bool)) { ef.push({ key, label, type: 'number', editable: false, text: sh.amount.text }); continue; }
          const linked = !!(r && r.varName);
          ef.push({ key, label, value: r ? r.value : EDGE_DEF[sh.fam][k], type: 'number', step: 0.5, min: linked && k === 'rund' ? 0.1 : 0,
            editable: true, varName: linked ? r.varName : null, uses: linked ? r.uses : 0,
            apply: (v) => {
              if (v <= 0 && !linked) return conv('none');
              if (r) return [{ from: r.from, to: r.to, insert: fmtNum(v) }];
              return [insertArg(n, k === 'fase' ? 'fase' : 'r', fmtNum(v))];
            } });
        } else {
          ef.push({ key, label, value: 0, type: 'number', step: 0.5, min: 0, editable: true, missing: sh.kind === 'none',
            apply: (v) => (v > 0 ? conv(k, fmtNum(v)) : []) });
        }
      }
      if (sh.fam === 'box' && sh.kind === 'rund') {
        const f = mk('edge.seiten', L.vertOnly, getArg(n, 'nur_seiten', 3), { bool: true, def: false, insert: (val) => [insertArg(n, 'nur_seiten', String(!!val))] });
        if (f) ef.push(f);
      }
      if (sh.fam === 'cyl' && sh.kind !== 'none') {
        for (const [k, pos, lbl] of [['oben', 3, L.top], ['unten', 4, L.bottom]]) {
          const f = mk('edge.' + k, lbl, getArg(n, k, pos), { bool: true, def: true, insert: (val) => [insertArg(n, k, String(!!val))] });
          if (f) ef.push(f);
        }
      }
      groups.push({ id: 'edge', fields: ef, kind: sh.kind });
    }

    // Qualität ($fn)
    if (QUALITY.has(n.name)) {
      const v = getArg(n, '$fn', null);
      const glob = a.assigns.get('$fn');
      const def = glob && glob.value.kind === 'number' ? glob.value.value : 0;
      const f = mk('fn', L.quality, v, { min: 0, max: 200, step: 1, def, insert: insNum('$fn') });
      if (f && !v) f.inherited = true;
      groups.push({ id: 'quality', fields: f ? [f] : [] });
    }

    // Weitere Transformationen der Kette (z. B. linear_extrude, scale): Zahlen allgemein
    chain.filter((c) => c !== tr && c !== ro).forEach((c) => {
      const ci = chain.indexOf(c);
      const fs = [];
      c.args.forEach((arg, i) => {
        const label = arg.name || L.value + ' ' + (i + 1);
        if (arg.kind === 'vector' || (arg.kind === 'variable' && resolveVec(arg, ctx))) {
          const vf = vecFields('t' + ci + '.' + i, ['X', 'Y', 'Z', '4'].map((k) => label + ' ' + k), arg, {});
          if (vf) fs.push(...vf);
        } else if (arg.kind !== 'string' && !/^\$/.test(arg.name || '')) { const f = mk('t' + ci + '.' + i, label, arg, {}); if (f) fs.push(f); }
      });
      if (fs.length) groups.push({ id: 'chain', title: c.name, fields: fs });
    });

    // Kurzbeschreibung für die Liste
    const val = (f) => (f.editable ? fmtNum(f.value) : f.text.length > 12 ? '…' : f.text);
    let summary = '';
    const g = (k) => dim.find((f) => f.key === k);
    if (n.name === 'cube' || n.name === 'square' || n.name === 'fase_wuerfel' || n.name === 'rund_wuerfel') summary = dim.filter((f) => /^size/.test(f.key)).map(val).join(' × ');
    else if (n.name === 'sphere' || n.name === 'circle') summary = g('d') ? '⌀ ' + val(g('d')) : g('r') ? 'r ' + val(g('r')) : '';
    else if (n.name === 'fase_zylinder' || n.name === 'rund_zylinder') summary = [g('h') && 'h ' + val(g('h')), g('d') && 'd ' + val(g('d'))].filter(Boolean).join(' · ');
    else if (n.name === 'cylinder') summary = [g('h') && 'h ' + val(g('h')), ...dim.filter((f) => /^[rd]/.test(f.key)).map((f) => f.key + ' ' + val(f))].filter(Boolean).join(' · ');
    else summary = n.args.map((x) => x.text).join(', ').slice(0, 40);
    if (sh && sh.kind !== 'none') {
      const ed = groups.find((x) => x.id === 'edge').fields.find((f) => f.key === 'edge.' + sh.kind);
      if (ed) summary += (summary ? ' · ' : '') + ed.label + ' ' + val(ed);
    }
    return { index, name: n.name, title: L.names[n.name] || n.name, summary, subtract: obj.subtract, line: lineOf(src, n.nameFrom), groups };
  }
  function lineOf(src, pos) { let l = 1; for (let i = 0; i < pos; i++) if (src.charCodeAt(i) === 10) l++; return l; }

  // Öffentliche Sicht ohne Funktionen (für Anzeige/Tests)
  function inspect(src, index) {
    const r = fieldsFor(src, index);
    if (!r) return null;
    return Object.assign({}, r, { groups: r.groups.map((gr) => Object.assign({}, gr, { fields: gr.fields.map((f) => { const c = Object.assign({}, f); delete c.apply; return c; }) })) });
  }
  // Wert setzen → { ok, changes } (Änderungen in Positionen des alten Codes, gemeinsam anwenden)
  function setField(src, index, key, value) {
    const r = fieldsFor(src, index);
    if (!r) return { ok: false, error: 'stale' };
    for (const gr of r.groups) {
      const f = gr.fields.find((x) => x.key === key);
      if (!f) continue;
      if (!f.editable) return { ok: false, error: 'readonly' };
      if (f.type === 'number') {
        const num = Number(String(value).trim().replace(',', '.'));
        if (String(value).trim() === '' || !Number.isFinite(num)) return { ok: false, error: 'nan' };
        if (f.min !== undefined && num < f.min) return { ok: false, error: 'range', min: f.min, max: f.max };
        if (f.max !== undefined && num > f.max) return { ok: false, error: 'range', min: f.min, max: f.max };
        value = num;
      }
      return { ok: true, changes: f.apply(value), value };
    }
    return { ok: false, error: 'stale' };
  }
  function applyChanges(src, changes) {
    const sorted = changes.slice().sort((x, y) => y.from - x.from);
    let out = src;
    for (const c of sorted) out = out.slice(0, c.from) + c.insert + out.slice(c.to);
    return out;
  }
  // Struktur-Kennung der Objektliste (ändert sich nicht, wenn nur Zahlen geändert werden)
  function signature(src) {
    const a = analyze(src);
    return a.tree.map((t) => t.kind + t.depth + (t.kind === 'object' ? a.objects[t.index].name + a.objects[t.index].chain.map((c) => c.name).join('') : t.name) + (t.subtract ? '-' : '') + (t.hidden ? '*' : '')).join('|') + (a.error ? '!' : '');
  }

  // ---------- Baum (10q, Phase 1 Feature-Baum) ----------
  // buildTree(src) → { nodes, modules, error, objects }
  //  nodes: verschachtelt { id, kind, name, title, label, displayName, children, subtract, modifier, hidden, hiddenSelf, objIndex?, chain, line, from, to }
  //   kind: object | bool (union/difference/…/hull/minkowski) | for (for/let/each …) | if | else | transform (Transformation mit mehreren Kindern)
  //         | call (unbekannter Aufruf mit Kindern, z. B. BOSL2 diff()) | block ({ … } ohne Aufruf)
  //   id: Pfad der Positionen im Baum, z. B. "0/2/1" – bleibt gleich, wenn sich nur Zahlen ändern (Auswahl/Aufklappen bleiben erhalten)
  //   from/to: ganze Anweisung im Code (mit Modifikator und Kette), line: Zeile ihres Anfangs
  //   chain: eingeklappte Transformationen davor (Namen), z. B. ['translate', 'rotate']
  //  modules: [{ name, line, from }] – Modul-Definitionen (nur lesen, zum Code springen)
  const NAME_LINE = /^[ \t]*\/\/[ \t]*@name[ \t]+(.*?)[ \t]*$/;
  const NAME_INLINE = /\/\*[ \t]*@name[ \t]+(.*?)[ \t]*\*\/[ \t]*$/;
  function lineStarts(src) { const ls = [0]; for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) ls.push(i + 1); return ls; }
  function lineAt(ls, pos) { let lo = 0, hi = ls.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ls[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; }
  // Name-Kommentar direkt vor einer Anweisung: „// @name …“ in der Zeile darüber oder „/* @name … */“ direkt davor
  function nameComment(src, from) {
    const before = src.slice(Math.max(0, src.lastIndexOf('\n', from - 1) + 1), from);
    let m = NAME_INLINE.exec(before);
    if (m) { const at = from - before.length + m.index; return { name: m[1], from: at, to: from, inline: true }; }
    if (before.trim() !== '') return null; // etwas anderes steht davor in der Zeile
    const lineStart = from - before.length;
    if (lineStart === 0) return null;
    const prevStart = src.lastIndexOf('\n', lineStart - 2) + 1;
    const prev = src.slice(prevStart, lineStart - 1);
    m = NAME_LINE.exec(prev);
    if (!m) return null;
    return { name: m[1], from: prevStart, to: lineStart, inline: false };
  }
  // Statement-Kinder eines Knotens (für Blöcke, Aufrufe, if)
  // echo(…); / assert(…); ohne Kind erzeugen keine Geometrie → nicht im Baum
  const silent = (c) => c.type === 'call' && NO_OBJECT.has(c.name) && !c.child;
  function stmtKids(n) {
    if (!n) return [];
    if (n.type === 'block') return n.children.filter((c) => c.type !== 'empty' && c.type !== 'assign' && c.type !== 'module' && c.type !== 'function' && c.type !== 'include' && !silent(c));
    if (n.type === 'call') return kidsOfCall(n).filter((c) => c.type !== 'assign' && !silent(c));
    return [];
  }
  function buildTree(src) {
    const a = analyze(src);
    const ls = lineStarts(src);
    const objIdx = new Map(a.objects.map((o) => [o.node, o.index]));
    const isObj = (n) => n.type === 'call' && objIdx.has(n);
    function make(head, id, subtract, parentHidden) {
      // Durch Transformationen mit genau einem Kind (und Blöcke mit genau einer Anweisung) hindurch → Kette
      let n = head;
      const stmts = [head];
      const chain = [];
      for (;;) {
        if (n.type === 'block') { const k = stmtKids(n); if (k.length !== 1) break; n = k[0]; stmts.push(n); continue; }
        if (n.type === 'call' && TRANSFORM.has(n.name)) { const k = stmtKids(n); if (k.length !== 1) break; chain.push(n.name); n = k[0]; stmts.push(n); continue; }
        if (n.type === 'call' && NO_OBJECT.has(n.name)) { const k = stmtKids(n); if (k.length !== 1) break; n = k[0]; stmts.push(n); continue; } // echo(…) cube(…)
        break;
      }
      const modifier = stmts.map((x) => x.modifier || '').join('');
      const hiddenSelf = modifier.includes('*');
      const hidden = parentHidden || hiddenSelf;
      const nm = nameComment(src, head.from);
      const node = { id, kind: 'block', name: '', chain, children: [], subtract: !!subtract, modifier, hidden, hiddenSelf,
        displayName: nm ? nm.name : '', from: head.from, to: head.to, line: lineAt(ls, head.from), ast: n, head, stmts };
      const kids = (list, sub) => list.forEach((c, i) => node.children.push(make(c, id + '/' + i, sub ? sub(i) : false, hidden)));
      if (isObj(n)) { node.kind = 'object'; node.name = n.name; node.objIndex = objIdx.get(n); }
      else if (n.type === 'call' && BOOLEAN.has(n.name)) { node.kind = 'bool'; node.name = n.name; kids(stmtKids(n), n.name === 'difference' ? (i) => i > 0 : null); }
      else if (n.type === 'call' && CONTROL.has(n.name)) { node.kind = 'for'; node.name = n.name; node.head2 = src.slice(n.nameFrom, n.close + 1); kids(stmtKids(n)); }
      else if (n.type === 'call' && TRANSFORM.has(n.name)) { node.kind = 'transform'; node.name = n.name; kids(stmtKids(n)); }
      else if (n.type === 'call') { node.kind = 'call'; node.name = n.name; kids(stmtKids(n)); }
      else if (n.type === 'if') {
        node.kind = 'if'; node.name = 'if'; node.head2 = 'if (' + n.cond + ')';
        const thenKids = n.thenStmt && n.thenStmt.type === 'block' ? stmtKids(n.thenStmt) : n.thenStmt ? [n.thenStmt] : [];
        kids(thenKids);
        if (n.elseStmt) {
          const e = n.elseStmt;
          const el = { id: id + '/' + thenKids.length, kind: 'else', name: 'else', chain: [], children: [], subtract: false, modifier: '', hidden, hiddenSelf: false,
            displayName: '', title: 'else', label: 'else', from: e.from, to: e.to, line: lineAt(ls, e.from), ast: e, head: e, stmts: [e] };
          const ek = e.type === 'block' ? stmtKids(e) : [e];
          ek.forEach((c, i) => el.children.push(make(c, el.id + '/' + i, false, hidden)));
          node.children.push(el);
        }
      } else if (n.type === 'block') { node.kind = 'block'; kids(stmtKids(n)); }
      node.title = node.kind === 'object' ? (L.names[node.name] || node.name) : node.name;
      node.label = node.displayName || node.title;
      return node;
    }
    const top = a.root.children.filter((c) => !['assign', 'module', 'function', 'include', 'empty'].includes(c.type) && !silent(c));
    const nodes = top.map((c, i) => make(c, String(i), false, false));
    const modules = a.root.children.filter((c) => c.type === 'module').map((m) => ({ name: m.name, line: lineAt(ls, m.from), from: m.from }));
    return { nodes, modules, error: a.error, objects: a.objects };
  }
  function eachNode(nodes, fn) { for (const n of nodes) { fn(n); eachNode(n.children, fn); } }
  function findNode(tree, id) { let r = null; eachNode(tree.nodes, (n) => { if (n.id === id) r = n; }); return r; }
  // Innerster Knoten, der die Code-Stelle pos enthält (Code-Cursor → Baum)
  function nodeAt(tree, pos) {
    let best = null;
    eachNode(tree.nodes, (n) => { if (pos >= n.from && pos <= n.to && (!best || n.to - n.from <= best.to - best.from)) best = n; });
    return best;
  }
  // Struktur-Kennung des Baums: ändert sich bei Aufbau, Namen, Modifikatoren – nicht bei Zahlen
  function treeSignature(src) {
    const t = buildTree(src);
    const parts = [];
    eachNode(t.nodes, (n) => parts.push(n.id + n.kind + n.name + n.chain.join('') + (n.subtract ? '-' : '') + n.modifier + (n.hidden ? 'h' : '') + '«' + n.displayName + '»'));
    return parts.join('|') + '#' + t.modules.map((m) => m.name).join(',') + (t.error ? '!' + t.error : '');
  }

  // Sichtbarkeit (10q): genau ein Modifikator je Knoten – vorhandene auf dem Weg (Kette) werden entfernt.
  // mod: '' (normal) | '*' (ausblenden) | '!' (nur dieses zeigen) | '#' (hervorheben) | '%' (durchsichtig)
  function setModifier(src, id, mod) {
    const t = buildTree(src);
    const node = findNode(t, id);
    if (!node || node.kind === 'else') return { ok: false, error: 'stale' };
    if (!['', '*', '!', '#', '%'].includes(mod)) return { ok: false, error: 'mod' };
    const changes = [];
    for (const s of node.stmts) {
      if (s.kwFrom == null) continue;
      if (s === node.head) changes.push({ from: s.from, to: s.kwFrom, insert: mod });
      else if (s.modifier) changes.push({ from: s.from, to: s.kwFrom, insert: '' });
    }
    if (!changes.length) return { ok: false, error: 'stale' };
    return { ok: true, changes };
  }
  // Umbenennen (10q): Kommentar „// @name …“ über der Anweisung (bzw. „/* @name … */“, wenn davor schon Code steht).
  // Leerer Name entfernt den Kommentar. OpenSCAD selbst ignoriert ihn.
  function setName(src, id, name) {
    const t = buildTree(src);
    const node = findNode(t, id);
    if (!node || node.kind === 'else') return { ok: false, error: 'stale' };
    name = String(name || '').replace(/[\r\n]+/g, ' ').replace(/\*\//g, '* /').trim().slice(0, 80);
    const old = nameComment(src, node.from);
    if (old) {
      if (!name) return { ok: true, changes: [{ from: old.from, to: old.to, insert: '' }] };
      const text = src.slice(old.from, old.to);
      const at = text.indexOf(old.name, text.indexOf('@name') + 5);
      return { ok: true, changes: [{ from: old.from + at, to: old.from + at + old.name.length, insert: name }] };
    }
    if (!name) return { ok: true, changes: [] };
    const lineStart = src.lastIndexOf('\n', node.from - 1) + 1;
    const before = src.slice(lineStart, node.from);
    if (before.trim() === '') return { ok: true, changes: [{ from: lineStart, to: lineStart, insert: before + '// @name ' + name + '\n' }] };
    return { ok: true, changes: [{ from: node.from, to: node.from, insert: '/* @name ' + name + ' */ ' }] };
  }
  // Hervorhebung eines Baumknotens (wie highlightCode für ein Objekt, aber auch für Gruppen): Weg dorthin + der ganze Knoten
  function highlightNode(src, id) {
    const t = buildTree(src);
    const node = findNode(t, id);
    if (!node) return null;
    if (node.kind === 'object') return highlightCode(src, node.objIndex);
    return highlightAst(src, t, node.head);
  }
  // ---------- Baum-Aktionen (10q.2, Phase 2): alles als Codeänderung {from, to, insert} auf dem alten Code ----------
  // Ergebnis immer { ok, changes, … } bzw. { ok: false, error }. Einrückung und Formatierung der Umgebung werden übernommen,
  // Ausdrücke werden nur verschoben, nie durch Zahlen ersetzt.
  const SHAPES = {
    cube: 'cube([10, 10, 10]);',
    cylinder: 'cylinder(h = 10, r = 5);',
    sphere: 'sphere(r = 5);',
    text: 'linear_extrude(height = 2) text("Text", size = 8);',
  };
  function lineStartOf(src, pos) { return src.lastIndexOf('\n', pos - 1) + 1; }
  function lineIndent(src, pos) { const ls = lineStartOf(src, pos); return /^[ \t]*/.exec(src.slice(ls))[0]; }
  function indentUnit(src) {
    const m = /\n([ \t]+)\S/.exec('\n' + src);
    if (!m) return '  ';
    if (m[1][0] === '\t') return '\t';
    return m[1].length >= 2 && m[1].length <= 4 ? ' '.repeat(m[1].length) : '  ';
  }
  // Folgezeilen eines Textes von einer Einrückung auf eine andere umsetzen (erste Zeile setzt der Aufrufer)
  function reindent(text, from, to) {
    if (from === to) return text;
    return text.split('\n').map((l, i) => (i === 0 ? l : l.startsWith(from) ? to + l.slice(from.length) : l.trim() ? to + l.replace(/^[ \t]*/, '') : l)).join('\n');
  }
  // Anweisung samt Name-Kommentar: Text, Einrückung und Bereich zum Entfernen
  function segment(src, node) {
    let start = node.from;
    const nm = nameComment(src, node.from);
    if (nm) start = nm.from;
    const ls = lineStartOf(src, start);
    const lineMode = src.slice(ls, start).trim() === '';
    let le = src.indexOf('\n', node.to);
    if (le < 0) le = src.length;
    const rest = src.slice(node.to, le);
    const whole = lineMode && /^\s*(\/\/.*)?$/.test(rest);
    const tail = whole && rest.trim() ? ' ' + rest.trim() : '';
    const text = src.slice(start, node.to) + tail;
    const indent = lineIndent(src, node.from);
    let removeFrom, removeTo;
    if (whole) { removeFrom = ls; removeTo = le < src.length ? le + 1 : le; if (le >= src.length && ls > 0) removeFrom = ls - 1; }
    else { removeFrom = start; removeTo = node.to; while (removeTo < src.length && (src[removeTo] === ' ' || src[removeTo] === '\t')) removeTo++; }
    return { start, end: node.to, ls, le, whole, text, indent, removeFrom, removeTo };
  }
  // Steht die Anweisung in einem Block (bzw. oben in der Datei)? Sonst ist sie einziges Kind eines Aufrufs/if → beim Entfernen „{}“ lassen
  const inBlock = (node) => !node.head.parent || node.head.parent.type === 'block' || node.head.parent.type === 'root';
  function removal(src, node) {
    const s = segment(src, node);
    if (inBlock(node)) return { from: s.removeFrom, to: s.removeTo, insert: '' };
    return { from: s.start, to: s.end, insert: '{}' };
  }
  const parentId = (id) => (id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : null);
  // Ist der Knoten das erste Kind (= Grundkörper) eines difference?
  function isBaseOfDifference(t, id) {
    const pid = parentId(id);
    const p = pid && findNode(t, pid);
    return !!(p && p.kind === 'bool' && p.name === 'difference' && id.endsWith('/0'));
  }
  // Text neben einer Anweisung einfügen (vor/nach). Steht sie nicht in einem Block, wird ein Block darum gebaut.
  function insertNear(src, node, text, where) {
    const s = segment(src, node);
    const u = indentUnit(src);
    if (!inBlock(node)) {
      const ind = lineIndent(src, node.from);
      const a = reindent(s.text, s.indent, ind + u);
      const b = text;
      const inner = where === 'before' ? [b, a] : [a, b];
      return [{ from: s.start, to: s.end, insert: '{\n' + ind + u + inner[0] + '\n' + ind + u + inner[1] + '\n' + ind + '}' }];
    }
    if (s.whole) {
      const t = reindent(text, '', s.indent);
      if (where === 'before') return [{ from: s.ls, to: s.ls, insert: s.indent + t + '\n' }];
      return [{ from: s.le, to: s.le, insert: '\n' + s.indent + t }];
    }
    const flat = text.replace(/\n[ \t]*/g, ' ');
    if (where === 'before') return [{ from: s.start, to: s.start, insert: flat + ' ' }];
    return [{ from: s.end, to: s.end, insert: ' ' + flat }];
  }
  // Text als letztes Kind in einen Gruppenknoten (bool/for/transform/call/block/if-then) einfügen
  function insertInto(src, g, text) {
    const u = indentUnit(src);
    const n = g.ast;
    const body = n.type === 'block' ? n : n.type === 'if' ? n.thenStmt : n.child;
    const ind = lineIndent(src, g.from);
    if (body && body.type === 'block') {
      const kids = stmtKids(body);
      if (kids.length) {
        const last = { from: kids[kids.length - 1].from, to: kids[kids.length - 1].to, head: kids[kids.length - 1] };
        return insertNear(src, last, text, 'after');
      }
      const close = body.to - 1;
      const bi = lineIndent(src, body.from);
      return [{ from: close, to: close, insert: '\n' + bi + u + reindent(text, '', bi + u) + '\n' + bi }];
    }
    if (body) {
      const bt = src.slice(body.from, body.to);
      return [{ from: body.from, to: body.to, insert: '{\n' + ind + u + reindent(bt, lineIndent(src, body.from), ind + u) + '\n' + ind + u + reindent(text, '', ind + u) + '\n' + ind + '}' }];
    }
    // Aufruf ohne Kind: „union();“ → „union() { … }“
    return [{ from: n.close + 1, to: n.to, insert: ' {\n' + ind + u + reindent(text, '', ind + u) + '\n' + ind + '}' }];
  }
  const isGroupLike = (n) => ['bool', 'for', 'transform', 'call', 'block', 'if'].includes(n.kind);
  function appendEnd(src, text) {
    const pre = src.length && !src.endsWith('\n') ? '\n' : '';
    return [{ from: src.length, to: src.length, insert: pre + text + '\n' }];
  }

  // Grundform hinzufügen: am Ende der gewählten Gruppe, sonst hinter dem gewählten Objekt in dessen Gruppe, sonst am Dateiende
  function addShape(src, id, shape) {
    const text = SHAPES[shape];
    if (!text) return { ok: false, error: 'shape' };
    const t = buildTree(src);
    let node = id != null ? findNode(t, id) : null;
    if (node && node.kind === 'else') node = findNode(t, parentId(node.id));
    if (!node) return { ok: true, changes: appendEnd(src, text), text };
    if (isGroupLike(node)) return { ok: true, changes: insertInto(src, node, text), text };
    const pid = parentId(node.id);
    const parent = pid && findNode(t, pid);
    if (parent && parent.kind !== 'else' && isGroupLike(parent)) return { ok: true, changes: insertInto(src, parent, text), text };
    if (parent && parent.kind === 'else') return { ok: true, changes: insertNear(src, node, text, 'after'), text };
    return { ok: true, changes: appendEnd(src, text), text };
  }
  function deleteNode(src, id) {
    const t = buildTree(src);
    const node = findNode(t, id);
    if (!node || node.kind === 'else') return { ok: false, error: 'stale' };
    return { ok: true, changes: [removal(src, node)], baseChanged: isBaseOfDifference(t, id) };
  }
  // Duplizieren: Kopie direkt dahinter, um 10 mm in X versetzt, Name „… (Kopie)“
  function duplicateNode(src, id, offset) {
    const t = buildTree(src);
    const node = findNode(t, id);
    if (!node || node.kind === 'else') return { ok: false, error: 'stale' };
    const s = segment(src, node);
    const kw = node.head.kwFrom != null ? node.head.kwFrom : node.from;
    const off = offset == null ? 10 : offset;
    let text = src.slice(s.start, kw) + 'translate([' + fmtNum(off) + ', 0, 0]) ' + src.slice(kw, node.to);
    text = text.replace(/^([ \t]*\/\/[ \t]*@name[ \t]+)(.*?)([ \t]*)$/m, (m, a, b, c) => a + b + ' (Kopie)' + c).replace(/^(\/\*[ \t]*@name[ \t]+)(.*?)([ \t]*\*\/)/, (m, a, b, c) => a + b + ' (Kopie)' + c);
    return { ok: true, changes: insertNear(src, node, reindent(text, s.indent, ''), 'after') };
  }
  // Zwei Körper boolesch verbinden: Ziel A bleibt an seiner Stelle, B (gezogen) kommt dazu. op = difference | union | intersection.
  // Ist A schon eine solche Gruppe, wird B als weiteres Kind angehängt.
  function combineText(src, t, a, textB, op, extra) {
    if (a.kind === 'bool' && a.name === op) return { ok: true, changes: insertInto(src, a, textB).concat(extra || []) };
    const s = segment(src, a);
    const u = indentUnit(src);
    const ind = s.indent;
    const at = reindent(s.text, ind, ind + u);
    const bt = reindent(textB, '', ind + u);
    if (!inBlock(a) || !s.whole) {
      const flat = (x) => x.replace(/\n[ \t]*/g, ' ');
      return { ok: true, changes: [{ from: s.start, to: s.end, insert: op + '() { ' + flat(s.text) + ' ' + flat(textB) + ' }' }].concat(extra || []) };
    }
    const to = s.le;
    return { ok: true, changes: [{ from: s.start, to, insert: op + '() {\n' + ind + u + at + '\n' + ind + u + bt + '\n' + ind + '}' }].concat(extra || []) };
  }
  const related = (a, b) => a === b || b.startsWith(a + '/') || a.startsWith(b + '/');
  function combineNodes(src, targetId, dragId, op) {
    if (!['difference', 'union', 'intersection'].includes(op)) return { ok: false, error: 'op' };
    if (related(targetId, dragId)) return { ok: false, error: 'nested' };
    const t = buildTree(src);
    const a = findNode(t, targetId), b = findNode(t, dragId);
    if (!a || !b || a.kind === 'else' || b.kind === 'else') return { ok: false, error: 'stale' };
    const sb = segment(src, b);
    return combineText(src, t, a, reindent(sb.text, sb.indent, ''), op, [removal(src, b)]);
  }
  // Verschieben: vor/hinter einen Knoten oder als letztes Kind in eine Gruppe
  function moveNode(src, dragId, targetId, where) {
    if (related(targetId, dragId)) return { ok: false, error: 'nested' };
    const t = buildTree(src);
    const b = findNode(t, dragId), a = findNode(t, targetId);
    if (!a || !b || b.kind === 'else' || (a.kind === 'else' && where !== 'into')) return { ok: false, error: 'stale' };
    if (where === 'into' && !isGroupLike(a) && a.kind !== 'else') return { ok: false, error: 'notGroup' };
    const sb = segment(src, b);
    const text = reindent(sb.text, sb.indent, '');
    const ins = where === 'into' ? (a.kind === 'else' ? insertIntoElse(src, a, text) : insertInto(src, a, text)) : insertNear(src, a, text, where);
    const baseChanged = isBaseOfDifference(t, dragId) || (where === 'before' && isBaseOfDifference(t, targetId)) ||
      (where === 'into' && a.kind === 'bool' && a.name === 'difference' && !a.children.length);
    return { ok: true, changes: ins.concat([removal(src, b)]), baseChanged };
  }
  function insertIntoElse(src, e, text) {
    const kids = e.children;
    if (kids.length) return insertNear(src, kids[kids.length - 1], text, 'after');
    return [{ from: e.to, to: e.to, insert: ' ' + text }];
  }
  // Bohrung: Zylinder (Durchmesser d, Tiefe) von oben in den Körper; x/y/zTop aus der Hülle des Körpers (rechnet die Oberfläche).
  // Liegt der Körper schon als Grundkörper in einem difference (oder ist selbst eins), kommt die Bohrung dort hinein.
  function addHole(src, id, o) {
    const t = buildTree(src);
    const a = findNode(t, id);
    if (!a || a.kind === 'else') return { ok: false, error: 'stale' };
    const d = Number(o.d), depth = Number(o.depth);
    if (!(d > 0) || !(depth > 0)) return { ok: false, error: 'nan' };
    const text = '// @name Bohrung ⌀' + fmtNum(d) + '\ntranslate([' + fmtNum(o.x || 0) + ', ' + fmtNum(o.y || 0) + ', ' + fmtNum((o.zTop || 0) - depth) + ']) cylinder(h = ' + fmtNum(depth + 1) + ', d = ' + fmtNum(d) + ');';
    if (isBaseOfDifference(t, id)) return { ok: true, changes: insertInto(src, findNode(t, parentId(id)), text) };
    return combineText(src, t, a, text, 'difference', []);
  }
  // Muster: Anweisung in for (…) translate/rotate einwickeln. type = linear | circular
  function freeVar(text) { for (const v of ['i', 'j', 'k', 'm', 'n_i']) if (!new RegExp('\\b' + v.replace('$', '\\$') + '\\b').test(text)) return v; return 'i_m'; }
  function makePattern(src, id, o) {
    const t = buildTree(src);
    const a = findNode(t, id);
    if (!a || a.kind === 'else') return { ok: false, error: 'stale' };
    const n = Math.round(Number(o.n));
    if (!(n >= 2 && n <= 500)) return { ok: false, error: 'range' };
    const v = freeVar(src.slice(a.from, a.to));
    let pre;
    if (o.type === 'circular') pre = 'for (' + v + ' = [0 : ' + (n - 1) + ']) rotate([0, 0, ' + v + ' * 360 / ' + n + ']) ';
    else {
      const dist = Number(o.dist);
      if (!Number.isFinite(dist)) return { ok: false, error: 'nan' };
      pre = 'for (' + v + ' = [0 : ' + (n - 1) + ']) translate([' + v + ' * ' + fmtNum(dist) + ', 0, 0]) ';
    }
    return { ok: true, changes: [{ from: a.from, to: a.from, insert: pre }] };
  }
  // Muster-Knoten erkennen (wie von makePattern erzeugt) → Felder n und Abstand bzw. nur n
  function patternInfo(src, id) {
    const t = buildTree(src);
    const a = findNode(t, id);
    if (!a || a.kind !== 'for' || a.name !== 'for') return null;
    const f = a.ast;
    if (!f.args || f.args.length !== 1 || !f.args[0].name) return null;
    const v = f.args[0].name;
    const r = /^\[\s*0\s*:\s*(\d+)\s*\]$/.exec(f.args[0].text);
    if (!r) return null;
    const kFrom = f.args[0].from + f.args[0].text.indexOf(r[1], 1);
    const kid = stmtKids(f)[0];
    if (!kid || kid.type !== 'call' || !kid.args || !kid.args[0]) return null;
    const at = kid.args[0];
    const esc = v.replace(/\$/g, '\\$');
    const lin = new RegExp('^\\[\\s*' + esc + '\\s*\\*\\s*(-?[0-9.]+)\\s*,\\s*0\\s*,\\s*0\\s*\\]$').exec(at.text);
    const cir = new RegExp('^\\[\\s*0\\s*,\\s*0\\s*,\\s*' + esc + '\\s*\\*\\s*360\\s*\\/\\s*(\\d+)\\s*\\]$').exec(at.text);
    const base = { n: Number(r[1]) + 1, k: { from: kFrom, to: kFrom + r[1].length } };
    if (kid.name === 'translate' && lin) { const p = at.from + at.text.lastIndexOf(lin[1], at.text.indexOf(',')); return Object.assign(base, { type: 'linear', dist: Number(lin[1]), d: { from: p, to: p + lin[1].length } }); }
    if (kid.name === 'rotate' && cir) { const p = at.from + at.text.lastIndexOf(cir[1]); return Object.assign(base, { type: 'circular', c: { from: p, to: p + cir[1].length } }); }
    return null;
  }
  function setPattern(src, id, key, value) {
    const p = patternInfo(src, id);
    if (!p) return { ok: false, error: 'stale' };
    const num = Number(String(value).trim().replace(',', '.'));
    if (!Number.isFinite(num)) return { ok: false, error: 'nan' };
    if (key === 'n') {
      const n = Math.round(num);
      if (n < 1 || n > 500) return { ok: false, error: 'range', min: 1, max: 500 };
      const ch = [{ from: p.k.from, to: p.k.to, insert: String(n - 1) }];
      if (p.type === 'circular') ch.push({ from: p.c.from, to: p.c.to, insert: String(n) });
      return { ok: true, changes: ch, value: n };
    }
    if (key === 'dist' && p.type === 'linear') return { ok: true, changes: [{ from: p.d.from, to: p.d.to, insert: fmtNum(num) }], value: num };
    return { ok: false, error: 'stale' };
  }
  // Gruppe auflösen: Kinder an die Stelle der Gruppe heben (nur union/group/Block; Transformationen der Kette wandern mit)
  function dissolveNode(src, id) {
    const t = buildTree(src);
    const a = findNode(t, id);
    if (!a) return { ok: false, error: 'stale' };
    if (!((a.kind === 'bool' && (a.name === 'union' || a.name === 'group')) || a.kind === 'block')) return { ok: false, error: 'notUnion' };
    const s = segment(src, a);
    const pre = a.stmts.filter((x) => x !== a.ast && x.type === 'call').map((x) => src.slice(x.nameFrom, x.close + 1) + ' ').join('');
    const kids = a.children.map((c) => { const sc = segment(src, c); return pre + reindent(sc.text, sc.indent, s.indent); });
    if (!kids.length) return { ok: true, changes: [removal(src, a)] };
    if (!inBlock(a) && kids.length > 1) return { ok: true, changes: [{ from: s.start, to: s.end, insert: '{ ' + kids.map((k) => k.replace(/\n[ \t]*/g, ' ')).join(' ') + ' }' }] };
    if (!s.whole) return { ok: true, changes: [{ from: s.start, to: s.end, insert: kids.map((k) => k.replace(/\n[ \t]*/g, ' ')).join(' ') }] };
    return { ok: true, changes: [{ from: s.start, to: s.le, insert: kids.join('\n' + s.indent) }] };
  }
  // Zum Modul machen: Anweisung als module name() { … } ans Dateiende, an der alten Stelle der Aufruf
  function toModule(src, id, name) {
    const t = buildTree(src);
    const a = findNode(t, id);
    if (!a || a.kind === 'else') return { ok: false, error: 'stale' };
    name = String(name || '').trim().replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1');
    if (!name) return { ok: false, error: 'name' };
    const taken = new Set(t.modules.map((m) => m.name).concat(Array.from(PRIMITIVES), Array.from(BOOLEAN), Array.from(TRANSFORM)));
    if (taken.has(name)) return { ok: false, error: 'taken' };
    const u = indentUnit(src);
    const kw = a.head.kwFrom != null ? a.head.kwFrom : a.from;
    const mod = src.slice(a.from, kw);
    const body = reindent(src.slice(kw, a.to), lineIndent(src, a.from), u);
    const def = '\nmodule ' + name + '() {\n' + u + body + '\n}\n';
    const pre = src.endsWith('\n') ? '' : '\n';
    return { ok: true, changes: [{ from: a.from, to: a.to, insert: mod + name + '();' }, { from: src.length, to: src.length, insert: pre + def }], name };
  }

  const api = { addShape, deleteNode, duplicateNode, combineNodes, moveNode, addHole, makePattern, patternInfo, setPattern, dissolveNode, toModule, segment, SHAPES,
    buildTree, findNode, nodeAt, eachNode, treeSignature, setModifier, setName, highlightNode, nameComment, setLabels, tokenize, parse, analyze, getArg, insertArg, usageCount, highlightCode, inspect, setField, applyChanges, signature, fmtNum, PRIMITIVES };
  g.SCADObjects = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
