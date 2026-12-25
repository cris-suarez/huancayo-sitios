/* Hotel de Turistas Huancayo · v4
   Movimiento según layered-depth-parallax (IX2 de la fuente, rehecho con GSAP 3.12.5):
   1. Índice de capítulos activo por progreso de página, suavizado 70 (30 % por cuadro).
   2. Anclas con deslizamiento easeInOutCubic y duración 472.143·ln(|d|+125) − 2000 ms.
   Añadidos propios: parallax suave del hero y cambio de foto con las listas.
   Enriquecimiento (2.ª pasada): slider en bucle con bordes curvos en Espacios (tricks-menu-slider).
   El relevo sticky de Cómo reservar, los subrayados y los botones circulares son solo CSS.
   Sin JS todo se ve (no hay estados iniciales ocultos en el CSS). */
(function () {
  'use strict';

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var deskMQ = window.matchMedia('(min-width: 861px)');
  var reduced = function () { return reduceMQ.matches; };
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var hasScrollTo = hasGsap && !!window.ScrollToPlugin;

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (hasScrollTo) gsap.registerPlugin(ScrollToPlugin);
  }

  /* Año del pie */
  var y = document.getElementById('y');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- Menú móvil (≤ 991 px, 400 ms ease como el navbar de la fuente) ---------- */
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.classList.toggle('is-open', open);
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 992px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Anclas: deslizamiento con la fórmula de la fuente ---------- */
  function anchorTop(target) {
    if (target.id === 'inicio') return 0;
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    return Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - margin);
  }
  function focusTarget(target) {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute('href');
    if (!hash || hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    var top = anchorTop(target);
    var finish = function () {
      focusTarget(target);
      if (history.replaceState) history.replaceState(null, '', hash);
    };
    if (reduced()) { window.scrollTo(0, top); finish(); return; }
    if (hasScrollTo) {
      var dist = Math.abs(top - window.pageYOffset);
      var dur = Math.max(0.25, (472.143 * Math.log(dist + 125) - 2000) / 1000);
      gsap.to(window, { duration: dur, ease: 'power2.inOut', scrollTo: { y: top, autoKill: true }, onComplete: finish, overwrite: true });
    } else {
      window.scrollTo({ top: top, behavior: 'smooth' });
      setTimeout(finish, 600);
    }
  });

  /* ---------- Listas que cambian la foto (habitaciones y espacios) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-swap]'), function (list) {
    var key = list.getAttribute('data-swap');
    var frame = document.querySelector('[data-swap-frame="' + key + '"]');
    if (!frame) return;
    var imgs = frame.querySelectorAll('img');
    var rows = list.querySelectorAll('.row');
    var current = 0;

    function mark(i) {
      current = i;
      Array.prototype.forEach.call(rows, function (r, j) {
        r.classList.toggle('is-on', j === i);
        r.setAttribute('aria-pressed', j === i ? 'true' : 'false');
      });
      Array.prototype.forEach.call(imgs, function (im, j) { im.classList.toggle('is-on', j === i); });
    }
    function step() { return imgs.length > 1 ? imgs[1].offsetLeft - imgs[0].offsetLeft : 1; }
    function show(i, scrollStrip) {
      if (i < 0 || i >= imgs.length) return;
      mark(i);
      if (scrollStrip && !deskMQ.matches) {
        frame.scrollTo({ left: i * step(), behavior: reduced() ? 'auto' : 'smooth' });
      }
    }
    function syncTab() { frame.tabIndex = deskMQ.matches ? -1 : 0; }
    syncTab();
    deskMQ.addEventListener('change', function () { syncTab(); mark(current); });

    Array.prototype.forEach.call(rows, function (row) {
      var i = parseInt(row.getAttribute('data-index'), 10) || 0;
      row.addEventListener('click', function () { show(i, true); });
      row.addEventListener('mouseenter', function () { if (deskMQ.matches) show(i, false); });
      row.addEventListener('focus', function () { if (deskMQ.matches) show(i, false); });
    });

    /* En móvil la tira se desliza con el dedo: la lista acompaña */
    var ticking = false;
    frame.addEventListener('scroll', function () {
      if (deskMQ.matches || ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var i = Math.round(frame.scrollLeft / step());
        if (i !== current && i >= 0 && i < imgs.length) mark(i);
      });
    }, { passive: true });
  });

  /* ---------- Enriquecimiento · Slider en bucle con bordes curvos (tricks-menu-slider) ----------
     Receta del injerto con la gramática de la base: power2.inOut (la de sus anclas) y 0,55 s
     (su fundido de fotos). Swipe de 40 px, flechas del teclado y pie sincronizado.
     Sin GSAP no se activa: queda la tira deslizable con todas las fotos. */
  var lens = document.querySelector('[data-lens]');
  if (lens && hasGsap) initLens(lens);

  function initLens(root) {
    var tr = root.querySelector('.lens__track');
    var cap = root.querySelector('.lens__cap');
    if (!tr || tr.children.length < 5) return;
    var slides = tr.children;
    var total = slides.length;
    var mobMQ = window.matchMedia('(max-width: 860px)');
    var busy = false, x0 = null, y0 = null;

    function W() { return slides[0].offsetWidth; }
    function centre() { return mobMQ.matches ? 1 : 2; }   /* posición visible del centro: 1 de 1 o 2.ª de 3 */
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function place() { gsap.set(tr, { x: -W() }); }
    function caption() {
      var f = slides[centre()];
      var fc = f && f.querySelector('figcaption');
      if (!cap || !fc) return;
      cap.innerHTML = '<span class="lens__count">' + pad(parseInt(f.getAttribute('data-n'), 10) || 1) + ' / ' + pad(total) + '</span>' + fc.innerHTML;
    }
    function go(d) {
      if (busy) return;
      busy = true;
      var w = W();
      if (d < 0) { tr.insertBefore(tr.lastElementChild, tr.firstElementChild); gsap.set(tr, { x: -2 * w }); }
      gsap.to(tr, {
        x: d > 0 ? -2 * w : -w,
        duration: reduced() ? 0 : 0.55,
        ease: 'power2.inOut',
        overwrite: true,
        onComplete: function () {
          if (d > 0) { tr.appendChild(tr.firstElementChild); gsap.set(tr, { x: -w }); }
          busy = false;
          caption();
        }
      });
    }

    root.classList.add('is-live');
    /* la primera foto (fachada) empieza en el centro */
    for (var i = 0; i < centre(); i++) tr.insertBefore(tr.lastElementChild, tr.firstElementChild);
    place();
    caption();

    Array.prototype.forEach.call(root.querySelectorAll('[data-dir]'), function (b) {
      b.addEventListener('click', function () { go(parseInt(b.getAttribute('data-dir'), 10) || 1); });
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    tr.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    window.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    window.addEventListener('pointercancel', function () { x0 = null; });
    window.addEventListener('resize', function () { if (!busy) place(); caption(); });

    /* Las fotos fuera del recorte no se cargarían hasta entrar: se piden al acercarse */
    ScrollTrigger.create({
      trigger: root, start: 'top bottom+=600', once: true,
      onEnter: function () {
        Array.prototype.forEach.call(root.querySelectorAll('img[loading="lazy"]'), function (im) { im.loading = 'eager'; });
      }
    });
  }

  /* ---------- Índice de capítulos (IX2 PAGE_SCROLL, suavizado 70) ---------- */
  var toc = document.querySelector('.toc');
  var items = toc ? toc.querySelectorAll('.toc__item') : [];
  var sections = ['inicio', 'habitaciones', 'espacios', 'servicios', 'reservar']
    .map(function (id) { return document.getElementById(id); });
  var MARK_RGB = '255, 255, 255';   /* marcador blanco, como en la fuente */
  var MARK_ON = 0.6;                /* la fuente usa 0.2; se sube para que el estado se perciba (contraste) */
  var LERP = 0.3;                   /* smoothing 70 de IX2 = 30 % del camino por cuadro */
  var starts = [0, 0.25, 0.47, 0.75, 0.9];
  var alphas = [], targets = [], active = -1, running = false;
  for (var k = 0; k < items.length; k++) { alphas[k] = 0; targets[k] = 0; }

  function computeStarts() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var vh = window.innerHeight;
    starts = sections.map(function (s, i) {
      if (i === 0 || !s) return 0;
      var top = s.getBoundingClientRect().top + window.pageYOffset;
      return Math.min(1, Math.max(0, (top - vh * 0.45) / max));
    });
  }
  function paint() {
    var moving = false;
    for (var i = 0; i < items.length; i++) {
      var d = targets[i] - alphas[i];
      if (reduced() || Math.abs(d) < 0.004) { alphas[i] = targets[i]; }
      else { alphas[i] += d * LERP; moving = true; }
      items[i].style.borderRightColor = 'rgba(' + MARK_RGB + ', ' + alphas[i].toFixed(3) + ')';
    }
    if (moving) requestAnimationFrame(paint); else running = false;
  }
  function setProgress(p) {
    var idx = 0;
    for (var i = 0; i < starts.length; i++) { if (p >= starts[i]) idx = i; }
    if (idx === active) return;
    active = idx;
    for (var j = 0; j < items.length; j++) {
      targets[j] = j === idx ? MARK_ON : 0;
      if (j === idx) items[j].setAttribute('aria-current', 'true'); else items[j].removeAttribute('aria-current');
    }
    if (!running) { running = true; requestAnimationFrame(paint); }
  }
  function pageProgress() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.pageYOffset / max));
  }

  if (items.length) {
    computeStarts();
    if (hasGsap) {
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: function (self) { setProgress(self.progress); },
        onRefresh: function (self) { computeStarts(); active = -1; setProgress(self.progress); }
      });
    } else {
      var t = false;
      window.addEventListener('scroll', function () {
        if (t) return; t = true;
        requestAnimationFrame(function () { t = false; setProgress(pageProgress()); });
      }, { passive: true });
      window.addEventListener('resize', function () { computeStarts(); active = -1; setProgress(pageProgress()); });
    }
    setProgress(pageProgress());
  }

  /* ---------- Añadido: parallax suave del hero ---------- */
  if (hasGsap && !reduced()) {
    var hero = document.querySelector('.hero');
    gsap.to('.hero__media', {
      y: function () { return hero.offsetHeight * 0.3; },
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  }

  /* Los títulos de 65 px mueven el layout al cargar la fuente: recalcular */
  function refresh() {
    if (hasGsap) ScrollTrigger.refresh();
    else { computeStarts(); active = -1; setProgress(pageProgress()); }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
})();
