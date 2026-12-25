/* Clínica Ortega v4 · micro-interacciones de clean-trust-split rehechas con GSAP 3.12.5
   + aparición sutil al scroll (añadido, no existe en la fuente).
   Segunda pasada: injertos text-roll (botones), slider en bucle con bordes curvos (áreas)
   y mazo sticky (servicios), re-cronometrados a la base.
   Sin GSAP o con prefers-reduced-motion: todo queda visible y los cambios son instantáneos. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;
  var fx = !!gsap && !reduce;
  if (fx) root.classList.add('fx');

  /* Equivalente exacto del "ease" de CSS / IX2: cubic-bezier(.25,.1,.25,1) */
  function cubicBezier(x1, y1, x2, y2) {
    function A(a, b) { return 1 - 3 * b + 3 * a; }
    function B(a, b) { return 3 * b - 6 * a; }
    function C(a) { return 3 * a; }
    function at(t, a, b) { return ((A(a, b) * t + B(a, b)) * t + C(a)) * t; }
    function slope(t, a, b) { return 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var s = slope(t, x1, x2);
        if (s === 0) break;
        t -= (at(t, x1, x2) - x) / s;
        t = Math.min(1, Math.max(0, t));
      }
      return at(t, y1, y2);
    };
  }
  var cssEase = cubicBezier(.25, .1, .25, 1);

  var year = document.getElementById('y');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 1. roll del texto: nav (>= 992 px) y, como INJERTO text-roll, las píldoras ----------
     Un solo ayudante y un solo tiempo (0.4s power2.out, el del nav de la base) para todo el sitio. */
  var bindRoll = function (el) {
    var a = el.querySelector('.roll__a');
    var b = el.querySelector('.roll__b');
    if (!a || !b) return function () {};
    gsap.set(b, { y: 0, yPercent: 100 });
    var over = function () {
      gsap.to(a, { yPercent: -150, duration: 0.4, ease: 'power2.out', overwrite: true });
      gsap.to(b, { yPercent: -100, duration: 0.4, ease: 'power2.out', overwrite: true });
    };
    var out = function () {
      gsap.to(a, { yPercent: 0, duration: 0.4, ease: 'power2.out', overwrite: true });
      gsap.to(b, { yPercent: 100, duration: 0.4, ease: 'power2.out', overwrite: true });
    };
    el.addEventListener('mouseenter', over);
    el.addEventListener('mouseleave', out);
    el.addEventListener('focus', over);
    el.addEventListener('blur', out);
    return function () {
      el.removeEventListener('mouseenter', over);
      el.removeEventListener('mouseleave', out);
      el.removeEventListener('focus', over);
      el.removeEventListener('blur', out);
      gsap.set([a, b], { clearProps: 'transform' });
    };
  };
  if (fx) {
    gsap.matchMedia().add('(min-width: 992px)', function () {
      var off = [];
      document.querySelectorAll('.nav__link').forEach(function (link) { off.push(bindRoll(link)); });
      return function () { off.forEach(function (f) { f(); }); };
    });
    /* píldoras: las dos copias se crean aquí (sin JS o en táctil queda el texto plano) */
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('.btn').forEach(function (btn) {
        var label = btn.textContent.trim();
        if (!label || btn.children.length) return;
        btn.textContent = '';
        var r = document.createElement('span');
        r.className = 'roll';
        var a = document.createElement('span');
        a.className = 'roll__a';
        a.textContent = label;
        var b = document.createElement('span');
        b.className = 'roll__b';
        b.setAttribute('aria-hidden', 'true');
        b.textContent = label;
        r.appendChild(a);
        r.appendChild(b);
        btn.appendChild(r);
        bindRoll(btn);
      });
    }
  }

  /* ---------- 2. flecha del botón del hero (gemela entra desde la izquierda) ---------- */
  var heroBtn = document.querySelector('.btn-hero');
  if (heroBtn && fx) {
    var circles = heroBtn.querySelectorAll('.btn-hero__circle');
    var arrowIn = function () { gsap.to(circles, { xPercent: 130, duration: 0.3, ease: 'power2.out', overwrite: true }); };
    var arrowOut = function () { gsap.to(circles, { xPercent: 0, duration: 0.3, ease: 'power2.out', overwrite: true }); };
    heroBtn.addEventListener('mouseenter', arrowIn);
    heroBtn.addEventListener('mouseleave', arrowOut);
    heroBtn.addEventListener('focus', arrowIn);
    heroBtn.addEventListener('blur', arrowOut);
  }

  /* ---------- 3. menú móvil + morph de la hamburguesa (power4.inOut) ---------- */
  var nav = document.querySelector('.nav');
  var burger = nav && nav.querySelector('.nav__burger');
  var menu = document.getElementById('menu');
  if (nav && burger && menu) {
    var lt = nav.querySelector('.nav__bar-line--t');
    var lm = nav.querySelector('.nav__bar-line--m');
    var lb = nav.querySelector('.nav__bar-line--b');
    var isOpen = false;
    var morph = function (open) {
      if (!fx) return;
      var e = 'power4.inOut';
      gsap.killTweensOf([lt, lm, lb]);
      if (open) {
        gsap.to(lm, { width: 0, duration: 0.2, ease: e });
        gsap.to(lt, { y: 8, duration: 0.4, ease: e });
        gsap.to(lt, { rotation: -45, duration: 0.6, ease: e });
        gsap.to(lb, { y: -8, duration: 0.4, ease: e });
        gsap.to(lb, { rotation: 45, duration: 0.6, ease: e });
      } else {
        gsap.to([lt, lb], { y: 0, duration: 0.6, ease: e });
        gsap.to([lt, lb], { rotation: 0, duration: 0.4, ease: e });
        gsap.to(lm, { width: 24, duration: 0.2, delay: 0.4, ease: e });
      }
    };
    var setMenu = function (open) {
      isOpen = open;
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      morph(open);
    };
    burger.addEventListener('click', function () { setMenu(!isOpen); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { if (isOpen) setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) { setMenu(false); burger.focus(); }
    });
    var desk = window.matchMedia('(min-width: 992px)');
    var onDesk = function (e) { if (e.matches && isOpen) setMenu(false); };
    if (desk.addEventListener) desk.addEventListener('change', onDesk);
    else if (desk.addListener) desk.addListener(onDesk);
  }

  /* ---------- 4. acordeón FAQ (filas independientes, 0.4s ease) ---------- */
  if (fx) {
    document.querySelectorAll('.faq__item').forEach(function (d) {
      var q = d.querySelector('.faq__q');
      var a = d.querySelector('.faq__a');
      var chev = d.querySelector('.faq__chev');
      var opened = d.open;
      q.addEventListener('click', function (e) {
        e.preventDefault();
        opened = !opened;
        if (opened) {
          if (!d.open) { d.open = true; gsap.set(a, { height: 0 }); }
          gsap.to(a, { height: 'auto', duration: 0.4, ease: cssEase, overwrite: true,
            onComplete: function () { gsap.set(a, { clearProps: 'height' }); } });
          gsap.to(chev, { rotation: 180, duration: 0.4, ease: cssEase, overwrite: true });
        } else {
          gsap.to(a, { height: 0, duration: 0.4, ease: cssEase, overwrite: true,
            onComplete: function () { if (!opened) { d.open = false; gsap.set(a, { clearProps: 'height' }); } } });
          gsap.to(chev, { rotation: 0, duration: 0.4, ease: cssEase, overwrite: true });
        }
      });
    });
  }

  /* ---------- 5. INJERTO pinned-slider-menu (tricks-menu-slider): slider en bucle con bordes curvos ----------
     Bucle por reordenación del DOM, como la receta: la pista queda corrida una foto (x = -W)
     y al avanzar la primera pasa al final. Re-cronometrado al carrusel de la base:
     0.5s con el "ease" de CSS. Sin GSAP o con movimiento reducido: cambio instantáneo. */
  var lens = document.querySelector('.lens');
  if (lens) {
    var track = lens.querySelector('.lens__track');
    var status = lens.querySelector('.lens__status');
    var busy = false;
    var W = function () { return track.firstElementChild.getBoundingClientRect().width; };
    var setX = function (x) {
      if (gsap) gsap.set(track, { x: x });
      else track.style.transform = 'translateX(' + x + 'px)';
    };
    var perView = function () { var w = W(); return w ? Math.max(1, Math.round(track.getBoundingClientRect().width / w)) : 1; };
    var announce = function () {
      var s = track.children[1 + Math.floor((perView() - 1) / 2)];
      if (s && status) status.textContent = s.querySelector('.car__name').textContent + ', ' + s.getAttribute('aria-label');
    };
    var go = function (d) {
      var w = W();
      if (busy || !w) return;
      busy = true;
      if (d < 0) { track.insertBefore(track.lastElementChild, track.firstElementChild); setX(-2 * w); }
      var target = d > 0 ? -2 * w : -w;
      var finish = function () {
        if (d > 0) track.appendChild(track.firstElementChild);
        setX(-W()); /* medida nueva por si cambió el ancho durante el paso */
        busy = false;
        announce();
      };
      if (fx) gsap.to(track, { x: target, duration: 0.5, ease: cssEase, overwrite: true, onComplete: finish });
      else { setX(target); finish(); }
    };
    /* la última foto asoma a la izquierda: la primera visible es "Emergencia" */
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    var place = function () { if (!busy) setX(-W()); };
    place();

    lens.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () { go(+b.getAttribute('data-dir')); });
    });
    lens.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });
    var sx = null, sy = 0;
    track.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    window.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    window.addEventListener('pointercancel', function () { sx = null; });
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    var lraf = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(lraf);
      lraf = requestAnimationFrame(place);
    });
    window.addEventListener('load', place);

    /* botón circular: relleno diagonal desde arriba a la derecha (solo con ratón) */
    if (fx && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var css = getComputedStyle(root);
      var cBrand = css.getPropertyValue('--brand').trim();
      var cOn = css.getPropertyValue('--on-brand').trim();
      var e2 = 'power2.out';
      lens.querySelectorAll('.cbtn').forEach(function (b) {
        var f = b.querySelector('.cbtn__fill');
        var fillIn = function () {
          gsap.killTweensOf([b, f]);
          gsap.to(f, { xPercent: -100, yPercent: 100, duration: 0.4, ease: e2 });
          gsap.to(b, { color: cOn, duration: 0.4, ease: e2 });
          gsap.to(b, { backgroundColor: cBrand, duration: 0.15, delay: 0.3, ease: e2 });
        };
        var fillOut = function () {
          gsap.killTweensOf([b, f]);
          gsap.to(b, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.15, ease: e2 });
          gsap.to(b, { color: cBrand, duration: 0.4, delay: 0.1, ease: e2 });
          gsap.to(f, { xPercent: 0, yPercent: 0, duration: 0.4, delay: 0.1, ease: e2 });
        };
        b.addEventListener('mouseenter', fillIn);
        b.addEventListener('mouseleave', fillOut);
      });
    }
  }

  /* ---------- 5b. INJERTO sticky-stack-reveal: misma altura para que el mazo quede parejo ----------
     (si una tarjeta de arriba fuera más baja, asomaría el borde inferior de la de abajo) */
  var deck = document.querySelectorAll('.stack .card');
  if (deck.length) {
    var equal = function () {
      var max = 0;
      deck.forEach(function (c) { c.style.minHeight = ''; });
      deck.forEach(function (c) { max = Math.max(max, c.offsetHeight); });
      deck.forEach(function (c) { c.style.minHeight = max + 'px'; });
    };
    equal();
    var sraf = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(sraf);
      sraf = requestAnimationFrame(equal);
    });
    window.addEventListener('load', equal);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(equal);
  }

  /* ---------- 6. AÑADIDO: aparición sutil al scroll ---------- */
  if (fx && window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
    var items = gsap.utils.toArray('.rv');
    var pending = items.filter(function (el) { return el.getBoundingClientRect().bottom > 0; });
    gsap.set(pending, { opacity: 0, y: 24 });
    window.ScrollTrigger.batch(pending, {
      start: 'top 88%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, {
          opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.08,
          overwrite: true, clearProps: 'transform,opacity'
        });
      }
    });
    window.addEventListener('load', function () { window.ScrollTrigger.refresh(); });
  }
})();
