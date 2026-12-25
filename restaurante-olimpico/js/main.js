/* Restaurante Olímpico v4
   Movimiento según la fuente "gilded-noir-frame": revelados de una sola vez
   (GSAP 3.12.5 + ScrollTrigger) e inercia de scroll (Lenis, lerp 0.065, solo escritorio).
   Los estados iniciales se aplican desde aquí: sin JS todo se ve completo. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = /iPhone|iPad|Android/i.test(navigator.userAgent) ||
    window.matchMedia('(pointer: coarse)').matches;

  /* Año del pie */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* Menú móvil (≤991px): hoja desplegable, 400ms ease (CSS) */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');
  function setMenu(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 991) setMenu(false); });
  }

  /* Formulario de reserva → WhatsApp con mensaje completo */
  var form = document.querySelector('.reserve__form');
  if (form) {
    form.addEventListener('submit', function (e) {
      var input = form.querySelector('input[name="text"]');
      var detail = input ? input.value.trim() : '';
      if (!detail) return;
      e.preventDefault();
      var msg = 'Hola, quisiera reservar una mesa en Restaurante Olímpico: ' + detail;
      window.open(form.action + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  /* Inercia de scroll (Lenis) — no en táctil ni con movimiento reducido */
  var lenis = null;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  if (!reduce && !isTouch && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.065, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* Anclas internas: con Lenis se desplaza suave; siempre cierra el menú */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      setMenu(false);
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      if (lenis) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0 });
        history.replaceState(null, '', id);
      }
    });
  });

  /* ===== Enriquecimiento (segunda pasada): injertos de "tricks-menu-slider" =====
     Colores leídos de los tokens de la base; easing de la base (power3.out = outQuart). */
  var tok = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (typeof window.gsap !== 'undefined') {

    /* A. Slider en bucle con bordes curvos. Sin GSAP queda la fila con scroll nativo. */
    var lensEl = document.querySelector('[data-lens]');
    var track = lensEl && lensEl.querySelector('.lens__track');
    if (track && track.children.length >= 5) {
      lensEl.classList.add('is-live');
      track.scrollLeft = 0;
      track.insertBefore(track.lastElementChild, track.firstElementChild); // así la primera foto queda a la vista
      var slideW = function () { return track.children[0].offsetWidth; };
      var busy = false, x0 = null;
      gsap.set(track, { x: -slideW() });
      window.addEventListener('resize', function () { if (!busy) gsap.set(track, { x: -slideW() }); });

      var go = function (d) {
        if (busy) return;
        busy = true;
        var w = slideW();
        if (d < 0) { track.insertBefore(track.lastElementChild, track.firstElementChild); gsap.set(track, { x: -2 * w }); }
        gsap.to(track, {
          x: d > 0 ? -2 * w : -w, duration: reduce ? 0 : 0.4, ease: 'power3.out',
          onComplete: function () {
            if (d > 0) { track.appendChild(track.firstElementChild); gsap.set(track, { x: -w }); }
            busy = false;
          }
        });
      };
      lensEl.querySelectorAll('[data-dir]').forEach(function (b) {
        b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
      });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      });
      // Deslizar (táctil o ratón): más de 40px cambia de foto
      track.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      window.addEventListener('pointerup', function (e) {
        if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1);
        x0 = null;
      });
      window.addEventListener('pointercancel', function () { x0 = null; });
    }

    /* B. Botón circular con relleno diagonal desde la esquina superior derecha (solo con ratón) */
    if (canHover) {
      document.querySelectorAll('.cbtn').forEach(function (b) {
        var f = b.querySelector('.cbtn__fill'), k = reduce ? 0 : 1, e = 'power3.out';
        b.addEventListener('mouseenter', function () {
          gsap.killTweensOf([b, f]);
          gsap.to(f, { xPercent: -100, yPercent: 100, duration: 0.5 * k, ease: e });
          gsap.to(b, { color: tok('--ground'), duration: 0.5 * k, ease: e });
          gsap.to(b, { backgroundColor: tok('--accent'), duration: 0.2 * k, delay: 0.4 * k, ease: e });
        });
        b.addEventListener('mouseleave', function () {
          gsap.killTweensOf([b, f]);
          gsap.to(b, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.2 * k, ease: e, clearProps: 'backgroundColor' });
          gsap.to(b, { color: tok('--accent'), duration: 0.5 * k, delay: 0.1 * k, ease: e, clearProps: 'color' });
          gsap.to(f, { xPercent: 0, yPercent: 0, duration: 0.5 * k, delay: 0.1 * k, ease: e });
        });
      });
    }

    /* C. Cursor doble con retardo (punto 0.18 / anillo 0.10 por cuadro). Solo escritorio con ratón y sin movimiento reducido. */
    if (canHover && !reduce && window.matchMedia('(min-width: 992px)').matches) {
      var cur = document.createElement('div');
      cur.className = 'cur fx';
      cur.setAttribute('aria-hidden', 'true');
      cur.innerHTML = '<div class="cur__dot"></div><div class="cur__ring"><span class="cur__txt"></span></div>';
      document.body.appendChild(cur);
      var txt = cur.querySelector('.cur__txt');
      var mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      var parts = [cur.querySelector('.cur__dot'), cur.querySelector('.cur__ring')].map(function (el, i) {
        return { k: i ? 0.10 : 0.18, x: 0, y: 0, sx: gsap.quickSetter(el, 'x', 'px'), sy: gsap.quickSetter(el, 'y', 'px') };
      });
      window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
      gsap.ticker.add(function () {
        var r = gsap.ticker.deltaRatio();
        parts.forEach(function (p) {
          var a = 1 - Math.pow(1 - p.k, r);
          p.x += (mouse.x - window.innerWidth / 2 - p.x) * a;
          p.y += (mouse.y - window.innerHeight / 2 - p.y) * a;
          p.sx(p.x); p.sy(p.y);
        });
      });
      document.addEventListener('pointerover', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-cursor],[data-cursor-ring]') : null;
        cur.classList.toggle('is-big', !!t && t.hasAttribute('data-cursor'));
        cur.classList.toggle('is-ring', !!t && t.hasAttribute('data-cursor-ring'));
        if (t && t.getAttribute('data-cursor')) txt.textContent = t.getAttribute('data-cursor');
      });
    }
  }

  /* Revelados (una sola vez, sin scrub). Webflow offset N% ⇒ start "top (100-N)%" */
  if (!hasGsap || reduce) return;

  var mm = gsap.matchMedia();

  // 1. Columna de texto del hero, solo ≥992px: x -100 → 0, 1s, outQuart, delay 0.7, offset 20%
  mm.add('(min-width: 992px)', function () {
    gsap.from('.hero__content', {
      opacity: 0, x: -100, duration: 1, ease: 'power3.out', delay: 0.7,
      scrollTrigger: { trigger: '.hero__content', start: 'top 80%', once: true }
    });
  });

  // 2 y 3. Listas de la carta: convergen desde los lados, 1s, outQuart, offset 40%
  gsap.from('.menu__list--left', {
    opacity: 0, x: -100, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '.menu__list--left', start: 'top 60%', once: true }
  });
  gsap.from('.menu__list--right', {
    opacity: 0, x: 100, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '.menu__list--left', start: 'top 60%', once: true }
  });

  // 4. Ornamento central: dos vueltas y media (-900°) hasta 0, 1s, outQuart, delay 0.204, offset 60%
  gsap.from('.twin__ornament', {
    opacity: 0, rotation: -900, duration: 1, ease: 'power3.out', delay: 0.204,
    transformOrigin: '50% 50%',
    scrollTrigger: { trigger: '.twin__ornament', start: 'top 40%', once: true }
  });

  // 5. Texto de la sección "Palabra de la casa": fundido 0.5s, outQuad, offset 40%
  gsap.from('.statement__content', {
    opacity: 0, duration: 0.5, ease: 'power1.out',
    scrollTrigger: { trigger: '.statement__content', start: 'top 60%', once: true }
  });

  // 6. Sección de reservas completa: fundido 0.5s, outQuad, offset 35%
  gsap.from('.reserve', {
    opacity: 0, duration: 0.5, ease: 'power1.out',
    scrollTrigger: { trigger: '.reserve', start: 'top 65%', once: true }
  });

  /* Recalcular tras cargar fuentes e imágenes */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
