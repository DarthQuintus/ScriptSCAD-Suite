// ScriptSCAD Slicer – Aufbau der Regler (Schritt 9c). Global "SlicerSettings". Texte: slicer-i18n.js (Schlüssel = l_<name>, sec_<abschnitt>).
// Werte-Namen = Felder, die SlicerCore.curaSettings() versteht.
(function (root) {
  'use strict';
  const num = (key, min, max, step, unit) => ({ type: 'num', key, min, max, step, unit });
  const choice = (key, options) => ({ type: 'choice', key, options });
  const toggle = (key) => ({ type: 'toggle', key });
  // Maschine: gehört zum Drucker (wird beim Druckerwechsel überschrieben)
  const MACHINE = [num('bedX', 50, 1000, 1, 'mm'), num('bedY', 50, 1000, 1, 'mm'), num('bedZ', 50, 1000, 1, 'mm'),
    choice('nozzle', [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0]), choice('filamentDiameter', [1.75, 2.85]),
    choice('flavor', ['RepRap (Marlin/Sprinter)', 'RepRap (RepRap)', 'Repetier'])]; // G-Code-Dialekt (9g: eigene Drucker)
  const normalSupport = (p) => p.supportStructure !== 'tree';
  // 10r: more(…) = steht unter „Weitere Einstellungen“ des Abschnitts (zugeklappt); when(p) = nur sichtbar, wenn es eine Wirkung hat;
  // auto(…) = 0 bedeutet „automatisch“ (aus anderen Werten abgeleitet), sonst mindestens min
  const more = (item, when) => Object.assign(item, { more: true }, when ? { when } : {});
  const when = (item, fn) => Object.assign(item, { when: fn });
  const auto = (key, min, max, step, unit) => ({ type: 'num', key, min: 0, autoMin: min, max, step, unit, auto: true });
  const list = (key, options) => ({ type: 'choice', key, options, select: true }); // immer als Aufklappliste (lange Namen)
  const SECTIONS = [
    { id: 'material', items: [num('nozzleTemp', 150, 320, 1, '°C'), num('nozzleTemp0', 150, 320, 1, '°C'), num('bedTemp', 0, 120, 1, '°C'), num('bedTemp0', 0, 120, 1, '°C'),
      num('flow', 50, 150, 1, '%'), num('flow0', 50, 150, 1, '%'), more(num('shrink', 90, 110, 0.1, '%'))] },
    { id: 'cooling', items: [num('fanFirst', 0, 100, 5, '%'), num('fanFullLayer', 1, 50, 1, ''), num('fanMin', 0, 100, 5, '%'), num('fanMax', 0, 100, 5, '%'),
      more(num('minLayerTime', 0, 60, 1, 's')), more(num('fanMaxTime', 0, 120, 1, 's')), more(num('minSpeed', 1, 100, 1, 'mm/s')), more(toggle('liftHead'))] },
    { id: 'quality', items: [num('layerHeight', 0.04, 0.6, 0.02, 'mm'), num('layerHeight0', 0.1, 0.6, 0.02, 'mm'), num('lineWidth', 0.2, 1.2, 0.01, 'mm'),
      more(auto('outerLineWidth', 0.2, 1.2, 0.01, 'mm')), more(auto('infillLineWidth', 0.2, 1.2, 0.01, 'mm')), more(num('lineWidthFirst', 50, 200, 5, '%')),
      more(num('elephantFoot', 0, 1, 0.05, 'mm')), more(num('xyOffset', -1, 1, 0.01, 'mm')), more(num('holeOffset', -1, 1, 0.01, 'mm')),
      more(toggle('adaptive')), more(num('adaptiveVar', 0.02, 0.3, 0.02, 'mm'), (p) => p.adaptive)] },
    { id: 'shell', items: [num('walls', 1, 10, 1, ''), num('topLayers', 0, 20, 1, ''), num('bottomLayers', 0, 20, 1, ''),
      more(list('topPattern', ['lines', 'concentric', 'zigzag'])), more(toggle('outerFirst')), more(toggle('thinWalls')), more(toggle('extraWall')),
      more(num('skinOverlap', 0, 50, 1, '%')), more(toggle('overhangSlow')), more(num('overhangAngle', 10, 85, 1, '°'), (p) => p.overhangSlow),
      more(num('overhangSpeed', 10, 100, 5, '%'), (p) => p.overhangSlow)] },
    { id: 'infill', items: [num('infill', 0, 100, 1, '%'), choice('infillPattern', ['grid', 'lines', 'triangles', 'trihexagon', 'cubic', 'cubicsubdiv', 'tetrahedral', 'quarter_cubic', 'gyroid', 'zigzag', 'concentric', 'cross', 'cross_3d']),
      more(num('infillOverlap', 0, 50, 1, '%')), more(num('infillAngle', 0, 90, 5, '°')), more(num('infillWalls', 0, 5, 1, '')), more(num('infillLayers', 1, 4, 1, '')),
      more(num('gradualSteps', 0, 5, 1, '')), more(num('gradualHeight', 0.5, 20, 0.5, 'mm'), (p) => p.gradualSteps > 0), more(toggle('infillFirst')), more(toggle('infillConnect')),
      more(num('minInfillArea', 0, 100, 1, 'mm²'))] },
    { id: 'speed', items: [num('speedPrint', 10, 500, 5, 'mm/s'), num('speedOuterWall', 5, 500, 5, 'mm/s'), num('speedInfill', 10, 500, 5, 'mm/s'),
      num('speedFirstLayer', 5, 200, 5, 'mm/s'), num('travelSpeed', 30, 600, 10, 'mm/s'),
      more(auto('speedInnerWall', 5, 500, 5, 'mm/s')), more(auto('speedTopBottom', 5, 500, 5, 'mm/s')), more(auto('speedSupport', 5, 500, 5, 'mm/s')),
      more(auto('speedTravel0', 10, 500, 10, 'mm/s')), more(num('slowLayers', 0, 20, 1, '')),
      more(toggle('accel')), more(num('accelPrint', 100, 20000, 100, 'mm/s²'), (p) => p.accel), more(num('accelOuter', 100, 20000, 100, 'mm/s²'), (p) => p.accel),
      more(num('accelTravel', 100, 20000, 100, 'mm/s²'), (p) => p.accel), more(num('accelFirst', 100, 20000, 100, 'mm/s²'), (p) => p.accel),
      more(toggle('jerk')), more(num('jerkPrint', 1, 50, 1, 'mm/s'), (p) => p.jerk), more(num('jerkTravel', 1, 50, 1, 'mm/s'), (p) => p.jerk)] },
    { id: 'retract', items: [num('retract', 0, 10, 0.1, 'mm'), num('retractSpeed', 5, 150, 5, 'mm/s'), auto('primeSpeed', 5, 150, 5, 'mm/s'), num('retractMinTravel', 0, 20, 0.1, 'mm'), num('zHop', 0, 2, 0.1, 'mm'),
      more(toggle('hopCollide'), (p) => p.zHop > 0), more(num('zHopSpeed', 1, 60, 1, 'mm/s'), (p) => p.zHop > 0), more(num('retractExtra', 0, 2, 0.05, 'mm³')),
      more(toggle('retractLayer')), more(toggle('retractOuter')), more(num('retractMax', 1, 100, 1, '')),
      more(list('combing', ['all', 'noskin', 'infill', 'off'])), more(num('combingMax', 0, 100, 1, 'mm'), (p) => p.combing !== 'off'),
      more(toggle('avoidParts'), (p) => p.combing !== 'off'), more(num('avoidDist', 0.1, 5, 0.1, 'mm'), (p) => p.combing !== 'off' && p.avoidParts),
      more(num('wipeDist', 0, 2, 0.1, 'mm')), more(toggle('coasting')), more(num('coastVolume', 0.01, 0.5, 0.01, 'mm³'), (p) => p.coasting)] },
    { id: 'support', items: [toggle('support'), num('supportAngle', 20, 85, 1, '°'), choice('supportType', ['buildplate', 'everywhere']),
      choice('supportStructure', ['normal', 'tree']), more(num('supportDensity', 0, 100, 1, '%'), normalSupport),
      more(choice('supportPattern', ['zigzag', 'lines', 'grid', 'triangles', 'concentric', 'gyroid']), normalSupport), more(num('supportWalls', 0, 5, 1, '')),
      more(num('supportZ', 0, 1, 0.05, 'mm')), more(num('supportXY', 0, 5, 0.1, 'mm')), more(num('supportOffset', -2, 5, 0.1, 'mm'), normalSupport),
      more(toggle('supportRoof')), more(num('supportRoofHeight', 0.2, 5, 0.1, 'mm'), (p) => p.supportRoof), more(num('supportRoofDensity', 10, 100, 5, '%'), (p) => p.supportRoof),
      more(toggle('supportBrim')), more(toggle('supportFan')), more(num('supportFanSpeed', 0, 100, 5, '%'), (p) => p.supportFan),
      more(num('treeAngle', 10, 80, 1, '°'), (p) => p.supportStructure === 'tree'), more(num('treeDiameter', 0.5, 10, 0.1, 'mm'), (p) => p.supportStructure === 'tree'),
      more(num('treeDistance', 0.5, 10, 0.5, 'mm'), (p) => p.supportStructure === 'tree')] },
    { id: 'adhesion', items: [choice('adhesion', ['none', 'skirt', 'brim', 'raft']), num('brimWidth', 1, 20, 1, 'mm'),
      more(toggle('brimOutside'), (p) => p.adhesion === 'brim'), more(num('skirtLines', 1, 10, 1, ''), (p) => p.adhesion === 'skirt'), more(num('skirtGap', 0, 20, 0.5, 'mm'), (p) => p.adhesion === 'skirt'),
      more(num('skirtLength', 0, 2000, 10, 'mm'), (p) => p.adhesion === 'skirt' || p.adhesion === 'brim'),
      more(num('raftMargin', 1, 30, 1, 'mm'), (p) => p.adhesion === 'raft'), more(num('raftGap', 0, 1, 0.05, 'mm'), (p) => p.adhesion === 'raft'), more(num('raftLayers', 1, 5, 1, ''), (p) => p.adhesion === 'raft')] },
    { id: 'bridge', items: [toggle('bridge'), when(num('bridgeSpeed', 5, 200, 5, 'mm/s'), (p) => p.bridge), when(num('bridgeFlow', 20, 150, 5, '%'), (p) => p.bridge), when(num('bridgeFan', 0, 100, 5, '%'), (p) => p.bridge)] },
    // 10f: Experte – Naht, Bügeln, Vasen-Modus (Füllmuster steht unter „Füllung“)
    { id: 'expert', items: [list('seamType', ['shortest', 'back', 'sharpest_corner', 'random']), toggle('ironing'), num('ironingSpacing', 0.05, 1, 0.05, 'mm'),
      num('ironingFlow', 1, 50, 1, '%'), toggle('vase'),
      more(choice('seamCorner', ['z_seam_corner_none', 'z_seam_corner_inner', 'z_seam_corner_outer', 'z_seam_corner_any', 'z_seam_corner_weighted'])),
      more(num('ironingSpeed', 5, 150, 5, 'mm/s'), (p) => p.ironing), more(toggle('ironingTop'), (p) => p.ironing),
      more(toggle('fuzzy')), more(num('fuzzyThickness', 0.05, 1, 0.05, 'mm'), (p) => p.fuzzy), more(num('fuzzyDist', 0.2, 5, 0.1, 'mm'), (p) => p.fuzzy),
      more(toggle('draftShield')), more(num('draftDist', 1, 50, 1, 'mm'), (p) => p.draftShield),
      more(toggle('conical')), more(num('conicalAngle', 10, 85, 1, '°'), (p) => p.conical)] },
  ];
  // Wert prüfen: Zahl im Bereich, Auswahl aus der Liste → bereinigter Wert oder null
  function clean(item, v) {
    if (item.type === 'num') {
      if (item.auto && /^\s*auto/i.test(String(v))) return 0;
      const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
      if (!isFinite(n) || n < item.min || n > item.max) return null;
      if (item.auto && n > 0 && n < item.autoMin - 1e-9) return null;
      const d = (String(item.step).split('.')[1] || '').length;
      return +n.toFixed(d);
    }
    if (item.type === 'toggle') return !!v;
    return item.options.some((o) => String(o) === String(v)) ? item.options.find((o) => String(o) === String(v)) : null;
  }
  // Schnelle Plausibilitätswarnungen (keine Sperre)
  function warnings(p) {
    const w = [];
    if (p.layerHeight > p.nozzle * 0.8) w.push('w_layerTooHigh');
    if (p.lineWidth < p.nozzle * 0.8 || p.lineWidth > p.nozzle * 1.6) w.push('w_lineWidth');
    if (p.nozzleTemp0 < 170 || p.nozzleTemp < 170) w.push('w_coldNozzle');
    if (p.fanMax > 0 && p.fanMin > p.fanMax) w.push('w_fan');
    return w;
  }
  const api = { MACHINE, SECTIONS, clean, warnings, all: () => MACHINE.concat(...SECTIONS.map((s) => s.items)) };
  root.SlicerSettings = api;
})(typeof window !== 'undefined' ? window : globalThis);
