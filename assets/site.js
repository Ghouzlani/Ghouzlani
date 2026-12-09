/* Hamza Ghouzlani — motion & interaction */
(function () {
  'use strict';
  window.__hg = true;

  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = !!(window.gsap && window.ScrollTrigger);
  if (!G) root.classList.remove('anim');
  var motion = G && !reduce;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var FR = window.HG_FR || {};

  $('#year').textContent = new Date().getFullYear();
  if (G) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
  }
  /* run on() while el is on screen, off() when it leaves */
  function whileVisible(el, on, off) {
    if (!el) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? on() : off(); }); }, { threshold: 0.15 }).observe(el);
    } else on();
  }

  /* ================= language ================= */
  var EN = {};
  $$('[data-i18n],[data-i18n-html]').forEach(function (el) {
    var k = el.getAttribute('data-i18n') || el.getAttribute('data-i18n-html');
    EN[k] = el.hasAttribute('data-i18n-html') ? el.innerHTML : el.textContent;
  });
  var ATTRS = ['aria-label', 'alt'];
  ATTRS.forEach(function (a) { $$('[data-i18n-' + a + ']').forEach(function (el) { EN[el.getAttribute('data-i18n-' + a)] = el.getAttribute(a); }); });
  var lang = 'en';
  function tr(k) { var v = FR[k]; return Array.isArray(v) ? v[lang === 'fr' ? 1 : 0] : null; }
  var liveSplits = [];
  var langHooks = [];
  function setLang(l, save) {
    liveSplits.splice(0).forEach(function (sp) { sp.revert(); });
    lang = l;
    var fr = l === 'fr';
    root.lang = l;
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); el.textContent = fr ? FR[k] : EN[k]; });
    $$('[data-i18n-html]').forEach(function (el) { var k = el.getAttribute('data-i18n-html'); el.innerHTML = fr ? FR[k] : EN[k]; });
    ATTRS.forEach(function (a) { $$('[data-i18n-' + a + ']').forEach(function (el) { var k = el.getAttribute('data-i18n-' + a); el.setAttribute(a, fr ? FR[k] : EN[k]); }); });
    if (!EN.__title) { EN.__title = document.title; EN.__desc = $('meta[name=description]').content; }
    document.title = fr ? FR.__title : EN.__title;
    $('meta[name=description]').content = fr ? FR.__desc : EN.__desc;
    setThemeLabel();
    langHooks.forEach(function (f) { f(); });
    if (save) try { localStorage.setItem('hg-lang', l); } catch (e) {}
    if (G) ScrollTrigger.refresh();
  }
  $('#lang-btn').addEventListener('click', function () { setLang(lang === 'fr' ? 'en' : 'fr', true); });

  /* ================= theme ================= */
  function setThemeLabel() { $('#theme-btn').setAttribute('aria-label', tr(root.dataset.theme === 'dark' ? '__theme_light' : '__theme_dark')); }
  $('#theme-btn').addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    function apply() {
      root.dataset.theme = next;
      try { localStorage.setItem('hg-theme', next); } catch (e) {}
      $('meta[name=theme-color]').content = next === 'dark' ? '#13110F' : '#F3EDE2';
      setThemeLabel();
    }
    /* the page folds into a letter, turns over and opens in the other mode */
    if (window.HGFold) window.HGFold.theme(apply); else apply();
  });
  if (root.dataset.theme === 'dark') $('meta[name=theme-color]').content = '#13110F';

  /* ================= smooth scroll ================= */
  var lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ================= header ================= */
  var hdr = $('#hdr'), bar = $('#progress'), lastY = 0;
  /* the page height is read when it changes, not on every scroll event */
  var max = 0;
  function measurePage() { max = document.documentElement.scrollHeight - innerHeight; }
  measurePage();
  addEventListener('resize', measurePage);
  if ('ResizeObserver' in window) new ResizeObserver(measurePage).observe(document.body);
  function onScroll() {
    var y = window.scrollY;
    hdr.classList.toggle('is-scrolled', y > 20);
    hdr.classList.toggle('is-hidden', y > lastY && y > 500 && !menuOpen);
    lastY = y;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* looping CSS details (pulses, marquee, stripes) rest while their section is off screen */
  if ('IntersectionObserver' in window) {
    var restIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-resting', !e.isIntersecting); });
    }, { rootMargin: '200px 0px' });
    $$('main > section, .mq, .ftr').forEach(function (el) { restIO.observe(el); });
  }

  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['path', 'projects', 'experience', 'education', 'credentials', 'contact'].forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* mobile menu */
  var menuBtn = $('#menu-btn'), mnav = $('#mnav'), menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    $('.sr-only', menuBtn).textContent = tr(open ? '__menu_close' : '__menu_open');
    if (open) {
      mnav.hidden = false; hdr.classList.remove('is-hidden');
      if (lenis) lenis.stop();
      if (motion) gsap.fromTo($$('a', mnav), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out' });
    } else { mnav.hidden = true; if (lenis) lenis.start(); }
  }
  menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) { setMenu(false); menuBtn.focus(); } });

  /* anchors */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = document.querySelector(id); if (!t) return;
      e.preventDefault();
      if (menuOpen) setMenu(false);
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : t, { offset: id === '#top' ? 0 : -90, duration: 1.4 });
      else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ================= copy email ================= */
  var toast = $('#toast'), toastT;
  function showToast(msg) { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2400); }
  $('#copy-btn').addEventListener('click', function () {
    var v = this.getAttribute('data-copy');
    var done = function () { showToast(tr('__copied')); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, done); else done();
  });

  /* ================= dialogs (slides + info sheets) ================= */
  var opener = null;
  function openDialog(d, from) {
    opener = from || null;
    d.showModal();
    if (lenis) lenis.stop();
    if (motion) gsap.fromTo(d, { opacity: 0, y: 24, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'expo.out' });
  }
  $$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { if (lenis) lenis.start(); if (opener) { opener.focus(); opener = null; } });
    d.addEventListener('click', function (e) { if (e.target === d && d.classList.contains('sheet')) d.close(); });
    $$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
  });
  $$('[data-sheet]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = document.getElementById(b.getAttribute('data-sheet'));
      openDialog(d, b);
      if (motion) gsap.fromTo($$('.sheet__list li', d), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.04, ease: 'expo.out', delay: 0.1 });
    });
  });

  /* Rosewood presentation */
  var SLIDES = ['ROSEWOOD HOTEL', 'Presentation Outline', 'From Classroom Discussion to Business Simulation', 'Meet Rosewood Hotel', 'AFCON: A Major Business Opportunity', 'An Unexpected Threat: Ebola Outbreak', 'Turning the Threat into an Opportunity', 'From Strategy to Action', 'From High Risk to Market Leadership', 'How We Organized Our Simulation', 'Our Progress So Far'];
  var viewer = $('#viewer'), vImg = $('#viewer-img'), vi = 0, thumbs = $('#viewer-thumbs');
  function src(i) { return 'assets/slides/rosewood-' + (i < 9 ? '0' : '') + (i + 1) + '.webp'; }
  SLIDES.forEach(function (title, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (i + 1) + '. ' + title);
    b.innerHTML = '<img src="' + src(i) + '" alt="" loading="lazy">';
    b.addEventListener('click', function () { show(i); });
    thumbs.appendChild(b);
  });
  $('#viewer-n').textContent = SLIDES.length;
  function show(i) {
    vi = (i + SLIDES.length) % SLIDES.length;
    vImg.src = src(vi); vImg.alt = SLIDES[vi];
    $('#viewer-title').textContent = SLIDES[vi];
    $('#viewer-i').textContent = vi + 1;
    $$('button', thumbs).forEach(function (b, k) { b.classList.toggle('is-on', k === vi); if (k === vi) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    if (motion) gsap.fromTo(vImg, { opacity: 0, scale: 0.985 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' });
  }
  ['#deck-open', '#deck-open-2'].forEach(function (s) {
    $(s).addEventListener('click', function () { openDialog(viewer, this); show(0); });
  });
  $('#viewer-close').addEventListener('click', function () { viewer.close(); });
  $('#viewer-prev').addEventListener('click', function () { show(vi - 1); });
  $('#viewer-next').addEventListener('click', function () { show(vi + 1); });
  viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(vi + 1); if (e.key === 'ArrowLeft') show(vi - 1); });
  var tx = null;
  vImg.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  vImg.addEventListener('touchend', function (e) { if (tx === null) return; var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) show(vi + (d < 0 ? 1 : -1)); tx = null; });

  /* ================= tab lists: arrow keys move between tabs ================= */
  function arrowKeys(tabs, select) {
    tabs.forEach(function (t, k) {
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (k + d + tabs.length) % tabs.length; select(n, true); tabs[n].focus();
      });
    });
  }

  /* ================= hero chart: hover reads the trajectory ================= */
  var plot = $('.bchart__plot'), line = $('#bc-line'), dot = $('#bc-dot'), tip = $('#bc-tip'), cross = $('#bc-cross');
  var stops = $$('.bc__stop', tip), LEN = line.getTotalLength();
  function pointAtXSlow(x) {
    var lo = 0, hi = LEN, p;
    for (var i = 0; i < 22; i++) { var mid = (lo + hi) / 2; p = line.getPointAtLength(mid); if (p.x < x) lo = mid; else hi = mid; }
    return p;
  }
  /* the curve is sampled once, so following it costs nothing per frame */
  var CURVE = [];
  for (var cx = 0; cx <= 400; cx++) CURVE.push(pointAtXSlow(cx).y);
  function pointAtX(x) {
    x = Math.max(0, Math.min(400, x));
    var i = Math.floor(x), f = x - i, y0 = CURVE[i], y1 = CURVE[Math.min(400, i + 1)];
    return { x: x, y: y0 + (y1 - y0) * f };
  }
  /* sizes are read only when they can change, never in the middle of an animation frame */
  var plotW = plot.offsetWidth, plotH = plot.offsetHeight, tipW = 0, tipH = 0;
  function measureTip() { tipW = tip.offsetWidth; tipH = tip.offsetHeight; }
  measureTip();
  if ('ResizeObserver' in window) new ResizeObserver(function () { plotW = plot.offsetWidth; plotH = plot.offsetHeight; measureTip(); }).observe(plot);
  var curStop = -1, chart = { f: 1 }, chartAuto = null;
  function placeAt(fx) {
    fx = Math.max(0, Math.min(1, fx));
    var r = { width: plotW, height: plotH }, p = pointAtX(fx * 400);
    var px = p.x / 400 * r.width, py = p.y / 180 * r.height;
    dot.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    cross.setAttribute('x1', p.x); cross.setAttribute('x2', p.x);
    var s = fx < 1 / 3 ? 0 : fx < 2 / 3 ? 1 : 2;
    if (s !== curStop) { curStop = s; stops.forEach(function (el, k) { el.classList.toggle('is-on', k === s); }); measureTip(); }
    var tw = tipW, th = tipH;
    var tx2 = Math.max(0, Math.min(r.width - tw, px - tw / 2)), ty = py - th - 18;
    if (ty < -10) ty = py + 18;
    tip.style.transform = 'translate(' + tx2 + 'px,' + ty + 'px)';
  }
  placeAt(1);
  plot.addEventListener('pointermove', function (e) {
    var r = plot.getBoundingClientRect();
    plot.classList.add('is-hover');
    if (chartAuto) chartAuto.pause();
    chart.f = (e.clientX - r.left) / r.width; placeAt(chart.f);
  });
  plot.addEventListener('pointerleave', function () { plot.classList.remove('is-hover'); if (chartAuto) chartAuto.play(); });
  langHooks.push(function () { measureTip(); placeAt(chart.f); });

  /* ================= BillQuiry: mini builder ================= */
  var bqTabs = $$('.bqb__tab'), bqScenes = $$('.bqs'), bqCur = 0, bqTimer = null, bqVisible = false;
  function bqSet(i, user) {
    var prev = bqScenes[bqCur], next = bqScenes[i];
    bqTabs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); });
    bqCur = i;
    bqScenes.forEach(function (s) { if (s !== next && s !== prev) s.classList.remove('is-on'); });
    if (motion) {
      if (prev !== next) gsap.to(prev, { opacity: 0, duration: 0.35, onComplete: function () { prev.classList.remove('is-on'); gsap.set(prev, { clearProps: 'opacity' }); } });
      next.classList.add('is-on');
      var parts = $$('.bqs__nav, .bqs__h, .bqs__l, .bqs__btn, .bqs__img, .bqs__video, .bqs__list li, .bqs__kpis i', next);
      if (next.classList.contains('bqs--folio')) parts = $$('i', next);
      gsap.fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.4 });
      gsap.fromTo(parts, { opacity: 0, y: 14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out', delay: 0.15, clearProps: 'transform' });
      gsap.fromTo($$('.bqs__chart i', next), { scaleY: 0 }, { scaleY: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out', delay: 0.3 });
      gsap.fromTo($$('.bqs__vbar i', next), { width: '0%' }, { width: '62%', duration: 2.6, ease: 'power1.inOut', delay: 0.3 });
    } else {
      if (prev) prev.classList.remove('is-on'); next.classList.add('is-on');
    }
    if (user) bqSchedule();
  }
  function bqSchedule() { clearTimeout(bqTimer); if (bqVisible && !reduce) bqTimer = setTimeout(function () { bqSet((bqCur + 1) % bqTabs.length); bqSchedule(); }, 3400); }
  bqTabs.forEach(function (t, k) { t.addEventListener('click', function () { bqSet(k, true); }); });
  whileVisible($('#bqb'), function () { bqVisible = true; bqSchedule(); }, function () { bqVisible = false; clearTimeout(bqTimer); });

  /* ================= academic projects: tabs that advance on their own ================= */
  var acTabs = $$('.acp__tab'), acPanes = $$('.acp__pane'), acCur = 0, acVisible = false, acProg = null, acUser = false;
  var paneEnter = [];
  function acSet(i, user) {
    var next = acPanes[i], changed = i !== acCur;
    acTabs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    acPanes.forEach(function (p, k) { p.hidden = k !== i; });
    acCur = i;
    if (user) acUser = true;
    if (motion && changed) {
      gsap.fromTo($('.acp__visual', next), { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' });
      gsap.fromTo($$('.acp__copy > *', next), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' });
    }
    if (paneEnter[i]) paneEnter[i]();
    acRun();
  }
  function acRun() {
    if (!G) return;
    if (acProg) acProg.kill();
    $$('.acp__prog').forEach(function (p) { gsap.set(p, { scaleX: 0 }); });
    if (!acVisible || reduce || acUser) return;
    acProg = gsap.to($('.acp__prog', acTabs[acCur]), { scaleX: 1, duration: 9, ease: 'none', onComplete: function () { acSet((acCur + 1) % acTabs.length); } });
  }
  acTabs.forEach(function (t, k) { t.tabIndex = k === 0 ? 0 : -1; t.addEventListener('click', function () { acSet(k, true); }); });
  arrowKeys(acTabs, acSet);
  whileVisible($('#acp'), function () { acVisible = true; if (paneEnter[acCur]) paneEnter[acCur](); acRun(); }, function () { acVisible = false; if (acProg) acProg.pause(); });

  /* Grossiste Al Baraka: an order moves through every step */
  var stepEls = $$('.flow__step'), fCur = -1, flowT = null;
  function stepName(i) { return stepEls[i].querySelector('span:last-child').textContent; }
  function setStep(i) {
    fCur = i;
    stepEls.forEach(function (s, k) { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
    var lab = $('#flow-label');
    lab.textContent = stepName(i);
    $('#flow-k').textContent = i + 1;
    $('#flow-bar').style.transform = 'scaleX(' + (i + 1) / stepEls.length + ')';
    if (motion) gsap.fromTo(lab, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
  }
  langHooks.push(function () { if (fCur >= 0) $('#flow-label').textContent = stepName(fCur); });
  $('#flow-bar').style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)';
  function flowTick() { clearTimeout(flowT); if (acCur !== 0 || !acVisible || reduce) return; setStep((fCur + 1) % stepEls.length); flowT = setTimeout(flowTick, 1250); }
  paneEnter[0] = function () { if (fCur < 0) setStep(0); clearTimeout(flowT); flowT = setTimeout(flowTick, 1250); };

  /* sports-club comparison: each country lights up as a lens is applied */
  var cmpNodes = $$('.cmp__node:not(.cmp__node--main)'), lenses = $$('.cmp__lenses span'), cmpT = null, cmpI = 0;
  function cmpTick() {
    clearTimeout(cmpT);
    lenses.forEach(function (l, k) { l.classList.toggle('is-on', k === cmpI % 3); });
    cmpNodes.forEach(function (n, k) { n.classList.toggle('is-hit', k === cmpI % 3); });
    if (motion) gsap.fromTo(cmpNodes[cmpI % 3], { scale: 0.9 }, { scale: 1, duration: 0.7, ease: 'back.out(2)' });
    cmpI++;
    if (acCur === 1 && acVisible && !reduce) cmpT = setTimeout(cmpTick, 1500);
  }
  paneEnter[1] = function () {
    clearTimeout(cmpT);
    if (motion) {
      if (window.DrawSVGPlugin) gsap.fromTo('.cmp__lines path', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.1, stagger: 0.12, ease: 'expo.inOut', clearProps: 'all' });
      gsap.fromTo('.cmp__node', { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.8, stagger: 0.1, ease: 'back.out(1.7)' });
    }
    cmpT = setTimeout(cmpTick, 600);
  };

  /* Rosewood: departments pop into orbit */
  paneEnter[2] = function () {
    if (!motion) return;
    gsap.fromTo('.rw__fan img', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' });
    gsap.fromTo('.rw__d', { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.1, ease: 'power2.out', delay: 0.3 });
  };

  /* business simulation: phases advance and results grow */
  var simPs = $$('.sim__p'), simBars = $$('.sim__bars i'), simT = null, simI = 0;
  function simTick() {
    clearTimeout(simT);
    var i = simI % simPs.length;
    simPs.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    simBars.forEach(function (b, k) { b.classList.toggle('is-on', k <= i); });
    $('#sim-bar').style.transform = 'scaleX(' + (i + 1) / simPs.length + ')';
    simI++;
    if (acCur === 3 && acVisible && !reduce) simT = setTimeout(simTick, 1300);
  }
  $('#sim-bar').style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)';
  paneEnter[3] = function () {
    if (motion) gsap.fromTo(simBars, { scaleY: 0 }, { scaleY: 1, duration: 1, stagger: 0.08, ease: 'expo.out' });
    simI = 0; simTick();
  };

  /* ================= skills tabs ================= */
  var skTabs = $$('.skills__tab'), skPanes = $$('.skills__pane'), skPill = $('#sk-pill'), skCur = 0;
  function placePill() { var t = skTabs[skCur]; skPill.style.left = t.offsetLeft + 'px'; skPill.style.width = t.offsetWidth + 'px'; }
  function fillDots(anim) {
    $$('.lg__dots').forEach(function (d, r) {
      var v = parseInt(d.style.getPropertyValue('--v'), 10) || 0;
      $$('i', d).forEach(function (dot, k) {
        dot.classList.remove('is-on');
        if (k < v) { if (anim) setTimeout(function () { dot.classList.add('is-on'); }, 150 + r * 70 + k * 80); else dot.classList.add('is-on'); }
      });
    });
  }
  function skSet(i) {
    skCur = i;
    skTabs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    skPanes.forEach(function (p, k) { p.hidden = k !== i; });
    placePill();
    var pane = skPanes[i];
    if (motion) gsap.fromTo($$('.kicker, .chips span, .skills__note, .lg li', pane), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.03, ease: 'expo.out' });
    if (pane.id === 'skp-lang') fillDots(motion);
  }
  fillDots(false);
  skTabs.forEach(function (t, k) { t.tabIndex = k === 0 ? 0 : -1; t.addEventListener('click', function () { skSet(k); }); });
  arrowKeys(skTabs, skSet);
  langHooks.push(placePill);
  addEventListener('resize', placePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);

  /* ================= pointer light ================= */
  if (fine) {
    $$('.bq, .pcard__demo, .xc, .cred').forEach(function (d) {
      d.addEventListener('pointermove', function (e) { var r = d.getBoundingClientRect(); d.style.setProperty('--px', (e.clientX - r.left) + 'px'); d.style.setProperty('--py', (e.clientY - r.top) + 'px'); });
    });
    var contact = $('#contact');
    contact.addEventListener('pointermove', function (e) { var r = contact.getBoundingClientRect(); contact.style.setProperty('--gx', (e.clientX - r.left) + 'px'); contact.style.setProperty('--gy', (e.clientY - r.top) + 'px'); });
  }

  /* ================= chapters ================= */
  var chArts = $$('.ch'), chImgs = $$('.ch-img'), chCur = 0, routeLis = $$('.route li');
  function setChapter(i) {
    if (i === chCur) return;
    var prev = chImgs[chCur], next = chImgs[i], down = i > chCur;
    chArts.forEach(function (a, k) { a.classList.toggle('is-on', k === i); });
    routeLis.forEach(function (l, k) { l.classList.toggle('is-on', k <= i); });
    $('#ch-count').textContent = '0' + (i + 1);
    chCur = i;
    if (!motion) { chImgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); }); return; }
    gsap.set(next, { zIndex: 2 }); gsap.set(prev, { zIndex: 1 });
    gsap.fromTo(next, { clipPath: down ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: 1.14 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.2, ease: 'expo.inOut', onComplete: function () { chImgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); if (k !== i) gsap.set(im, { clipPath: 'inset(100% 0% 0% 0%)' }); }); } });
    gsap.to(prev, { scale: 1.08, duration: 1.2, ease: 'expo.inOut' });
    gsap.to('#route-bar', { scaleX: [0.08, 0.5, 1][i], duration: 1, ease: 'expo.inOut' });
  }
  chArts[0].classList.add('is-on');

  setLang(root.lang === 'fr' ? 'fr' : 'en', false);

  if (!G) return;
  if (reduce) {
    root.classList.remove('anim');
    chArts.forEach(function (a, k) { ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { if (s.isActive) setChapter(k); } }); });
    return;
  }

  /* ================= intro ================= */
  function splitLines(el) {
    if (!window.SplitText) return null;
    var sp = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'sl' });
    liveSplits.push(sp);
    return sp;
  }
  var title = $('#hero-title');
  var heroSplit = splitLines(title);
  gsap.set(title, { visibility: 'visible' });
  var hasDraw = !!window.DrawSVGPlugin;
  var folded = root.classList.contains('fold-intro');
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: folded ? 0 : 0.15, paused: folded });
  /* with the paper opening, the writing appears once the letter is open */
  if (folded) {
    var playIntro = function () { if (intro.paused()) intro.play(); };
    document.addEventListener('hg:open', playIntro);
    setTimeout(playIntro, 5200);
  }
  intro.to('.hero__kicker', { opacity: 1, duration: 0.8 }, 0);
  if (heroSplit) intro.from(heroSplit.lines, { yPercent: 110, duration: 1.4, stagger: 0.1, onComplete: function () { heroSplit.revert(); } }, 0.1);
  intro.fromTo('[data-intro]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.55)
    .set('.board', { opacity: 1 }, 0.25)
    .from('#bchart', { y: 60, opacity: 0, rotate: -2, duration: 1.4 }, 0.25)
    .from('#bc-area', { opacity: 0, duration: 1.4, ease: 'power2.out' }, 1.2)
    .from('.venture', { y: 50, opacity: 0, scale: 0.94, duration: 1.2, stagger: 0.12 }, 0.8)
    .from('#badge', { scale: 0, rotate: -120, duration: 1.3, ease: 'back.out(1.6)' }, 1.2)
    .from('#bc-dot', { scale: 0, duration: 0.6, ease: 'back.out(2)' }, 2)
    .fromTo('.glance', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2 }, 0.9);
  if (hasDraw) intro.fromTo('#bc-line', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.8, ease: 'power2.inOut' }, 0.6);

  /* the dot walks the trajectory until the visitor takes over */
  chartAuto = gsap.timeline({ paused: true, repeat: -1 })
    .fromTo(chart, { f: 0 }, { f: 1, duration: 6, ease: 'sine.inOut', onUpdate: function () { placeAt(chart.f); } })
    .to({}, { duration: 1.6 });
  var boardOn = true;
  intro.call(function () { plot.classList.add('is-auto'); if (boardOn) chartAuto.play(0); }, null, 2.4);
  whileVisible($('#board'), function () { boardOn = true; if (intro.progress() === 1 && !plot.classList.contains('is-hover')) chartAuto.play(); }, function () { boardOn = false; chartAuto.pause(); });
  addEventListener('resize', function () { plotW = plot.offsetWidth; plotH = plot.offsetHeight; measureTip(); placeAt(chart.f); });

  /* board layers float, and follow the mouse at their own depth */
  var layers = $$('[data-depth]', $('#board'));
  var floats = innerWidth > 640 ? layers.map(function (l, k) { return gsap.to(l, { yPercent: k ? -8 : -2, duration: 3 + k * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 + k * 0.3 }); }) : [];
  whileVisible($('.hero'), function () { floats.forEach(function (t) { t.resume(); }); }, function () { floats.forEach(function (t) { t.pause(); }); });
  if (fine) {
    var movers = layers.map(function (l) {
      var d = parseFloat(l.getAttribute('data-depth'));
      return { d: d, x: gsap.quickTo(l, 'x', { duration: 1.2, ease: 'power3.out' }), r: gsap.quickTo(l, 'rotation', { duration: 1.4, ease: 'power3.out' }) };
    });
    var badgeX = gsap.quickTo('#badge', 'x', { duration: 1.4, ease: 'power3.out' }), badgeY = gsap.quickTo('#badge', 'y', { duration: 1.4, ease: 'power3.out' });
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) {
      var nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      movers.forEach(function (m) { m.x(nx * 26 * m.d); m.r(nx * 1.4 * m.d); });
      badgeX(-nx * 30); badgeY(-ny * 24);
    });
    hero.addEventListener('pointerleave', function () { movers.forEach(function (m) { m.x(0); m.r(0); }); badgeX(0); badgeY(0); });
  }
  gsap.to('#board', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#badge svg', { rotate: '+=200', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

  /* section titles rise line by line */
  $$('[data-split]').forEach(function (el) {
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () {
      var sp = splitLines(el);
      gsap.set(el, { visibility: 'visible' });
      if (!sp) return;
      gsap.from(sp.lines, { yPercent: 110, duration: 1.3, stagger: 0.08, ease: 'expo.out', onComplete: function () { sp.revert(); } });
    } });
  });
  gsap.set('[data-reveal]', { opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: true }); }
  });

  /* chapters */
  chArts.forEach(function (a, k) { ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { if (s.isActive) setChapter(k); } }); });

  /* projects arrive */
  var bqTl = gsap.timeline({ scrollTrigger: { trigger: '#p-bq', start: 'top 82%', once: true } });
  bqTl.fromTo('#p-bq', { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, ease: 'expo.out' })
    .fromTo('.bq__copy > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.2)
    .fromTo('.bqb__win', { y: 60, rotationX: 14, transformPerspective: 1200, opacity: 0 }, { y: 0, rotationX: 0, opacity: 1, duration: 1.4, ease: 'expo.out' }, 0.25)
    .fromTo('.bqb__tab', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.7, ease: 'expo.out' }, 0.45);
  $$('.pcard').forEach(function (p, k) {
    gsap.fromTo(p, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, delay: k * 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.pp', start: 'top 85%', once: true } });
  });
  gsap.fromTo('.acp__tab', { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '#acp', start: 'top 82%', once: true } });
  gsap.fromTo('.acp__stage', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#acp', start: 'top 82%', once: true } });

  /* Study BFA: the page fills itself in, then switches to dark mode */
  var bfa = $('#bfa'), crumbsEl = $$('.bfa__crumb', bfa), resEl = $$('.bfa__res', bfa);
  var bfaTl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true });
  crumbsEl.forEach(function (c, k) { bfaTl.call(function () { crumbsEl.forEach(function (x, j) { x.classList.toggle('is-on', j === k); }); }, null, k * 0.7); });
  resEl.forEach(function (r, k) {
    bfaTl.call(function () { r.classList.add('is-done'); }, null, 2.2 + k * 0.38);
    bfaTl.fromTo(r, { scale: 1 }, { scale: 1.03, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 2.2 + k * 0.38);
  });
  bfaTl.call(function () { bfa.classList.add('is-dark'); }, null, 5.2)
    .call(function () { bfa.classList.remove('is-dark'); resEl.forEach(function (r) { r.classList.remove('is-done'); }); crumbsEl.forEach(function (x) { x.classList.remove('is-on'); }); }, null, 8.2)
    .to({}, { duration: 0.4 }, 8.2);
  whileVisible(bfa, function () { bfaTl.play(); }, function () { bfaTl.pause(); });

  /* The Teacher: the quote writes itself, then the lesson topics take turns */
  ScrollTrigger.create({
    trigger: '#teach', start: 'top 82%', once: true, onEnter: function () {
      if (!window.SplitText) return;
      var sp = SplitText.create('#teach-q', { type: 'words', mask: 'words' }); liveSplits.push(sp);
      gsap.from(sp.words, { yPercent: 110, duration: 1.1, stagger: 0.09, ease: 'expo.out', onComplete: function () { sp.revert(); } });
      gsap.from('#teach .chips span', { y: 16, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'expo.out', delay: 0.4 });
    }
  });
  var tChips = $$('.teach__chips span'), tI = 0, tT = null;
  function teachTick() { tChips.forEach(function (c, k) { c.classList.toggle('is-on', k === tI % tChips.length); }); tI++; tT = setTimeout(teachTick, 1400); }
  whileVisible($('#teach'), function () { clearTimeout(tT); tT = setTimeout(teachTick, 1600); }, function () { clearTimeout(tT); });

  /* ================= experience: cards rise in, icons draw ================= */
  gsap.fromTo('.xc', { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '#xgrid', start: 'top 85%', once: true } });
  if (hasDraw) gsap.from('.xc__ic *', { drawSVG: '0%', duration: 1.4, stagger: 0.03, ease: 'power2.inOut', delay: 0.3, scrollTrigger: { trigger: '#xgrid', start: 'top 85%', once: true } });
  var mm = gsap.matchMedia();
  mm.add('(min-width: 1001px)', function () {
    gsap.fromTo('#schools-line', { scaleX: 0, scaleY: 1 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#schools', start: 'top 85%', end: 'top 45%', scrub: 0.6 } });
  });
  mm.add('(max-width: 1000px)', function () {
    gsap.fromTo('#schools-line', { scaleY: 0, scaleX: 1 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#schools', start: 'top 75%', end: 'bottom 60%', scrub: 0.6 } });
  });
  gsap.fromTo('.school', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '#schools', start: 'top 85%', once: true } });
  gsap.from('.school__dot', { scale: 0, duration: 0.7, stagger: 0.15, ease: 'back.out(2.4)', delay: 0.3, scrollTrigger: { trigger: '#schools', start: 'top 85%', once: true } });

  /* credentials: numbers count, ring fills, cards tilt */
  $$('[data-count]').forEach(function (el) {
    var to = +el.getAttribute('data-count'), o = { v: 0 };
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  gsap.fromTo('#ring-v', { strokeDashoffset: 326.7 }, { strokeDashoffset: 326.7 * (1 - 125 / 160), duration: 2, ease: 'power3.out', scrollTrigger: { trigger: '#ring-v', start: 'top 90%', once: true } });
  if (fine) $$('[data-tilt]').forEach(function (c) {
    var rx = gsap.quickTo(c, 'rotationX', { duration: 0.8, ease: 'power3.out' }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    gsap.set(c, { transformPerspective: 900 });
    c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 8); rx(-((e.clientY - r.top) / r.height - 0.5) * 8); });
    c.addEventListener('pointerleave', function () { rx(0); ry(0); });
  });

  /* contact */
  gsap.fromTo('.crows li', { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.crows', start: 'top 85%', once: true } });
  gsap.fromTo('.goal', { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.goals', start: 'top 88%', once: true } });

  /* footer wordmark letters rise */
  var word = $('#ftr-word');
  word.innerHTML = word.textContent.split('').map(function (c) { return '<span class="c">' + c + '</span>'; }).join('');
  gsap.from($$('.c', word), { yPercent: 100, opacity: 0, duration: 1.2, stagger: 0.04, ease: 'expo.out', scrollTrigger: { trigger: word, start: 'top 95%', once: true } });

  /* magnetic buttons */
  if (fine) $$('[data-magnetic]').forEach(function (b) {
    var xTo = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3.out' }), yTo = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3.out' });
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.22); yTo((e.clientY - r.top - r.height / 2) * 0.3); });
    b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
  });

  addEventListener('load', function () { ScrollTrigger.refresh(); placeAt(chart.f); });
})();
