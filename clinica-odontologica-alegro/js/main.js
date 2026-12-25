/* Clínica Odontológica Alegro — v4
   Movimiento de gilded-noir-frame rehecho con GSAP 3.12.5 + ScrollTrigger y Lenis 1.1.13.
   Los estados ocultos se aplican SOLO desde aquí: sin JS todo se ve completo. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var year = document.getElementById('y');
  if (year) year.textContent = String(new Date().getFullYear());

  var lenis = null;   // Lenis (solo escritorio con movimiento): se detiene con el menú abierto
  var curtain = null; // animación de la cortina (solo con movimiento): { open, close, reset }

  /* Menú móvil (≤991px): cortina turquesa con borde líquido (injerto pinned-slider-menu §1).
     La hamburguesa → X y el fundido de respaldo están en CSS (400ms / 200ms ease). */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('menu');
  function setMenu(open, instant) {
    if (open === nav.classList.contains('is-open')) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    root.classList.toggle('menu-open', open);
    if (lenis) {
      if (open) { menu.setAttribute('data-lenis-prevent', ''); lenis.stop(); }
      else { menu.removeAttribute('data-lenis-prevent'); lenis.start(); }
    }
    nav.classList.toggle('is-open', open);
    if (!curtain) return;
    if (instant) curtain.reset();
    else if (open) curtain.open();
    else curtain.close();
  }
  if (nav && toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    /* Si la ventana pasa a escritorio con el menú abierto, se cierra sin animación */
    var wide = window.matchMedia('(min-width: 992px)');
    var onWide = function () { if (wide.matches) setMenu(false, true); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* Reserva: arma el WhatsApp de la sede elegida (sin JS, el formulario va a la sede Chilca) */
  var form = document.querySelector('.book__form');
  var sede = document.getElementById('f-sede');
  var msg = document.getElementById('f-msg');
  if (form && sede && msg) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = msg.value.trim();
      if (!text) { msg.focus(); return; }
      var name = sede.options[sede.selectedIndex].text;
      var url = 'https://wa.me/' + sede.value + '?text=' + encodeURIComponent(text + ' (sede ' + name + ')');
      window.open(url, '_blank', 'noopener');
    });
  }

  /* Movimiento */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return; // reducido: scroll nativo, sin estados ocultos, sin giro

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('fx-motion');

  /* Cortina del menú (pinned-slider-menu §1). Borde líquido = Lottie original (30 fps, 47 cuadros,
     lineal): plano 0 → f12 goteo convexo → f20-25 plano lleno → f37 cóncavo → f45 plano 0.
     Abrir: caída 0.7s + onda 0→0.5; enlaces suben 110 % escalonados 0.15s desde 0.3s.
     Cerrar: enlaces se apagan 0.2s; desde 0.2s onda 0.5→0.99 y la cortina sube 0.7s.
     Curva de la base (power3.out); la onda queda lineal, como la fuente. */
  (function () {
    if (!nav || !menu) return;
    var bg = menu.querySelector('.nav__curtain');
    var wave = menu.querySelector('.nav__wave path');
    var items = menu.querySelectorAll('.nav__t, .nav__menu > .btn, .nav__extra li');
    if (!bg || !wave) return;
    var D = function (s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; };
    var F = function (n) { return n / 30; };
    gsap.set(wave, { attr: { d: D(0, 0) } });
    gsap.set(bg, { yPercent: -100 });
    var edge = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .to(wave, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
    var tl = null;
    var done = function () {
      nav.classList.remove('is-closing');
      edge.progress(0);
      gsap.set(bg, { yPercent: -100 });
      gsap.set(items, { clearProps: 'transform,opacity' });
    };
    curtain = {
      open: function () {
        if (tl) tl.kill();
        nav.classList.remove('is-closing');
        tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
          .fromTo(bg, { yPercent: -100 }, { yPercent: 0, duration: 0.7 }, 0)
          .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: 'none' }, 0)
          .fromTo(items, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.15 }, 0.3);
      },
      close: function () {
        if (tl) tl.kill();
        nav.classList.add('is-closing');
        tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: done })
          .to(items, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
          .fromTo(edge, { progress: 0.5 }, { progress: 0.99, duration: 0.8, ease: 'none' }, 0.2)
          .to(bg, { yPercent: -100, duration: 0.7 }, 0.2);
      },
      reset: function () { if (tl) tl.kill(); done(); }
    };
  })();

  /* Inercia de la fuente (velocidad 0.065 por cuadro) => Lenis lerp 0.065, solo escritorio */
  var touch = /iPhone|iPad|Android/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
  if (!touch && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.065 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip')) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.2 });
    });
  }

  var once = function (trigger, start) { return { trigger: trigger, start: start, once: true }; };

  /* 1. Columna de texto del hero (solo ≥992px): x -100 → 0, 1s outQuart, delay 0.7, offset 20% */
  gsap.matchMedia().add('(min-width: 992px)', function () {
    gsap.from('.hero__content', {
      opacity: 0, x: -100, duration: 1, ease: 'power3.out', delay: 0.7,
      scrollTrigger: once('.hero__content', 'top 80%')
    });
  });

  /* 2. Ornamento central: rotateZ -900 → 0, 1s outQuart, delay 0.204, offset 60% */
  gsap.from('.orn', {
    opacity: 0, rotation: -900, duration: 1, ease: 'power3.out', delay: 0.204,
    scrollTrigger: once('.twin__orn', 'top 40%')
  });

  /* 3. Listas: convergen desde ambos lados, 1s outQuart, offset 40%.
     Solo donde NO hay relevo sticky (el relevo es la entrada en ≥1200 × ≥640, ver CSS) */
  gsap.matchMedia().add('(max-width: 1199px), (max-height: 639px)', function () {
    gsap.from('.lists__col--left', {
      opacity: 0, x: -100, duration: 1, ease: 'power3.out',
      scrollTrigger: once('.lists__col--left', 'top 60%')
    });
    gsap.from('.lists__col--right', {
      opacity: 0, x: 100, duration: 1, ease: 'power3.out',
      scrollTrigger: once('.lists__col--right', 'top 60%')
    });
  });

  /* 4. Texto de la declaración: fundido 0.5s outQuad, offset 40% */
  gsap.from('.split--statement .split__content', {
    opacity: 0, duration: 0.5, ease: 'power1.out',
    scrollTrigger: once('.split--statement .split__content', 'top 60%')
  });

  /* 5. Equipo (sección añadida): mismo fundido de la fuente, offset 35% */
  gsap.from('.team__grid', {
    opacity: 0, duration: 0.5, ease: 'power1.out',
    scrollTrigger: once('.team__grid', 'top 65%')
  });

  /* 6. Sección de reserva completa: fundido 0.5s outQuad, offset 35% */
  gsap.from('.book', {
    opacity: 0, duration: 0.5, ease: 'power1.out',
    scrollTrigger: once('.book', 'top 65%')
  });

  /* Recalcular tras fuentes e imágenes */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
