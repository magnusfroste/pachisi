/* Pachisi – the cross-and-circle race game of India, ancestor of Ludo and Fia med knuff.
   Engine, Kotten (three levels), the cloth board (SVG), the tutorial and the test hook window.__pc.
   Seats: 0 bottom (red), 1 right (green), 2 top (yellow), 3 left (black); pieces move counter-clockwise.
   A piece: -1 = waiting in the middle (charkoni), 0–82 on its path, 83 = home in the middle again. */
(function () {
  'use strict';
  var RAM = window.RAM;
  var T = 150;
  var HEM = 83, NAMN = ['Röd', 'Grön', 'Gul', 'Svart'];
  var FARG = [
    { fyll: '#c8352e', kant: '#6d1410' }, { fyll: '#2f8a4c', kant: '#0f4a24' },
    { fyll: '#e8b923', kant: '#7a5a05' }, { fyll: '#2b2a2a', kant: '#9a9a9a' }
  ];
  /* cowries: k shells mouth up -> steps; 0 up = 25 (pachīs), 1 up = 10 */
  var VARDE = [25, 10, 2, 3, 4, 5, 6], NADE = [6, 10, 25];
  var KOMB = [1, 6, 15, 20, 15, 6, 1];

  /* ---------------- the path ---------------- */
  var BAS = [], r, c;
  for (r = 11; r <= 18; r++) BAS.push([r, 9]);
  for (r = 18; r >= 11; r--) BAS.push([r, 10]);
  for (c = 11; c <= 18; c++) BAS.push([10, c]);
  BAS.push([9, 18]);
  for (c = 18; c >= 11; c--) BAS.push([8, c]);
  for (r = 7; r >= 0; r--) BAS.push([r, 10]);
  BAS.push([0, 9]);
  for (r = 0; r <= 7; r++) BAS.push([r, 8]);
  for (c = 7; c >= 0; c--) BAS.push([8, c]);
  BAS.push([9, 0]);
  for (c = 0; c <= 7; c++) BAS.push([10, c]);
  for (r = 11; r <= 18; r++) BAS.push([r, 8]);
  BAS.push([18, 9]);
  for (r = 17; r >= 11; r--) BAS.push([r, 9]);
  function vrid(rc, k) { var a = rc[0], b = rc[1]; for (var i = 0; i < k; i++) { var t = a; a = 18 - b; b = t; } return [a, b]; }
  var BANA = [0, 1, 2, 3].map(function (k) { return BAS.map(function (rc) { return vrid(rc, k); }); });
  var BORG = {};
  [0, 1, 2, 3].forEach(function (k) { [[18, 9], [15, 8], [15, 10]].forEach(function (rc) { var v = vrid(rc, k); BORG[v[0] + ',' + v[1]] = 1; }); });
  function cell(sate, pos) { return pos >= 0 && pos < HEM ? BANA[sate][pos] : null; }
  function nyckel(rc) { return rc[0] + ',' + rc[1]; }
  function arBorg(rc) { return !!BORG[nyckel(rc)]; }

  /* ---------------- engine ---------------- */
  function nytt(sater, n) {
    return { sater: sater.slice(), pos: sater.map(function () { var a = []; for (var i = 0; i < n; i++) a.push(-1); return a; }), tur: 0, slut: false, vinnare: null };
  }
  function kopia(s) { return { sater: s.sater.slice(), pos: s.pos.map(function (a) { return a.slice(); }), tur: s.tur, slut: s.slut, vinnare: s.vinnare }; }
  /* pieces of other players on a square: [[player, index], ...] */
  function andraPa(s, p, rc) {
    var k = nyckel(rc), ut = [];
    s.pos.forEach(function (arr, q) {
      if (q === p) return;
      arr.forEach(function (x, i) { var c2 = cell(s.sater[q], x); if (c2 && nyckel(c2) === k) ut.push([q, i]); });
    });
    return ut;
  }
  function hinder(s, f, n) {
    var p = s.tur;
    if (f === HEM) return 'hemma';
    var t = f < 0 ? n - 1 : f + n;
    if (t >= HEM) return null;
    var rc = cell(s.sater[p], t);
    if (arBorg(rc) && andraPa(s, p, rc).length) return 'borg';
    return null;
  }
  function drag(s, n) {
    if (!n || s.slut) return [];
    var p = s.tur, sett = {}, ut = [];
    s.pos[p].forEach(function (f) {
      if (sett[f] || hinder(s, f, n)) return;
      sett[f] = 1;
      var t = f < 0 ? n - 1 : Math.min(HEM, f + n), rc = t < HEM ? cell(s.sater[p], t) : null;
      var knuff = rc && !arBorg(rc) ? andraPa(s, p, rc) : [];
      ut.push({ fran: f, till: t, knuff: knuff.length, borg: !!(rc && arBorg(rc)) });
    });
    return ut;
  }
  function gor(s, m, n) {
    var s2 = kopia(s), p = s.tur, mina = s2.pos[p];
    mina[mina.indexOf(m.fran)] = m.till;
    var knuffade = [];
    if (m.till < HEM) {
      var rc = cell(s2.sater[p], m.till);
      if (!arBorg(rc)) andraPa(s2, p, rc).forEach(function (qi) { knuffade.push(qi[0]); s2.pos[qi[0]][qi[1]] = -1; });
    }
    if (mina.every(function (x) { return x === HEM; })) { s2.slut = true; s2.vinnare = p; }
    else if (NADE.indexOf(n) < 0) s2.tur = (p + 1) % s2.sater.length;
    return { s: s2, knuffade: knuffade };
  }
  function slumpKast() { var k = 0; for (var i = 0; i < 6; i++) k += Math.random() < 0.5 ? 1 : 0; return k; }

  /* ---------------- Kotten ---------------- */
  function traff(s, p, rc) {
    /* chance that some other player lands on rc next turn */
    if (!rc || arBorg(rc)) return 0;
    var k = nyckel(rc), q = 0;
    s.pos.forEach(function (arr, o) {
      if (o === p) return;
      var sett = {};
      arr.forEach(function (x) {
        if (x === HEM || sett[x]) return;
        sett[x] = 1;
        for (var u = 0; u <= 6; u++) {
          var n = VARDE[u], t = x < 0 ? n - 1 : x + n;
          var c2 = cell(s.sater[o], t);
          if (c2 && nyckel(c2) === k) q += KOMB[u] / 64;
        }
      });
    });
    return Math.min(1, q);
  }
  function poang(s, m, n, niva) {
    var p = s.tur, v = (m.till - Math.max(m.fran, -1));
    if (m.fran < 0) v += 3;
    if (m.till === HEM) v += 8;
    if (m.knuff) v += 8 * m.knuff;
    if (m.borg) v += 2;
    if (niva >= 2) {
      var efter = gor(s, m, n).s;
      if (m.till < HEM) v -= traff(efter, p, cell(s.sater[p], m.till)) * (m.till + 6) * 0.9;
      if (m.fran >= 0) v += traff(s, p, cell(s.sater[p], m.fran)) * (m.fran + 6) * 0.9;
    }
    return v;
  }
  function kottensVal(s, n, niva) {
    var ms = drag(s, n);
    if (!ms.length) return null;
    if (niva === 0) return ms[Math.floor(Math.random() * ms.length)];
    var bast = -Infinity, val = null;
    ms.forEach(function (m) { var v = poang(s, m, n, niva) + Math.random() * 0.01; if (v > bast) { bast = v; val = m; } });
    return val;
  }

  /* ---------------- board ---------------- */
  var C = 40, M = 10, W = M * 2 + C * 19;
  function arm(r2, c2) { return (r2 >= 8 && r2 <= 10) !== (c2 >= 8 && c2 <= 10); }
  function xy(rc) { return { x: M + rc[1] * C + C / 2, y: M + rc[0] * C + C / 2 }; }
  var namn = ['Du', 'Kotten'];
  function pjas(x, y, sate, sk) {
    sk = sk || 1;
    var f = FARG[sate];
    return '<ellipse cx="' + x + '" cy="' + (y + 11 * sk) + '" rx="' + 14 * sk + '" ry="' + 5 * sk + '" fill="rgba(0,0,0,.3)"/>' +
      '<path d="M' + (x - 14 * sk) + ' ' + (y + 10 * sk) + ' Q' + (x - 15 * sk) + ' ' + (y - 4 * sk) + ' ' + (x - 7 * sk) + ' ' + (y - 9 * sk) + ' Q' + x + ' ' + (y - 19 * sk) + ' ' + (x + 7 * sk) + ' ' + (y - 9 * sk) + ' Q' + (x + 15 * sk) + ' ' + (y - 4 * sk) + ' ' + (x + 14 * sk) + ' ' + (y + 10 * sk) + ' Z" fill="' + f.fyll + '" stroke="' + f.kant + '" stroke-width="2.5"/>' +
      '<ellipse cx="' + (x - 4 * sk) + '" cy="' + (y - 6 * sk) + '" rx="' + 3 * sk + '" ry="' + 2 * sk + '" fill="rgba(255,255,255,.5)"/>';
  }
  function bricka(x, y, n) {
    return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#fff" stroke="#333" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="14" font-weight="900" fill="#222">' + n + '</text>';
  }
  function ring(x, y) {
    return '<g class="mal"><circle cx="' + x + '" cy="' + y + '" r="24" fill="rgba(255,212,71,.3)" stroke="#3a1d0a" stroke-width="10"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="24" fill="none" stroke="#ffd447" stroke-width="5"/></g>';
  }
  var MITTEN = [[10, 9], [9, 10], [8, 9], [9, 8]], HORN = [[10, 10], [8, 10], [8, 8], [10, 8]];
  function rita(o) {
    o = o || {};
    var s = o.s || S;
    var h = '<svg viewBox="0 0 ' + W + ' ' + W + '" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Brädet">' +
      '<defs><pattern id="tyg" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#f2e4c4"/><path d="M0 6h12M6 0v12" stroke="#e6d2a8" stroke-width="1"/></pattern></defs>';
    /* cloth arms */
    [[0, 8, 8, 3], [11, 8, 8, 3], [8, 0, 3, 8], [8, 11, 3, 8]].forEach(function (b) {
      h += '<rect x="' + (M + b[1] * C - 5) + '" y="' + (M + b[0] * C - 5) + '" width="' + (b[3] * C + 10) + '" height="' + (b[2] * C + 10) + '" rx="8" fill="#7d2318"/>';
    });
    h += '<rect x="' + (M + 8 * C - 5) + '" y="' + (M + 8 * C - 5) + '" width="' + (3 * C + 10) + '" height="' + (3 * C + 10) + '" rx="10" fill="#7d2318"/>' +
      '<rect x="' + (M + 8 * C) + '" y="' + (M + 8 * C) + '" width="' + 3 * C + '" height="' + 3 * C + '" rx="6" fill="#33406b"/>' +
      '<text x="' + (M + 9.5 * C) + '" y="' + (M + 9.5 * C + 6) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#f2e4c4">hem</text>';
    for (var rr = 0; rr < 19; rr++) for (var cc = 0; cc < 19; cc++) {
      if (!arm(rr, cc)) continue;
      var q = xy([rr, cc]), b = BORG[rr + ',' + cc];
      h += '<rect x="' + (q.x - 18) + '" y="' + (q.y - 18) + '" width="36" height="36" rx="3" fill="url(#tyg)" stroke="#b8402f" stroke-width="2"/>';
      if (b) h += '<path d="M' + (q.x - 13) + ' ' + (q.y - 13) + 'L' + (q.x + 13) + ' ' + (q.y + 13) + 'M' + (q.x + 13) + ' ' + (q.y - 13) + 'L' + (q.x - 13) + ' ' + (q.y + 13) + '" stroke="#b8402f" stroke-width="4" stroke-linecap="round"/>';
    }
    var mal = o.mal || [], spel = s.tur;
    /* pieces: on the board grouped by square, waiting ones in the middle by their arm, home ones in a corner */
    var rutor = {};
    s.pos.forEach(function (arr, p) {
      var sate = s.sater[p], vant = 0, hem = 0;
      arr.forEach(function (x) {
        if (x < 0) { vant++; return; }
        if (x === HEM) { hem++; return; }
        if (o.flytt && o.flytt.p === p && o.flytt.fran === x && !o.flytt.tagen) { o.flytt.tagen = true; return; }
        var k = nyckel(cell(sate, x));
        (rutor[k] = rutor[k] || []).push({ p: p, x: x });
      });
      if (o.flytt && o.flytt.p === p && o.flytt.fran < 0) vant--;
      var qm = xy(MITTEN[sate]), qh = xy(HORN[sate]);
      var vantMal = p === spel && mal.some(function (m) { return m.fran < 0; });
      if (vant > 0) {
        h += '<g data-fran="-1" data-p="' + p + '" style="cursor:pointer">' +
          (vantMal ? ring(qm.x, qm.y) : '') +
          pjas(qm.x, qm.y + 2, sate, 1.2) + (vant > 1 ? bricka(qm.x + 13, qm.y - 13, vant) : '') + '</g>';
      }
      if (hem > 0) h += pjas(qh.x, qh.y + 2, sate, 1.1) + bricka(qh.x + 13, qh.y - 13, hem);
    });
    Object.keys(rutor).forEach(function (k) {
      var lista = rutor[k], rc = k.split(',').map(Number), q = xy(rc);
      lista.forEach(function (e, i) {
        var dx = lista.length > 1 ? (i - (lista.length - 1) / 2) * 10 : 0;
        var arMal = e.p === spel && mal.some(function (m) { return m.fran === e.x; });
        h += '<g data-fran="' + e.x + '" data-p="' + e.p + '" style="cursor:pointer">' +
          (arMal ? ring(q.x, q.y) : '') +
          pjas(q.x + dx, q.y + 2, s.sater[e.p], 1.25) + '</g>';
      });
    });
    /* destinations and big tap areas on top */
    mal.forEach(function (m) {
      if (m.till < HEM) {
        var q = xy(cell(s.sater[spel], m.till));
        h += '<rect class="mal" data-fran="' + m.fran + '" x="' + (q.x - 18) + '" y="' + (q.y - 18) + '" width="36" height="36" rx="3" fill="rgba(255,212,71,.4)" stroke="#ffd447" stroke-width="4" stroke-dasharray="7 4"/>';
      }
      var fq = m.fran < 0 ? xy(MITTEN[s.sater[spel]]) : xy(cell(s.sater[spel], m.fran));
      h += '<circle data-fran="' + m.fran + '" cx="' + fq.x + '" cy="' + fq.y + '" r="26" fill="transparent"/>';
    });
    if (o.flytt) {
      var f = o.flytt;
      var qf = f.nu < 0 ? xy(MITTEN[s.sater[f.p]]) : (f.nu >= HEM ? xy(HORN[s.sater[f.p]]) : xy(cell(s.sater[f.p], f.nu)));
      h += pjas(qf.x, qf.y - 5, s.sater[f.p], 1.4);
    }
    h += '</svg>';
    var bord = document.getElementById('bord');
    bord.innerHTML = h;
  }
  function snackor(k, rullar) {
    /* six cowrie shells; k of them lie mouth up */
    var upp = [];
    if (k != null) { for (var i = 0; i < 6; i++) upp.push(i < k); upp.sort(function () { return Math.random() - 0.5; }); }
    var h = '<svg viewBox="0 0 252 64" aria-hidden="true">';
    for (var j = 0; j < 6; j++) {
      var x = 22 + j * 41, u = k != null && upp[j], rot = rullar ? (j * 37 % 60 - 30) : (j % 2 ? 8 : -8);
      h += '<g transform="rotate(' + rot + ' ' + x + ' 32)"><ellipse cx="' + x + '" cy="32" rx="16" ry="23" fill="' + (u ? '#f4ead2' : '#e2c99a') + '" stroke="#8a6a3a" stroke-width="2.5"/>' +
        (u ? '<path d="M' + x + ' 14 Q' + (x - 4) + ' 32 ' + x + ' 50" fill="none" stroke="#5a4020" stroke-width="3.5"/>' +
          [-9, -3, 3, 9].map(function (d) { return '<path d="M' + (x - 3) + ' ' + (32 + d * 1.6) + ' l-5 0 M' + (x + 3) + ' ' + (32 + d * 1.6) + ' l5 0" stroke="#5a4020" stroke-width="1.6"/>'; }).join('')
          : '<ellipse cx="' + (x - 4) + '" cy="24" rx="5" ry="8" fill="rgba(255,255,255,.45)"/>') + '</g>';
    }
    return h + '</svg>';
  }

  /* ---------------- game flow ---------------- */
  var S = nytt([0, 2], 2), lage = 'kotten', niva = 1, kast = null, fas = 'kasta', upptagen = false, gen = 0, lar = null, rullar = false;
  function steg() { return kast == null ? null : VARDE[kast]; }
  function vanta(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function mansklig(p) { return lage !== 'kotten' || p === 0; }
  function vemNamn(p) { return lage === 'kotten' ? namn[p] : NAMN[S.sater[p]]; }
  function prick(p) { var f = FARG[S.sater[p]]; return '<span class="prick" style="background:' + f.fyll + ';border:2px solid ' + f.kant + '"></span>'; }
  function lagliga() { return fas === 'valja' ? drag(S, steg()) : []; }
  function uppdatera() {
    if (S.slut) RAM.status('Slut!');
    else if (lage === 'lar') RAM.status('Lär dig pachisi');
    else if (lage === 'kotten') RAM.status(S.tur === 0 ? prick(0) + 'Din tur' : prick(1) + 'Kottens tur');
    else RAM.status(prick(S.tur) + NAMN[S.sater[S.tur]] + ' – din tur');
    var visa = !upptagen && fas === 'valja' && mansklig(S.tur);
    var mal = visa ? lagliga() : [];
    if (lar && lar.mal && visa) mal = mal.filter(function (m) { return lar.mal.indexOf(m.fran) >= 0; });
    rita({ mal: mal });
    var kan = !S.slut && !upptagen && fas === 'kasta' && mansklig(S.tur) && !(lar && lar.vantar);
    var n = steg();
    document.getElementById('kontroll').innerHTML = '<div class="kastet">' + snackor(kast, rullar) +
      '<span class="summa">' + (n == null || rullar ? '' : n) + '</span></div>' +
      '<button class="kast" type="button" id="kastknapp"' + (kan ? '' : ' disabled') + '>Kasta</button>';
    document.getElementById('kastknapp').onclick = function () { kasta(); };
  }

  function kasta(rig) {
    if (S.slut || upptagen || fas !== 'kasta') return false;
    var min = gen;
    var k = rig != null ? rig : (lar && lar.rig != null ? lar.rig : slumpKast());
    upptagen = true; rullar = true; kast = k;
    if (window.__sma) window.__sma('plock');
    uppdatera();
    return vanta(T ? 450 : 0).then(function () {
      if (min !== gen) return;
      rullar = false; upptagen = false;
      if (window.__sma) window.__sma('plats');
      var n = VARDE[k], ms = drag(S, n), mig = mansklig(S.tur);
      if (lar && lar.efterKast) RAM.coach({ steg: lar.k + 1, av: lar.av, text: lar.efterKast });
      if (!ms.length) {
        RAM.saga('Inget drag går. Turen går över.');
        fas = 'paus'; uppdatera();
        return vanta(T ? 1300 : 0).then(function () {
          if (min !== gen) return;
          S.tur = (S.tur + 1) % S.sater.length; fas = 'kasta'; kast = null; nasta();
        });
      }
      fas = 'valja';
      if (mig && !lar) {
        var ord = k === 0 ? 'Pachīs – 25! ' : (k === 1 ? 'Tio! ' : '');
        RAM.saga(ord + (lage === 'kotten' ? 'Du' : NAMN[S.sater[S.tur]]) + ' fick ' + n + '.' + (NADE.indexOf(n) >= 0 ? ' Det ger ett kast till!' : '') + ' Välj en pjäs som lyser.');
      }
      uppdatera();
      if (!mig) return vanta(T ? 650 : 0).then(function () { if (min === gen) utfor(kottensVal(S, n, niva)); });
    });
  }

  function valj(fran) {
    if (upptagen || fas !== 'valja' || !mansklig(S.tur)) return false;
    var n = steg(), ms = drag(S, n).filter(function (m) { return m.fran === fran; });
    if (lar && lar.mal && lar.mal.indexOf(fran) < 0 && ms.length) { RAM.saga('Prova pjäsen som lyser.'); return false; }
    if (!ms.length) {
      var min = S.pos[S.tur].indexOf(fran) >= 0;
      var h = min ? hinder(S, fran, n) : null;
      RAM.saga(!min ? 'Det är inte din pjäs.' : h === 'borg' ? 'Där står någon annan på en borg. Dit får du inte gå.' : h === 'hemma' ? 'Den pjäsen är redan hemma.' : 'Välj en pjäs som lyser.');
      return false;
    }
    utfor(ms[0]);
    return true;
  }
  /* a tap that misses every piece picks the nearest piece that may move (small screens) */
  function narmast(e) {
    var svg = document.querySelector('#bord svg');
    if (!svg || fas !== 'valja' || !mansklig(S.tur)) return null;
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    var ctm = svg.getScreenCTM(); if (!ctm) return null;
    var q = pt.matrixTransform(ctm.inverse()), bast = null, bd = 70;
    lagliga().forEach(function (m) {
      if (lar && lar.mal && lar.mal.indexOf(m.fran) < 0) return;
      /* a tap near the piece or near its marked target square both count:
         on a phone a square is under 20 px, so the target is easier to hit */
      var f = m.fran < 0 ? xy(MITTEN[S.sater[S.tur]]) : xy(cell(S.sater[S.tur], m.fran));
      var t = m.till < HEM ? xy(cell(S.sater[S.tur], m.till)) : f;
      var d = Math.min(Math.hypot(f.x - q.x, f.y - q.y), Math.hypot(t.x - q.x, t.y - q.y));
      if (d < bd) { bd = d; bast = m.fran; }
    });
    return bast;
  }

  function utfor(m) {
    var min = gen, p = S.tur, fore = S, n = steg();
    upptagen = true; fas = 'flytt';
    RAM.saga('');
    var start = m.fran < 0 ? -1 : m.fran, langd = m.till - start, kedja = Promise.resolve();
    var hopp = Math.max(1, Math.ceil(langd / 12));     /* long moves (10, 25) go in bigger steps */
    for (var t = start + hopp; ; t += hopp) {
      var tt = Math.min(t, m.till);
      (function (tt) {
        kedja = kedja.then(function () {
          if (min !== gen) return;
          rita({ s: fore, flytt: { p: p, fran: m.fran, nu: tt } });
          if (window.__sma) window.__sma('plats');
          return vanta(T);
        });
      })(tt);
      if (tt >= m.till) break;
    }
    return kedja.then(function () {
      if (min !== gen) return;
      var r = gor(S, m, n), jag = lage === 'kotten' && p === 1;
      S = r.s; upptagen = false; kast = null; fas = 'kasta';
      var txt = '';
      if (r.knuffade.length) {
        txt = jag ? 'Knuff! Din pjäs fick gå hem till mitten.' : 'Knuff! ' + r.knuffade.map(function (q) { return lage === 'kotten' ? 'Kottens' : NAMN[S.sater[q]] + 's'; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' och ') + ' pjäs fick börja om.';
        if (window.__sma) window.__sma('stjarna');
      } else if (m.till === HEM) txt = jag ? 'En av mina pjäser är hemma.' : 'Hemma!';
      else if (m.borg) txt = jag ? 'Jag står på en borg.' : 'En borg – här är du säker.';
      if (NADE.indexOf(n) >= 0 && !S.slut) txt += (txt ? ' ' : '') + (jag ? 'Jag kastar igen.' : 'Kasta igen!');
      RAM.saga(txt);
      if (S.slut) { uppdatera(); return slutet(); }
      if (lar) { uppdatera(); return lar.klar(); }
      nasta();
    });
  }

  function nasta() {
    uppdatera();
    if (S.slut) return;
    if (lage === 'kotten' && S.tur === 1 && fas === 'kasta') {
      var min = gen;
      setTimeout(function () { if (min === gen) kasta(); }, T ? 700 : 0);
    }
  }

  function slutet() {
    var v = S.vinnare, rub, txt;
    if (lage === 'kotten') {
      var kvar = S.pos[1 - v].filter(function (x) { return x === HEM; }).length;
      if (v === 0) { rub = 'Du vann!'; txt = 'Alla dina pjäser är hemma. Kotten hade ' + kvar + ' hemma.'; if (window.__sma) window.__sma('stjarna'); }
      else { rub = 'Kotten vann den här gången'; txt = 'Du hade ' + kvar + ' hemma. Vill du försöka igen?'; }
    } else { rub = NAMN[S.sater[v]] + ' vann!'; txt = 'Alla pjäser är hemma i mitten.'; }
    setTimeout(function () {
      RAM.slut({ rubrik: rub, text: txt, knappar: [{ text: 'Spela igen', huvud: true, pa: function () { RAM.starta(lage); } }] });
    }, T ? 900 : 0);
  }

  /* ---------------- tutorial ---------------- */
  function posFor(sate, rc) { var k = nyckel(rc); for (var i = 0; i < HEM; i++) if (nyckel(BANA[sate][i]) === k) return i; return -1; }
  var LAR = [
    { du: [], kotten: [], rig: 3, mal: [-1],
      text: 'Tryck på Kasta. Sex snäckor – räkna dem som ligger med öppningen upp.',
      efterKast: '3 öppningar = 3 steg. Tryck på din pjäs i mitten – den går ut på brädet.',
      efter: 'Pjäsen går först ner längs mitten av din arm, sedan motsols runt hela korset och sist upp i mitten, hem.' },
    { du: [10], kotten: [], rig: 0, mal: [10],
      text: 'Ligger alla snäckor med öppningen ner blir det 25 – pachīs! Kasta.',
      efterKast: 'Pachīs – 25 steg! Flytta pjäsen som lyser.',
      efter: 'Spelet heter pachisi efter det: pachīs betyder tjugofem. 25, 10 och 6 ger ett kast till.' },
    { du: [20], kotten: [posFor(2, BANA[0][22])], rig: 2, mal: [20],
      text: 'Landar du på Kottens pjäs knuffar du hem den till mitten. Kasta!',
      efterKast: 'Du fick 2. Knuffa Kottens pjäs!',
      efter: 'Knuff! Precis som i Fia med knuff – den kommer härifrån.' },
    { du: [9], kotten: [], rig: 2, mal: [9],
      text: 'Rutor med kryss är borgar. Där kan ingen bli knuffad. Kasta och gå till borgen.',
      efterKast: 'Du fick 2. Flytta till borgen.',
      efter: 'Du står på en borg. Men på en borg där någon annan redan står får du inte landa.' },
    { du: [80], kotten: [], rig: 3, mal: [80], hem: true,
      text: 'Sista biten går upp längs mitten av din arm, hem. Kasta!',
      efterKast: 'Du fick 3. Gå hem!',
      efter: 'Hemma! Den som först har alla sina pjäser hemma vinner.' },
    { sist: true, text: 'Pachisi blev Ludo i England och Fia med knuff i Sverige. Nu kan du spela!' }
  ];
  function larVisa(k) {
    var st = LAR[k];
    lar = { k: k, av: LAR.length, rig: st.rig, mal: st.mal, efterKast: st.efterKast, klar: function () {
      RAM.coach({ steg: k + 1, av: LAR.length, text: st.efter, knapp: 'Nästa', pa: function () { larVisa(k + 1); } });
      lar.vantar = true; S.tur = 0; fas = 'kasta'; uppdatera();
    } };
    if (st.sist) {
      lar.vantar = true;
      RAM.coach({ steg: k + 1, av: LAR.length, text: st.text, knapp: 'Spela mot Kotten', pa: function () { RAM.starta('kotten'); } });
      RAM.saga('Nu kan du spela!');
      uppdatera();
      return;
    }
    var n = S.pos[0].length;
    S = nytt([0, 2], n);
    st.du.forEach(function (x, i) { S.pos[0][i] = x; });
    if (st.hem) for (var i = st.du.length; i < n - 1; i++) S.pos[0][i] = HEM;
    st.kotten.forEach(function (x, i) { S.pos[1][i] = x; });
    kast = null; fas = 'kasta';
    RAM.coach({ steg: k + 1, av: LAR.length, text: st.text });
    RAM.saga('');
    uppdatera();
  }

  function start(l, nv, val) {
    gen++;
    lage = l; niva = nv; upptagen = false; lar = null; kast = null; fas = 'kasta'; rullar = false;
    var n = Number(val.pjaser) === 4 ? 4 : 2, antal = Number(val.spelare) || 2;
    var sater = lage === 'tva' ? [[0, 2], [0, 1, 2], [0, 1, 2, 3]][Math.min(4, Math.max(2, antal)) - 2] : [0, 2];
    S = nytt(sater, n);
    if (lage === 'lar') { larVisa(0); return; }
    RAM.saga(lage === 'kotten' ? 'Hej! Du är röd och börjar. Tryck på Kasta.' : 'Röd börjar. Turas om att kasta – motsols runt bordet.');
    nasta();
  }

  document.getElementById('bord').addEventListener('click', function (e) {
    var g = e.target.closest('[data-fran]'), f = g ? Number(g.getAttribute('data-fran')) : null;
    if (f != null && lagliga().some(function (m) { return m.fran === f; })) { valj(f); return; }
    var n = narmast(e);
    if (n != null) { valj(n); return; }
    if (f != null) valj(f);
  });
  window.addEventListener('resize', function () { if (!document.getElementById('spel').hidden && !upptagen) uppdatera(); });

  RAM.init({
    id: 'pachisi',
    info: window.SPELINFO,
    val: [
      { namn: 'pjaser', rubrik: 'Hur långt spel?', std: '2', alt: [['2', '2 pjäser', 'kort spel'], ['4', '4 pjäser', 'hela spelet']] },
      { namn: 'spelare', efterTva: true, rubrik: 'Hur många spelar på samma skärm?', std: '2', alt: [['2', '2'], ['3', '3'], ['4', '4']] }
    ],
    start: start,
    avbryt: function () { gen++; upptagen = false; }
  });

  /* ---------------- test hook ---------------- */
  window.__pc = {
    start: function (l, nv, val) {
      RAM.visa('spel'); RAM.coach(null); document.getElementById('slut').hidden = true;
      start(l || 'kotten', nv == null ? 0 : nv, val || { pjaser: 2, spelare: 2 });
      return this.state();
    },
    state: function () {
      return { lage: lage, niva: niva, sater: S.sater.slice(), pos: S.pos.map(function (a) { return a.slice(); }), tur: S.tur,
        kast: kast, steg: steg(), fas: fas, slut: S.slut, vinnare: S.vinnare, lagliga: lagliga(), upptagen: upptagen,
        lar: lar ? { k: lar.k, mal: lar.mal, vantar: !!lar.vantar } : null, slutkort: !document.getElementById('slut').hidden,
        bubbla: document.getElementById('bubbla').textContent, errs: window.__errs.slice() };
    },
    kasta: function (k) { return kasta(k); },          /* k = shells mouth up (0–6) */
    valj: function (fran) { return valj(fran); },
    snabb: function (on) { T = on ? 0 : 150; return T; },
    larNasta: function () { var b = document.querySelector('#coach button'); if (b && !b.hidden) b.click(); return this.state(); },
    motor: { nytt: function (v) { return nytt([0, 2], (v && v.pjaser) || 2); }, drag: drag,
      kottensVal: function (s, n, nv) { return kottensVal(s, n, nv); },
      kastSlump: function () { return VARDE[slumpKast()]; },
      gor: function (s, m) { return gor(s, m, m.till - (m.fran < 0 ? -1 : m.fran)); },
      pass: function (s) { var s2 = kopia(s); s2.tur = (s.tur + 1) % s.sater.length; return s2; }, BANA: BANA }
  };
})();
