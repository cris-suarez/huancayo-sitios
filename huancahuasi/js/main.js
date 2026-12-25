/* Huancahuasi v4 · movimiento de kinetic-letter-pop pasado a GSAP 3.12.5 + ScrollTrigger + CustomEase */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'power3.out';

  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- menú móvil ---------- */
  var burger = document.querySelector('.nav__burger');
  var menu = document.getElementById('menu');
  var menuFx = null; /* cortina con borde líquido; se define abajo si GSAP carga */
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.querySelector('span').textContent = open ? 'Cerrar' : 'Menú';
    document.body.classList.toggle('menu-open', open);
    if (menuFx) {
      try { menuFx(open); return; } catch (err) { /* sigue sin animación */ }
    }
    menu.hidden = !open;
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    /* «abierto» = aria-expanded (la cortina tarda 1 s en cerrarse y mientras tanto sigue visible) */
    function isOpen() { return burger.getAttribute('aria-expanded') === 'true'; }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 991 && isOpen()) setMenu(false); });
  }

  /* ---------- sliders (desplazamiento nativo + flechas elipse) ---------- */
  function stepOf(vp) {
    var item = vp.querySelector('li');
    if (!item) return vp.clientWidth;
    var gap = parseFloat(getComputedStyle(item.parentElement).columnGap) || 0;
    return item.getBoundingClientRect().width + gap;
  }
  function syncArrows(vp) {
    var max = vp.scrollWidth - vp.clientWidth - 2;
    document.querySelectorAll('[aria-controls="' + vp.id + '"]').forEach(function (b) {
      var off = b.dataset.slider === 'prev' ? vp.scrollLeft <= 2 : vp.scrollLeft >= max;
      b.setAttribute('aria-disabled', off ? 'true' : 'false');
    });
  }
  /* lleva el slider a la diapositiva n·paso (flechas y fin del arrastre) */
  function glide(vp, dir) {
    var step = stepOf(vp);
    var max = vp.scrollWidth - vp.clientWidth;
    var target = Math.max(0, Math.min(max, Math.round(vp.scrollLeft / step + dir) * step));
    if (window.gsap && !reduce.matches) {
      vp.style.scrollSnapType = 'none';
      window.gsap.to(vp, {
        scrollLeft: target, duration: 0.8, ease: EASE, overwrite: true,
        onComplete: function () { vp.style.scrollSnapType = ''; syncArrows(vp); }
      });
    } else {
      vp.style.scrollSnapType = '';
      vp.scrollTo({ left: target, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }
  /* arrastre con ratón (escritorio): da sentido al estado «Arrastra» del cursor */
  function dragScroll(vp) {
    var down = false, moved = false, x0 = 0, s0 = 0;
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; x0 = e.clientX; s0 = vp.scrollLeft;
      if (window.gsap) window.gsap.killTweensOf(vp);
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) {
        moved = true; vp.style.scrollSnapType = 'none'; vp.classList.add('is-drag');
        if (window.getSelection) window.getSelection().removeAllRanges();
      }
      if (moved) vp.scrollLeft = s0 - dx;
    });
    function end() {
      if (!down) return;
      down = false;
      if (moved) {
        vp.classList.remove('is-drag'); glide(vp, 0);
        setTimeout(function () { moved = false; }, 0); /* después del clic que sigue al soltar */
      }
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    /* un arrastre no debe abrir el enlace de un círculo */
    vp.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  document.querySelectorAll('.sl__viewport, .loc__viewport').forEach(function (vp) {
    var t;
    vp.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { syncArrows(vp); }, 60); }, { passive: true });
    window.addEventListener('resize', function () { syncArrows(vp); });
    syncArrows(vp);
    dragScroll(vp);
  });
  document.querySelectorAll('[data-slider]').forEach(function (btn) {
    var vp = document.getElementById(btn.getAttribute('aria-controls'));
    if (!vp) return;
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      glide(vp, btn.dataset.slider === 'next' ? 1 : -1);
    });
  });

  /* ---------- sin GSAP: todo visible y quieto ---------- */
  if (!window.gsap) { root.classList.remove('js-anim'); return; }
  var gsap = window.gsap;

  try {
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    if (window.CustomEase) {
      gsap.registerPlugin(window.CustomEase);
      /* ease medido en los datos IX2: cubic-bezier(0, .68, .3, 1) */
      EASE = window.CustomEase.create('kpop', 'M0,0 C0,0.68 0.3,1 1,1');
    }

    /* ---------- menú cortina con borde líquido (injerto pinned-slider-menu, tricks-menu-slider) ----------
       La cortina roja cae bajo la barra mientras su borde inferior gotea (convexo), se aplana y,
       al cerrar, se curva hacia dentro (cóncavo) y sube. Curvas re-cronometradas al ease kpop de la base;
       los enlaces entran como las letras de la base (yPercent 100 -> 0, 0.8 s, escalonado 0.1). */
    var mBg = menu && menu.querySelector('.menu__bg');
    var mWave = menu && menu.querySelector('.menu__wave path');
    var mIn = menu && menu.querySelector('.menu__in');
    if (mBg && mWave && mIn) {
      var D = function (s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; };
      var F = function (n) { return n / 30; }; /* cuadros del Lottie original a 30 fps */
      var edge = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
        .fromTo(mWave, { attr: { d: D(0, 0) } }, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
        .to(mWave, { attr: { d: D(20, 20) }, duration: F(8) })
        .to({}, { duration: F(5) })
        .to(mWave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
        .to(mWave, { attr: { d: D(0, 0) }, duration: F(8) })
        .to({}, { duration: F(2) });
      var mLinks = menu.querySelectorAll('.menu__mask');
      var mMeta = menu.querySelector('.menu__meta');
      var mParts = [mBg, mIn, mMeta].concat(Array.prototype.slice.call(mLinks));
      var mTl = null;
      menuFx = function (open) {
        if (mTl) mTl.kill();
        if (open) menu.hidden = false;
        /* mientras se cierra no debe tapar los clics a la página */
        menu.style.pointerEvents = open ? '' : 'none';
        if (reduce.matches) {
          /* movimiento reducido: cortina puesta, solo un fundido de 0.2 s */
          gsap.set(mParts, { clearProps: 'all' });
          edge.progress(0.5);
          mTl = gsap.fromTo(menu, { autoAlpha: open ? 0 : 1 }, {
            autoAlpha: open ? 1 : 0, duration: 0.2, ease: 'none',
            onComplete: function () { if (!open) menu.hidden = true; menu.style.pointerEvents = ''; gsap.set(menu, { clearProps: 'opacity,visibility' }); }
          });
          return;
        }
        gsap.set(menu, { clearProps: 'opacity,visibility' });
        mTl = gsap.timeline();
        if (open) {
          mTl.fromTo(mBg, { yPercent: -100 }, { yPercent: 0, duration: 0.7, ease: EASE }, 0)
            .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: EASE }, 0)
            .fromTo(mIn, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'none' }, 0.4)
            .fromTo(mLinks, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: EASE, stagger: 0.1 }, 0.3)
            .fromTo(mMeta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.7);
        } else {
          mTl.to(mIn, { autoAlpha: 0, duration: 0.2, ease: 'none' }, 0)
            .to(edge, { progress: 0.99, duration: 0.8, ease: EASE }, 0.2)
            .to(mBg, { yPercent: -100, duration: 0.7, ease: EASE }, 0.2)
            .call(function () { menu.hidden = true; menu.style.pointerEvents = ''; edge.progress(0); gsap.set(mParts, { clearProps: 'all' }); }, null, 1);
        }
      };
    }

    if (!window.ScrollTrigger) { root.classList.remove('js-anim'); return; }
    var ST = window.ScrollTrigger;

    /* desaplastado: opacidad lineal + scaleY 1.2 -> 1 desde arriba */
    function unsquash(tl, el, at, dur) {
      tl.fromTo(el, { scaleY: 1.2, transformOrigin: '50% 0%' }, { scaleY: 1, duration: dur || 0.8, ease: EASE }, at)
        .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'none' }, at);
      return tl;
    }

    var mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)' }, function (ctx) {
      if (!ctx.conditions.motion) {
        /* movimiento reducido: estado final, sin entrada, sin scrub, sin marquesinas */
        root.classList.remove('js-anim');
        return;
      }

      /* 1 · entrada del hero (es el loader) */
      var hero = document.querySelector('.hero');
      var nav = document.querySelector('.nav');
      var rowA = hero.querySelector('.kz__row--a');
      var rowB = hero.querySelector('.kz__row--b');
      var topL = gsap.utils.toArray(rowA.querySelectorAll('.kz__l'));
      var botL = gsap.utils.toArray(rowB.querySelectorAll('.kz__l'));
      var lines = hero.querySelectorAll('.kz__ln');
      /* oleadas alternas: arriba empieza por la izquierda, abajo por la derecha */
      var w1 = [], w2 = [];
      topL.forEach(function (el, i) { (i % 2 ? w2 : w1).push(el); });
      botL.slice().reverse().forEach(function (el, i) { (i % 2 ? w2 : w1).push(el); });
      var sub = document.querySelector('[data-hero="sub"]');
      var line = document.querySelector('[data-hero="line"]');
      var cta = document.querySelector('[data-hero="cta"]');
      var photo = document.querySelector('[data-hero="photo"]');

      gsap.set(topL, { yPercent: -100, autoAlpha: 0 });
      gsap.set(botL, { yPercent: 100, autoAlpha: 0 });
      gsap.set(lines, { scaleX: 0 });
      gsap.set([sub, line], { yPercent: 50, scaleY: 1.2, transformOrigin: '50% 0%', autoAlpha: 0 });
      gsap.set(photo, { yPercent: 50, autoAlpha: 0 });
      gsap.set(cta, { autoAlpha: 0 });
      var hold = window.scrollY < 10;
      if (hold) gsap.set(hero, { height: Math.max(window.innerHeight - nav.offsetHeight, hero.offsetHeight) });
      root.classList.remove('js-anim');

      var intro = gsap.timeline({ paused: true });
      intro.to(w1, { yPercent: 0, duration: 0.8, ease: EASE }, 0)
        .to(w1, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0)
        .to(w2, { yPercent: 0, duration: 0.8, ease: EASE }, 0.1)
        .to(w2, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.1)
        .to(lines, { scaleX: 1, duration: 0.8, ease: EASE }, 0.2);
      if (hold) {
        intro.to(hero, {
          height: 'auto', duration: 0.8, ease: EASE,
          onComplete: function () { gsap.set(hero, { clearProps: 'height' }); ST.refresh(); }
        }, 0.8);
      }
      intro.to(sub, { yPercent: 0, duration: 0.8, ease: EASE }, 0.8)
        .to(sub, { scaleY: 1, duration: 0.5, ease: EASE }, 0.8)
        .to(sub, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.8)
        .to(line, { yPercent: 0, duration: 0.8, ease: EASE }, 0.9)
        .to(line, { scaleY: 1, duration: 0.5, ease: EASE }, 0.9)
        .to(line, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.9)
        .to(photo, { yPercent: 0, duration: 0.8, ease: EASE }, 0.8)
        .to(photo, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.8)
        .to(cta, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 1.0);

      var started = false;
      function go() { if (!started) { started = true; intro.play(); } }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
      setTimeout(go, 1200);

      /* 2 · las filas del hero convergen 5vw mientras pasa el collage (20%-22%, scrub .5) */
      gsap.timeline({
        scrollTrigger: { trigger: '.collage', start: 'top bottom', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true }
      })
        .to(rowA, { y: function () { return window.innerWidth * 0.05; }, duration: 0.02, ease: 'none' }, 0.2)
        .to(rowB, { y: function () { return -window.innerWidth * 0.05; }, duration: 0.02, ease: 'none' }, 0.2)
        .set({}, {}, 1);

      /* 3 · cabecera en zigzag HUASI ("top 60%", una vez) */
      var sec = document.querySelector('.kz--sec');
      if (sec) {
        var sa = gsap.utils.toArray(sec.querySelectorAll('.kz__row--a .kz__l'));
        var sb = gsap.utils.toArray(sec.querySelectorAll('.kz__row--b .kz__l'));
        var fifth = sa[sa.length - 1];
        var first4 = sa.slice(0, -1).concat(sb);
        gsap.set(sa, { yPercent: -100, autoAlpha: 0 });
        gsap.set(sb, { yPercent: 100, autoAlpha: 0 });
        gsap.set(sec.querySelectorAll('.kz__ln'), { scaleX: 0 });
        gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 60%', once: true } })
          .to(sec.querySelectorAll('.kz__ln'), { scaleX: 1, duration: 0.5, ease: EASE }, 0.2)
          .to(first4, { yPercent: 0, duration: 0.8, ease: EASE }, 0.4)
          .to(fifth, { yPercent: 0, duration: 0.8, ease: EASE }, 0.5)
          .to(first4, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.5)
          .to(fifth, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.6);
      }

      /* 4 · texto que se desaplasta ("top 60%") */
      gsap.utils.toArray('[data-reveal]').forEach(function (el) {
        unsquash(gsap.timeline({ scrollTrigger: { trigger: el, start: el.dataset.start || 'top 60%', once: true } }), el, 0);
      });

      /* 5 · línea del titular del slider + entrada del slider */
      var slRule = document.querySelector('.sl__rule');
      if (slRule) {
        gsap.fromTo(slRule, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: EASE, scrollTrigger: { trigger: '.sl__title', start: 'top 60%', once: true } });
      }
      var slVp = document.querySelector('.sl__viewport');
      if (slVp) {
        var slides = slVp.querySelectorAll('.sl__slide');
        var arrows = document.querySelectorAll('.sl__arrows .arrow');
        var slTl = gsap.timeline({ scrollTrigger: { trigger: slVp, start: 'top 60%', once: true } });
        slTl.fromTo(slides, { xPercent: 20 }, { xPercent: 0, duration: 0.8, ease: EASE }, 0);
        arrows.forEach(function (a, i) {
          slTl.fromTo(a, { autoAlpha: 0, scale: 0.8, rotation: i ? 180 : -180 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.8, ease: EASE }, 0);
        });
      }

      /* 6 · líneas que flanquean la frase ("top 70%", desde el texto hacia afuera) */
      var stmt = document.querySelector('.stmt');
      if (stmt) {
        gsap.fromTo(stmt.querySelectorAll('.stmt__rule'), { scaleX: 0 }, {
          scaleX: 1, duration: 0.8, delay: 0.3, ease: EASE, scrollTrigger: { trigger: stmt, start: 'top 70%', once: true }
        });
      }

      /* 7 · foto que se endereza: 45deg -> 15deg en el primer tercio del recorrido (scrub .8) */
      var tiltPh = document.querySelector('.tilt__ph');
      if (tiltPh) {
        gsap.timeline({ scrollTrigger: { trigger: '.tilt', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
          .fromTo(tiltPh, { rotation: 45 }, { rotation: 15, duration: 1, ease: 'none' })
          .to({}, { duration: 2 });
      }

      /* 8 · banda de letras: pista x 0 -> -100% en 10 s lineal, arranca al entrar */
      var bandTrack = document.querySelector('.band__track');
      if (bandTrack) {
        var bandLoop = gsap.to(bandTrack, { xPercent: -100, duration: 10, ease: 'none', repeat: -1, paused: true });
        ST.create({ trigger: '.band', start: 'top 60%', once: true, onEnter: function () { bandLoop.play(); } });
      }

      /* 9 · píldora: ancho 15% -> 100% (1 s) y luego marquesina lenta */
      var pill = document.querySelector('.pill');
      if (pill) {
        var pillLoop = gsap.to('.pill__track', { xPercent: -50, duration: 14, ease: 'none', repeat: -1, paused: true });
        gsap.set(pill, { width: '15%', autoAlpha: 0 });
        gsap.timeline({ scrollTrigger: { trigger: '.pill-sec', start: 'top 80%', once: true }, onComplete: function () { pillLoop.play(); } })
          .to(pill, { width: '100%', duration: 1, ease: EASE }, 0)
          .to(pill, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0);
      }

      /* 10 · titular de locales: título yPercent -30, párrafo 100 + desaplastado (1 s, retardo .1) */
      var locHead = document.querySelector('.loc__head');
      if (locHead) {
        gsap.timeline({ scrollTrigger: { trigger: locHead, start: 'top 60%', once: true } })
          .fromTo('.loc__title', { yPercent: -30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, delay: 0.1, ease: EASE }, 0)
          .fromTo('.loc__text', { yPercent: 100, scaleY: 1.2, transformOrigin: '50% 0%', autoAlpha: 0 }, { yPercent: 0, scaleY: 1, autoAlpha: 1, duration: 1, delay: 0.1, ease: EASE }, 0);
      }

      /* 11 · círculos en ola: escala .5, giro ±180, yPercent ±50 -> reposo (escalonado .1) */
      var hovers = [];
      var circles = gsap.utils.toArray('.circle');
      if (circles.length) {
        var circlesReady = false;
        var cTl = gsap.timeline({
          scrollTrigger: { trigger: '.loc__track', start: 'top 60%', once: true },
          onComplete: function () { circlesReady = true; }
        });
        circles.forEach(function (c, i) {
          var odd = i % 2 === 0;
          cTl.fromTo(c, { autoAlpha: 0, scale: 0.5, rotation: odd ? -180 : 180, yPercent: odd ? -50 : 50 },
            { autoAlpha: 1, scale: 1, rotation: 0, yPercent: 0, duration: 0.8, ease: EASE }, i * 0.1);

          /* 11b · injerto playful-micro-motion (daily-direction): el círculo se aplasta y vuelve con rebote
             elastic.out(1, .3) en 1 s al pasar el ratón, al tocarlo o al recibir el foco. El origen va en el
             borde que toca el riel (arriba en impares, abajo en pares) para que el rebote no se recorte. */
          function wobble(e) {
            if (!circlesReady) return;
            if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
            if (e.type === 'pointerdown' && e.pointerType === 'mouse') return;
            if (e.type === 'focusin' && e.relatedTarget && c.contains(e.relatedTarget)) return;
            gsap.fromTo(c, { scaleX: 1.06, scaleY: 0.94, transformOrigin: odd ? '50% 0%' : '50% 100%' },
              { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1,0.3)', overwrite: 'auto' });
          }
          c.addEventListener('pointerenter', wobble);
          c.addEventListener('pointerdown', wobble);
          c.addEventListener('focusin', wobble);
          hovers.push(function () {
            c.removeEventListener('pointerenter', wobble);
            c.removeEventListener('pointerdown', wobble);
            c.removeEventListener('focusin', wobble);
          });
        });
      }

      /* 12 · botón elipse: al pasar el cursor la etiqueta corre en marquesina */
      document.querySelectorAll('.oval').forEach(function (o) {
        var track = o.querySelector('.marq');
        var tw = null;
        function on() { if (!tw) tw = gsap.to(track, { xPercent: -100, duration: 1.25, ease: 'none', repeat: -1 }); }
        function off() { if (tw) { tw.kill(); tw = null; } gsap.set(track, { xPercent: 0 }); }
        o.addEventListener('mouseenter', on); o.addEventListener('mouseleave', off);
        o.addEventListener('focus', on); o.addEventListener('blur', off);
        hovers.push(function () {
          o.removeEventListener('mouseenter', on); o.removeEventListener('mouseleave', off);
          o.removeEventListener('focus', on); o.removeEventListener('blur', off); off();
        });
      });

      return function () { hovers.forEach(function (f) { f(); }); };
    });

    /* 13 · cursor doble con retardo (injerto pinned-slider-menu, tricks-menu-slider): punto 0.18 y anillo 0.10
       por cuadro. Solo escritorio con ratón y sin movimiento reducido; si no, queda el cursor nativo. */
    var cur = document.querySelector('.cur');
    if (cur) {
      mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) and (min-width: 992px)', function () {
        var txt = cur.querySelector('.cur__txt');
        var m = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        var first = true;
        var P = [[cur.querySelector('.cur__dot'), 0.18, { x: 0, y: 0 }], [cur.querySelector('.cur__ring'), 0.10, { x: 0, y: 0 }]];
        P.forEach(function (p) { p.push(gsap.quickSetter(p[0], 'x', 'px'), gsap.quickSetter(p[0], 'y', 'px')); });
        function move(e) {
          m.x = e.clientX; m.y = e.clientY;
          if (first) { /* sin vuelo desde el centro en el primer movimiento */
            first = false;
            P.forEach(function (p) { p[2].x = m.x - window.innerWidth / 2; p[2].y = m.y - window.innerHeight / 2; });
          }
        }
        function tick() {
          var r = gsap.ticker.deltaRatio();
          P.forEach(function (p) {
            var a = 1 - Math.pow(1 - p[1], r);
            p[2].x += (m.x - window.innerWidth / 2 - p[2].x) * a;
            p[2].y += (m.y - window.innerHeight / 2 - p[2].y) * a;
            p[3](p[2].x); p[4](p[2].y);
          });
        }
        function over(e) {
          var el = e.target && e.target.closest ? e.target : null;
          var t = el ? el.closest('[data-cursor], a, button') : null;
          var big = !!t && t.hasAttribute('data-cursor');
          cur.classList.toggle('is-big', big);
          cur.classList.toggle('is-ring', !!t && !big);
          cur.classList.toggle('is-on-foot', !!el && !!el.closest('.foot'));
          if (big) txt.textContent = t.getAttribute('data-cursor');
        }
        root.classList.add('has-cur');
        window.addEventListener('pointermove', move, { passive: true });
        document.addEventListener('pointerover', over);
        gsap.ticker.add(tick);
        return function () {
          gsap.ticker.remove(tick);
          window.removeEventListener('pointermove', move);
          document.removeEventListener('pointerover', over);
          root.classList.remove('has-cur');
          cur.classList.remove('is-big', 'is-ring', 'is-on-foot');
          gsap.set(P.map(function (p) { return p[0]; }), { clearProps: 'transform' });
        };
      });
    }

    window.addEventListener('load', function () { ST.refresh(); });
  } catch (err) {
    /* ante cualquier fallo, nada queda oculto */
    root.classList.remove('js-anim');
    gsap.globalTimeline.clear();
    gsap.set('.kz__l, .kz__ln, [data-hero], [data-reveal], .pill, .circle, .arrow, .sl__slide, .tilt__ph, .loc__title, .loc__text, .menu, .menu__bg, .menu__in, .menu__mask, .menu__meta', { clearProps: 'all' });
    var wv = document.querySelector('.menu__wave path');
    if (wv) wv.setAttribute('d', 'M0,0 H100 V20 Q50,20 0,20 Z');
    menuFx = null;
    root.classList.remove('has-cur');
  }
})();
