/* Clínica Dental Norero · v4 — movimiento (GSAP 3.12.5 + ScrollTrigger) e interacción.
   Regla: ningún elemento se oculta por CSS. Los estados iniciales se aplican aquí, solo
   dentro de la rama sin "prefers-reduced-motion". Si GSAP no carga, todo queda visible. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var WA = 'https://wa.me/51954614464';

  /* ---------- Año del pie ---------- */
  var y = d.getElementById('y');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- Menú (siempre colapsado, panel desde la derecha) ---------- */
  var btn = d.querySelector('.menu-btn');
  var menu = d.getElementById('menu');
  var closeBtn = menu ? menu.querySelector('.menu__close') : null;
  var scrim = d.createElement('div');
  scrim.className = 'menu-scrim';
  body.appendChild(scrim);

  function setMenu(open, returnFocus) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = menu.querySelector('.menu__list a');
      setTimeout(function () { (first || closeBtn).focus({ preventScroll: true }); }, 60);
    } else if (returnFocus) {
      btn.focus({ preventScroll: true });
    }
  }
  if (btn && menu) {
    btn.setAttribute('role', 'button');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      setMenu(!menu.classList.contains('is-open'));
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === ' ') { e.preventDefault(); setMenu(!menu.classList.contains('is-open')); }
    });
    closeBtn.addEventListener('click', function (e) { e.preventDefault(); setMenu(false, true); });
    scrim.addEventListener('click', function () { setMenu(false, true); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, true);
    });
    if (location.hash === '#menu') history.replaceState(null, '', location.pathname + location.search);
  }

  /* ---------- Desplazamiento a anclas: duración = 472.143·ln(|d|+125) − 2000 ms, in-out cúbico ---------- */
  var rafId = 0;
  function cancelScroll() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, cancelScroll, { passive: true });
  });
  function easeInOutCubic(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function scrollToY(target) {
    cancelScroll();
    var start = window.pageYOffset, dist = target - start;
    if (reduceMQ.matches || Math.abs(dist) < 2) { window.scrollTo(0, target); return; }
    var dur = Math.max(350, 472.143 * Math.log(Math.abs(dist) + 125) - 2000);
    var t0 = performance.now();
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * easeInOutCubic(p));
      rafId = p < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id === '#' || id === '#menu' || a === btn || a === closeBtn) return;
    var el = id === '#inicio' ? null : d.querySelector(id);
    if (id !== '#inicio' && !el) return;
    e.preventDefault();
    var wasOpen = menu && menu.classList.contains('is-open');
    if (wasOpen) setMenu(false);
    var top = el ? el.getBoundingClientRect().top + window.pageYOffset : 0;
    scrollToY(Math.max(0, top));
    if (history.pushState) history.pushState(null, '', id);
    var focusEl = el || d.querySelector('.hero__title');
    if (focusEl) {
      if (!focusEl.hasAttribute('tabindex')) focusEl.setAttribute('tabindex', '-1');
      focusEl.focus({ preventScroll: true });
    }
  });

  /* ---------- Formulario de reserva → WhatsApp con el mensaje armado ---------- */
  var form = d.getElementById('reserva');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.reportValidity && !form.reportValidity()) return;
      var f = form.elements;
      var nombre = f.namedItem('nombre').value.trim();
      var tel = f.namedItem('telefono').value.trim();
      var trat = f.namedItem('tratamiento').value;
      var msg = f.namedItem('text').value.trim();
      var txt = 'Buen día, soy ' + nombre + '. Quisiera reservar una cita para: ' + trat + '.';
      if (tel) txt += ' Mi teléfono: ' + tel + '.';
      if (msg) txt += ' ' + msg;
      window.open(WA + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    });
  }

  /* ---------- La columna fija no tapa el formulario en pantallas pequeñas ---------- */
  var fixed = d.querySelector('.fixed-col');
  if (fixed && form && 'IntersectionObserver' in window) {
    var smallMQ = window.matchMedia('(max-width: 767px)');
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        fixed.classList.toggle('is-hidden', en.isIntersecting && smallMQ.matches);
      });
    }, { threshold: 0.05 }).observe(form);
  }

  /* ---------- Acordeón: <details> nativo (funciona sin JS); con GSAP se anima la altura ---------- */
  var items = d.querySelectorAll('.acc__item');
  function refreshST() { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }
  Array.prototype.forEach.call(items, function (det) {
    var sum = det.querySelector('summary');
    var panel = det.querySelector('.acc__panel');
    sum.addEventListener('click', function (e) {
      if (!window.gsap || reduceMQ.matches) return; // apertura nativa, sin tween
      e.preventDefault();
      var g = window.gsap;
      if (det.open && !det.classList.contains('is-closing')) {
        det.classList.add('is-closing');
        g.to(panel, {
          height: 0, opacity: 0, duration: .3, ease: 'power2.inOut',
          onComplete: function () {
            det.open = false;
            det.classList.remove('is-closing');
            g.set(panel, { clearProps: 'height,opacity' });
            refreshST();
          }
        });
      } else if (!det.open) {
        det.open = true;
        g.fromTo(panel, { height: 0, opacity: 0 }, {
          height: 'auto', opacity: 1, duration: .35, ease: 'power2.out',
          onComplete: function () { g.set(panel, { clearProps: 'height,opacity' }); refreshST(); }
        });
      }
    });
    det.addEventListener('toggle', refreshST);
  });

  /* ---------- Movimiento ---------- */
  function initMotion() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return; // degradación: todo visible y estático
    gsap.registerPlugin(ST);

    var EASE = 'power3.out'; // outQuart del original
    // "smoothing" del original = lerp por frame (1 − s/100); se traduce al tiempo de alcance del scrub
    function sm(s) { return Math.log(.1) / Math.log(s / 100) / 60; }
    function q(sel) { return d.querySelector(sel); }
    function scrubTL(trigger, s) {
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: trigger, start: 'top bottom', end: 'bottom top', scrub: sm(s) }
      });
      tl.to({}, { duration: 1 }, 0); // la línea dura 1 → las posiciones equivalen al % de avance
      return tl;
    }
    function reveal(els, from) {
      gsap.utils.toArray(els).forEach(function (el) {
        var vars = { opacity: 0, duration: 1, ease: EASE, delay: parseFloat(el.getAttribute('data-d')) || 0,
          scrollTrigger: { trigger: el, start: 'top 80%', once: true } };
        for (var k in from) vars[k] = from[k];
        gsap.from(el, vars);
      });
    }

    initLens(gsap);

    var mm = gsap.matchMedia();

    /* Rama con movimiento: entrada del hero y reveals (una sola vez por carga) */
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      root.classList.add('motion');
      var kx = window.innerWidth < 768 ? .6 : 1;
      gsap.from('.hero__title', { x: -100, y: -100, opacity: 0, duration: 1, ease: EASE });
      gsap.from('.hero__sub', { x: -100, opacity: 0, duration: 1, ease: EASE });
      gsap.from('.hero__actions', { x: -100, y: 100, opacity: 0, duration: 1, ease: EASE });
      reveal('.rv-l', { x: -100 * kx });
      reveal('.rv-r', { x: 100 * kx });
      reveal('.rv-u', { y: 100 });
      reveal('.rv-f', {});
      return function () { root.classList.remove('motion'); };
    });

    /* Scrubs ligados al scroll, con recorridos según el ancho */
    mm.add({
      motion: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 768px)',
      desk: '(min-width: 992px)'
    }, function (ctx) {
      var c = ctx.conditions;
      if (!c.motion) return; // rama reducida: sin estados iniciales, sin scrubs
      var k = c.desk ? 1 : (c.wide ? .55 : .3); // escala de recorridos en pantallas menores

      /* Fila A: fotos laterales con parallax y desenfoque */
      var aL = q('.feature--a .flank--l'), aR = q('.feature--a .flank--r');
      if (c.wide) {
        scrubTL(aL, 72)
          .fromTo(aL.firstElementChild, { y: 100 * k }, { y: -150 * k, duration: 1 }, 0)
          .fromTo(aL.firstElementChild, { filter: 'blur(10px)' }, { filter: 'blur(0px)', duration: .35 }, 0);
        scrubTL(aR, 50)
          .fromTo(aR.firstElementChild, { y: 350 * k }, { y: -100 * k, duration: 1 }, 0)
          .fromTo(aR.firstElementChild, { filter: 'blur(9px)' }, { filter: 'blur(0px)', duration: .36 }, 0);
      } else {
        [aL, aR].forEach(function (f, i) {
          scrubTL(f, 60)
            .fromTo(f.firstElementChild, { y: (i ? 70 : 30) }, { y: (i ? -30 : -20), duration: 1 }, 0)
            .fromTo(f.firstElementChild, { filter: 'blur(8px)' }, { filter: 'blur(0px)', duration: .35 }, 0);
        });
      }

      /* Fila B: fotos que giran y suben con el scroll (los recortes del original pasan a fotos) */
      var bL = q('.feature--b .flank--l'), bR = q('.feature--b .flank--r');
      if (c.wide) {
        scrubTL(bL, 50).fromTo(bL.firstElementChild, { rotation: 7, y: 350 * k }, { rotation: -5, y: -20 * k, duration: 1 }, 0);
        scrubTL(bR, 75).fromTo(bR.firstElementChild, { rotation: -7, y: 100 * k }, { rotation: 5, y: -150 * k, duration: 1 }, 0);
      } else {
        scrubTL(bL, 50).fromTo(bL.firstElementChild, { rotation: 4, y: 40 }, { rotation: -3, y: -10, duration: 1 }, 0);
        scrubTL(bR, 75).fromTo(bR.firstElementChild, { rotation: -4, y: 60 }, { rotation: 3, y: -20, duration: 1 }, 0);
      }

      /* Banda de misión: el bloque sube lento + fundido; las comillas derivan en horizontal */
      var band = q('.band');
      scrubTL(band, 77).fromTo('.band__inner', { y: 100 * k }, { y: -83 * k, duration: 1 }, 0);
      scrubTL(band, 50).fromTo('.band__mark', { x: 150 * k }, { x: -50 * k, duration: 1 }, 0);
      gsap.from('.band__quote, .band__line, .band__cite', {
        opacity: 0, duration: 1, ease: EASE, stagger: .12,
        scrollTrigger: { trigger: '.band__inner', start: 'top 80%', once: true }
      });

      /* Títulos centrados: escala 0.8 → 1.2 a lo largo de su paso por la pantalla */
      gsap.utils.toArray('.tpair').forEach(function (t, i) {
        scrubTL(t, i ? 65 : 50).fromTo(t.firstElementChild, { scale: c.wide ? .8 : .9 }, { scale: c.wide ? 1.2 : 1.08, duration: 1 }, 0);
      });

      /* (El mosaico de instalaciones pasó a slider de bordes curvos: ver initLens) */
    });

    /* ---------- Injerto 3 · Timeline con riel (Relume Timeline) ----------
       Cada paso queda al 25 % hasta que su punto llega al centro de la pantalla; entonces se
       enciende en 0.5 s con la curva de la base. Reversible al volver hacia arriba. El relleno
       del riel y el sticky son CSS puro. Solo con movimiento: en la rama reducida todo queda
       a plena opacidad y con el punto en el acento. */
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var tl = q('.tl');
      if (!tl) return;
      var items = gsap.utils.toArray('.tl__item');
      tl.classList.add('tl--live');
      items.forEach(function (item) {
        var parts = item.querySelectorAll('.tl__num, .tl__body');
        gsap.set(parts, { opacity: .25 });
        ST.create({
          trigger: item.querySelector('.tl__mid') || item,
          start: 'top+=26 50%',   // centro del punto (30 px en escritorio, 22 px en móvil)
          end: '+=100000',        // fuera de alcance: una vez encendido solo se apaga al volver arriba
          onToggle: function (self) {
            item.classList.toggle('is-on', self.isActive);
            gsap.to(parts, { opacity: self.isActive ? 1 : .25, duration: .5, ease: EASE, overwrite: true });
          }
        });
      });
      return function () {
        tl.classList.remove('tl--live');
        items.forEach(function (item) { item.classList.remove('is-on'); });
      };
    });

    /* Recalcular tras cargar fuentes e imágenes (cambian alturas) */
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ST.refresh(); });
    window.addEventListener('load', function () { ST.refresh(); });
  }

  /* ---------- Injerto 2 · Slider en bucle con bordes curvos (tricks-menu-slider, receta 5) ----------
     Bucle por reordenación del DOM: la pista se mantiene desplazada una foto (x = −w); al avanzar
     se desliza a −2w y la primera foto pasa al final; al retroceder, la última pasa al inicio.
     0.4 s power3.out (la curva de la base); con movimiento reducido el cambio es instantáneo.
     Sin GSAP no se activa y queda el carrusel nativo con scroll-snap. */
  function initLens(gsap) {
    var lens = d.querySelector('.lens');
    if (!lens) return;
    var wrap = lens.parentNode;
    var tr = lens.querySelector('.lens__track');
    var nav = wrap.querySelector('.lens__nav');
    var status = wrap.querySelector('[data-lens-status]');
    var oneMQ = window.matchMedia('(max-width: 767px)');
    var total = tr.children.length;
    var busy = false, x0 = null;

    lens.classList.add('lens--js');
    tr.scrollLeft = 0;
    // la primera foto del HTML queda visible: en escritorio a la izquierda del trío, en móvil sola
    tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
    if (nav) nav.hidden = false;

    function W() { return tr.firstElementChild.offsetWidth; }
    function place() { if (!busy) gsap.set(tr, { x: -W() }); }
    function announce() {
      if (!status) return;
      var cur = tr.children[oneMQ.matches ? 1 : 2]; // la foto sola (móvil) o la central (trío)
      var img = cur.querySelector('img');
      status.textContent = 'Foto ' + cur.getAttribute('data-i') + ' de ' + total + ': ' + (img ? img.alt : '');
    }
    function go(dir) {
      if (busy) return;
      busy = true;
      var w = W();
      if (dir < 0) {
        tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
        gsap.set(tr, { x: -2 * w });
      }
      gsap.to(tr, {
        x: dir > 0 ? -2 * w : -w,
        duration: reduceMQ.matches ? 0 : .4,
        ease: 'power3.out',
        onComplete: function () {
          if (dir > 0) { tr.appendChild(tr.firstElementChild); gsap.set(tr, { x: -w }); }
          busy = false;
          announce();
        }
      });
    }

    place();
    window.addEventListener('resize', place);
    if (nav) {
      Array.prototype.forEach.call(nav.querySelectorAll('[data-dir]'), function (b) {
        b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
        b.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        });
      });
    }
    // deslizar con el dedo o arrastrar con el ratón (umbral de 40 px, como la receta)
    tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    window.addEventListener('pointerup', function (e) {
      if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1);
      x0 = null;
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', initMotion);
  else initMotion();
})();
