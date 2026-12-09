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
  function whileVisible(el, on, off) {
    if (!G || !el) return;
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? on() : off(); } });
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
    if (save) try { localStorage.setItem('hg-lang', l); } catch (e) {}
    if (G) ScrollTrigger.refresh();
  }
  $('#lang-btn').addEventListener('click', function () { setLang(lang === 'fr' ? 'en' : 'fr', true); });

  /* ================= theme ================= */
  function setThemeLabel() { $('#theme-btn').setAttribute('aria-label', tr(root.dataset.theme === 'dark' ? '__theme_light' : '__theme_dark')); }
  $('#theme-btn').addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('hg-theme', next); } catch (e) {}
    $('meta[name=theme-color]').content = next === 'dark' ? '#13110F' : '#F3EDE2';
    setThemeLabel();
  });
  if (root.dataset.theme === 'dark') $('meta[name=theme-color]').content = '#13110F';
  setLang(root.lang === 'fr' ? 'fr' : 'en', false);

  /* ================= smooth scroll ================= */
  var lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ================= header ================= */
  var hdr = $('#hdr'), bar = $('#progress'), lastY = 0;
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hdr.classList.toggle('is-scrolled', y > 20);
    hdr.classList.toggle('is-hidden', y > lastY && y > 500 && !menuOpen);
    lastY = y;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });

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
    var lab = tr(open ? '__menu_close' : '__menu_open'); $('.sr-only', menuBtn).textContent = lab;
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
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : t, { offset: id === '#top' ? 0 : -70, duration: 1.4 });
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

  /* ================= Rosewood presentation ================= */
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
  var opener = null;
  $('#deck-open').addEventListener('click', function () {
    opener = this; viewer.showModal(); show(0); if (lenis) lenis.stop();
    if (motion) gsap.from(viewer, { opacity: 0, duration: 0.4 });
  });
  viewer.addEventListener('close', function () { if (lenis) lenis.start(); if (opener) opener.focus(); });
  $('#viewer-close').addEventListener('click', function () { viewer.close(); });
  $('#viewer-prev').addEventListener('click', function () { show(vi - 1); });
  $('#viewer-next').addEventListener('click', function () { show(vi + 1); });
  viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(vi + 1); if (e.key === 'ArrowLeft') show(vi - 1); });
  var tx = null;
  vImg.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  vImg.addEventListener('touchend', function (e) { if (tx === null) return; var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) show(vi + (d < 0 ? 1 : -1)); tx = null; });

  /* ================= chapters (switch on scroll) ================= */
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

  /* ================= pointer light on demos ================= */
  if (fine) $$('.proj__demo').forEach(function (d) {
    d.addEventListener('pointermove', function (e) { var r = d.getBoundingClientRect(); d.style.setProperty('--px', (e.clientX - r.left) + 'px'); d.style.setProperty('--py', (e.clientY - r.top) + 'px'); });
  });
  var contact = $('#contact');
  if (fine) contact.addEventListener('pointermove', function (e) { var r = contact.getBoundingClientRect(); contact.style.setProperty('--gx', (e.clientX - r.left) + 'px'); contact.style.setProperty('--gy', (e.clientY - r.top) + 'px'); });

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
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 });
  intro.to('.hero__kicker', { opacity: 1, duration: 0.8 }, 0);
  if (heroSplit) intro.from(heroSplit.lines, { yPercent: 110, duration: 1.4, stagger: 0.1, onComplete: function () { heroSplit.revert(); } }, 0.1);
  intro.fromTo('[data-intro]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.55)
    .fromTo('.arch', { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.2)
    .fromTo('#arch-frame', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 30px 30px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.2)
    .from('#arch-sky', { scale: 1.3, duration: 2.2 }, 0.3)
    .from('#arch-front', { yPercent: 18, duration: 2 }, 0.5)
    .from('.badge', { scale: 0, rotate: -90, duration: 1.2, ease: 'back.out(1.6)' }, 1.1)
    .from('.arch__cap span', { opacity: 0, y: 10, duration: 0.8, stagger: 0.1 }, 1.2)
    .fromTo('.glance', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2 }, 0.9);

  /* hero picture: the skyline and sky move at different depths with the mouse */
  var tilt = $('#arch-tilt'), sky = $('#arch-sky'), front = $('#arch-front'), sun = $('#arch-sun');
  if (fine) {
    var rx = gsap.quickTo(tilt, 'rotationX', { duration: 1.2, ease: 'power3.out' }), ry = gsap.quickTo(tilt, 'rotationY', { duration: 1.2, ease: 'power3.out' });
    var skx = gsap.quickTo(sky, 'x', { duration: 1.4, ease: 'power3.out' }), sky_ = gsap.quickTo(sky, 'y', { duration: 1.4, ease: 'power3.out' });
    var fx = gsap.quickTo(front, 'x', { duration: 1.1, ease: 'power3.out' }), fy = gsap.quickTo(front, 'y', { duration: 1.1, ease: 'power3.out' });
    var sx = gsap.quickTo(sun, 'xPercent', { duration: 1.6, ease: 'power3.out' }), sy = gsap.quickTo(sun, 'yPercent', { duration: 1.6, ease: 'power3.out' });
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) {
      var nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      rx(-ny * 7); ry(nx * 9);
      skx(-nx * 14); sky_(-ny * 10);
      fx(-nx * 34); fy(-ny * 16);
      sx(nx * 60); sy(ny * 40);
    });
    hero.addEventListener('pointerleave', function () { rx(0); ry(0); skx(0); sky_(0); fx(0); fy(0); sx(0); sy(0); });
  }
  gsap.to(front, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to(sky, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#badge svg', { rotate: '+=200', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

  /* section titles rise line by line */
  $$('[data-split]').forEach(function (el) {
    ScrollTrigger.create({ trigger: el, start: 'top 86%', once: true, onEnter: function () {
      var sp = splitLines(el);
      gsap.set(el, { visibility: 'visible' });
      if (!sp) return;
      gsap.from(sp.lines, { yPercent: 110, duration: 1.3, stagger: 0.08, ease: 'expo.out', onComplete: function () { sp.revert(); } });
    } });
  });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%', once: true,
    onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: true }); }
  });
  gsap.set('[data-reveal]', { opacity: 0 });

  /* chapters */
  chArts.forEach(function (a, k) { ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { if (s.isActive) setChapter(k); } }); });

  /* project panels rise in */
  $$('.proj').forEach(function (p) {
    gsap.from($('.proj__demo', p), { y: 80, opacity: 0, rotate: 1.5, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 80%', once: true } });
    gsap.from($$('.proj__copy > *', p), { y: 30, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 78%', once: true } });
  });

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

  /* Grossiste Al Baraka: an order moves through every step */
  var stepEls = $$('.flow__step'), fCur = -1;
  function stepName(i) { return stepEls[i].querySelector('span:last-child').textContent; }
  function setStep(i) {
    fCur = i;
    stepEls.forEach(function (s, k) { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
    var lab = $('#flow-label');
    gsap.fromTo(lab, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', onStart: function () { lab.textContent = stepName(i); } });
    $('#flow-k').textContent = i + 1;
    gsap.to('#flow-bar', { scaleX: (i + 1) / stepEls.length, duration: 0.8, ease: 'expo.out' });
  }
  var flowAuto = gsap.delayedCall(1.25, function () { setStep((fCur + 1) % stepEls.length); flowAuto.restart(true); }).pause();
  whileVisible($('#flow'), function () { if (fCur < 0) setStep(0); flowAuto.restart(true); }, function () { flowAuto.pause(); });

  /* The Teacher: the quote writes itself word by word */
  ScrollTrigger.create({
    trigger: '#teach', start: 'top 78%', once: true, onEnter: function () {
      var q = $('#teach-q');
      if (!window.SplitText) return;
      var sp = SplitText.create(q, { type: 'words', mask: 'words' }); liveSplits.push(sp);
      gsap.from(sp.words, { yPercent: 110, duration: 1.1, stagger: 0.09, ease: 'expo.out', onComplete: function () { sp.revert(); } });
    }
  });
  gsap.from('#teach .chips span', { y: 16, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '#teach', start: 'top 70%', once: true } });

  /* education line draws as you read */
  gsap.fromTo('#schools-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#schools', start: 'top 75%', end: 'bottom 60%', scrub: 0.6 } });

  /* credentials: numbers count, ring fills */
  $$('[data-count]').forEach(function (el) {
    var to = +el.getAttribute('data-count'), o = { v: 0 };
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  gsap.fromTo('#ring-v', { strokeDashoffset: 326.7 }, { strokeDashoffset: 326.7 * (1 - 125 / 160), duration: 2, ease: 'power3.out', scrollTrigger: { trigger: '#ring-v', start: 'top 88%', once: true } });

  /* contact rows slide in */
  gsap.from('.crows li', { x: 40, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.crows', start: 'top 82%', once: true } });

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

  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
