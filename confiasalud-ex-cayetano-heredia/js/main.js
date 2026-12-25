/* ConfíaSalud v4 — menú móvil, entrada del titular (parámetros medidos de la fuente) y aparición sutil al hacer scroll.
   Segunda pasada: slider de servicios con bordes curvos y botón circular (injerto tricks-menu-slider). */
(function () {
  'use strict';
  var root = document.documentElement;

  /* Año del pie */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = String(new Date().getFullYear());

  /* ---------- Menú móvil (colapsa en ≤1199 px) ---------- */
  var nav = document.querySelector('.nav');
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }

  if (nav && btn && menu) {
    btn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      setOpen(open);
      if (open) {
        var first = menu.querySelector('a');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
      }
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
    });
    var wide = window.matchMedia('(min-width: 1200px)');
    var onWide = function (m) { if (m.matches) setOpen(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- Movimiento ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;

  /* ---------- Servicios: slider en bucle con bordes curvos (injerto tricks-menu-slider) ----------
     Paso de una tarjeta, 0.4 s power3.out (outQuart medido; mismo easing que el giro del titular de la base).
     Con movimiento reducido el cambio es instantáneo. Sin GSAP queda el carrusel nativo (scroll + snap) del CSS. */
  function initLens() {
    var lens = document.querySelector('.lens');
    if (!lens || !gsap) return;
    var vp = lens.querySelector('.lens__vp');
    var tr = lens.querySelector('.lens__track');
    var navBox = lens.querySelector('.lens__nav');
    if (!vp || !tr || tr.children.length < 5) return;
    var dur = reduce ? 0 : 0.4;
    var busy = false;

    lens.classList.add('is-live');
    if (navBox) navBox.hidden = false;
    tr.insertBefore(tr.lastElementChild, tr.firstElementChild); /* la 1.ª visible sigue siendo Emergencia */

    function W() { return tr.children[0].offsetWidth; }
    function perView() { return Math.max(1, Math.round(tr.clientWidth / W())); }
    function place() { gsap.set(tr, { x: -W() }); vp.scrollLeft = 0; }
    place();
    window.addEventListener('resize', function () { if (!busy) place(); });

    function go(d) {
      if (busy) return;
      busy = true;
      var w = W();
      if (d < 0) { tr.insertBefore(tr.lastElementChild, tr.firstElementChild); gsap.set(tr, { x: -2 * w }); }
      gsap.to(tr, {
        x: d > 0 ? -2 * w : -w, duration: dur, ease: 'power3.out',
        onComplete: function () { if (d > 0) tr.appendChild(tr.firstElementChild); place(); busy = false; }
      });
    }
    Array.prototype.forEach.call(lens.querySelectorAll('[data-dir]'), function (b) {
      b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
    });

    /* Swipe (umbral 40 px de la fuente); si hubo swipe se anula el clic sobre el enlace de la tarjeta */
    var x0 = null, swiped = false;
    tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; swiped = false; });
    window.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { swiped = true; go(dx < 0 ? 1 : -1); }
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
    tr.addEventListener('click', function (e) { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
    tr.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* Teclado: si el foco cae en una tarjeta fuera de vista, se rota la pista para mostrarla (sin animación) */
    tr.addEventListener('focusin', function (e) {
      var s = e.target.closest('.lens__slide');
      if (!s) return;
      var i = Array.prototype.indexOf.call(tr.children, s), n = perView(), guard = tr.children.length;
      if (i < 1 || i > n) {
        while (tr.children[1] !== s && guard--) {
          if (i > n) tr.appendChild(tr.firstElementChild); else tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
        }
      }
      place();
    });
    vp.addEventListener('scroll', function () { if (vp.scrollLeft) vp.scrollLeft = 0; }); /* el foco no debe desplazar el visor */

    /* Botón circular: relleno diagonal desde la esquina superior derecha (solo con puntero fino y ≥992 px) */
    if (window.matchMedia('(hover: hover) and (min-width: 992px)').matches) {
      var css = getComputedStyle(root), ink = css.getPropertyValue('--ink').trim(), paper = css.getPropertyValue('--ground').trim(), k = reduce ? 0 : 1, ez = 'power3.out';
      Array.prototype.forEach.call(lens.querySelectorAll('.cbtn'), function (b) {
        var f = b.querySelector('.cbtn__fill');
        b.addEventListener('mouseenter', function () {
          gsap.killTweensOf([b, f]);
          gsap.to(f, { xPercent: -100, yPercent: 100, duration: 0.5 * k, ease: ez });
          gsap.to(b, { color: paper, duration: 0.5 * k, ease: ez });
          gsap.to(b, { backgroundColor: ink, duration: 0.2 * k, delay: 0.4 * k, ease: ez });
        });
        b.addEventListener('mouseleave', function () {
          gsap.killTweensOf([b, f]);
          gsap.to(b, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.2 * k, ease: ez });
          gsap.to(b, { color: ink, duration: 0.5 * k, delay: 0.1 * k, ease: ez });
          gsap.to(f, { xPercent: 0, yPercent: 0, duration: 0.5 * k, delay: 0.1 * k, ease: ez });
        });
      });
    }
  }
  initLens();

  /* Sin GSAP o con movimiento reducido: todo queda visible y estático (el relevo sticky de especialidades es CSS y sigue 1:1 al scroll). */
  if (reduce || !gsap) { root.classList.remove('pre-anim'); return; }

  /* Entrada del hero (IX2 PAGE_FINISH de la fuente):
     titular  opacity 0, y 40, rotateX -50 → 0
     bajada   opacity 0, y 60, rotateX -60 → 0
     juntos, retardo 250 ms, 2000 ms; opacidad/traslado expo.out, giro outQuart (power3.out).
     Sin perspective en el padre, como en la fuente: se lee como un "aplastado" que se despliega. */
  var h = document.querySelector('.js-h1');
  var p = document.querySelector('.js-lede');
  if (h && p) {
    gsap.set(h, { opacity: 0, y: 40, rotationX: -50, transformStyle: 'preserve-3d' });
    gsap.set(p, { opacity: 0, y: 60, rotationX: -60, transformStyle: 'preserve-3d' });
  }
  root.classList.remove('pre-anim');

  var started = false;
  function playEntrance() {
    if (started || !h || !p) return;
    started = true;
    gsap.timeline({ delay: 0.25 })
      .to([h, p], { opacity: 1, y: 0, duration: 2, ease: 'expo.out' }, 0)
      .to([h, p], { rotationX: 0, duration: 2, ease: 'power3.out' }, 0);
  }
  if (document.readyState === 'complete') playEntrance();
  else {
    window.addEventListener('load', playEntrance);
    setTimeout(playEntrance, 2500); /* por si alguna imagen demora el evento load */
  }

  /* Aparición sutil al entrar en pantalla (añadida: la fuente no anima con scroll).
     opacity 0 → 1 y 28 px → 0, 1.1 s expo.out, escalonado 0.08 s, una sola vez. */
  var ST = window.ScrollTrigger;
  if (!ST) return;
  gsap.registerPlugin(ST);
  var items = gsap.utils.toArray('[data-reveal]');
  if (!items.length) return;
  gsap.set(items, { opacity: 0, y: 28 });
  ST.batch(items, {
    start: 'top 90%',
    once: true,
    onEnter: function (batch) {
      gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true });
    }
  });
  window.addEventListener('load', function () { ST.refresh(); });
})();
