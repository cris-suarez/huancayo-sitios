/* PerioDent v4 · interacción y movimiento (GSAP 3.12.5 + ScrollTrigger + CustomEase).
   Sin JS o con prefers-reduced-motion todo se ve en su estado final. */
(function () {
  'use strict';
  var d = document;
  var root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = function (sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); };

  /* ---- Menú móvil ---- */
  var nav = d.querySelector('.nav');
  var burger = d.querySelector('.burger');
  if (nav && burger) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };
    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    q('.nav-links a', nav).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); burger.focus(); }
    });
  }

  /* ---- Sliders: scroll nativo + flechas elipse ---- */
  q('[data-slider]').forEach(function (box) {
    var track = box.querySelector('[data-track]');
    if (!track) return;
    q('[data-dir]', box).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var first = track.children[0];
        var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        var step = first ? first.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
        track.scrollBy({ left: step * Number(btn.getAttribute('data-dir')), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---- Rama sin movimiento: estado final, sin marquesinas ni scrub ---- */
  if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.remove('pre'); return; }

  gsap.registerPlugin(ScrollTrigger);
  var E = 'power3.out';
  if (window.CustomEase) {
    gsap.registerPlugin(CustomEase);
    CustomEase.create('kpop', 'M0,0 C0,0.68 0.3,1 1,1');
    E = 'kpop';
  }
  root.classList.add('motion');

  var fade = function (tl, el, dur, at) { tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur, ease: 'none' }, at); };
  var once = function (trigger, start) { return { trigger: trigger, start: start || 'top 60%', once: true }; };

  /* 1-2. Entrada del hero + collage (una sola línea de tiempo) */
  var hero = d.querySelector('.hero');
  var tl = gsap.timeline();
  if (hero) {
    var navH = nav ? nav.offsetHeight : 0;
    gsap.set(hero, { height: Math.max(window.innerHeight - navH, hero.offsetHeight) });
    var pop = function (els, dir, at) {
      tl.fromTo(els, { yPercent: dir * 100 }, { yPercent: 0, duration: 0.8, ease: E }, at);
      fade(tl, els, 0.5, at);
    };
    pop(q('.t1, .t3', hero), -1, 0);   // oleada 1: letras exteriores de arriba
    pop(q('.b2', hero), 1, 0);         //           + la derecha de abajo
    pop(q('.t2', hero), -1, 0.1);      // oleada 2
    pop(q('.b1', hero), 1, 0.1);
    tl.fromTo(q('.zz-c', hero), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: E }, 0.2);
    tl.to(hero, {
      height: 'auto', duration: 0.8, ease: E,
      onComplete: function () { gsap.set(hero, { clearProps: 'height' }); ScrollTrigger.refresh(); }
    }, 0.8);
  }
  var h1 = d.querySelector('.sub-display');
  var lead = d.querySelector('.c-lead');
  [[h1, 0.8], [lead, 0.9]].forEach(function (p) {
    if (!p[0]) return;
    gsap.set(p[0], { transformOrigin: '50% 0%' });
    tl.fromTo(p[0], { yPercent: 50 }, { yPercent: 0, duration: 0.8, ease: E }, p[1])
      .fromTo(p[0], { scaleY: 1.2 }, { scaleY: 1, duration: 0.5, ease: E }, p[1]);
  });
  var small = d.querySelector('.c-small');
  if (small) {
    tl.fromTo(small, { yPercent: 50 }, { yPercent: 0, duration: 0.8, ease: E }, 0.8);
    fade(tl, small, 0.8, 0.8);
  }
  fade(tl, q('.c-cta, .c-info'), 0.5, 1.0);
  root.classList.remove('pre');

  /* 3. Las filas del hero convergen mientras pasa el collage */
  var collage = d.querySelector('.collage');
  if (hero && collage) {
    gsap.timeline({ scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true } })
      .to(q('.zz-top', hero), { y: function () { return window.innerWidth * 0.05; }, duration: 0.02, ease: 'none' }, 0.2)
      .to(q('.zz-bot', hero), { y: function () { return window.innerWidth * -0.05; }, duration: 0.02, ease: 'none' }, 0.2)
      .to({}, { duration: 0.78 }, 0.22);
  }

  /* 4. Título del slider (desaplastado) + su línea discontinua */
  var sh = d.querySelector('[data-head]');
  if (sh) {
    var th = gsap.timeline({ scrollTrigger: once(sh) });
    th.fromTo(sh, { scaleY: 1.2, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 0.8, ease: E }, 0);
    fade(th, sh, 0.8, 0);
    var sr = d.querySelector('[data-head-rule]');
    if (sr) th.fromTo(sr, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: E }, 0);
  }

  /* 5. Texto que se "desaplasta" (párrafos, frase, horario) */
  q('[data-unsquash]').forEach(function (el) {
    var t = gsap.timeline({ scrollTrigger: once(el, el.hasAttribute('data-late') ? 'top 55%' : 'top 60%') });
    t.fromTo(el, { scaleY: 1.2, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 0.8, ease: E }, 0);
    fade(t, el, 0.8, 0);
  });

  /* 6. Líneas que flanquean frase y horario: se dibujan desde el texto */
  q('[data-flank]').forEach(function (el) {
    gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, duration: 0.8, delay: 0.3, ease: E, scrollTrigger: once(el, 'top 70%') });
  });

  /* 7. Entrada del slider: slides y flechas */
  var servBody = d.querySelector('.serv-body');
  if (servBody) {
    var ts = gsap.timeline({ scrollTrigger: once(servBody) });
    var slides = q('.slide', servBody);
    ts.fromTo(slides, { xPercent: 20 }, { xPercent: 0, duration: 0.8, ease: E }, 0);
    fade(ts, slides, 0.5, 0);
    q('.arrow', servBody).forEach(function (a, i) {
      ts.fromTo(a, { scale: 0.8, rotation: i ? 180 : -180 }, { scale: 1, rotation: 0, duration: 0.8, ease: E }, 0);
      fade(ts, a, 0.8, 0);
    });
    /* Injerto pinned-slider-menu: la "pantalla" se curva al entrar (arcos de plano a cóncavo, mismo ritmo que los conectores) */
    var arcs = q('.lens-arc', servBody);
    if (arcs.length) ts.fromTo(arcs, { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: E }, 0.2);
  }

  /* 8. Cabecera zigzag de sección */
  var zs = d.querySelector('.zz-sec');
  if (zs) {
    var tz = gsap.timeline({ scrollTrigger: once(zs) });
    tz.fromTo(q('.zz-c', zs), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: E }, 0.2);
    ['.t1', '.b1', '.t2', '.b2', '.t3'].forEach(function (sel, i) {
      var el = zs.querySelector(sel);
      var last = i === 4;
      tz.fromTo(el, { yPercent: sel.charAt(1) === 't' ? -100 : 100 }, { yPercent: 0, duration: 0.8, ease: E }, last ? 0.5 : 0.4);
      fade(tz, el, 0.5, last ? 0.6 : 0.5);
    });
  }

  /* 9. Foto inclinada que se endereza (45° → 15° sobre envoltorio a -15°) */
  var tiltPh = d.querySelector('.tilt-ph');
  if (tiltPh) {
    gsap.set(tiltPh, { rotation: 45 });
    gsap.timeline({ scrollTrigger: { trigger: '.tilt', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
      .to(tiltPh, { rotation: 15, duration: 1 / 3, ease: 'none' })
      .to({}, { duration: 2 / 3 });
  }

  /* 10. Banda de letras gigantes en bucle */
  var bandTrack = d.querySelector('.band-track');
  if (bandTrack) {
    var bandLoop = gsap.to(bandTrack, { xPercent: -50, duration: 10, ease: 'none', repeat: -1, paused: true });
    ScrollTrigger.create({ trigger: '.band', start: 'top 60%', once: true, onEnter: function () { bandLoop.play(); } });
  }

  /* 11. CTA píldora: crece de 15% a 100% y su texto corre en bucle */
  var pill = d.querySelector('.pill');
  if (pill) {
    var pillLoop = gsap.to(pill.querySelector('.pill-track'), { xPercent: -60, duration: 6, ease: 'none', repeat: -1, paused: true });
    var tp = gsap.timeline({ scrollTrigger: once('.pill-wrap', 'top 75%') });
    tp.fromTo(pill, { width: '15%' }, { width: '100%', duration: 1, ease: E }, 0);
    fade(tp, pill, 0.5, 0);
    tp.add(function () { pillLoop.play(); }, 0.4);
  }

  /* 11b. Cómo reservar (injerto Relume Timeline): el riel se llena hasta el centro de la vista
     (scrub 0,5 como las filas del hero) y cada paso se enciende al cruzar "top 60%" */
  var stTrack = d.querySelector('[data-steps]');
  if (stTrack) {
    var stFill = stTrack.querySelector('.st-fill');
    if (stFill) {
      gsap.fromTo(stFill, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: stTrack, start: 'top 50%', end: 'bottom 50%', scrub: 0.5 }
      });
    }
    q('.st-item', stTrack).forEach(function (it) {
      var on = function () { it.classList.add('is-on'); };
      ScrollTrigger.create({
        trigger: it, start: 'top 60%',
        onEnter: on, onLeave: on, onEnterBack: on,
        onLeaveBack: function () { it.classList.remove('is-on'); }
      });
    });
    stTrack.classList.add('st-live');
  }

  /* 12. Hover del botón elipse: la etiqueta corre como marquesina */
  q('.btn-oval').forEach(function (btn) {
    var track = btn.querySelector('.oval-track');
    var loop = null;
    btn.addEventListener('mouseenter', function () {
      if (loop) loop.kill();
      gsap.set(track, { xPercent: 0 });
      loop = gsap.to(track, { xPercent: -50, duration: 2.5, ease: 'none', repeat: -1 });
    });
    btn.addEventListener('mouseleave', function () {
      if (loop) loop.kill();
      gsap.set(track, { xPercent: 0 });
    });
  });

  /* 13. Titular de consejos */
  var tipsHead = d.querySelector('.tips-head');
  if (tipsHead) {
    var tt = gsap.timeline({ scrollTrigger: once(tipsHead) });
    var hs = tipsHead.querySelector('.h-sec');
    var ti = tipsHead.querySelector('.tips-intro');
    tt.fromTo(hs, { yPercent: -30 }, { yPercent: 0, duration: 1, ease: E }, 0.1);
    fade(tt, hs, 1, 0.1);
    tt.fromTo(ti, { yPercent: 100, scaleY: 1.2, transformOrigin: '50% 0%' }, { yPercent: 0, scaleY: 1, duration: 1, ease: E }, 0.1);
    fade(tt, ti, 1, 0.1);
  }

  /* 14. Ola de círculos */
  var wave = d.querySelector('.wave');
  if (wave) {
    var tw = gsap.timeline({ scrollTrigger: once(wave) });
    q('.circle', wave).forEach(function (c, i) {
      var up = i % 2 === 0;
      tw.fromTo(c, { scale: 0.5, rotation: up ? -180 : 180, yPercent: up ? -50 : 50 },
        { scale: 1, rotation: 0, yPercent: 0, duration: 0.8, ease: E }, Math.min(i, 3) * 0.1);
      fade(tw, c, 0.8, Math.min(i, 3) * 0.1);
    });
  }

  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
