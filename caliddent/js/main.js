/* CalidDent v4 · movimiento según la fuente "gradient-sky-centered" (IX2 → GSAP 3.12.5 + ScrollTrigger).
   Sin JS o con prefers-reduced-motion todo queda visible en su posición de reposo (CSS). */
(function () {
  'use strict';
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var header = $('#header');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motion = hasGsap && !reduced;

  /* ---------- tono del header según la sección que tiene debajo ---------- */
  var toned = $$('[data-tone]').filter(function (el) { return el !== header; });
  /* tono de una sección a una altura y del viewport (respeta data-tone-split); lo usan el header y el cursor */
  function toneAt(sec, y, r) {
    r = r || sec.getBoundingClientRect();
    var tone = sec.getAttribute('data-tone');
    var split = parseFloat(sec.getAttribute('data-tone-split'));
    if (split && (y - r.top) / r.height > split) tone = sec.getAttribute('data-tone-after') || tone;
    return tone;
  }
  function updateTone() {
    var probe = header.offsetHeight / 2;
    for (var i = 0; i < toned.length; i++) {
      var r = toned[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) {
        var tone = toneAt(toned[i], probe, r);
        if (header.getAttribute('data-tone') !== tone) header.setAttribute('data-tone', tone);
        return;
      }
    }
  }

  /* curvas de la base (tokens CSS --ease, --ease-fill) convertidas en funciones de easing para GSAP */
  function bezier(x1, y1, x2, y2) {
    function at(t, p1, p2) { return ((1 - 3 * p2 + 3 * p1) * t + (3 * p2 - 6 * p1)) * t * t + 3 * p1 * t; }
    function slope(t, p1, p2) { return 3 * (1 - 3 * p2 + 3 * p1) * t * t + 2 * (3 * p2 - 6 * p1) * t + 3 * p1; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, d, s;
      for (i = 0; i < 8; i++) {
        d = at(t, x1, x2) - x;
        if (Math.abs(d) < 1e-6) break;
        s = slope(t, x1, x2);
        if (Math.abs(s) < 1e-6) break;
        t -= d / s;
      }
      if (!(t >= 0 && t <= 1) || Math.abs(at(t, x1, x2) - x) > 1e-4) {
        var lo = 0, hi = 1;
        for (i = 0, t = x; i < 40; i++) {
          d = at(t, x1, x2) - x;
          if (Math.abs(d) < 1e-6) break;
          if (d < 0) lo = t; else hi = t;
          t = (lo + hi) / 2;
        }
      }
      return at(t, y1, y2);
    };
  }
  function easeToken(name) {
    var m = getComputedStyle(doc).getPropertyValue(name).match(/cubic-bezier\(([^)]+)\)/);
    if (!m) return 'power1.out';
    var p = m[1].split(',').map(parseFloat);
    return bezier(p[0], p[1], p[2], p[3]);
  }

  /* ---------- header: se oculta al bajar y vuelve con rebote al subir (IX2) ---------- */
  var lastY = window.scrollY, hidden = false, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    updateTone();
    if (motion && !doc.classList.contains('menu-open')) {
      var offset = (doc.scrollHeight - window.innerHeight) * 0.01;
      if (y > lastY + 2 && y > offset && !hidden) {
        hidden = true;
        gsap.to(header, { y: -140, duration: 0.5, ease: 'power1.out', overwrite: true });
      } else if (y < lastY - 2 && hidden) {
        hidden = false;
        gsap.to(header, { y: 0, duration: 0.4, ease: 'bounce.out', overwrite: true });
      }
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', updateTone);
  updateTone();

  /* ---------- menú móvil ---------- */
  var burger = $('.burger');
  var menu = $('#menu-movil');
  function setMenu(open) {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    doc.classList.toggle('menu-open', open);
    if (open) {
      if (motion && hidden) { hidden = false; gsap.to(header, { y: 0, duration: 0.3, overwrite: true }); }
      var first = $('a', menu); if (first) first.focus();
    }
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(menu.hidden); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); }
    });
    window.matchMedia('(min-width: 761px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- slider de tratamientos con bordes curvos (injerto tricks-menu-slider) ----------
     Bucle centrado: se mueve un ancho de foto y el nodo pasa al otro extremo. Botones y swipe.
     Con reduced motion el cambio es instantáneo; sin GSAP queda la fila con scroll (CSS). */
  var lensSec = $('.lens-sec');
  if (hasGsap && lensSec) (function () {
    var tr = $('.lens__track', lensSec);
    var nav = $('.lens__nav', lensSec);
    var ease = easeToken('--ease');
    var busy = false, x0 = null;
    var W = function () { return tr.children[0].offsetWidth; };
    tr.insertBefore(tr.lastElementChild, tr.firstElementChild); /* la primera foto a la vista sigue siendo Implantes */
    lensSec.classList.add('lens-on');
    nav.hidden = false;
    tr.scrollLeft = 0;
    gsap.set(tr, { x: -W() });
    window.addEventListener('resize', function () { if (!busy) gsap.set(tr, { x: -W() }); });
    function go(d) {
      if (busy) return;
      busy = true;
      var w = W();
      if (d < 0) { tr.insertBefore(tr.lastElementChild, tr.firstElementChild); gsap.set(tr, { x: -2 * w }); }
      gsap.to(tr, {
        x: d > 0 ? -2 * w : -w, duration: reduced ? 0 : 0.5, ease: ease, overwrite: true,
        onComplete: function () {
          if (d > 0) tr.appendChild(tr.firstElementChild);
          gsap.set(tr, { x: -W() });
          busy = false;
        }
      });
    }
    $$('[data-dir]', nav).forEach(function (b) {
      b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
    });
    tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    window.addEventListener('pointerup', function (e) {
      if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1);
      x0 = null;
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
  })();

  if (!motion) return;

  /* ---------- a partir de aquí solo con GSAP y sin reduced motion ---------- */
  gsap.registerPlugin(ScrollTrigger);
  doc.classList.add('motion');
  var SCRUB = 0.8; /* equivalente al suavizado 50 de IX2 */
  var small = function () { return window.matchMedia('(max-width: 760px)').matches; };

  /* Cielo: rango "top bottom" → "bottom top", keyframes 0 % y 90 %. La página carga al 50 %. */
  var sky = $('.sky');
  var mascot = $('.mascot', sky);
  gsap.timeline({
    scrollTrigger: { trigger: sky, start: 'top bottom', end: 'bottom top', scrub: SCRUB, invalidateOnRefresh: true }
  })
    .fromTo('.layer--back', { y: 0 }, { y: 180, ease: 'none', duration: 0.9, immediateRender: false }, 0)
    .fromTo('.layer--mid', { y: 0 }, { y: 90, ease: 'none', duration: 0.9, immediateRender: false }, 0)
    .fromTo('.layer--front', { y: 100 }, { y: 60, ease: 'none', duration: 0.9, immediateRender: false }, 0)
    /* la mascota reemplaza a las siluetas: sube detrás de las nubes como un sol que sonríe */
    .fromTo(mascot, { y: 0 }, { y: function () { return -0.26 * sky.offsetHeight; }, ease: 'none', duration: 0.4, immediateRender: false }, 0.5)
    .to({}, { duration: 0.1 }, 0.9);

  /* Collage: 8 tarjetas con desplazamientos medidos (+500 … −200 px); 3 quedan fijas. */
  var collage = $('.collage');
  var tlc = gsap.timeline({
    scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: SCRUB, invalidateOnRefresh: true }
  });
  $$('.card[data-y]', collage).forEach(function (card) {
    var dy = parseFloat(card.getAttribute('data-y'));
    tlc.fromTo(card, { y: 0 }, {
      y: function () { return dy * (small() ? 0.4 : 1); },
      ease: 'none', duration: 1, immediateRender: false
    }, 0);
  });

  /* Palabra gigante: keyframes 20 % → 85 %, de x 20 % a x −100 % (medidos).
     La sección se acortó de 200vh a 140vh: la y va del 5 % de la sección (antes 10vh = 5 % de 200vh)
     hasta su borde inferior menos la altura de la palabra, para que nunca se recorte mientras se ve. */
  var funny = $('.funny');
  var word = $('.text-mega', funny);
  gsap.timeline({
    scrollTrigger: { trigger: funny, start: 'top bottom', end: 'bottom top', scrub: SCRUB, invalidateOnRefresh: true }
  })
    .fromTo(word,
      { xPercent: 20, y: function () { return funny.offsetHeight * 0.05; } },
      { xPercent: -100, y: function () { return Math.max(0, funny.offsetHeight - word.offsetHeight); }, ease: 'none', duration: 0.65 }, 0.2)
    .to({}, { duration: 0.15 }, 0.85);

  /* Pantallas de los teléfonos: bucle tipo video de pantalla, solo mientras la fila está a la vista. */
  function loopWhenVisible(row, build) {
    var tl = null;
    ScrollTrigger.create({
      trigger: row, start: 'top 85%', end: 'bottom 15%',
      onToggle: function (self) {
        if (self.isActive) { if (!tl) tl = build(); tl.play(); }
        else if (tl) tl.pause();
      }
    });
  }

  $$('[data-chat]').forEach(function (chat) {
    loopWhenVisible(chat.closest('.explainer'), function () {
      var me = $('.bubble--me', chat);
      var typing = $('.typing', chat);
      var clinic = $$('.bubble--clinic', chat);
      var chips = $('.chips', chat);
      var all = [me].concat(clinic, [chips]);
      var show = { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power1.out' };
      return gsap.timeline({ repeat: -1, repeatDelay: 0.4 })
        .set(all, { autoAlpha: 0, y: 10 })
        .to(me, show, 0.3)
        .set(typing, { display: 'flex', autoAlpha: 0 }, 0.9)
        .to(typing, { autoAlpha: 1, duration: 0.2 }, 0.9)
        .set(typing, { display: 'none' }, 2.1)
        .to(clinic[0], show, 2.1)
        .to(clinic[1], show, 3.3)
        .to(chips, show, 4.1)
        .to(all, { autoAlpha: 0, duration: 0.4, ease: 'none' }, 8.2);
    });
  });

  var mapScreen = $('.screen--map');
  if (mapScreen) {
    loopWhenVisible(mapScreen.closest('.explainer'), function () {
      var pins = $$('.map-pin', mapScreen);
      var rows = $$('.sheet-row', mapScreen);
      var tl = gsap.timeline({ repeat: -1 });
      pins.forEach(function (pin, i) {
        tl.call(function () { rows.forEach(function (r, j) { r.classList.toggle('is-on', i === j); }); }, null, i * 2)
          .to(pin, { y: -12, duration: 0.35, ease: 'power1.out' }, i * 2)
          .to(pin, { y: 0, duration: 0.6, ease: 'bounce.out' }, i * 2 + 0.35);
      });
      return tl.to({}, { duration: 0.6 }, 3.4);
    });
  }

  /* ---------- cursor doble con retardo (injerto tricks-menu-slider): punto 0.18 / anillo 0.10 por cuadro ----------
     Solo escritorio con puntero fino. Toma el tono (claro/oscuro) de la sección que tiene debajo.
     data-cursor="Arrastra" → crece con etiqueta; data-cursor-ring → modo anillo. */
  if (window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 992px)').matches) (function () {
    var c = document.createElement('div');
    c.className = 'cur';
    c.setAttribute('aria-hidden', 'true');
    c.setAttribute('data-tone', 'dark');
    c.innerHTML = '<div class="cur__dot"></div><div class="cur__ring"><span class="cur__txt"></span></div>';
    document.body.appendChild(c);
    var txt = $('.cur__txt', c);
    var m = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var parts = [[$('.cur__dot', c), 0.18, { x: 0, y: 0 }], [$('.cur__ring', c), 0.10, { x: 0, y: 0 }]];
    var frame = 0, dirty = true;
    window.addEventListener('pointermove', function (e) { m.x = e.clientX; m.y = e.clientY; dirty = true; }, { passive: true });
    window.addEventListener('scroll', function () { dirty = true; }, { passive: true });
    gsap.ticker.add(function () {
      var r = gsap.ticker.deltaRatio();
      var tx = m.x - window.innerWidth / 2, ty = m.y - window.innerHeight / 2;
      parts.forEach(function (pt) {
        var p = pt[2], dx = tx - p.x, dy = ty - p.y;
        if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return;
        var a = 1 - Math.pow(1 - pt[1], r);
        p.x += dx * a; p.y += dy * a;
        gsap.set(pt[0], { x: p.x, y: p.y });
      });
      if (dirty && ++frame % 6 === 0) {
        dirty = false;
        var el = document.elementFromPoint(m.x, m.y);
        var sec = el && el.closest('[data-tone]');
        if (sec && sec !== c) {
          var tone = toneAt(sec, m.y);
          if (c.getAttribute('data-tone') !== tone) c.setAttribute('data-tone', tone);
        }
      }
    });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cursor],[data-cursor-ring]') : null;
      c.classList.toggle('is-big', !!t && t.hasAttribute('data-cursor'));
      c.classList.toggle('is-ring', !!t && t.hasAttribute('data-cursor-ring'));
      if (t && t.getAttribute('data-cursor')) txt.textContent = t.getAttribute('data-cursor');
    });
  })();

  /* Los rangos dependen de la altura de secciones largas: refrescar al cargar imágenes y fuentes. */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
