/* Hamza Ghouzlani — page behaviour: language, date, bar, print effects, project popups, form. */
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
    $$('.sec__head').forEach(function (el) { io.observe(el); });
    $$('.story, .lead-story, .col, .sub, .row, .facts > div, .creds li, .contact > *').forEach(function (el, i) {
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

  /* ---------- the name is printed: wet, ragged ink that settles sharp ---------- */
  var anim = root.classList.contains('anim');
  if (anim) (function () {
    var name = $('.mast__name'), blur = $('#ink-b'), disp = $('#ink-d'), a = $('#ink-a'), t0 = 0;
    name.style.filter = 'url(#ink)';
    requestAnimationFrame(function step(now) {
      t0 = t0 || now;
      var p = Math.min(1, (now - t0) / 1250), wet = Math.pow(1 - p, 2);
      blur.setAttribute('stdDeviation', (wet * 7).toFixed(2));
      disp.setAttribute('scale', (wet * 46).toFixed(1));
      a.setAttribute('slope', 1 + wet * 9);
      a.setAttribute('intercept', -wet * 2.6);
      if (p < 1) requestAnimationFrame(step); else name.style.filter = '';
    });
  })();

  /* ---------- photographs: coarse newsprint dots that sharpen with the scroll ---------- */
  if (anim) $$('.story img').forEach(function (img) {
    var STEPS = [18, 14, 11, 8, 6, 4.5], box = d.createElement('div'), cv = d.createElement('canvas'), at = -1, done = false, queued = false;
    box.className = 'story__pic';
    img.parentNode.insertBefore(box, img); box.appendChild(img);
    function dots(cell) {
      var w = box.clientWidth, h = box.clientHeight, r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d');
      var cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1, tmp = d.createElement('canvas'), tc = tmp.getContext('2d');
      tmp.width = cols; tmp.height = rows;
      var k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, cols, rows);
      var px = tc.getImageData(0, 0, cols, rows).data;
      cv.width = w * r; cv.height = h * r;
      c.scale(r, r); c.fillStyle = '#111'; c.beginPath();
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4, ink = 1 - (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255;
        var rad = cell * .64 * Math.pow(ink, .8), cx = x * cell + (y % 2 ? cell / 2 : 0), cy = y * cell;
        c.moveTo(cx + rad, cy); c.arc(cx, cy, rad, 0, 6.2832);
      }
      c.fill();
    }
    function draw() {
      queued = false;
      if (done || !img.naturalWidth) return;
      var b = box.getBoundingClientRect(), vh = innerHeight;
      if (b.top > vh + 200) return;
      var i = Math.floor((vh * .96 - b.top) / (vh * .5) * (STEPS.length + 1));
      i = Math.max(0, i);
      if (i <= at) return;
      at = i;
      if (i >= STEPS.length) {
        done = true; img.style.opacity = ''; cv.style.opacity = 0;
        removeEventListener('scroll', ask); setTimeout(function () { cv.remove(); }, 600);
      } else dots(STEPS[i]);
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
    function start() {
      try { dots(STEPS[0]); } catch (e) { return; }
      box.appendChild(cv); img.style.opacity = 0;
      addEventListener('scroll', ask, { passive: true }); ask();
    }
    if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, { once: true });
  });

  /* ---------- popups: X, Escape, a click outside or the phone's back button all close them ---------- */
  function open(dlg) {
    var gap = innerWidth - root.clientWidth;
    root.classList.add('locked'); d.body.style.paddingRight = gap ? gap + 'px' : '';
    peek(null);
    dlg.showModal();
    history.pushState({ popup: 1 }, '');
  }
  function shut(dlg) {
    if (!anim) return dlg.close();
    dlg.classList.add('out'); setTimeout(function () { dlg.close(); }, 200);
  }
  var viewer = $('#viewer'), sheet = $('#sheet');
  [viewer, sheet].forEach(function (dlg) {
    dlg.querySelector('[data-close]').addEventListener('click', function () { shut(dlg); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(dlg); });
    dlg.addEventListener('close', function () {
      dlg.classList.remove('out'); root.classList.remove('locked'); d.body.style.paddingRight = '';
      if (history.state && history.state.popup) history.back();
    });
  });
  addEventListener('popstate', function () { [viewer, sheet].forEach(function (dlg) { if (dlg.open) dlg.close(); }); });

  /* ---------- Rosewood slides ---------- */
  var img = $('#viewer-img'), N = 11, at = 0;
  function slide(i) { return 'assets/slides/rosewood-' + String(i + 1).padStart(2, '0') + '.webp'; }
  function show(i) {
    at = (i + N) % N;
    img.src = slide(at);
    img.alt = 'Rosewood Hotel, slide ' + (at + 1);
    $('#viewer-i').textContent = at + 1;
  }
  $('#viewer-n').textContent = N;
  $('#viewer-prev').addEventListener('click', function () { show(at - 1); });
  $('#viewer-next').addEventListener('click', function () { show(at + 1); });
  viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });

  /* ---------- projects ---------- */
  var WORK = window.HG_WORK || {}, small = matchMedia('(max-width: 640px)'), pk = $('#peek'), pkImg = $('#peek-img'), mx = 0, my = 0, px = 0, py = 0, raf = 0, titleEdge = 0;
  function openWork(el) {
    var id = el.dataset.work;
    if (id === 'rosewood') { show(0); open(viewer); return; }
    var name = el.querySelector('h3,h4').textContent, shot = $('#sheet-img');
    $('#sheet-t').textContent = name;
    $('#sheet-url').href = el.dataset.url;
    shot.removeAttribute('src'); shot.alt = name; shot.src = WORK[id + (small.matches ? '-m' : '-d')];
    open(sheet);
    $('#sheet-body').scrollTop = 0;
  }
  function place() {
    px += (mx - px) * .16; py += (my - py) * .16;
    pk.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
    raf = pk.classList.contains('on') ? requestAnimationFrame(place) : 0;
  }
  function peek(el, e) {
    pk.classList.toggle('on', !!el);
    if (!el) return;
    pkImg.src = el.dataset.work === 'rosewood' ? slide(0) : WORK[el.dataset.work + '-p'];
    titleEdge = el.querySelector('h3,h4').getBoundingClientRect().right + 24;
    aim(e); px = mx; py = my;
    if (!raf) raf = requestAnimationFrame(place);
  }
  function aim(e) {
    mx = Math.min(Math.max(e.clientX + 28, titleEdge), innerWidth - 344);
    my = Math.max(60, Math.min(e.clientY - 100, innerHeight - 220));
  }
  $$('[data-work]').forEach(function (el) {
    el.addEventListener('click', function () { openWork(el); });
    if (anim && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      el.addEventListener('mouseenter', function (e) { peek(el, e); });
      el.addEventListener('mousemove', aim);
      el.addEventListener('mouseleave', function () { peek(null); });
    }
  });

  /* ---------- contact form: hands the message to the visitor's email app or WhatsApp ---------- */
  var form = $('#form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fr = root.lang === 'fr' ? 1 : 0, name = form.elements.name.value.trim(), msg = form.elements.message.value.trim();
    $('#form-err').textContent = name && msg ? '' : FRM.__needs[fr];
    if (!name || !msg) { (name ? form.elements.message : form.elements.name).focus(); return; }
    if (e.submitter && e.submitter.value === 'whatsapp') {
      var a = d.createElement('a');
      a.href = 'https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent(msg + '\n\n' + name);
      a.target = '_blank'; a.rel = 'noopener'; a.click();
    } else location.href = 'mailto:' + $('#copy-btn').dataset.copy + '?subject=' + encodeURIComponent(FRM.__subject[fr] + name) + '&body=' + encodeURIComponent(msg + '\n\n' + name);
  });
})();
