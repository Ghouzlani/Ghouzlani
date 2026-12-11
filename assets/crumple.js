/* Crumpled paper: the opening and the light/dark switch.
   The page is painted into an image, laid on a sheet of paper drawn with WebGL, and that sheet is
   crumpled into a ball and smoothed out again: creases, lighting and shading included.
   Exposes window.HGPaper.theme(apply): crumples what is on screen, calls apply() while it is a
   ball, and opens the page out flat in the new mode. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function frames(n) { return new Promise(function (r) { (function f() { n-- > 0 ? requestAnimationFrame(f) : r(); })(); }); }
  function noop() {}
  var speed = 1;
  /* run fn(t) from 0 to 1 over ms, eased */
  function tween(ms, fn, ease) {
    return new Promise(function (res) {
      var t0 = performance.now();
      (function step(now) {
        var t = Math.min(1, ((now - t0) * speed) / ms);
        fn(ease ? ease(t) : t);
        if (t < 1) requestAnimationFrame(step); else res();
      })(t0);
    });
  }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function inCubic(t) { return t * t * t; }

  /* ================= the page, painted into an image ================= */
  var imgCache = {};
  function imageFor(url) {
    if (!imgCache[url]) { var im = new Image(); im.src = url; imgCache[url] = im; }
    return imgCache[url];
  }
  function px(v) { return parseFloat(v) || 0; }
  function clear(c) { return !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c); }
  function radius(cs, r) {
    var v = cs.borderTopLeftRadius;
    if (!v || v === '0px') return 0;
    var n = parseFloat(v);
    if (v.indexOf('%') > -1) n = Math.min(r.width, r.height) * n / 100;
    return Math.min(n, r.width / 2, r.height / 2);
  }
  function boxPath(ctx, r, rad) {
    ctx.beginPath();
    if (rad > 0 && ctx.roundRect) ctx.roundRect(r.left, r.top, r.width, r.height, rad);
    else ctx.rect(r.left, r.top, r.width, r.height);
  }
  /* paper textures and other url() layers, tiled at their CSS size from the box's corner */
  function urlLayers(ctx, cs, r, rad, oy) {
    var bi = cs.backgroundImage;
    if (!bi || bi.indexOf('url(') < 0) return;
    var layers = bi.split(/,(?![^(]*\))/), sizes = (cs.backgroundSize || '').split(',');
    for (var i = layers.length - 1; i >= 0; i--) {
      var m = /url\(["']?([^"')]+)["']?\)/.exec(layers[i]);
      if (!m) continue;
      var im = imageFor(m[1]);
      if (!im.complete || !im.naturalWidth) continue;
      var sz = (sizes[i] || sizes[0] || '').trim().split(/\s+/), w = px(sz[0]) || im.naturalWidth;
      var pat = ctx.createPattern(im, 'repeat');
      if (!pat) continue;
      var s = w / im.naturalWidth;
      pat.setTransform(new DOMMatrix().translate(r.left, r.top + (oy || 0)).scale(s));
      ctx.fillStyle = pat;
      boxPath(ctx, r, rad); ctx.fill();
    }
  }
  /* inline <svg> (the chart, icons) as images, with their computed colours written in */
  var SVG_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-color', 'stop-opacity', 'visibility', 'display'];
  function svgImage(svg, r) {
    try {
      var clone = svg.cloneNode(true);
      var src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
      for (var i = 0; i < src.length && i < dst.length; i++) {
        var cs = getComputedStyle(src[i]), st = '';
        SVG_PROPS.forEach(function (p) { st += p + ':' + cs.getPropertyValue(p) + ';'; });
        dst[i].setAttribute('style', st + (dst[i].getAttribute('style') || ''));
      }
      clone.querySelectorAll('use').forEach(function (u) {
        var id = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').slice(1);
        var sym = id && document.getElementById(id);
        if (!sym) return;
        var n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        n.setAttribute('viewBox', sym.getAttribute('viewBox') || '0 0 24 24');
        n.setAttribute('width', '100%'); n.setAttribute('height', '100%');
        n.innerHTML = sym.innerHTML;
        n.setAttribute('style', u.getAttribute('style') || '');
        u.parentNode.replaceChild(n, u);
      });
      var rc = getComputedStyle(svg);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', r.width); clone.setAttribute('height', r.height);
      clone.style.color = rc.color;
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      var im = new Image(); im.src = url;
      return (im.decode ? im.decode() : Promise.resolve()).then(function () { return im; }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function onScreen(r, W, H) { return r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && (r.width > 0 || r.height > 0); }
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, LINK: 1, META: 1, DIALOG: 1 };

  function rasterize(cv) {
    var W = innerWidth, H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    /* a CPU-side canvas: it is handed to WebGL once, with no GPU readback */
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    /* svgs first, so the walk below can draw them in paint order */
    var svgs = new Map(), jobs = [];
    document.querySelectorAll('body svg').forEach(function (s) {
      if (s.closest('.paper') || s.ownerSVGElement) return;
      var r = s.getBoundingClientRect();
      if (r.width < 6 || r.height < 6 || !onScreen(r, W, H)) return;
      jobs.push(svgImage(s, r).then(function (im) { if (im) svgs.set(s, im); }));
    });
    return Promise.race([Promise.all(jobs), wait(260)]).then(function () {
      var bs = getComputedStyle(document.body);
      ctx.fillStyle = clear(bs.backgroundColor) ? getComputedStyle(root).backgroundColor : bs.backgroundColor;
      ctx.fillRect(0, 0, W, H);
      urlLayers(ctx, bs, { left: 0, top: 0, width: W, height: H }, 0, -scrollY);
      var later = [], range = document.createRange();

      function text(node, cs, a) {
        var s = node.nodeValue;
        if (!/\S/.test(s)) return;
        var fill = cs.webkitTextFillColor && !clear(cs.webkitTextFillColor) ? cs.webkitTextFillColor : cs.color;
        if (clear(fill) || cs.visibility === 'hidden') return;
        ctx.globalAlpha = a; ctx.fillStyle = fill;
        ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        var up = cs.textTransform === 'uppercase', re = /\S+/g, m;
        while ((m = re.exec(s))) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          var rs = range.getClientRects();
          if (!rs.length) continue;
          var rr = rs[0];
          if (rr.bottom < 0 || rr.top > H || rr.right < 0 || rr.left > W) continue;
          var w = up ? m[0].toUpperCase() : m[0], mt = ctx.measureText(w);
          var asc = mt.fontBoundingBoxAscent || px(cs.fontSize) * 0.8, desc = mt.fontBoundingBoxDescent || px(cs.fontSize) * 0.2;
          ctx.fillText(w, rr.left, rr.top + (rr.height - asc - desc) / 2 + asc);
        }
      }
      function box(el, cs, r, a) {
        var rad = radius(cs, r);
        ctx.globalAlpha = a;
        if (!clear(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; boxPath(ctx, r, rad); ctx.fill(); }
        urlLayers(ctx, cs, r, rad, 0);
        var bt = px(cs.borderTopWidth), bb = px(cs.borderBottomWidth), bl = px(cs.borderLeftWidth), br = px(cs.borderRightWidth);
        if (bt && bb && bl && br && cs.borderTopColor === cs.borderLeftColor && !clear(cs.borderTopColor) && cs.borderTopStyle !== 'none') {
          ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = bt;
          var h = bt / 2;
          boxPath(ctx, { left: r.left + h, top: r.top + h, width: r.width - bt, height: r.height - bt }, Math.max(0, rad - h)); ctx.stroke();
        } else {
          if (bt && !clear(cs.borderTopColor) && cs.borderTopStyle !== 'none') { ctx.fillStyle = cs.borderTopColor; ctx.fillRect(r.left, r.top, r.width, bt); }
          if (bb && !clear(cs.borderBottomColor) && cs.borderBottomStyle !== 'none') { ctx.fillStyle = cs.borderBottomColor; ctx.fillRect(r.left, r.bottom - bb, r.width, bb); }
          if (bl && !clear(cs.borderLeftColor) && cs.borderLeftStyle !== 'none') { ctx.fillStyle = cs.borderLeftColor; ctx.fillRect(r.left, r.top, bl, r.height); }
          if (br && !clear(cs.borderRightColor) && cs.borderRightStyle !== 'none') { ctx.fillStyle = cs.borderRightColor; ctx.fillRect(r.right - br, r.top, br, r.height); }
        }
      }
      function image(el, cs, r, a) {
        var src = el.tagName === 'IMG' ? el : null;
        if (src && (!src.complete || !src.naturalWidth)) return;
        var iw = src ? src.naturalWidth : el.width, ih = src ? src.naturalHeight : el.height;
        if (!iw || !ih) return;
        var sx = 0, sy = 0, sw = iw, sh = ih;
        if (cs.objectFit === 'cover') {
          var k = Math.max(r.width / iw, r.height / ih);
          sw = r.width / k; sh = r.height / k; sx = (iw - sw) / 2; sy = (ih - sh) / 2;
        }
        ctx.save(); ctx.globalAlpha = a;
        boxPath(ctx, r, radius(cs, r)); ctx.clip();
        if (cs.filter && cs.filter !== 'none') ctx.filter = cs.filter;
        try { ctx.drawImage(src || el, sx, sy, sw, sh, r.left, r.top, r.width, r.height); } catch (e) {}
        ctx.restore();
      }
      function walk(el, a, fixedPass) {
        for (var n = el.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3) { text(n, getComputedStyle(el), a); continue; }
          if (n.nodeType !== 1 || SKIP[n.tagName] || n.classList.contains('paper') || n.classList.contains('skip')) continue;
          var cs = getComputedStyle(n);
          if (cs.display === 'none') continue;
          var na = a * px(cs.opacity === '' ? 1 : cs.opacity);
          if (cs.opacity !== '' && na < 0.02) continue;
          if (!fixedPass && cs.position === 'fixed') { later.push([n, na]); continue; }
          var r = n.getBoundingClientRect();
          if (cs.display !== 'contents' && !onScreen(r, W, H)) continue;
          if (cs.visibility !== 'hidden') {
            box(n, cs, r, na);
            if (n.tagName === 'IMG' || n.tagName === 'CANVAS') { image(n, cs, r, na); continue; }
            if (n.tagName === 'svg') { var im = svgs.get(n); if (im) { ctx.globalAlpha = na; ctx.drawImage(im, r.left, r.top, r.width, r.height); } continue; }
          }
          var clip = cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
          if (clip) { ctx.save(); boxPath(ctx, r, radius(cs, r)); ctx.clip(); }
          walk(n, na, true);
          if (clip) ctx.restore();
        }
      }
      walk(document.body, 1, false);
      later.forEach(function (it) {
        var n = it[0], cs = getComputedStyle(n), r = n.getBoundingClientRect();
        if (!onScreen(r, W, H) || cs.visibility === 'hidden') return;
        box(n, cs, r, it[1]); walk(n, it[1], true);
      });
      ctx.globalAlpha = 1;
      return cv;
    });
  }

  /* plain paper for the ball before the page is ready: the page colour with a fine tooth */
  function blankPaper(cv) {
    var W = 512, H = 320;
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor || '#F3EDE2';
    ctx.fillRect(0, 0, W, H);
    var id = ctx.getImageData(0, 0, W, H), d = id.data;
    for (var i = 0; i < d.length; i += 4) { var v = (Math.random() - 0.5) * 14; d[i] += v; d[i + 1] += v; d[i + 2] += v * 0.9; }
    ctx.putImageData(id, 0, 0);
    return cv;
  }

  /* ================= the sheet, in WebGL ================= */
  var VS = [
    'precision highp float;',
    'attribute vec2 a_uv;',
    'uniform float u_c, u_aspect, u_rot, u_seed, u_drop, u_scale;',
    'varying vec2 v_uv; varying vec3 v_n; varying float v_k; varying vec3 v_view;',
    /* 3D simplex noise (Ashima Arts, MIT) */
    'vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);}',
    'vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}',
    'float snoise(vec3 v){',
    ' const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);',
    ' vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);',
    ' vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);',
    ' vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;',
    ' i=m289(i);',
    ' vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));',
    ' float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;',
    ' vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);',
    ' vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);',
    ' vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);',
    ' vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));',
    ' vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;',
    ' vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);',
    ' vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=nr.x; p1*=nr.y; p2*=nr.z; p3*=nr.w;',
    ' vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;',
    ' return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}',
    /* sharp creases: ridged noise */
    'float ridged(vec2 p){float n=0.0; float a=0.55; for(int i=0;i<3;i++){n+=a*(1.0-abs(snoise(vec3(p,u_seed+float(i)*7.13)))); p*=2.07; a*=0.5;} return n;}',
    /* the edges are gathered in first, the middle last */
    'float prog(vec2 uv){vec2 d=(uv-0.5)*vec2(u_aspect,1.0); float r=length(d)/length(vec2(u_aspect,1.0)*0.5);',
    ' float t=clamp(u_c*1.45-(1.0-r)*0.45,0.0,1.0); return t*t*(3.0-2.0*t);}',
    'vec3 shape(vec2 uv, out float k, out vec3 dir){',
    ' k=prog(uv);',
    ' vec3 sheet=vec3((uv.x*2.0-1.0)*u_aspect,1.0-uv.y*2.0,0.0);',
    ' float lon=(uv.x-0.5)*6.2831*0.93; float lat=(0.5-uv.y)*2.7;',
    ' dir=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));',
    ' float R=0.31*(1.0+0.2*snoise(dir*2.2+u_seed)+0.07*snoise(dir*5.5+u_seed*1.7));',
    ' vec3 p=mix(sheet,dir*R,k);',
    ' float cr=ridged(uv*vec2(u_aspect,1.0)*3.1+u_seed);',
    ' vec3 nrm=normalize(mix(vec3(0.0,0.0,1.0),dir,k));',
    ' p+=nrm*(cr-0.5)*(0.3*sin(3.14159*k)+0.06*k);',
    ' return p;}',
    'vec3 rot(vec3 p, float a, float b){',
    ' float ca=cos(a), sa=sin(a), cb=cos(b), sb=sin(b);',
    ' p=vec3(p.x*ca+p.z*sa, p.y, -p.x*sa+p.z*ca);',
    ' return vec3(p.x, p.y*cb-p.z*sb, p.y*sb+p.z*cb);}',
    'void main(){',
    ' float k; vec3 dir; float k2; vec3 d2;',
    ' vec3 p=shape(a_uv,k,dir);',
    ' vec3 pu=shape(a_uv+vec2(0.004,0.0),k2,d2);',
    ' vec3 pv=shape(a_uv+vec2(0.0,0.004),k2,d2);',
    ' vec3 n=normalize(cross(pv-p,pu-p));',
    ' float ra=u_rot, rb=sin(u_rot)*0.35;',
    ' p=rot(p,ra,rb)*u_scale; n=rot(n,ra,rb);',
    ' p.y+=u_drop;',
    ' float D=3.2;',
    ' v_uv=a_uv; v_n=n; v_k=k; v_view=normalize(vec3(0.0,0.0,D)-p);',
    ' float w=(D-p.z)/D;',
    ' gl_Position=vec4(p.x/u_aspect,p.y,-p.z*0.25,w);',
    '}'
  ].join('\n');
  var FS = [
    'precision highp float;',
    'uniform sampler2D u_a, u_b; uniform float u_mix; uniform vec3 u_back;',
    'varying vec2 v_uv; varying vec3 v_n; varying float v_k; varying vec3 v_view;',
    'void main(){',
    ' vec3 col=mix(texture2D(u_a,v_uv).rgb,texture2D(u_b,v_uv).rgb,u_mix);',
    ' vec3 n=normalize(v_n);',
    ' if(dot(n,v_view)<0.0){n=-n; col=u_back;}',
    ' vec3 L=normalize(vec3(-0.45,0.62,0.72));',
    ' float diff=clamp(dot(n,L),0.0,1.0);',
    ' float lit=0.38+0.78*diff;',
    ' vec3 H=normalize(L+v_view); float spec=pow(clamp(dot(n,H),0.0,1.0),28.0)*0.14;',
    ' float k=clamp(v_k*1.7,0.0,1.0);',
    ' gl_FragColor=vec4(col*mix(1.0,lit,k)+spec*k,1.0);',
    '}'
  ].join('\n');

  var GX = 84, GY = 52;
  var G = null; /* { el, desk, shadow, canvas, gl, prog, loc, tex:[a,b], count } */
  function setup() {
    if (G) return G;
    var el = document.createElement('div');
    el.className = 'paper'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="paper__desk"></div><div class="paper__shadow"></div><canvas class="paper__gl"></canvas>';
    var canvas = el.querySelector('canvas');
    var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) { console.warn('[paper] no WebGL context'); return null; }
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('[paper] WebGL unavailable:', e && e.message); return null; }
    gl.useProgram(prog);
    var uv = new Float32Array((GX + 1) * (GY + 1) * 2), k = 0;
    for (var y = 0; y <= GY; y++) for (var x = 0; x <= GX; x++) { uv[k++] = x / GX; uv[k++] = y / GY; }
    var idx = new Uint16Array(GX * GY * 6); k = 0;
    for (y = 0; y < GY; y++) for (x = 0; x < GX; x++) {
      var i = y * (GX + 1) + x;
      idx[k++] = i; idx[k++] = i + 1; idx[k++] = i + GX + 1;
      idx[k++] = i + 1; idx[k++] = i + GX + 2; idx[k++] = i + GX + 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, 'a_uv'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var loc = {};
    ['u_c', 'u_aspect', 'u_rot', 'u_seed', 'u_drop', 'u_scale', 'u_a', 'u_b', 'u_mix', 'u_back'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    function tex(unit) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    var texs = [tex(0), tex(1)];
    gl.uniform1i(loc.u_a, 0); gl.uniform1i(loc.u_b, 1);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    G = { el: el, shadow: el.querySelector('.paper__shadow'), canvas: canvas, gl: gl, loc: loc, tex: texs, count: idx.length,
      s: { c: 0, rot: 0, drop: 0, scale: 1, mix: 0, seed: 0 }, back: [0.9, 0.87, 0.8] };
    return G;
  }
  function upload(unit, source) {
    var gl = G.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, G.tex[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }
  function rgb(c) { var m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return [0.9, 0.87, 0.8]; var p = m[1].split(',').map(parseFloat); return [p[0] / 255 * 0.86, p[1] / 255 * 0.85, p[2] / 255 * 0.82]; }
  function size() {
    var w = Math.round(innerWidth * DPR), h = Math.round(innerHeight * DPR);
    if (G.canvas.width !== w || G.canvas.height !== h) { G.canvas.width = w; G.canvas.height = h; }
    G.gl.viewport(0, 0, w, h);
  }
  function draw() {
    var gl = G.gl, s = G.s, L = G.loc;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(L.u_c, s.c); gl.uniform1f(L.u_aspect, innerWidth / innerHeight); gl.uniform1f(L.u_rot, s.rot);
    gl.uniform1f(L.u_seed, s.seed); gl.uniform1f(L.u_drop, s.drop); gl.uniform1f(L.u_scale, s.scale);
    gl.uniform1f(L.u_mix, s.mix); gl.uniform3fv(L.u_back, G.back);
    gl.drawElements(gl.TRIANGLES, G.count, gl.UNSIGNED_SHORT, 0);
    G.shadow.style.opacity = Math.max(0, Math.min(1, (s.c - 0.55) / 0.45)) * 0.9;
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
  function fadeOut(el, ms) {
    var a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
    if (G && el === G.el) G.fade = a;
    return a.finished.catch(noop);
  }
  /* The fade at the end holds the sheet at opacity 0. It has to be cancelled by hand: once the
     sheet is out of the page, getAnimations() no longer lists it, and the next switch would run
     invisibly. */
  function unfade() { if (G && G.fade) { G.fade.cancel(); G.fade = null; } }

  /* ================= getting the page ready while the paper is still a ball =================
     Fonts load, every photograph on the page is fetched and decoded, and the window's load event
     fires. Only then does the paper open, so the first scroll never waits on a download or an
     image decode. Capped, so a slow connection still gets the page. */
  var READY_CAP = 6500;
  function prepare(onProgress) {
    var jobs = [];
    if (document.fonts && document.fonts.load) {
      ['400 1em Cormorant', 'italic 400 1em Cormorant', '400 1em Hanken', 'italic 400 1em Hanken'].forEach(function (f) { jobs.push(document.fonts.load(f)); });
    }
    document.querySelectorAll('main img').forEach(function (img) {
      if (img.loading === 'lazy') img.loading = 'eager';
      jobs.push(img.decode ? img.decode() : Promise.resolve());
    });
    ['assets/paper-grain.webp', 'assets/paper-mottle.webp'].forEach(function (u) {
      var a = document.createElement('a'); a.href = u; var im = imageFor(a.href);
      jobs.push(im.decode ? im.decode() : Promise.resolve());
    });
    jobs.push(new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); }));
    var n = 0, total = jobs.length;
    return Promise.all(jobs.map(function (p) {
      return Promise.resolve(p).catch(noop).then(function () { n++; onProgress(n / total); });
    })).then(function () { return frames(2); });
  }

  /* ================= opening: a crumpled ball on the desk smooths out into the site ================= */
  function intro() {
    var ov = document.getElementById('paper-intro');
    if (!ov || !root.classList.contains('paper-intro')) return;
    function done() {
      if (ov.parentNode) ov.remove();
      if (G && G.el.parentNode) G.el.remove();
      root.classList.remove('paper-intro');
      document.dispatchEvent(new Event('hg:open'));
    }
    if (reduce || !setup()) return done();
    ov.style.animation = 'none';
    var load = ov.querySelector('.paper__load'), bar = ov.querySelector('.paper__bar');
    var s = G.s;
    s.seed = Math.random() * 40; s.c = 1; s.rot = -0.6; s.drop = 0.35; s.scale = 0.7; s.mix = 0;
    G.back = rgb(getComputedStyle(document.body).backgroundColor);
    upload(0, blankPaper(document.createElement('canvas'))); upload(1, blankPaper(document.createElement('canvas')));
    ov.appendChild(G.el); G.el.style.opacity = '';
    G.el.querySelector('.paper__desk').style.display = 'none'; /* the intro overlay has its own desk */
    size();
    var skip = function () { speed = 5; };
    ov.addEventListener('click', skip);
    lock(true);

    var isReady = false, idle = true;
    var ready = prepare(function (f) { if (bar) bar.style.transform = 'scaleX(' + f + ')'; }).then(function () { isReady = true; });
    var showLoad = setTimeout(function () { if (!isReady && load) load.classList.add('is-on'); }, 350);

    /* the ball drops onto the desk, then rocks gently while the page loads underneath */
    tween(700, function (t) { s.drop = 0.35 * (1 - t); s.scale = 0.7 + 0.3 * t; s.rot = -0.6 + 0.6 * t; draw(); }, outCubic)
      .then(function () {
        var t0 = performance.now();
        (function rock(now) {
          if (!idle) return;
          s.rot = Math.sin((now - t0) / 650) * 0.08; draw();
          requestAnimationFrame(rock);
        })(t0);
        return Promise.race([ready, wait(READY_CAP)]);
      })
      .then(function () {
        clearTimeout(showLoad);
        if (load) fadeOut(load, 300);
        /* the page as it is underneath, painted onto the paper while it is still a ball */
        return rasterize(document.createElement('canvas')).then(function (cv) { upload(1, cv); }, noop);
      })
      .then(function () {
        idle = false;
        var r0 = s.rot;
        tween(260, function (t) { s.mix = t; draw(); });
        return tween(1300, function (t) { s.c = 1 - t; s.rot = r0 * (1 - t); draw(); }, inOut);
      })
      .then(function () {
        lock(false);
        document.dispatchEvent(new Event('hg:open'));
        return fadeOut(ov, 380);
      })
      .then(done, done);
  }

  /* ================= light ↔ dark: the page crumples, turns, and opens in the other mode ================= */
  var busy = false;
  function theme(apply) {
    if (busy) return;
    if (reduce || !setup()) { apply(); return; }
    busy = true;
    var s = G.s, el = G.el;
    lock(true);
    rasterize(document.createElement('canvas')).then(function (cv) {
      upload(0, cv);
      G.back = rgb(getComputedStyle(document.body).backgroundColor);
      s.seed = Math.random() * 40; s.c = 0; s.rot = 0; s.drop = 0; s.scale = 1; s.mix = 0;
      el.querySelector('.paper__desk').style.display = '';
      unfade();
      document.body.appendChild(el);
      size(); draw();
      /* crumple */
      return tween(820, function (t) { s.c = t; s.rot = 1.1 * t; s.scale = 1 - 0.08 * t; draw(); }, inOut);
    }).then(function () {
      /* switch with transitions off, so the copy shows the finished night (or day) page */
      root.classList.add('paper-nt'); apply(); void document.body.offsetHeight;
      return rasterize(document.createElement('canvas'));
    }).then(function (cv) {
      upload(1, cv);
      var back0 = G.back, back1 = rgb(getComputedStyle(document.body).backgroundColor);
      /* the ball turns over in the hand while its colours change */
      return tween(520, function (t) {
        s.rot = 1.1 + (2 * Math.PI - 1.6) * t; s.mix = t;
        G.back = [0, 1, 2].map(function (i) { return back0[i] + (back1[i] - back0[i]) * t; });
        draw();
      }, inOut);
    }).then(function () {
      /* and opens out flat */
      /* a full turn is done: it opens facing you, settling the last half-radian */
      return tween(1000, function (t) { s.c = 1 - t; s.rot = -0.5 * (1 - t); s.scale = 0.92 + 0.08 * t; draw(); }, inOut);
    }).then(function () { return fadeOut(el, 220); })
      .then(finish, finish);
    function finish() {
      if (el.parentNode) el.remove();
      unfade();
      root.classList.remove('paper-nt'); lock(false); busy = false; speed = 1;
    }
  }

  window.HGPaper = { theme: theme };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intro); else intro();
})();
