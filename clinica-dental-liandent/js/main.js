/* Clínica Dental Liandent · v4
   Movimiento de monumental-caps-hero: todo ligado al scroll (scrub), ease "none".
   Sin JS o sin GSAP la página queda completa y estática. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  var year = document.getElementById('y');
  if (year) year.textContent = String(new Date().getFullYear());

  /* Curva de la base (--ease-pill = cubic-bezier(.165,.84,.44,1), easeOutQuart) en GSAP */
  var EASE = 'power3.out';

  /* Menú móvil (≤767 px): cortina con borde líquido (injerto pinned-slider-menu · tricks-menu-slider).
     Sin GSAP o con movimiento reducido la cortina aparece completa al instante (fundido CSS de 0.2 s). */
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  var mqMobile = window.matchMedia('(max-width: 767px)');
  var menuOpen = false;
  var curtain = null;

  function buildCurtain() {
    var g = window.gsap;
    var bg = menu.querySelector('.menu__bg');
    var wave = menu.querySelector('.menu__wave path');
    var items = toArr(menu.querySelectorAll('.mask'));
    if (!bg || !wave || !items.length) return null;
    /* Borde = Lottie original (30 fps, 47 cuadros, lineal): plano 0 → f12 goteo convexo → f20-25 plano lleno
       → f37 cóncavo → f45 plano 0. La cortina abierta está a la mitad (progress .5). */
    function D(s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; }
    function F(n) { return n / 30; }
    g.set(wave, { attr: { d: D(0, 0) } });
    var edge = g.timeline({ paused: true, defaults: { ease: 'none' } })
      .fromTo(wave, { attr: { d: D(0, 0) } }, { attr: { d: D(10.8, 29.2) }, duration: F(12), immediateRender: false })
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
    var tl = null;
    function clear() {
      edge.progress(0);
      g.set([bg].concat(items), { clearProps: 'transform,opacity' });
    }
    return {
      play: function (open) {
        if (tl) tl.kill();
        if (open) {
          /* Caída 0.7 s, borde 0.8 s, enlaces suben 300px con escalonado .15 (1.4 s); curvas re-mapeadas a la base */
          tl = g.timeline({ defaults: { ease: EASE } })
            .fromTo(bg, { yPercent: -100 }, { yPercent: 0, duration: 0.7 }, 0)
            .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: 'none' }, 0)
            .fromTo(items, { y: 300, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, stagger: 0.15 }, 0.3);
        } else {
          tl = g.timeline({ defaults: { ease: EASE }, onComplete: function () { menu.classList.remove('is-open'); clear(); } })
            .to(items, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
            .to(edge, { progress: 0.99, duration: 0.8, ease: 'none' }, 0.2)
            .to(bg, { yPercent: -100, duration: 0.7 }, 0.2);
        }
      },
      reset: function () { if (tl) tl.kill(); tl = null; clear(); }
    };
  }
  function toArr(list) { return Array.prototype.slice.call(list); }

  function setMenu(open, instant) {
    if (!menuBtn || !menu) return;
    menuOpen = open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    var lock = open && mqMobile.matches;
    doc.classList.toggle('menu-open', lock);
    document.body.style.overflow = lock ? 'hidden' : '';
    if (open) menu.classList.add('is-open');
    if (curtain && mqMobile.matches && !instant) { curtain.play(open); return; }
    if (curtain) curtain.reset();
    if (!open) menu.classList.remove('is-open');
  }
  if (menuBtn && menu) {
    if (window.gsap && !reduce.matches) curtain = buildCurtain();
    menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!menuOpen) return;
      if (e.key === 'Escape') { setMenu(false); menuBtn.focus(); return; }
      /* Con la cortina abierta el foco gira entre el botón y los enlaces */
      if (e.key === 'Tab' && mqMobile.matches) {
        var links = menu.querySelectorAll('a');
        var last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === menuBtn) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); menuBtn.focus(); }
      }
    });
    var onMq = function (e) { if (!e.matches && menuOpen) setMenu(false, true); };
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', onMq);
    else if (mqMobile.addListener) mqMobile.addListener(onMq);
  }

  /* Anclas: easeInOutCubic, duración (472.143 · ln(|Δ| + 125) − 2000) ms; instantáneas con movimiento reducido */
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    var start = window.pageYOffset;
    var end = Math.max(0, target.getBoundingClientRect().top + start);
    var dist = end - start;
    function done() {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, '', hash);
    }
    if (reduce.matches || Math.abs(dist) < 2) { window.scrollTo(0, end); done(); return; }
    var dur = Math.max(250, 472.143 * Math.log(Math.abs(dist) + 125) - 2000);
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      window.scrollTo(0, start + dist * easeInOutCubic(p));
      if (p < 1) requestAnimationFrame(step); else done();
    }
    requestAnimationFrame(step);
  });

  /* Línea dibujada por el scroll de TODA la página (sin suavizado) */
  var lineBox = document.querySelector('.line');
  var path = document.querySelector('.line path');
  var drawLine = function () {};
  if (path && !reduce.matches && path.getTotalLength) {
    var L = path.getTotalLength();
    drawLine = function () {
      var max = doc.scrollHeight - doc.clientHeight;
      var p = max > 0 ? window.pageYOffset / max : 1;
      if (p >= 0.99) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      } else {
        path.style.strokeDasharray = L + ' ' + L;
        path.style.strokeDashoffset = String(L * (1 - p));
      }
    };
    window.addEventListener('scroll', drawLine, { passive: true });
    window.addEventListener('resize', drawLine);
    drawLine();
  }

  /* GSAP: si no cargó o hay movimiento reducido, todo queda estático y visible */
  if (!window.gsap || !window.ScrollTrigger || reduce.matches) return;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  var css = getComputedStyle(doc);
  function token(name) { return css.getPropertyValue(name).trim(); }
  function em(el, n) { return function () { return n * parseFloat(getComputedStyle(el).fontSize); }; }

  /* 1. Hero: trigger hero, "bottom bottom" → "bottom top", scrub 0.3 (smoothing 84), todos los tamaños */
  var hero = document.querySelector('.hero');
  var heroImg = document.querySelector('.hero__img');
  var heroText = document.querySelector('.hero__text');
  if (hero && heroImg && heroText) {
    var heroTl = gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'bottom bottom', end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true }
    });
    heroTl
      .fromTo(heroImg, { y: 0, scale: 1 }, { y: em(heroImg, 13), scale: 1.2, ease: 'none', duration: 1 }, 0)
      .fromTo(heroText, { y: 0 }, { y: em(heroText, 8), ease: 'none', duration: 0.5 }, 0);
    if (lineBox) heroTl.fromTo(lineBox, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.15 }, 0.1);
  }

  /* 2-3. Parallax de dos clases, solo ≥ 992 px: down y 0 → 8em (scrub 0.3), up y 0 → −8em (scrub 0.35) */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 992px)', function () {
    gsap.utils.toArray('.parallax-down').forEach(function (el) {
      gsap.fromTo(el, { y: 0 }, {
        y: em(el, 8), ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true }
      });
    });
    gsap.utils.toArray('.parallax-up').forEach(function (el) {
      gsap.fromTo(el, { y: 0 }, {
        y: em(el, -8), ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.35, invalidateOnRefresh: true }
      });
    });
  });

  /* Especialidades: timeline con riel (injerto webflow-microinteractions · Relume Timeline), todos los tamaños.
     Relleno: scaleY 0→1 con el scroll, del borde superior al inferior del timeline cruzando el centro de la
     ventana (scrub 0.3, ease none, como la base). Cada especialidad pasa de opacidad .25 a 1 y su punto de
     tinta 15% a tinta al llegar al centro (suavizado 0.5 s medido). */
  var tlBox = document.querySelector('.tl');
  var tlFill = document.querySelector('.tl__fill');
  if (tlBox && tlFill) {
    gsap.fromTo(tlFill, { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: tlBox, start: 'top center', end: 'bottom center', scrub: 0.3, invalidateOnRefresh: true }
    });
    gsap.utils.toArray('.tl .spec li').forEach(function (li) {
      var body = li.querySelectorAll('.num, h3, p');
      var dot = li.querySelector('.tl__dot');
      var t = gsap.timeline({
        scrollTrigger: { trigger: li, start: 'top 60%', end: 'top center', scrub: 0.5, invalidateOnRefresh: true }
      });
      t.fromTo(body, { opacity: 0.25 }, { opacity: 1, ease: 'none', duration: 1 }, 0);
      if (dot) t.fromTo(dot, { backgroundColor: token('--ink-15') }, { backgroundColor: token('--ink'), ease: 'none', duration: 1 }, 0);
    });
  }

  /* Equipo: botón que se estira con rebote (injerto playful-micro-motion 03), solo puntero fino ≥ 992 px.
     Cerrado = círculo de 45px; al pasar por la tarjeta o con foco de teclado se abre hasta su ancho natural
     con elastic.out(1,0.3) en 1 s y la etiqueta aparece en 0.5 s desde 0.2; al salir, etiqueta 0.5 s y
     cierre 0.3 s desde 0.3. Las curvas sin rebote usan la de la base. gsap.matchMedia lo revierte al salir. */
  mm.add('(hover: hover) and (min-width: 992px)', function () {
    var offs = [];
    function focusVisible(el) { try { return el.matches(':focus-visible'); } catch (err) { return false; } }
    gsap.utils.toArray('.doc').forEach(function (card) {
      var btn = card.querySelector('.stretch');
      var ico = card.querySelector('.stretch__ico');
      var label = card.querySelector('.stretch__t');
      if (!btn || !ico || !label) return;
      var tl = null;
      gsap.set(btn, { width: ico.offsetWidth });
      gsap.set(label, { opacity: 0 });
      function open() {
        if (tl) tl.kill();
        tl = gsap.timeline()
          .to(btn, { width: ico.offsetWidth + label.offsetWidth, duration: 1, ease: 'elastic.out(1,0.3)' }, 0)
          .to(label, { opacity: 1, duration: 0.5, ease: EASE }, 0.2);
      }
      function close() {
        if (tl) tl.kill();
        tl = gsap.timeline()
          .to(label, { opacity: 0, duration: 0.5, ease: EASE }, 0)
          .to(btn, { width: ico.offsetWidth, duration: 0.3, ease: EASE }, 0.3);
      }
      function onLeave() { if (!focusVisible(btn)) close(); }
      function onBlur() { setTimeout(function () { if (!card.matches(':hover') && !focusVisible(btn)) close(); }); }
      card.addEventListener('pointerenter', open);
      card.addEventListener('pointerleave', onLeave);
      btn.addEventListener('focus', open);
      btn.addEventListener('blur', onBlur);
      offs.push(function () {
        if (tl) tl.kill();
        btn.style.width = '';
        label.style.opacity = '';
        card.removeEventListener('pointerenter', open);
        card.removeEventListener('pointerleave', onLeave);
        btn.removeEventListener('focus', open);
        btn.removeEventListener('blur', onBlur);
      });
    });
    return function () { offs.forEach(function (off) { off(); }); };
  });

  /* 4. Noche: trigger sección noche, "top bottom" → "bottom top", scrub 0.2 (smoothing 80), todos los tamaños */
  var night = document.querySelector('.night');
  var sticky = document.querySelector('.night__sticky');
  if (night) {
    var nightTl = gsap.timeline({
      scrollTrigger: { trigger: night, start: 'top bottom', end: 'bottom top', scrub: 0.2, invalidateOnRefresh: true }
    });
    nightTl.fromTo(document.body,
      { backgroundColor: token('--ground'), color: token('--ink'), '--patch': token('--ground') },
      { backgroundColor: token('--night'), color: token('--ivory'), '--patch': token('--night'), ease: 'none', duration: 0.2 }, 0);
    if (lineBox) nightTl.fromTo(lineBox, { color: token('--ink') }, { color: token('--line-night'), ease: 'none', duration: 0.38 }, 0);
    if (sticky) {
      nightTl.fromTo(sticky,
        { opacity: 0, y: function () { return window.innerHeight * 0.3; } },
        { opacity: 1, y: 0, ease: 'none', duration: 0.28 }, 0.25);
    }
    nightTl.to({}, { duration: 0.47 }, 0.53); /* completa la línea de tiempo a 1 */
  }

  /* Recalcular cuando cargan imágenes y fuentes */
  function refresh() { ScrollTrigger.refresh(); drawLine(); }
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
