/* Paper fold — the opening letter and the light/dark page fold.
   Exposes window.HGFold.theme(apply): folds what is on screen into a letter,
   turns it over, calls apply() and unfolds the page in the new mode. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ok = !reduce && 'animate' in Element.prototype;
  var EASE = 'cubic-bezier(.66,0,.3,1)';
  var P = 'perspective(1800px) ';

  function anim(el, frames, ms, delay, easing) {
    if (!el) return Promise.resolve();
    var a = el.animate(frames, { duration: ms, delay: delay || 0, easing: easing || EASE, fill: 'both' });
    return a.finished.catch(function () {});
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function q(s, c) { return (c || document).querySelector(s); }

  /* flap: fold (0 → ±180) or unfold (±180 → 0), with light falling across it */
  function flap(panel, sign, unfold, ms, delay) {
    var from = unfold ? sign * 180 : 0, to = unfold ? 0 : sign * 180;
    var shadeF = q('.fold__front .fold__shade', panel), shadeB = q('.fold__back .fold__shade', panel);
    var f = unfold ? [{ opacity: 0.55 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0.55 }];
    var b = unfold ? [{ opacity: 0 }, { opacity: 0.5 }] : [{ opacity: 0.5 }, { opacity: 0 }];
    anim(shadeF, f, ms, delay); anim(shadeB, b, ms, delay);
    return anim(panel, [{ transform: P + 'rotateX(' + from + 'deg)' }, { transform: P + 'rotateX(' + to + 'deg)' }], ms, delay);
  }

  /* ---------- markup ---------- */
  function face(cls, i) {
    var f = document.createElement('div');
    f.className = 'fold__face ' + cls;
    f.style.backgroundPosition = '0 ' + (-i * innerHeight / 3) + 'px';
    var s = document.createElement('i'); s.className = 'fold__shade'; f.appendChild(s);
    return f;
  }
  function buildLetter(pages) {
    var letter = document.createElement('div'); letter.className = 'fold__letter';
    var sh = document.createElement('div'); sh.className = 'fold__shadow'; letter.appendChild(sh);
    ['top', 'mid', 'bot'].forEach(function (k, i) {
      var p = document.createElement('div'); p.className = 'fold__p fold__p--' + k;
      var fr = face('fold__front', i);
      if (pages) { fr.appendChild(pages[i]); var v = document.createElement('i'); v.className = 'fold__veil'; fr.appendChild(v); }
      p.appendChild(fr);
      if (k !== 'mid') {
        var bk = face('fold__back', i);
        if (k === 'top') {
          var seal = document.createElement('span'); seal.className = 'fold__seal'; seal.textContent = 'HG'; bk.appendChild(seal);
        }
        p.appendChild(bk);
      } else {
        ['a', 'b'].forEach(function (c) { var cr = document.createElement('i'); cr.className = 'fold__crease fold__crease--' + c; fr.appendChild(cr); });
      }
      letter.appendChild(p);
    });
    return letter;
  }

  /* ---------- a static snapshot of what is on screen ---------- */
  function snapshot() {
    var vh = innerHeight, sy = scrollY, w = root.clientWidth, h = vh / 3;
    var bs = getComputedStyle(document.body);
    var page = document.createElement('div');
    page.className = 'fold__page';
    page.style.cssText = 'top:' + (-sy) + 'px;width:' + w + 'px;height:' + root.scrollHeight + 'px;background-color:' + bs.backgroundColor +
      ';background-image:' + bs.backgroundImage + ';background-size:' + bs.backgroundSize + ';color:' + bs.color + ';font:' + bs.font;

    var kids = Array.prototype.slice.call(document.body.children);
    kids.forEach(function (el) {
      if (el.tagName === 'SCRIPT' || el.classList.contains('fold') || el.classList.contains('skip') || el.classList.contains('toast')) return;
      if (el.tagName === 'svg' && el.getAttribute('width') === '0') return;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      var c = el.cloneNode(true);
      prune(el, c, vh, 0);
      if (cs.position === 'fixed') {
        var r = el.getBoundingClientRect();
        c.style.position = 'absolute'; c.style.top = (sy + r.top) + 'px'; c.style.left = r.left + 'px';
        c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; c.style.right = 'auto'; c.style.bottom = 'auto'; c.style.margin = '0';
      }
      page.appendChild(c);
    });
    page.querySelectorAll('script,[id="fold-intro"]').forEach(function (n) { n.remove(); });
    page.querySelectorAll('[loading="lazy"]').forEach(function (n) { n.removeAttribute('loading'); });

    /* sticky elements: measure where the copy lands and nudge it to where the original is */
    var stick = [].slice.call(document.querySelectorAll('.chapters__media')).filter(function (el) {
      var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh;
    });
    if (stick.length) {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;inset:0;overflow:hidden;contain:paint;visibility:hidden;pointer-events:none;z-index:-1';
      probe.appendChild(page); document.body.appendChild(probe);
      var copies = page.querySelectorAll('.chapters__media');
      var all = document.querySelectorAll('.chapters__media');
      stick.forEach(function (el) {
        var c = copies[[].indexOf.call(all, el)];
        if (!c) return;
        var a = el.getBoundingClientRect(), b = c.getBoundingClientRect();
        c.style.translate = (a.left - b.left) + 'px ' + (a.top - b.top) + 'px';
      });
      probe.remove();
    }
    var pages = [page, page.cloneNode(true), page.cloneNode(true)];
    pages.forEach(function (p, i) { p.style.top = (-sy - i * h) + 'px'; });
    return pages;
  }
  /* copies of sections far off screen keep their height but lose their contents */
  function prune(live, copy, vh, depth) {
    var L = live.children, C = copy.children;
    for (var i = 0; i < L.length && i < C.length; i++) {
      var r = L[i].getBoundingClientRect();
      if (r.height === 0) continue;
      if (r.bottom < -40 || r.top > vh + 40) {
        C[i].style.height = r.height + 'px'; C[i].style.overflow = 'hidden';
        while (C[i].firstChild) C[i].removeChild(C[i].firstChild);
      } else if (depth < 3 && r.height > vh * 1.4) prune(L[i], C[i], vh, depth + 1);
    }
  }

  /* ---------- scroll lock while the paper moves ---------- */
  function stop(e) { e.preventDefault(); }
  var keys = { 32: 1, 33: 1, 34: 1, 35: 1, 36: 1, 37: 1, 38: 1, 39: 1, 40: 1 };
  function stopKeys(e) { if (keys[e.keyCode]) e.preventDefault(); }
  function lock(on) {
    var m = on ? 'addEventListener' : 'removeEventListener';
    window[m]('wheel', stop, { passive: false }); window[m]('touchmove', stop, { passive: false }); window[m]('keydown', stopKeys);
    if (window.__lenis) on ? window.__lenis.stop() : window.__lenis.start();
  }

  /* ---------- getting the page ready while the letter is still folded ----------
     Fonts load, every photograph on the page is fetched and decoded, and the window's load
     event fires (styles, scripts, paper textures). Only then does the letter open, so the
     first scroll never waits on a download or an image decode. Capped, so a slow
     connection still gets the page. */
  var READY_CAP = 6500;
  function noop() {}
  function frames(n) { return new Promise(function (r) { (function f() { n-- > 0 ? requestAnimationFrame(f) : r(); })(); }); }
  function prepare(onProgress) {
    var jobs = [];
    if (document.fonts && document.fonts.load) {
      ['400 1em Cormorant', 'italic 400 1em Cormorant', '400 1em Hanken', 'italic 400 1em Hanken'].forEach(function (f) {
        jobs.push(document.fonts.load(f));
      });
    }
    [].forEach.call(document.querySelectorAll('main img'), function (img) {
      if (img.loading === 'lazy') img.loading = 'eager';
      jobs.push(img.decode ? img.decode() : new Promise(function (r) { if (img.complete) r(); else { img.onload = r; img.onerror = r; } }));
    });
    jobs.push(new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); }));
    var n = 0, total = jobs.length;
    return Promise.all(jobs.map(function (p) {
      return Promise.resolve(p).catch(noop).then(function () { n++; onProgress(n / total); });
    })).then(function () { return frames(2); });
  }

  /* ---------- opening: the folded letter on the desk opens into the site ---------- */
  function intro() {
    var ov = document.getElementById('fold-intro');
    if (!ov || !root.classList.contains('fold-intro')) return;
    function done() {
      if (!ov.parentNode) return;
      ov.remove(); root.classList.remove('fold-intro');
      document.dispatchEvent(new Event('hg:open'));
    }
    if (!ok) return done();
    ov.style.animation = 'none';
    var letter = q('.fold__letter', ov), top = q('.fold__p--top', ov), bot = q('.fold__p--bot', ov), sh = q('.fold__shadow', ov);
    var load = q('.fold__load', ov), bar = q('.fold__bar', ov);
    var isReady = false;
    var ready = prepare(function (f) { if (bar) bar.style.transform = 'scaleX(' + f + ')'; })
      .then(function () { isReady = true; });
    /* the loading line only shows if the wait is long enough to notice */
    var showLoad = setTimeout(function () { if (!isReady && load) load.classList.add('is-on'); }, 350);
    var skip = function () { ov.getAnimations({ subtree: true }).forEach(function (a) { a.finish(); }); };
    ov.addEventListener('click', skip); ov.addEventListener('keydown', skip);
    lock(true);
    anim(letter, [{ opacity: 0, transform: 'translateY(26px) scale(.58) rotate(-3deg)' }, { opacity: 1, transform: 'scale(.58) rotate(-1.5deg)' }], 560, 80, 'cubic-bezier(.16,1,.3,1)')
      .then(function () { return Promise.race([ready, wait(READY_CAP)]); })
      .then(function () {
        clearTimeout(showLoad);
        if (load) anim(load, [{ opacity: getComputedStyle(load).opacity }, { opacity: 0 }], 300, 0, 'ease-out');
        return wait(180);
      })
      .then(function () {
        flap(top, -1, true, 760, 0);
        var b = flap(bot, 1, true, 760, 360);
        anim(letter, [{ transform: 'scale(.58) rotate(-1.5deg)' }, { transform: 'scale(1) rotate(0deg)' }], 820, 760, 'cubic-bezier(.7,0,.2,1)');
        anim(sh, [{ opacity: 1 }, { opacity: 0 }], 600, 900);
        [].forEach.call(ov.querySelectorAll('.fold__crease'), function (c) { anim(c, [{ opacity: 0 }, { opacity: 1 }], 400, 700); });
        return b.then(function () { return wait(470); });
      })
      .then(function () {
        lock(false);
        document.dispatchEvent(new Event('hg:open'));
        return anim(ov, [{ opacity: 1 }, { opacity: 0 }], 650, 0, 'ease-out');
      })
      .then(done, done);
  }

  /* ---------- light ↔ dark: the page folds up, turns over, and opens in the other mode ---------- */
  var busy = false;
  function theme(apply) {
    if (busy) return;
    if (!ok) { apply(); return; }
    busy = true;
    var ov = document.createElement('div');
    ov.className = 'fold'; ov.setAttribute('aria-hidden', 'true');
    var desk = document.createElement('div'); desk.className = 'fold__desk'; ov.appendChild(desk);
    var a = buildLetter(snapshot());
    ov.appendChild(a); document.body.appendChild(ov);
    lock(true);
    var aTop = q('.fold__p--top', a), aBot = q('.fold__p--bot', a), aSh = q('.fold__shadow', a);
    var b;
    flap(aBot, 1, false, 540, 0);
    anim(aSh, [{ opacity: 0 }, { opacity: 1 }], 360, 260);
    flap(aTop, -1, false, 540, 230)
      .then(function () {
        return anim(a, [{ transform: 'scale(1)' }, { transform: 'scale(.58) rotate(-1.5deg)' }], 440, 0, 'cubic-bezier(.6,0,.3,1)');
      })
      .then(function () {
        return anim(a, [{ transform: P + 'scale(.58) rotate(-1.5deg) rotateY(0deg)' }, { transform: P + 'scale(.58) rotate(-1.5deg) rotateY(90deg)' }], 230, 30, 'cubic-bezier(.55,0,1,.45)');
      })
      .then(function () {
        /* switch with transitions off, so the copy shows the finished night (or day) page */
        root.classList.add('fold-nt'); apply(); void document.body.offsetHeight;
        b = buildLetter(snapshot());
        var bTop = q('.fold__p--top', b), bBot = q('.fold__p--bot', b);
        bTop.style.transform = P + 'rotateX(-180deg)'; bBot.style.transform = P + 'rotateX(180deg)';
        q('.fold__shadow', b).style.opacity = 1;
        b.style.transform = P + 'scale(.58) rotate(-1.5deg) rotateY(-90deg)';
        a.remove(); ov.appendChild(b);
        return anim(b, [{ transform: P + 'scale(.58) rotate(-1.5deg) rotateY(-90deg)' }, { transform: P + 'scale(.58) rotate(-1.5deg) rotateY(0deg)' }], 260, 0, 'cubic-bezier(0,.55,.45,1)');
      })
      .then(function () {
        var bTop = q('.fold__p--top', b), bBot = q('.fold__p--bot', b);
        anim(b, [{ transform: 'scale(.58) rotate(-1.5deg)' }, { transform: 'scale(1) rotate(0deg)' }], 580, 420, 'cubic-bezier(.7,0,.2,1)');
        anim(q('.fold__shadow', b), [{ opacity: 1 }, { opacity: 0 }], 460, 600);
        flap(bTop, -1, true, 580, 0);
        [].forEach.call(b.querySelectorAll('.fold__crease'), function (c) { anim(c, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], 900, 600); });
        return flap(bBot, 1, true, 580, 240).then(function () { return wait(300); });
      })
      .then(function () { return anim(ov, [{ opacity: 1 }, { opacity: 0 }], 260, 0, 'ease-out'); })
      .then(finish, finish);
    function finish() { ov.remove(); root.classList.remove('fold-nt'); lock(false); busy = false; }
  }

  window.HGFold = { theme: theme };
  if (document.readyState === 'complete') intro(); else document.addEventListener('DOMContentLoaded', intro);
})();
