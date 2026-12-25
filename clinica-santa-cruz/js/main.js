/* Clínica Santa Cruz · v4
   Movimiento medido de la fuente "fullbleed-calm-center":
   - menú móvil: translateY(-100% -> 0) 400 ms ease (CSS), cierre al hacer clic fuera
   - sedes (segunda pasada): slider con bordes curvos del injerto pinned-slider-menu, 500 ms power2.out, bucle, swipe
   - añadido sutil: aparición opacity 0 -> 1 + y 16 px -> 0 (GSAP + ScrollTrigger), una sola vez
   Todo estado inicial se aplica desde JS: sin JS el sitio se ve completo. */
(function () {
  'use strict';
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceMQ.matches;

  /* ---------- Menú móvil ---------- */
  var nav = document.querySelector('.nav');
  var toggle = nav && nav.querySelector('.nav__toggle');
  var menu = nav && nav.querySelector('.nav__menu');

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    window.matchMedia('(min-width: 992px)').addEventListener('change', function (e) { if (e.matches) setOpen(false); });
  }

  /* ---------- Sedes: slider en bucle con bordes curvos (injerto pinned-slider-menu, receta 5) ----------
     Mueve el track una ficha y reordena el DOM (bucle sin clones). Duración 500 ms = la del slider de la base;
     curva power2.out = la de las apariciones GSAP de la base. Swipe de 40 px, flechas, teclado (← →).
     Movimiento reducido: cambio instantáneo. Sin GSAP: se queda la rejilla completa (no se añade .is-on). */
  function Lens(root) {
    var gsap = window.gsap;
    var track = root.querySelector('.lens__track');
    var nav = root.querySelector('.lens__nav');
    if (!gsap || !track || track.children.length < 4) return;
    var one = window.matchMedia('(max-width: 767px)');
    var busy = false, x0 = null, y0 = 0, dragged = false;

    root.classList.add('is-on');
    if (nav) nav.hidden = false;

    function W() { return track.children[0].offsetWidth; }
    function sync() {   /* solo las fichas a la vista son enfocables */
      var per = one.matches ? 1 : 3;
      Array.prototype.forEach.call(track.children, function (s, i) {
        var on = i >= 1 && i <= per;
        s.inert = !on;
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
    }
    function place() { if (!busy) { gsap.set(track, { x: -W() }); sync(); } }
    function go(d) {
      if (busy) return;
      busy = true;
      var w = W();
      if (d < 0) { track.insertBefore(track.lastElementChild, track.firstElementChild); gsap.set(track, { x: -2 * w }); }
      gsap.to(track, {
        x: d > 0 ? -2 * w : -w, duration: reduce ? 0 : 0.5, ease: 'power2.out',
        onComplete: function () {
          if (d > 0) { track.appendChild(track.firstElementChild); gsap.set(track, { x: -w }); }
          busy = false;
          sync();
        }
      });
    }

    Array.prototype.forEach.call(root.querySelectorAll('[data-dir]'), function (b) {
      b.addEventListener('click', function () { go(Number(b.getAttribute('data-dir'))); });
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    track.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; dragged = false; });
    window.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dragged = true; go(dx < 0 ? 1 : -1); }
    });
    track.addEventListener('pointercancel', function () { x0 = null; });
    /* un arrastre no debe abrir el enlace «Cómo llegar» sobre el que empezó */
    track.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

    window.addEventListener('resize', place);
    one.addEventListener('change', place);
    place();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.lens'), function (el) { Lens(el); });
  reduceMQ.addEventListener('change', function (e) { reduce = e.matches; });

  /* ---------- Aparición sutil (solo con GSAP y sin movimiento reducido) ---------- */
  function reveal() {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    gsap.from(['.hero__title', '.hero .btn--hero'], {
      autoAlpha: 0, y: 14, duration: 0.8, ease: 'power2.out', stagger: 0.12, delay: 0.1, clearProps: 'transform'
    });

    var items = gsap.utils.toArray('[data-reveal]');
    gsap.set(items, { autoAlpha: 0, y: 16 });
    window.ScrollTrigger.batch(items, {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08, overwrite: true, clearProps: 'transform' });
      }
    });
    window.addEventListener('load', function () {
      window.ScrollTrigger.refresh();
      /* respaldo: lo que ya quedó por encima o dentro de la pantalla (p. ej. al entrar con #ancla) nunca se queda oculto */
      items.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight && Number(gsap.getProperty(el, 'opacity')) === 0) {
          gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', clearProps: 'transform' });
        }
      });
    });
  }
  reveal();
})();
