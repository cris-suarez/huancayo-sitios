/* EsteticaDental.pe — v4
   Movimiento medido de la fuente:
   - Revelado: opacity 0, y 16, blur 5px -> 0.8 s power2.out, start "top bottom", toggleActions "play none none reverse" (uno por elemento, sin stagger)
   - Navbar: yPercent -100 al bajar / 0 al subir, 0.5 s lineal
   - Hamburguesa: inOutQuint (power4.inOut) con los tiempos 0.2 / 0.4 / 0.6 s
   - Pestañas: fundido 0.3 s entrada / 0.1 s salida (CSS)
   Injertos de la segunda pasada, re-temporizados a esa gramática:
   - Menú cortina con borde líquido (tricks-menu-slider): caída 0.7 s power4.inOut (la curva de la hamburguesa);
     borde = Lottie original a 30 fps, lineal; enlaces y 48 -> 0 en 0.8 s power2.out, escalonado 0.08 s.
   - Cursor doble con retardo (tricks-menu-slider): punto 0.18 / anillo 0.10 por cuadro; solo escritorio con puntero fino.
   - Botón text-roll (webflow-microinteractions): aquí solo se duplica la etiqueta; el movimiento es CSS.
   - Pasos apilados (sticky-on-scroll): CSS puro; aquí solo se mide sin sticky para que el revelado use la posición natural.
   Sin JS todo queda visible; los estados iniciales solo los aplica GSAP. */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;
  var hasGsap = typeof gsap !== 'undefined';
  if (hasGsap) root.classList.add('has-gsap');

  /* Año del pie */
  var year = doc.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Botones text-roll: duplica la etiqueta (la copia va con aria-hidden) ---------- */
  doc.querySelectorAll('.button, .ask__button').forEach(function (btn) {
    if (btn.children.length) return;
    var label = btn.textContent.trim();
    if (!label) return;
    var roll = doc.createElement('span');
    roll.className = 'roll';
    ['roll__a', 'roll__b'].forEach(function (cls, k) {
      var s = doc.createElement('span');
      s.className = cls;
      s.textContent = label;
      if (k) s.setAttribute('aria-hidden', 'true');
      roll.appendChild(s);
    });
    btn.textContent = '';
    btn.appendChild(roll);
  });

  /* ---------- Menú móvil + hamburguesa ---------- */
  var nav = doc.querySelector('[data-navbar]');
  var burger = doc.querySelector('[data-burger]');
  var menu = doc.querySelector('[data-menu]');
  var isOpen = false;
  var navHidden = false;
  var EASE = 'power4.inOut';
  var mqMobile = window.matchMedia('(max-width: 991px)');
  var curtain = menu && menu.querySelector('.curtain');
  var wave = curtain && curtain.querySelector('path');
  var menuItems = menu ? menu.querySelectorAll('a') : [];
  var edge = null;
  var curtainTl = null;
  var curtainBusy = false;

  function tween(target, vars) {
    vars.overwrite = 'auto';
    if (reduce) { vars.duration = 0; vars.delay = 0; }
    return gsap.to(target, vars);
  }

  function morphBurger(open) {
    if (!hasGsap || !burger) return;
    var top = burger.querySelector('.burger__line--top');
    var mid = burger.querySelector('.burger__line--mid');
    var bot = burger.querySelector('.burger__line--bot');
    if (open) {
      tween(mid, { width: 0, duration: 0.2, ease: EASE });
      tween(top, { y: 8, duration: 0.4, ease: EASE });
      tween(bot, { y: -8, duration: 0.4, ease: EASE });
      tween(top, { rotation: -45, duration: 0.6, ease: EASE });
      tween(bot, { rotation: 45, duration: 0.6, ease: EASE });
    } else {
      tween([top, bot], { y: 0, duration: 0.6, ease: EASE });
      tween([top, bot], { rotation: 0, duration: 0.4, ease: EASE });
      tween(mid, { width: 24, duration: 0.2, delay: 0.4, ease: EASE });
    }
  }

  /* Borde líquido: plano 0 -> f12 goteo convexo -> f20-25 plano lleno -> f37 cóncavo -> f45 plano 0 (47 cuadros a 30 fps) */
  function edgePath(s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; }
  if (hasGsap && curtain && wave) {
    var frames = function (n) { return n / 30; };
    edge = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .to(wave, { attr: { d: edgePath(10.8, 29.2) }, duration: frames(12) })
      .to(wave, { attr: { d: edgePath(20, 20) }, duration: frames(8) })
      .to({}, { duration: frames(5) })
      .to(wave, { attr: { d: edgePath(10.8, -9.2) }, duration: frames(12) })
      .to(wave, { attr: { d: edgePath(0, 0) }, duration: frames(8) })
      .to({}, { duration: frames(2) });
    gsap.set(curtain, { yPercent: -100 });
  }

  function resetCurtain() {
    curtainBusy = false;
    if (curtainTl) { curtainTl.kill(); curtainTl = null; }
    nav.classList.remove('is-curtain');
    if (!edge) return;
    edge.progress(0);
    gsap.set(curtain, { yPercent: -100 });
    gsap.set(menu, { clearProps: 'visibility,opacity' });
    gsap.set(menuItems, { clearProps: 'opacity,transform' });
  }

  function playCurtain(open) {
    /* Sin GSAP el panel es un fundido CSS; en escritorio no hay cortina */
    if (!edge) { nav.classList.toggle('is-curtain', open); return; }
    if (!mqMobile.matches) { resetCurtain(); return; }
    if (curtainTl) curtainTl.kill();
    curtainBusy = true;
    var done = function () { curtainBusy = false; };
    if (open) {
      gsap.set(menu, { visibility: 'visible' });
      if (reduce) {
        /* Movimiento reducido: sin caída, sin onda y sin subida de enlaces; solo un fundido de 0.2 s */
        nav.classList.add('is-curtain');
        gsap.set(curtain, { yPercent: 0 });
        edge.progress(0.5);
        gsap.set(menuItems, { opacity: 1, y: 0 });
        curtainTl = gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none', onComplete: done });
        return;
      }
      gsap.set(menu, { opacity: 1 });
      curtainTl = gsap.timeline({ onComplete: done })
        .to(curtain, { yPercent: 0, duration: 0.7, ease: EASE }, 0)
        .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: 'none' }, 0)
        .fromTo(menuItems, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out', stagger: 0.08 }, 0.3)
        /* Marca y hamburguesa a blanco cuando la cortina ya cubre la cabecera */
        .call(function () { nav.classList.add('is-curtain'); }, null, 0.2);
    } else {
      if (reduce) {
        curtainTl = gsap.to(menu, { opacity: 0, duration: 0.2, ease: 'none', onComplete: resetCurtain });
        return;
      }
      curtainTl = gsap.timeline({ onComplete: resetCurtain })
        .to(menuItems, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
        .to(edge, { progress: 0.99, duration: 0.8, ease: 'none' }, 0.2)
        .to(curtain, { yPercent: -100, duration: 0.7, ease: EASE }, 0.2)
        .call(function () { nav.classList.remove('is-curtain'); }, null, 0.65);
    }
  }

  function showNav() {
    if (!hasGsap || !nav || !navHidden) return;
    navHidden = false;
    tween(nav, { yPercent: 0, duration: 0.5, ease: 'none' });
  }
  function hideNav() {
    if (!hasGsap || !nav || navHidden) return;
    navHidden = true;
    tween(nav, { yPercent: -100, duration: 0.5, ease: 'none' });
  }

  function setMenu(open) {
    if (!nav || !burger) return;
    isOpen = open;
    nav.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    morphBurger(open);
    if (open) showNav();
    playCurtain(open);
  }

  if (burger) {
    burger.addEventListener('click', function () { setMenu(!isOpen); });
  }
  if (menu) {
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && isOpen) setMenu(false);
    });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('resize', function () {
    if (isOpen && window.innerWidth > 991) setMenu(false);
  });

  /* ---------- Navbar: se esconde al bajar y vuelve al subir ---------- */
  if (hasGsap && nav && !reduce) {
    var lastY = window.pageYOffset;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset;
      if (isOpen || curtainBusy) { lastY = y; return; }
      if (y <= 0) { showNav(); lastY = y; return; }
      if (Math.abs(y - lastY) < 2) return;
      if (y > lastY) hideNav(); else showNav();
      lastY = y;
    }, { passive: true });
    nav.addEventListener('focusin', showNav);
  }

  /* ---------- Revelado con desenfoque ---------- */
  if (hasGsap && window.ScrollTrigger && !reduce) {
    var ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);
    /* Las tarjetas de pasos son sticky: se miden en su posición natural (sin sticky) para no ocultarlas a la vista */
    var stack = doc.querySelector('.steps__list');
    if (stack) {
      ST.addEventListener('refreshInit', function () { stack.classList.add('is-measuring'); });
      ST.addEventListener('refresh', function () { stack.classList.remove('is-measuring'); });
      stack.classList.add('is-measuring');
    }
    doc.querySelectorAll('[data-reveal]').forEach(function (el) {
      gsap.from(el, {
        opacity: 0,
        y: 16,
        filter: 'blur(5px)',
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top bottom', toggleActions: 'play none none reverse' }
      });
    });
    if (stack) stack.classList.remove('is-measuring');
    window.addEventListener('load', function () { ST.refresh(); });
  }

  /* ---------- Pestañas con fundido de la foto ---------- */
  var tabs = doc.querySelectorAll('[data-tab]');
  var panes = doc.querySelectorAll('.why__img');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var i = Number(tab.getAttribute('data-tab'));
      tabs.forEach(function (t, k) {
        t.classList.toggle('is-active', k === i);
        t.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      panes.forEach(function (p, k) {
        if (k === i && p.loading === 'lazy') p.loading = 'eager';
        p.classList.toggle('is-active', k === i);
      });
    });
  });
  /* Precarga las otras fotos de las pestañas cuando la sección se acerca */
  if ('IntersectionObserver' in window && panes.length) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) {
        panes.forEach(function (p) { p.loading = 'eager'; });
        io.disconnect();
      }
    }, { rootMargin: '400px 0px' });
    io.observe(panes[0]);
  }

  /* ---------- Cursor doble con retardo (solo escritorio con puntero fino y sin movimiento reducido) ---------- */
  if (hasGsap && !reduce && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 992px)').matches) {
    var cur = doc.createElement('div');
    cur.className = 'cur';
    cur.setAttribute('aria-hidden', 'true');
    var dot = doc.createElement('div');
    dot.className = 'cur__dot';
    var ring = doc.createElement('div');
    ring.className = 'cur__ring';
    cur.appendChild(dot);
    cur.appendChild(ring);
    doc.body.appendChild(cur);

    var mouse = { x: 0, y: 0 };
    var started = false;
    var parts = [{ el: dot, k: 0.18, x: 0, y: 0 }, { el: ring, k: 0.10, x: 0, y: 0 }];
    var offset = function () { return { x: mouse.x - root.clientWidth / 2, y: mouse.y - root.clientHeight / 2 }; };

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!started) {
        started = true;
        var o = offset();
        parts.forEach(function (p) { p.x = o.x; p.y = o.y; });
      }
      cur.classList.add('is-on');
    }, { passive: true });
    doc.addEventListener('pointerout', function (e) { if (!e.relatedTarget) cur.classList.remove('is-on'); });
    doc.addEventListener('pointerover', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('a, button') : null;
      cur.classList.toggle('is-ring', !!t);
    });
    gsap.ticker.add(function () {
      if (!started) return;
      var r = gsap.ticker.deltaRatio();
      var o = offset();
      parts.forEach(function (p) {
        var a = 1 - Math.pow(1 - p.k, r);
        p.x += (o.x - p.x) * a;
        p.y += (o.y - p.y) * a;
        gsap.set(p.el, { x: p.x, y: p.y });
      });
    });
  }
})();
