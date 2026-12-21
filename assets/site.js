/* Hamza Ghouzlani — page behaviour: language, date, slim bar, reveals, slides, copy. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, FRM = window.HG_FR || {};
  var $ = function (s) { return d.querySelector(s); };
  var $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };

  /* ---------- language ---------- */
  var EN = {}, ENattr = [];
  $$('[data-i18n],[data-i18n-html]').forEach(function (el) { EN[el.dataset.i18n || el.dataset.i18nHtml] = el.innerHTML; });
  $$('*').forEach(function (el) {
    [].slice.call(el.attributes).forEach(function (a) {
      var m = a.name.match(/^data-i18n-(?!html$)(.+)$/);
      if (m) ENattr.push([el, m[1], el.getAttribute(m[1]), a.value]);
    });
  });
  var TITLE = d.title, DESC = $('meta[name=description]').content;
  function setLang(fr) {
    root.lang = fr ? 'fr' : 'en';
    $$('[data-i18n]').forEach(function (el) { var k = el.dataset.i18n; el.textContent = fr ? FRM[k] : EN[k].replace(/&amp;/g, '&'); });
    $$('[data-i18n-html]').forEach(function (el) { var k = el.dataset.i18nHtml; el.innerHTML = fr ? FRM[k] : EN[k]; });
    ENattr.forEach(function (x) { x[0].setAttribute(x[1], fr ? FRM[x[3]] : x[2]); });
    d.title = fr ? FRM.__title : TITLE;
    $('meta[name=description]').content = fr ? FRM.__desc : DESC;
    drawDate();
    try { localStorage.setItem('hg-lang', fr ? 'fr' : 'en'); } catch (e) {}
  }
  $('#lang-btn').addEventListener('click', function () { setLang(root.lang !== 'fr'); });

  /* ---------- the edition's date ---------- */
  function drawDate() {
    var fr = root.lang === 'fr';
    $('#date').textContent = new Date().toLocaleDateString(fr ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  if (root.lang === 'fr') setLang(true); else drawDate();
  $('#year').textContent = new Date().getFullYear();

  /* ---------- slim bar once the masthead has scrolled away ---------- */
  var bar = $('#bar');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { bar.classList.toggle('on', !e[0].isIntersecting); }, { rootMargin: '-60px 0px 0px 0px' }).observe($('.mast__nav'));
  }

  /* ---------- sections settle in as they arrive ---------- */
  if (root.classList.contains('anim') && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.sec__head, .story, .lead-story, .col, .sub, .row, .facts > div, .creds li, .contact > *').forEach(function (el, i) {
      el.classList.add('rv'); io.observe(el);
    });
  }

  /* ---------- copy email ---------- */
  var toast = $('#toast'), tt;
  function say(msg) { toast.textContent = msg; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 2200); }
  $('#copy-btn').addEventListener('click', function () {
    var v = this.dataset.copy, fr = root.lang === 'fr';
    var done = function () { say(FRM.__copied[fr ? 1 : 0]); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, function () { location.href = 'mailto:' + v; });
    else location.href = 'mailto:' + v;
  });

  /* ---------- Rosewood slides ---------- */
  var viewer = $('#viewer'), img = $('#viewer-img'), N = 11, at = 0;
  function show(i) {
    at = (i + N) % N;
    img.src = 'assets/slides/rosewood-' + String(at + 1).padStart(2, '0') + '.webp';
    img.alt = 'Rosewood Hotel, slide ' + (at + 1);
    $('#viewer-i').textContent = at + 1;
  }
  $('#viewer-n').textContent = N;
  $('#deck-open').addEventListener('click', function () { show(0); viewer.showModal(); });
  $('#viewer-close').addEventListener('click', function () { viewer.close(); });
  $('#viewer-prev').addEventListener('click', function () { show(at - 1); });
  $('#viewer-next').addEventListener('click', function () { show(at + 1); });
  viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
})();
