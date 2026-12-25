/* Clínica Odontológica Gutiérrez — v4
   Movimiento de forest-gold-frame (IX2 medido) con GSAP 3.12.5 + ScrollTrigger.
   Todas las entradas: 1s, outQuart (= power3.out), disparo "top bottom", una sola vez. */
(function () {
  'use strict';

  var d = document;
  var html = d.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var year = d.getElementById('y');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Menú móvil ----------
     Injerto 1 (pinned-slider-menu / tricks-menu-slider): cortina que cae con borde líquido
     y enlaces que suben enmascarados, re-temporizado a la gramática de la base (power3.out).
     Sin GSAP o con movimiento reducido: el panel aparece y desaparece al instante, como antes. */
  var toggle = d.querySelector('.nav-toggle');
  var menu = d.getElementById('menu-movil');
  var closeBtn = menu ? menu.querySelector('.menu-movil__close') : null;
  var G = (!reduce && window.gsap) ? window.gsap : null;
  var curtainBg = menu ? menu.querySelector('.menu-movil__bg') : null;
  var wave = menu ? menu.querySelector('.menu-movil__wave path') : null;
  var curtain = !!(G && curtainBg && wave);
  var menuMasks = [];
  var menuFades = [];
  var edge = null;
  var menuTl = null;
  var isOpen = false;

  if (curtain) {
    menu.classList.add('is-curtain');
    menuMasks = menu.querySelectorAll('.menu-movil__mask');
    menuFades = menu.querySelectorAll('.menu-movil__close, .menu-movil__cta, .menu-movil__meta');
    // Borde líquido = Lottie original (30 fps, 47 cuadros, lineal): plano 0 → f12 goteo convexo
    // → f20-25 plano lleno → f37 cóncavo → f45 plano 0. Abrir = progreso 0→0.5; cerrar = 0.5→0.99.
    var D = function (s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; };
    var F = function (n) { return n / 30; };
    edge = G.timeline({ paused: true, defaults: { ease: 'none' } })
      .to(wave, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
    G.set(curtainBg, { yPercent: -100 });
  }

  function openMenu() {
    if (!menu || isOpen) return;
    isOpen = true;
    menu.hidden = false;
    html.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    if (closeBtn) closeBtn.focus();
    if (!curtain) return;
    if (menuTl) menuTl.kill();
    menuTl = G.timeline({ defaults: { ease: 'power3.out' } })
      .to(curtainBg, { yPercent: 0, duration: 0.7 }, 0)
      .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8 }, 0)
      .fromTo(menuMasks, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.08 }, 0.3)
      .fromTo(menuFades, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, 0.4);
  }

  function closeMenu(returnFocus) {
    if (!menu || !isOpen) return;
    isOpen = false;
    html.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle.focus();
    if (!curtain) { menu.hidden = true; return; }
    if (menuTl) menuTl.kill();
    menuTl = G.timeline({ defaults: { ease: 'power3.out' } })
      .to(menuFades, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
      .to(menuMasks, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
      .fromTo(edge, { progress: 0.5 }, { progress: 0.99, duration: 0.8 }, 0.2)
      .to(curtainBg, { yPercent: -100, duration: 0.7 }, 0.2)
      .call(function () { menu.hidden = true; edge.progress(0); }, null, 1);
  }

  if (toggle && menu) {
    toggle.addEventListener('click', openMenu);
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(true); });

    d.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { closeMenu(true); return; }
      if (e.key === 'Tab') {
        var f = menu.querySelectorAll('a[href], button');
        var first = f[0];
        var last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    var desk = window.matchMedia('(min-width: 992px)');
    var onDesk = function (e) { if (e.matches) closeMenu(false); };
    if (desk.addEventListener) desk.addEventListener('change', onDesk);
    else if (desk.addListener) desk.addListener(onDesk);
  }

  /* ---------- Scroll de anclas (como la fuente) ----------
     espera 300 ms; duración = 472.143 · ln(distancia + 125) − 2000 ms; curva cubic in-out.
     Con movimiento reducido: salto instantáneo. */
  function docTop(el) {
    var top = 0;
    while (el) { top += el.offsetTop; el = el.offsetParent; }
    return top; // offsetTop ignora los transform de las entradas aún no reveladas
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var activeScroll = null;
  function cancelScroll() { activeScroll = null; }
  window.addEventListener('wheel', cancelScroll, { passive: true });
  window.addEventListener('touchstart', cancelScroll, { passive: true });

  function focusTarget(target) {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
  }

  function scrollToTarget(target) {
    var maxY = Math.max(0, html.scrollHeight - window.innerHeight);
    var endY = Math.min(Math.max(0, docTop(target)), maxY);

    if (reduce) {
      window.scrollTo(0, endY);
      focusTarget(target);
      return;
    }

    var token = {};
    activeScroll = token;
    setTimeout(function () {
      if (activeScroll !== token) return;
      var startY = window.pageYOffset;
      var dist = Math.abs(endY - startY);
      if (dist < 2) { focusTarget(target); return; }
      var dur = Math.max(0, 472.143 * Math.log(dist + 125) - 2000);
      var t0 = null;
      function step(ts) {
        if (activeScroll !== token) return;
        if (t0 === null) t0 = ts;
        var p = dur ? Math.min(1, (ts - t0) / dur) : 1;
        window.scrollTo(0, startY + (endY - startY) * easeInOutCubic(p));
        if (p < 1) window.requestAnimationFrame(step);
        else { activeScroll = null; focusTarget(target); }
      }
      window.requestAnimationFrame(step);
    }, 300);
  }

  d.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = d.getElementById(id);
    if (!target) return;
    e.preventDefault();
    closeMenu(false);
    if (window.history && history.pushState) history.pushState(null, '', '#' + id);
    scrollToTarget(target);
  });

  /* ---------- Entradas y revelados ---------- */
  // Si el usuario prefiere menos movimiento o la red tardó más de 3 s, la clase ya no está: todo queda visible.
  if (!html.classList.contains('js-motion')) return;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    html.classList.remove('js-motion');
    return;
  }

  window.__cogMotion = true;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  function reveal(selector, from, delay, done) {
    var els = d.querySelectorAll(selector);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var to = {
        opacity: 1,
        duration: 1,
        ease: 'power3.out',
        delay: delay || 0,
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top bottom', once: true }
      };
      if ('x' in from) to.x = 0;
      if ('y' in from) to.y = 0;
      if ('scale' in from) to.scale = 1;
      if (done) { to.onComplete = done; to.onCompleteParams = [el]; }
      gsap.fromTo(el, from, to);
    }
  }

  reveal('[data-reveal="nav"]', { opacity: 0, y: -100 }, 0.15);           // 1. nav
  reveal('[data-reveal="h1"]', { opacity: 0 }, 0.25);                     // 2. titular hero
  reveal('[data-reveal="photo"]', { opacity: 0, x: 100 }, 0.25);          // 3. foto hero desde la derecha
  reveal('[data-reveal="lead"]', { opacity: 0 }, 0.35);                   // 4. párrafo hero
  reveal('[data-reveal="btn"]', { opacity: 0, x: -100 }, 0.5);            // 5. botón desde la izquierda
  reveal('[data-reveal="dots-tl"]', { opacity: 0, scale: 0.75 }, 0.5);    // 6. puntos sup.-izq. (hero y tarjeta)
  reveal('[data-reveal="dots-br-hero"]', { opacity: 0, scale: 0.75 }, 0.5); // 7. puntos inf.-der. hero
  reveal('[data-reveal="dots-br-card"]', { opacity: 0, scale: 0 }, 0.3);  // 8. puntos inf.-der. tarjeta
  reveal('[data-reveal="card"]', { opacity: 0, y: 100 }, 0.7);            // 9. tira de datos
  // 10. cada panel. Al terminar el de "Tu primera cita" se recalculan los disparadores:
  // su timeline se midió con el panel aún desplazado 100 px.
  reveal('[data-reveal="panel"]', { opacity: 0, y: 100 }, 0, function (el) {
    if (el.id === 'tu-cita') ScrollTrigger.refresh();
  });
  reveal('[data-reveal="close-h"]', { opacity: 0 }, 0.25);                // 11. titular final
  reveal('[data-reveal="close-p"]', { opacity: 0 }, 0.35);                // 12. párrafo final
  reveal('[data-reveal="close-contact"]', { opacity: 0 }, 1.0);           // 13. bloque de contacto

  /* ---------- Injerto 2: timeline con riel (Relume Timeline) ----------
     Cada paso queda al 25 % hasta que su punto llega al centro de la pantalla; entonces se
     enciende con la gramática de la base (1 s, power3.out). Disparado, no scrub; reversible
     al volver hacia arriba. El relleno del riel es CSS puro (fijo + clip-path). */
  var timeline = d.querySelector('.timeline');
  if (timeline) {
    timeline.classList.add('timeline--live');
    var steps = timeline.querySelectorAll('.timeline__item');
    for (var s = 0; s < steps.length; s++) lightStep(steps[s]);
  }

  function lightStep(item) {
    var parts = item.querySelectorAll('.timeline__num, .timeline__body');
    gsap.set(parts, { opacity: 0.25 });
    ScrollTrigger.create({
      trigger: item.querySelector('.timeline__mid') || item,
      start: 'top+=15 50%',
      end: '+=100000', // fuera de alcance a propósito: una vez encendido solo se apaga al volver arriba
      onToggle: function (self) {
        item.classList.toggle('is-on', self.isActive);
        gsap.to(parts, { opacity: self.isActive ? 1 : 0.25, duration: 1, ease: 'power3.out', overwrite: true });
      }
    });
  }

  /* ---------- Injerto 3a: regla de tratamiento que se estira con rebote ----------
     Mecánica del buscador elástico de playful-micro-motion (03): se estira con rebote y vuelve
     corto. Marca seria → back.out(1.4) en lugar de elastic.out(1,0.3), como pide la receta.
     Ratón: al entrar/salir. Táctil: al tocar se estira y queda así hasta tocar otra tarjeta. */
  var rules = [];
  var treats = d.querySelectorAll('.treat');
  for (var t = 0; t < treats.length; t++) bindTreat(treats[t]);

  function stretch(rule, on) {
    gsap.to(rule, on
      ? { scaleX: 2.4, duration: 1, ease: 'back.out(1.4)', overwrite: true }
      : { scaleX: 1, duration: 0.3, ease: 'power3.out', overwrite: true });
  }

  function bindTreat(card) {
    var rule = card.querySelector('.treat__rule');
    if (!rule) return;
    rules.push(rule);
    card.addEventListener('pointerenter', function () {
      for (var r = 0; r < rules.length; r++) if (rules[r] !== rule) stretch(rules[r], false);
      stretch(rule, true);
    });
    card.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch') stretch(rule, false);
    });
  }

  // La serif cambia la altura de los titulares: recalcular al cargar las fuentes y las imágenes.
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
