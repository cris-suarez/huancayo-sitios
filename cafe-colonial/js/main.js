/* Café Colonial v4 — movimiento
   Parámetros medidos en la fuente (IX2): todas las revelaciones duran 1 s, curva outQuart
   (GSAP "power3.out"), se disparan cuando el borde superior del elemento cruza el borde
   inferior de la ventana ("top bottom") y se reproducen una sola vez. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Año del pie */
  var y = document.getElementById('y');
  if (y) { y.textContent = String(new Date().getFullYear()); }

  /* Scroll de anclas como la fuente: espera 300 ms y dura 472.143·ln(d + 125) − 2000 ms,
     curva cúbica in-out. Con movimiento reducido el salto es instantáneo. */
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function focusTarget(target, hash) {
    if (window.history && window.history.pushState) { window.history.pushState(null, '', hash); }
    if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); }
    try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
  }

  function scrollToTarget(target, hash, instant) {
    var start = window.pageYOffset;
    var end = Math.max(0, target.getBoundingClientRect().top + start);
    var dist = Math.abs(end - start);
    if (instant || dist < 2) {
      window.scrollTo(0, end);
      focusTarget(target, hash);
      return;
    }
    var duration = Math.max(0, 472.143 * Math.log(dist + 125) - 2000);
    var t0 = null;
    function step(ts) {
      if (t0 === null) { t0 = ts; }
      var p = duration ? Math.min(1, (ts - t0) / duration) : 1;
      window.scrollTo(0, start + (end - start) * easeInOutCubic(p));
      if (p < 1) { window.requestAnimationFrame(step); } else { focusTarget(target, hash); }
    }
    window.requestAnimationFrame(step);
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) { return; }
    var hash = link.getAttribute('href');
    if (!hash || hash.length < 2) { return; }
    var target = document.getElementById(hash.slice(1));
    if (!target) { return; }
    e.preventDefault();
    var instant = reduce || link.classList.contains('skip');
    if (instant) { scrollToTarget(target, hash, true); }
    else { window.setTimeout(function () { scrollToTarget(target, hash, false); }, 300); }
  });

  /* Revelaciones con GSAP 3.12.5 + ScrollTrigger */
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  if (reduce || !gsap || !ST) {
    root.classList.remove('js-motion');   // todo visible, sin transformaciones
    return;
  }
  gsap.registerPlugin(ST);
  root.classList.add('js-motion');

  /* Estados iniciales (desde JS, nunca en el HTML/CSS por defecto) */
  var FROM = {
    fade:  { opacity: 0 },
    up:    { opacity: 0, y: 100 },
    down:  { opacity: 0, y: -100 },
    left:  { opacity: 0, x: -100 },
    right: { opacity: 0, x: 100 },
    grow:  { opacity: 0, scale: 0.75 },
    grow0: { opacity: 0, scale: 0 }
  };

  gsap.utils.toArray('[data-reveal]').forEach(function (el) {
    var kind = el.getAttribute('data-reveal');
    var from = FROM[kind] || FROM.fade;
    var delay = parseFloat(el.getAttribute('data-delay')) || 0;
    gsap.set(el, from);
    gsap.to(el, {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      duration: 1,
      delay: delay,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: el, start: 'top bottom', once: true }
    });
  });

  /* La serif cambia la altura de los títulos: recalcular al cargar las fuentes */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ST.refresh(); });
  }
  window.addEventListener('load', function () { ST.refresh(); });
})();

/* =====================================================================
   Enriquecimiento (segunda pasada). Cada injerto usa la curva de la fuente
   (power3.out = outQuart) y tiene su rama de movimiento reducido.
   ===================================================================== */

/* Menú cortina móvil — injerto pinned-slider-menu (tricks-menu-slider).
   Borde líquido = Lottie original (30 fps, 47 cuadros, lineal). Caída .7 s, onda .8 s;
   los enlaces entran con la revelación de la fuente (y 100 -> 0, 1 s) escalonados .15 s.
   Movimiento reducido: fundido de .2 s y hamburguesa -> X al instante. Sin GSAP: al instante. */
(function () {
  'use strict';
  var btn = document.querySelector('.burger');
  var menu = document.getElementById('menu-movil');
  if (!btn || !menu) { return; }
  var gsap = window.gsap;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var mq = window.matchMedia ? window.matchMedia('(max-width: 991px)') : null;
  var root = document.documentElement;
  var lockables = [document.querySelector('.page'), document.querySelector('.wa-float')];
  var lines = btn.querySelectorAll('.burger__l');
  var ring = btn.querySelector('.burger__ring');
  var bg = menu.querySelector('.curtain__bg');
  var inner = menu.querySelector('.curtain__in');
  var icon = menu.querySelector('.curtain__icon');
  var items = Array.prototype.slice.call(menu.querySelectorAll('.curtain__mask'));
  var wave = menu.querySelector('.curtain__wave path');
  var open = false;
  var tl = null;
  var edge = null;

  function D(s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; }
  function F(n) { return n / 30; }

  if (gsap) {
    edge = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .to(wave, { attr: { d: D(10.8, 29.2) }, duration: F(12) })   // goteo convexo
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })        // plano lleno
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })   // cóncavo al subir
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
  } else {
    wave.setAttribute('d', D(20, 20));
  }

  function lock(on) {
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = on ? 'hidden' : '';
    root.classList.toggle('curtain-open', on);
    lockables.forEach(function (el) {
      if (!el) { return; }
      if (on) { el.setAttribute('inert', ''); } else { el.removeAttribute('inert'); }
    });
  }

  function burgerTo(t, at) {
    return t.to(lines[0], { y: open ? 4 : 0, rotation: open ? 45 : 0 }, at)
      .to(lines[1], { y: open ? -4 : 0, rotation: open ? -45 : 0 }, at)
      .to(ring, { scale: open ? 0.8 : 1 }, at);
  }

  function toggle(opts) {
    opts = opts || {};
    open = !open;
    if (tl) { tl.kill(); tl = null; }
    lock(open);
    menu.hidden = false;
    if (open) {
      var first = menu.querySelector('a');
      if (first) { try { first.focus({ preventScroll: true }); } catch (err) { first.focus(); } }
    } else if (opts.refocus) {
      btn.focus();
    }

    if (!gsap) { menu.hidden = !open; return; }

    if (RM || opts.instant) {
      gsap.set(bg, { yPercent: 0 });
      edge.progress(0.5);
      gsap.set([inner, icon].concat(items), { opacity: 1, y: 0, scale: 1 });
      tl = burgerTo(gsap.timeline({ defaults: { duration: 0 } }), 0)
        .fromTo(menu, { opacity: open ? 0 : 1 }, {
          opacity: open ? 1 : 0,
          duration: opts.instant ? 0 : 0.2,
          ease: 'none',
          onComplete: function () {
            menu.hidden = !open;
            if (!open) { gsap.set(menu, { clearProps: 'opacity' }); }
          }
        });
      return;
    }

    tl = gsap.timeline({ defaults: { duration: 0.5, ease: 'power3.out' } });
    if (open) {
      gsap.set(menu, { opacity: 1 });
      tl.fromTo(bg, { yPercent: -100 }, { yPercent: 0, duration: 0.7 }, 0)
        .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8 }, 0);
      burgerTo(tl, 0);
      tl.fromTo(icon, { scale: 0 }, { scale: 1 }, 0.3)
        .fromTo(inner, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, 0.4)
        .fromTo(items, { y: 100, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.15 }, 0.3);
    } else {
      tl.to(inner, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
        .to(icon, { scale: 0 }, 0.2)
        .to(edge, { progress: 0.99, duration: 0.8 }, 0.2)
        .to(bg, { yPercent: -100, duration: 0.7 }, 0.2);
      burgerTo(tl, 0.2);
      tl.call(function () { menu.hidden = true; edge.progress(0); }, null, 1);
    }
  }

  btn.addEventListener('click', function () { toggle(); });
  /* Al elegir un enlace se cierra; el scroll de anclas de arriba hace el resto */
  menu.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (a && open) { toggle({ refocus: (a.getAttribute('href') || '').charAt(0) !== '#' }); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && open) { toggle({ refocus: true }); }
  });
  if (mq) {
    var onMq = function () { if (!mq.matches && open) { toggle({ instant: true }); } };
    if (mq.addEventListener) { mq.addEventListener('change', onMq); } else if (mq.addListener) { mq.addListener(onMq); }
  }
})();

/* Slider de bordes curvos en "Sabores de la casa" — injerto pinned-slider-menu (tricks-menu-slider).
   Bucle centrado (3 por vista, 1 en móvil): cambio de .4 s power3.out, swipe de más de 40 px.
   Movimiento reducido: cambio instantáneo. Sin GSAP: queda la fila deslizable con scroll-snap. */
(function () {
  'use strict';
  var gsap = window.gsap;
  var lens = document.querySelector('.lens');
  if (!gsap || !lens) { return; }
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var tr = lens.querySelector('.lens__track');
  var nav = lens.querySelector('.lens__nav');
  var originals = Array.prototype.slice.call(tr.children);
  if (originals.length < 2) { return; }

  /* El bucle necesita 5 diapositivas o más (las visibles + una a cada lado): se duplica el
     juego. Las copias se ocultan a lectores de pantalla. */
  while (tr.children.length < 5) {
    originals.forEach(function (s) {
      var c = s.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(c.querySelectorAll('img'), function (im) { im.alt = ''; });
      tr.appendChild(c);
    });
  }
  tr.insertBefore(tr.lastElementChild, tr.firstElementChild);   // el primer plato abre la vista

  lens.classList.add('is-ready');
  tr.scrollLeft = 0;
  if (nav) { nav.hidden = false; }

  var busy = false;
  var x0 = null;
  function W() { return tr.children[0].offsetWidth; }
  function place() { if (!busy) { gsap.set(tr, { x: -W() }); } }
  place();
  window.addEventListener('resize', place);

  function go(d) {
    if (busy) { return; }
    busy = true;
    var w = W();
    if (d < 0) {
      tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
      gsap.set(tr, { x: -2 * w });
    }
    gsap.to(tr, {
      x: d > 0 ? -2 * w : -w,
      duration: RM ? 0 : 0.4,
      ease: 'power3.out',
      onComplete: function () {
        if (d > 0) { tr.appendChild(tr.firstElementChild); gsap.set(tr, { x: -w }); }
        busy = false;
      }
    });
  }

  Array.prototype.forEach.call(lens.querySelectorAll('[data-dir]'), function (b) {
    b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
  });
  lens.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(1); } else if (e.key === 'ArrowLeft') { go(-1); }
  });
  tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  window.addEventListener('pointerup', function (e) {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40) { go(e.clientX < x0 ? 1 : -1); }
    x0 = null;
  });
  window.addEventListener('pointercancel', function () { x0 = null; });
})();

/* Rebote en las tarjetas de datos — injerto playful-micro-motion (daily-direction, "se estira con
   rebote"): al entrar en la tarjeta (ratón, toque o foco) el icono crece con elastic.out(1,0.3)
   en 1 s; al salir espera .3 s y vuelve en .3 s power1.inOut. Movimiento reducido: no se activa
   y los iconos quedan quietos, como en la fuente. */
(function () {
  'use strict';
  var gsap = window.gsap;
  var block = document.querySelector('.info-block');
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!gsap || !block || RM) { return; }
  block.classList.add('has-bounce');
  Array.prototype.forEach.call(block.querySelectorAll('.info-item'), function (item) {
    var ico = item.querySelector('.info-icon');
    if (!ico) { return; }
    var tl = null;
    function on() {
      if (tl) { tl.kill(); }
      tl = gsap.timeline().to(ico, { scale: 1.15, duration: 1, ease: 'elastic.out(1,0.3)' }, 0);
    }
    function off() {
      if (item.matches && item.matches(':focus-within')) { return; }
      if (tl) { tl.kill(); }
      tl = gsap.timeline().to(ico, { scale: 1, duration: 0.3, ease: 'power1.inOut' }, 0.3);
    }
    item.addEventListener('pointerenter', on);
    item.addEventListener('pointerleave', off);
    item.addEventListener('focusin', on);
    item.addEventListener('focusout', function () { window.setTimeout(off, 0); });
  });
})();
