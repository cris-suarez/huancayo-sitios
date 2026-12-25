/* Hotel Centro Huancayo · v4
   Movimiento según monumental-caps-hero: todo ligado al scroll (scrub), nada al cargar.
   Sin JS la página se ve completa; los estados iniciales se ponen desde aquí. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) doc.classList.add('rm');

  /* año del pie */
  var y = document.getElementById('y');
  if (y) y.textContent = String(new Date().getFullYear());

  /* imágenes generadas aún no entregadas (gen-*.webp): respaldo limpio, nunca un hueco */
  function refresh() { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }
  function fallback(img) {
    var f = img.getAttribute('data-fallback');
    if (!f) return;
    img.removeAttribute('data-fallback');
    if (f === 'remove') {
      var fig = img.closest('figure');
      if (fig) fig.parentNode.removeChild(fig);
    } else {
      img.src = f;
      var alt = img.getAttribute('data-fallback-alt');
      if (alt) img.alt = alt;
      var cap = img.parentNode.querySelector('.night-img__cap');
      if (cap) cap.parentNode.removeChild(cap);
    }
    refresh();
  }
  Array.prototype.forEach.call(document.querySelectorAll('img[data-fallback]'), function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) { fallback(img); return; }
    img.addEventListener('error', function () { fallback(img); }, { once: true });
    var probe = new Image();
    probe.onerror = function () { fallback(img); };
    probe.src = img.getAttribute('src');
  });

  /* menú móvil */
  var menuBtn = document.querySelector('.pill--menu');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    menu.hidden = !open;
  }
  if (menuBtn && menu) {
    menuBtn.hidden = false;
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* anclas: easeInOutCubic, duración (472.143·ln(|Δ|+125) − 2000) ms; instantáneo con movimiento reducido */
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function scrollToY(to) {
    var from = window.pageYOffset;
    var dist = to - from;
    if (reduce || Math.abs(dist) < 2) { window.scrollTo(0, to); return; }
    var dur = Math.max(1, 472.143 * Math.log(Math.abs(dist) + 125) - 2000);
    var t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      var t = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + dist * easeInOutCubic(t));
      if (t < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var top = el.getBoundingClientRect().top + window.pageYOffset;
    scrollToY(Math.max(0, Math.min(top, doc.scrollHeight - window.innerHeight)));
    if (window.history && history.pushState) history.pushState(null, '', '#' + id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  /* línea dibujada: dashoffset = L·(1 − p), p = scroll de TODA la página; sin dasharray al llegar a 0.99 */
  var lineBox = document.querySelector('.line-box');
  var path = document.querySelector('.line-svg path');
  var L = 0;
  function drawLine() {
    var max = doc.scrollHeight - doc.clientHeight;
    var p = max > 0 ? window.pageYOffset / max : 1;
    if (p >= 0.99) {
      path.style.strokeDasharray = 'none';
      path.style.strokeDashoffset = '0';
    } else {
      path.style.strokeDasharray = L + ' ' + L;
      path.style.strokeDashoffset = String(L * (1 - p));
    }
  }
  if (path && !reduce && typeof path.getTotalLength === 'function') {
    L = path.getTotalLength();
    drawLine();
    window.addEventListener('scroll', drawLine, { passive: true });
    window.addEventListener('resize', drawLine);
    window.addEventListener('load', drawLine);
  }

  /* Injerto: slider en bucle centrado con bordes curvos (pinned-slider-menu / tricks-menu-slider).
     Medidas de la fuente: 400 ms power3.out (= easeOutQuart, la misma curva que --ease-pill de la base), swipe de 40 px.
     Movimiento reducido: cambio instantáneo. Sin GSAP no se activa y queda la galería con scroll nativo. */
  var lens = document.querySelector('[data-lens]');
  if (lens && window.gsap) (function () {
    var g = window.gsap;
    var tr = lens.querySelector('.lens__track');
    var bar = lens.querySelector('.lens__bar');
    var now = lens.querySelector('.lens__now');
    var num = lens.querySelector('.lens__i');
    var tot = lens.querySelector('.lens__n');
    var n = tr ? tr.children.length : 0;
    if (n < 5 || !bar) return;
    function pad(i) { return (i < 10 ? '0' : '') + i; }
    Array.prototype.forEach.call(tr.children, function (s, i) { s.setAttribute('data-i', String(i)); });
    lens.classList.add('lens--on');
    bar.hidden = false;
    tr.scrollLeft = 0;
    if (tot) tot.textContent = pad(n);
    function W() { return tr.children[0].offsetWidth; }
    /* posición del slide centrado: el track va corrido un slide (x = −W) y se ven 3 (1 en móvil) */
    function center() { var per = Math.max(1, Math.round(tr.clientWidth / (W() || 1))); return 1 + Math.floor(per / 2); }
    function sync() {
      var c = tr.children[center()];
      if (!c) return;
      var cap = c.querySelector('figcaption');
      if (now && cap) now.innerHTML = cap.innerHTML;
      if (num) num.textContent = pad(+c.getAttribute('data-i') + 1);
    }
    /* el primer slide del HTML (Deluxe) arranca al centro */
    for (var k = center(); k > 0; k--) tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
    g.set(tr, { x: -W() });
    sync();
    var busy = false;
    function go(d) {
      if (busy) return;
      busy = true;
      var w = W();
      if (d < 0) { tr.insertBefore(tr.lastElementChild, tr.firstElementChild); g.set(tr, { x: -2 * w }); }
      g.to(tr, {
        x: d > 0 ? -2 * w : -w, duration: reduce ? 0 : 0.4, ease: 'power3.out',
        onComplete: function () {
          if (d > 0) { tr.appendChild(tr.firstElementChild); g.set(tr, { x: -w }); }
          busy = false;
          sync();
        }
      });
    }
    Array.prototype.forEach.call(lens.querySelectorAll('[data-dir]'), function (b) {
      b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
    });
    lens.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    var x0 = null, y0 = 0;
    tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    window.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
    window.addEventListener('resize', function () { if (!busy) { g.set(tr, { x: -W() }); sync(); } });
  })();

  /* GSAP + ScrollTrigger (si no cargan o hay movimiento reducido, la página queda estática y completa) */
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  function em(el) { return parseFloat(window.getComputedStyle(el).fontSize) || 16; }
  var rootCss = window.getComputedStyle(doc);
  function token(name) { return rootCss.getPropertyValue(name).trim(); }

  /* 1. Hero: foto baja 13em y crece a 1.2; texto baja 8em en la primera mitad; la línea aparece de 0.10 a 0.25 */
  var hero = document.querySelector('.hero');
  var heroImg = document.querySelector('.hero__img');
  var heroText = document.querySelector('.hero__text');
  if (hero && heroImg && heroText) {
    var tlHero = gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'clamp(bottom bottom)', end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true }
    });
    tlHero
      .fromTo(heroImg, { y: 0, scale: 1 }, { y: function () { return 13 * em(heroImg); }, scale: 1.2, ease: 'none', duration: 1 }, 0)
      .fromTo(heroText, { y: 0 }, { y: function () { return 8 * em(heroText); }, ease: 'none', duration: 0.5 }, 0);
    if (lineBox) tlHero.fromTo(lineBox, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.15 }, 0.1);
  }

  /* 2 y 3. Parallax de dos clases, solo escritorio (≥ 992 px) */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 992px)', function () {
    gsap.utils.toArray('.parallax-down').forEach(function (el) {
      gsap.fromTo(el, { y: 0 }, {
        y: function () { return 8 * em(el); }, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true }
      });
    });
    gsap.utils.toArray('.parallax-up').forEach(function (el) {
      gsap.fromTo(el, { y: 0 }, {
        y: function () { return -8 * em(el); }, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.35, invalidateOnRefresh: true }
      });
    });
  });

  /* 4. Noche: fondo y texto del body pasan a noche/marfil (0–0.20); la línea se vuelve un trazo claro al 30 % (0–0.38);
        el título fijo entra desde 30vh abajo (0.25–0.53).
        Las fracciones son del recorrido ORIGINAL de la sección, R = alto de ventana + night-pre + night-content, contadas
        en píxeles desde que la sección asoma ("top bottom"). Los pasos fijos (injerto) van entre night-pre y night-content:
        no alargan el cambio de color y la entrada del título se corre exactamente su alto S. Con S = 0 es la base tal cual. */
  var night = document.querySelector('.night');
  var nightPre = document.querySelector('.night-pre');
  var nightContent = document.querySelector('.night-content');
  var steps = document.querySelector('.steps');
  var sticky = document.querySelector('.sticky');
  function R() { return window.innerHeight + (nightPre ? nightPre.offsetHeight : 0) + (nightContent ? nightContent.offsetHeight : 0); }
  function S() { return steps ? steps.offsetHeight : 0; }
  function nightST(from, len) {
    return {
      trigger: night, scrub: 0.2, invalidateOnRefresh: true,
      start: function () { return 'top+=' + from() + ' bottom'; },
      end: function () { return '+=' + len(); }
    };
  }
  if (night) {
    doc.classList.add('gs');
    gsap.fromTo(document.body,
      { backgroundColor: token('--ground'), color: token('--ink') },
      { backgroundColor: token('--night'), color: token('--ivory'), ease: 'none',
        scrollTrigger: nightST(function () { return 0; }, function () { return 0.2 * R(); }) });
    if (lineBox) gsap.fromTo(lineBox, { color: token('--ink') }, { color: token('--line-night'), ease: 'none',
      scrollTrigger: nightST(function () { return 0; }, function () { return 0.38 * R(); }) });
    if (sticky) gsap.fromTo(sticky,
      { opacity: 0, y: function () { return window.innerHeight * 0.3; } },
      { opacity: 1, y: 0, ease: 'none',
        scrollTrigger: nightST(function () { return 0.25 * R() + S(); }, function () { return 0.28 * R(); }) });
  }

  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
