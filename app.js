(function () {
  'use strict';
  var A = window.AKLIMA, T = window.AKLIMA_TARTALOM;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  // névelő és kötőszó ne maradjon a sor végén
  var koss = function (s) {
    var re = /(^|[\s( >])(a|az|A|Az|és|s|e)(?:[ \t\r\n]+)(?=\S)/g;
    return String(s).replace(/ (a|az|és)<br>\s*/g, '<br>$1 ').replace(re, '$1$2 ').replace(re, '$1$2 ')
      // a bekezdés utolsó két szava maradjon együtt
      .replace(/([^\s<>]{1,14}) ([^\s<>]{1,16})(?=\s*(?:<\/(?:strong|b|em)>\s*)*(?:<\/(?:p|li|h3)>|$))/g, '$1 $2');
  };
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); };
  var marka = function (m) { return m === 'Lg' ? 'LG' : m; };
  var szam = function (s) { var m = String(s).replace(',', '.').match(/[\d.]+/); return m ? parseFloat(m[0]) : 0; };
  var maxKw = function (s) { var m = String(s).match(/-\s*([\d.,]+)/); return m ? parseFloat(m[1].replace(',', '.')) : szam(s); };
  var ft = function (n) { return n.toLocaleString('hu-HU').replace(/\s/g, ' ') + ' Ft'; };

  var gepek = A.termekek.map(function (p) {
    var i = p.tipus.indexOf(' ');
    var g = Object.assign({}, p);
    g.kod = i > 0 ? p.tipus.slice(0, i) : p.tipus;
    g.nev = i > 0 ? p.tipus.slice(i + 1) : '';
    g.marka = marka(p.gyarto);
    g.ar = parseInt(p.ar_netto.replace(/\D/g, ''), 10);
    g.akcios = T.akcios.indexOf(Number(p.id)) > -1;
    g.kereso = norm(g.marka + ' ' + p.tipus) + ' ' + norm(g.kod) + ' ' + norm(g.nev);
    return g;
  });
  // a "beltéri/kültéri" típusjel csak a perjelnél törjön
  var kodHtml = function (k) { return k.split('/').map(function (r, i, a) { return '<span class="resz">' + esc(r) + (i < a.length - 1 ? '/' : '') + '</span>'; }).join('<wbr>'); };
  var kepUt = function (g) { return 'adat/' + g.kep; };

  function kartya(g) {
    return '<li class="gep"><a href="#gep-' + g.id + '">' +
      '<img src="' + esc(kepUt(g)) + '" loading="lazy" alt="">' +
      '<div><span class="marka">' + esc(g.marka) + (g.akcios ? '<span class="jelveny">Akciós</span>' : '') + '</span>' +
      '<h3>' + kodHtml(g.kod) + (g.nev ? ' <br>' + esc(g.nev) : '') + '</h3>' +
      '<div class="jellemzo"><span>' + esc(g.kivitel) + '</span><span>' + esc(g.inverteres) + '</span><span>Energia: <b>' + esc(g.energia) + '</b></span>' +
      '<span>Hűtés: <b>' + esc(g.teljesitmeny) + '</b></span><span>Zaj: <b>' + esc(g.zaj) + '</b></span></div></div>' +
      '<div class="arh"><strong>' + ft(g.ar) + '</strong><small>nettó, + áfa</small><span>Adatlap →</span></div></a></li>';
  }

  /* ---------- kereső ---------- */
  var urlap = $('#szuro'), rendez = $('#rendez');
  function opciok(nev, kulcs) {
    var l = gepek.map(function (g) { return g[kulcs]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a.localeCompare(b, 'hu'); });
    l.forEach(function (v) { urlap.elements[nev].add(new Option(v, v)); });
  }
  opciok('gyarto', 'marka'); opciok('kivitel', 'kivitel'); opciok('inverteres', 'inverteres'); opciok('energia', 'energia');
  [['artol', [0, 50000, 100000, 150000, 200000, 300000], 0], ['arig', [100000, 200000, 300000, 500000, 800000], 800000]].forEach(function (x) {
    x[1].forEach(function (v) { urlap.elements[x[0]].add(new Option(v ? v.toLocaleString('hu-HU') : '0', v, v === x[2], v === x[2])); });
  });

  function szur() {
    var f = urlap.elements;
    var szavak = f.q.value.split(/\s+/).map(norm).filter(Boolean);
    var l = gepek.filter(function (g) {
      return szavak.every(function (w) { return g.kereso.indexOf(w) > -1; }) &&
        (!f.gyarto.value || g.marka === f.gyarto.value) &&
        (!f.kivitel.value || g.kivitel === f.kivitel.value) &&
        (!f.inverteres.value || g.inverteres === f.inverteres.value) &&
        (!f.energia.value || g.energia === f.energia.value) &&
        g.ar >= Number(f.artol.value) && g.ar <= Number(f.arig.value) &&
        (!f.akcios.checked || g.akcios);
    });
    var alap = function (a, b) { return a.marka.localeCompare(b.marka, 'hu') || a.ar - b.ar; };
    var r = {
      gyarto: alap,
      ar: function (a, b) { return a.ar - b.ar; },
      'ar-le': function (a, b) { return b.ar - a.ar; },
      telj: function (a, b) { return maxKw(a.teljesitmeny) - maxKw(b.teljesitmeny) || a.ar - b.ar; },
      zaj: function (a, b) { return szam(a.zaj) - szam(b.zaj) || a.ar - b.ar; }
    }[rendez.value];
    l.sort(r);
    $('#darab').textContent = l.length === gepek.length ? gepek.length + ' készülék' : l.length + ' találat ' + gepek.length + ' készülékből';
    $('#talalatok').innerHTML = l.length ? l.map(kartya).join('') : '<li class="ures">Nincs ilyen készülék a listában. Próbálja rövidebb típusjellel.</li>';
    var n = ['gyarto', 'kivitel', 'inverteres', 'energia'].filter(function (k) { return f[k].value; }).length +
      (Number(f.artol.value) > 0 || Number(f.arig.value) < 800000 ? 1 : 0) + (f.akcios.checked ? 1 : 0);
    $('.szurogomb').textContent = n ? 'Szűrők (' + n + ')' : 'Szűrők';
  }
  urlap.addEventListener('input', szur);
  urlap.addEventListener('change', szur);
  urlap.addEventListener('reset', function () { setTimeout(szur, 0); });
  rendez.addEventListener('change', szur);
  $('.szurogomb').addEventListener('click', function () {
    var ny = $('#szurok').classList.toggle('nyitva');
    this.setAttribute('aria-expanded', ny);
  });
  /* ---------- adatlap ---------- */
  var CIMKEK = ['Típus:', 'Kivitel:', 'Energiaosztály:', 'Inverteres:', 'Hűtés:', 'Fűtés:', 'Hűtés (BTU):', 'Fűtés (BTU)', 'EER:', 'COP:', 'Zaj beltéri/kültéri:', 'Légszállítás:', 'Teljesítményfelvétel hűtés:', 'Teljesítményfelvétel fűtés:', 'Áramfelvétel hűtés:', 'Áramfelvétel fűtés:', 'Méret beltéri: (szél x mag x mély)', 'Méret kültéri: (szél x mag x mély)'];
  function bont(g) {
    var s = g.adatlap_szoveg;
    var t = s.lastIndexOf('Típus:');
    var eleje = s.slice(0, t), vege = s.slice(t);
    eleje = eleje.replace(/^[\s\S]*?Modell \(Fantázianév\):\s*/, '').trim();
    if (g.nev && eleje.toLowerCase().indexOf(g.nev.toLowerCase()) === 0) eleje = eleje.slice(g.nev.length).trim();
    var funkciok = eleje.split(/\s*•\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    var helyek = [], honnan = 0;
    CIMKEK.forEach(function (c) {
      var kulcs = c === 'Hűtés (BTU):' ? 'Hűtés (BTU)' : c;
      var i = vege.indexOf(kulcs, honnan);
      if (i > -1) { helyek.push({ c: kulcs, i: i }); honnan = i + kulcs.length; }
    });
    // néhány leírásban nem •, hanem " ." választja el a pontokat
    if (funkciok.length === 1) funkciok = funkciok[0].split(/\s+\.\s*(?=\S)/).map(function (x) { return x.replace(/^\.|\.$/g, '').trim(); }).filter(Boolean);
    var adatok = helyek.map(function (h, i) {
      var v = vege.slice(h.i + h.c.length, i + 1 < helyek.length ? helyek[i + 1].i : vege.length).replace(/^\s*:/, '').trim().replace('m 3 /h', 'm³/h');
      return [h.c.replace(/:$/, '').replace(': (szél x mag x mély)', ' (szé × ma × mé, mm)'), v];
    }).filter(function (x) { return x[1] && x[1] !== '0'; });
    return { funkciok: funkciok, adatok: adatok };
  }
  function adatlap(g) {
    var b = bont(g);
    $('#adatlap').innerHTML =
      '<a class="vissza" href="#klimakereso">← Vissza a keresőhöz</a>' +
      '<div class="lap"><div class="lap-kep"><img src="' + esc(kepUt(g)) + '" alt="' + esc(g.marka + ' ' + g.kod) + '"></div>' +
      '<div><p class="eyebrow">' + esc(g.marka) + (g.akcios ? '<span class="jelveny">Akciós</span>' : '') + '</p>' +
      '<h1>' + kodHtml(g.kod) + (g.nev ? '<br>' + esc(g.nev) : '') + '</h1>' +
      '<p class="arnagy">' + ft(g.ar) + '</p><p class="halk">nettó ár, + áfa. Az árak a mostani oldalról átvett adatok, frissítendők.</p>' +
      '<a class="btn btn-line" href="#kapcsolat" id="ajanlat">Ajánlatot kérek</a></div></div>' +
      '<div class="lap-also"><div><h2>Műszaki adatok</h2><table class="adatok">' +
      b.adatok.map(function (a) { return '<tr><th scope="row">' + esc(a[0]) + '</th><td>' + esc(a[1]) + '</td></tr>'; }).join('') + '</table></div>' +
      (b.funkciok.length > 1 ? '<div><h2>Funkciók</h2><ul class="funkciok">' + b.funkciok.map(function (f) { return '<li>' + esc(koss(f)) + '</li>'; }).join('') + '</ul></div>' :
        b.funkciok.length ? '<div><h2>Leírás</h2><p>' + esc(koss(b.funkciok[0])) + '</p></div>' : '') +
      '</div>';
    $('#ajanlat').addEventListener('click', function () {
      $('#urlap').elements.berendezes.value = g.marka + ' ' + g.tipus;
      $('#kesz').hidden = true;
    });
  }

  /* ---------- tartalmak ---------- */
  function termek(x, nyitva) {
    var html = koss(x.html).replace(/<table>/g, '<div class="tabla"><table>').replace(/<\/table>/g, '</table></div>');
    return '<article class="termek">' + (x.kep ? '<img src="' + esc(x.kep) + '" loading="lazy" alt="">' : '') +
      '<h3>' + esc(koss(x.cim)) + '</h3>' +
      (nyitva ? '<div class="szoveg">' + html + '</div>' : '<details><summary>Részletek</summary><div class="szoveg">' + html + '</div></details>') + '</article>';
  }
  $('#akcioslista').innerHTML = gepek.filter(function (g) { return g.akcios; }).map(kartya).join('');
  $('#akcegyeb').innerHTML = T.akciosEgyeb.map(function (x) { return termek(x); }).join('');
  $('#ujdonsagok').innerHTML = T.ujdonsagok.map(function (x) { return termek(x); }).join('');
  $('#tanacslista').innerHTML = T.tanacsok.map(function (x) {
    return '<details><summary>' + esc(koss(x.cim)) + '</summary><div class="szoveg">' + koss(x.html) + '</div></details>';
  }).join('');

  function egyeb(id) {
    var cs = T.egyeb.filter(function (c) { return c.id === id; })[0];
    $$('#egyebful button').forEach(function (b) { b.setAttribute('aria-pressed', b.value === id); });
    $('#egyeblista').innerHTML = cs.tetelek.map(function (x) { return termek(x, true); }).join('');
  }
  $('#egyebful').innerHTML = T.egyeb.map(function (c) { return '<button type="button" value="' + c.id + '">' + esc(c.cim) + '</button>'; }).join('');
  $('#egyebful').addEventListener('click', function (e) { if (e.target.value) egyeb(e.target.value); });
  egyeb(T.egyeb[0].id);

  var slug = function (m) { return 'kat-' + norm(m); };
  $('#katalista').innerHTML = T.katalogusok.map(function (k) {
    return '<section class="kmarka" id="' + slug(k.marka) + '"><h2>' + esc(marka(k.marka)) + '</h2><ul>' + k.fajlok.map(function (f) {
      return '<li><a href="' + esc(f.url) + '" target="_blank" rel="noopener"><span>' + esc(f.nev) + '</span><span>PDF</span></a></li>';
    }).join('') + '</ul></section>';
  }).join('');

  /* ---------- űrlap (minta, nem küld) ---------- */
  $('#urlap').addEventListener('submit', function (e) {
    e.preventDefault();
    $('#kesz').hidden = false;
  });

  /* ---------- menü és nézetváltás ---------- */
  var menu = $('#menu'), mg = $('.menugomb');
  function menuZar() { menu.classList.remove('nyitva'); mg.setAttribute('aria-expanded', 'false'); }
  mg.addEventListener('click', function () { mg.setAttribute('aria-expanded', menu.classList.toggle('nyitva')); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') menuZar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menuZar(); });

  var NEZETEK = ['szolgaltatasok', 'klimakereso', 'gep', 'akciok', 'katalogusok', 'tanacsok', 'egyeb', 'referenciak', 'kapcsolat'];
  var most = null, kerGorgetes = 0;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function ugras(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function mutat() {
    var h = location.hash.slice(1) || 'klimakereso';
    var nezet = h, cel = null;
    var gm = h.match(/^gep-(\d+)$/);
    var g = gm && gepek.filter(function (x) { return String(x.id) === gm[1]; })[0];
    if (g) { nezet = 'gep'; adatlap(g); }
    else if (h.indexOf('kat-') === 0) { nezet = 'katalogusok'; cel = h; }
    else if (NEZETEK.indexOf(h) < 0 || h === 'gep') nezet = 'klimakereso';
    if (most === 'klimakereso') kerGorgetes = window.scrollY;
    var elozo = most;
    $$('.view').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== nezet; });
    most = nezet;
    menuZar();
    $$('a', menu).forEach(function (a) {
      var c = a.getAttribute('href').slice(1);
      if (c === nezet || (nezet === 'gep' && c === 'klimakereso')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (cel) document.getElementById(cel).scrollIntoView({ behavior: elozo === nezet ? 'smooth' : 'instant' });
    else ugras(nezet === 'klimakereso' && elozo === 'gep' ? kerGorgetes : 0);
  }
  window.addEventListener('hashchange', mutat);
  // ugyanarra a horgonyra újra kattintva is görgessen
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) mutat();
  });
  szur();
  mutat();
})();
