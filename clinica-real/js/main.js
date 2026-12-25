/* Clínica Real v4 — movimiento medido de la fuente "split-portrait-wave"
   Revelado: opacity 0, y 16, blur 5px, 0.8 s power2.out, start "top bottom", play none none reverse.
   Nav: yPercent -100 al bajar / 0 al subir, 0.5 s lineal. Hamburguesa: inOutQuint (power4.inOut). */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) doc.classList.add('no-gsap');

  var WA = 'https://wa.me/51998744932?text=';

  /* ---------- año ---------- */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = String(new Date().getFullYear());

  /* ---------- revelado al hacer scroll (un tween por elemento, sin stagger) ---------- */
  if (hasST && !reduce) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      gsap.from(el, {
        opacity: 0,
        y: 16,
        filter: 'blur(5px)',
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top bottom', toggleActions: 'play none none reverse' }
      });
    });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ---------- nav: se esconde al bajar y vuelve al subir ---------- */
  var nav = document.getElementById('nav');
  var burger = nav ? nav.querySelector('.burger') : null;
  var menu = document.getElementById('menu');
  var abierto = false;
  var oculto = false;

  function setNav(hide) {
    if (hide === oculto) return;
    oculto = hide;
    if (hasGsap) {
      gsap.to(nav, { yPercent: hide ? -100 : 0, duration: 0.5, ease: 'none', overwrite: true });
    } else {
      nav.classList.toggle('is-oculto', hide);
    }
  }

  if (nav && !reduce) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (!abierto) {
        if (y > lastY && y > 0) setNav(true);
        else if (y < lastY) setNav(false);
      }
      lastY = y;
    }, { passive: true });
    nav.addEventListener('focusin', function () { setNav(false); });
  }

  /* ---------- hamburguesa + menú a pantalla completa ---------- */
  var lines = burger ? {
    t: burger.querySelector('.burger__l--t'),
    m: burger.querySelector('.burger__l--m'),
    b: burger.querySelector('.burger__l--b')
  } : null;
  var EASE = 'power4.inOut';

  function morph(open) {
    if (!hasGsap || !lines) return;
    var k = reduce ? 0 : 1;
    gsap.killTweensOf([lines.t, lines.m, lines.b]);
    if (open) {
      gsap.to(lines.m, { width: 0, duration: 0.2 * k, ease: EASE });
      gsap.to(lines.t, { y: 8, duration: 0.4 * k, ease: EASE });
      gsap.to(lines.b, { y: -8, duration: 0.4 * k, ease: EASE });
      gsap.to(lines.t, { rotation: -45, duration: 0.6 * k, ease: EASE });
      gsap.to(lines.b, { rotation: 45, duration: 0.6 * k, ease: EASE });
    } else {
      gsap.to([lines.t, lines.b], { y: 0, duration: 0.6 * k, ease: EASE });
      gsap.to([lines.t, lines.b], { rotation: 0, duration: 0.4 * k, ease: EASE });
      gsap.to(lines.m, { width: 24, duration: 0.2 * k, delay: 0.4 * k, ease: EASE });
    }
  }

  function setMenu(open) {
    abierto = open;
    nav.classList.toggle('is-abierto', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    doc.style.overflow = open ? 'hidden' : '';
    morph(open);
    if (open) setNav(false);
  }

  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!abierto); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && abierto) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && abierto) { setMenu(false); burger.focus(); }
    });
    window.matchMedia('(min-width: 992px)').addEventListener('change', function (mq) {
      if (mq.matches && abierto) setMenu(false);
    });
  }

  /* ---------- equipos: slider en bucle con bordes curvos (injerto tricks-menu-slider) ----------
     3 por vista (1 en móvil); el equipo central se describe en la ficha inferior.
     Movimiento re-temporizado a la base: 0.5 s power2.out (el original usaba 0.4 s power3.out).
     Sin GSAP mueve con transform directo; con movimiento reducido el cambio es instantáneo. */
  var lens = document.querySelector('.lens');
  if (lens) {
    var track = lens.querySelector('.lens__track');
    var slides = Array.prototype.slice.call(track.children);
    var total = slides.length;
    var CENTRO = 2; /* en reposo el hijo 2 del carril siempre es el central */
    var mqUno = window.matchMedia('(max-width: 767px)');
    var infoBox = lens.querySelector('.lens__info');
    var infoN = lens.querySelector('.lens__num');
    var infoT = lens.querySelector('.lens__name');
    var infoP = lens.querySelector('.lens__desc');
    var off = 1, ocupado = false, x0 = null;
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };
    var ancho = function () { return track.children[0].getBoundingClientRect().width; };
    var setX = function (x) {
      if (hasGsap) gsap.set(track, { x: x });
      else track.style.transform = 'translate3d(' + x + 'px,0,0)';
    };
    var colocar = function () { off = mqUno.matches ? 2 : 1; setX(-off * ancho()); };
    var describir = function (el, animar) {
      infoN.textContent = dos(slides.indexOf(el) + 1) + ' / ' + dos(total);
      infoT.textContent = el.querySelector('.lens__t').textContent;
      infoP.textContent = el.querySelector('.lens__p').textContent;
      if (animar && hasGsap && !reduce) gsap.fromTo(infoBox, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: true });
    };
    var mover = function (d) {
      if (ocupado) return;
      ocupado = true;
      var w = ancho();
      if (d < 0) { track.insertBefore(track.lastElementChild, track.firstElementChild); setX(-(off + 1) * w); }
      describir(track.children[d > 0 ? CENTRO + 1 : CENTRO], true);
      var fin = function () {
        if (d > 0) { track.appendChild(track.firstElementChild); setX(-off * w); }
        ocupado = false;
      };
      var dest = d > 0 ? -(off + 1) * w : -off * w;
      if (hasGsap && !reduce) gsap.to(track, { x: dest, duration: 0.5, ease: 'power2.out', onComplete: fin });
      else { setX(dest); fin(); }
    };

    /* el primer equipo empieza al centro */
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    colocar();
    describir(track.children[CENTRO], false);

    lens.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () { mover(+b.getAttribute('data-dir')); });
    });
    lens.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
    });
    track.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    window.addEventListener('pointerup', function (e) {
      if (x0 !== null && Math.abs(e.clientX - x0) > 40) mover(e.clientX < x0 ? 1 : -1);
      x0 = null;
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
    window.addEventListener('resize', function () { if (!ocupado) colocar(); });
    window.addEventListener('load', colocar);

    /* las fotos fuera de vista son lazy y el recorte horizontal no las carga: se piden antes de llegar */
    var imgs = track.querySelectorAll('img');
    var cargar = function () { Array.prototype.forEach.call(imgs, function (im) { im.loading = 'eager'; }); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { cargar(); io.disconnect(); }
      }, { rootMargin: '800px 0px' });
      io.observe(lens);
    } else cargar();
  }

  /* ---------- reserva en 3 pasos: timeline con riel (injerto Relume Timeline) ----------
     Cada paso se enciende cuando su punto cruza el centro de la pantalla (disparado, sin scrub)
     y se apaga al volver arriba, igual que el "reverse" de las apariciones de la base. */
  var tline = document.querySelector('.tl');
  if (tline && hasST && !reduce) {
    gsap.registerPlugin(ScrollTrigger);
    var pasos = Array.prototype.slice.call(tline.querySelectorAll('.tl__item'));
    var sts = [];
    var marcarPasos = function () {
      var k = -1;
      sts.forEach(function (s, j) { if (s.isActive) k = j; });
      pasos.forEach(function (p, j) {
        p.classList.toggle('is-on', j <= k);
        p.classList.toggle('is-past', j < k);
      });
    };
    tline.classList.add('is-anim');
    pasos.forEach(function (p) {
      sts.push(ScrollTrigger.create({
        trigger: p.querySelector('.tl__dot'),
        start: 'center center',
        end: 'max',
        onToggle: marcarPasos
      }));
    });
    marcarPasos();
  }

  /* ---------- formulario de cita -> WhatsApp ---------- */
  var form = document.getElementById('form-cita');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var f = form.elements;
      var fecha = f.fec.value;
      if (fecha) {
        var p = fecha.split('-');
        fecha = p[2] + '/' + p[1] + '/' + p[0];
      }
      var txt = 'Hola, quisiera reservar una cita en Clínica Real.' +
        '\nEspecialidad: ' + f.esp.value +
        '\nNombre: ' + f.nom.value.trim() +
        (fecha ? '\nFecha preferida: ' + fecha : '') +
        '\nTurno: ' + f.turno.value;
      window.open(WA + encodeURIComponent(txt), '_blank', 'noopener');
    });
  }
})();
