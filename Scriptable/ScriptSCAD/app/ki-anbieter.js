// KI-Anbieter in ScriptX (nur Mac): gemeinsame Hilfen für den KI-Chat in Studio (mac-ki.js) und im Slicer (slicer-ki.js).
// Reine Funktionen ohne Oberfläche (Test: tests/ki-anbieter.test.mjs). Die Texte kommen vom Aufrufer, weil Studio und Slicer
// eigene Text-Dateien haben.
// Anbieterliste von ScriptX: AI.providers() → [{ id, name, available, plan, reason, preferred, models }].
// Wahl „scriptx“ = der in ScriptX (Einstellungen › KI) gewählte Anbieter; main.js / slicer-main.js fragen dann mit new AI().
(function (root) {
  'use strict';
  const AUTO = 'scriptx';
  const TEST = 'test';
  const LOCAL = ['ollama', 'apple']; // Anbieter, die auf dem Mac rechnen (kleine Modelle, wenig Kontext)

  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? String(o[k]) : m));

  /** Anbieter, der für die Wahl tatsächlich antwortet (null = unbekannt, z. B. Liste noch nicht da) */
  function effective(providers, choice) {
    if (!Array.isArray(providers)) return null;
    if (choice === AUTO) return providers.find((p) => p.preferred) || null;
    return providers.find((p) => p.id === choice) || null;
  }

  /** Gespeicherte Wahl → gültige Wahl: unbekannte Anbieter fallen auf „wie in ScriptX“ zurück */
  function pick(providers, saved) {
    const s = typeof saved === 'string' ? saved : '';
    if (s === AUTO || s === TEST) return s;
    if (!Array.isArray(providers)) return s && /^[a-z-]{1,20}$/.test(s) ? s : AUTO; // Liste kommt noch: Wahl behalten
    return providers.some((p) => p.id === s) ? s : AUTO;
  }

  /**
   * Einträge der Auswahlliste: [{ id, label }]. providers = null → Liste wird noch geprüft.
   * t: { auto, autoNone, loading, unavailable, test }
   */
  function options(providers, choice, t) {
    const out = [];
    const ready = Array.isArray(providers);
    const pref = effective(providers, AUTO);
    let auto = ready ? fmt(t.auto, { name: pref ? pref.name : t.autoNone }) : fmt(t.auto, { name: t.loading });
    if (pref && pref.available === false) auto += ' – ' + t.unavailable;
    out.push({ id: AUTO, label: auto });
    if (ready) {
      for (const p of providers) {
        out.push({ id: p.id, label: p.name + (p.plan ? ' (' + p.plan + ')' : '') + (p.available === false ? ' – ' + t.unavailable : '') });
      }
    } else if (choice && choice !== AUTO && choice !== TEST) {
      out.push({ id: choice, label: choice.charAt(0).toUpperCase() + choice.slice(1) + ' …' }); // gespeicherte Wahl, bis die Liste da ist
    }
    out.push({ id: TEST, label: t.test });
    return out;
  }

  const isLocal = (p) => !!p && LOCAL.includes(p.id);

  /** Lokale KI für die Wahl? (dann knappere Anfrage) */
  function local(providers, choice) { return isLocal(effective(providers, choice)); }

  /**
   * Zeile unter „Senden“: was dem Anbieter fehlt, sonst Abo-Verbrauch (nur wer ihn meldet, z. B. Claude) oder Hinweis auf lokale KI.
   * limits: { [anbieterId]: { fiveHour: { used } } }; t: { usage, local }
   */
  function info(providers, choice, limits, t) {
    if (choice === TEST) return '';
    const p = effective(providers, choice);
    if (!p) return '';
    if (p.reason) return p.reason;
    const h = limits && limits[p.id] && limits[p.id].fiveHour;
    if (h && typeof h.used === 'number') return fmt(t.usage, { n: Math.round(h.used * 100) });
    if (isLocal(p)) return t.local;
    return '';
  }

  /** Name für Hinweise im Chat */
  function name(providers, choice, t) {
    if (choice === TEST) return t.test;
    const p = effective(providers, choice);
    return p ? p.name : choice === AUTO ? fmt(t.auto, { name: t.autoNone }) : choice;
  }

  /** Fehlermeldung von ScriptX mit Hinweis je Fehlercode (e.code); t: { errLogin, errLimit, errNetwork } */
  function error(code, message, t) {
    const msg = String(message || '').trim();
    const hint = code === 'login_required' ? t.errLogin : code === 'limit_reached' ? t.errLimit : code === 'network' ? t.errNetwork : '';
    if (!hint) return msg;
    return msg && msg !== hint ? hint + '\n' + msg : hint;
  }

  root.ScriptSCADKIAnbieter = { AUTO, TEST, effective, pick, options, isLocal, local, info, name, error };
})(typeof window !== 'undefined' ? window : globalThis);
