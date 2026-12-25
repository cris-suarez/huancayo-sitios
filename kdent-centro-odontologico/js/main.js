/* Kdent v4 · movimiento rehecho con GSAP 3.12.5 + ScrollTrigger a partir de los datos IX2 de la fuente.
   Sin JS todo se ve: header alto con fondo, pantalla 1 visible, desplegables abiertos. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var WA = 'https://wa.me/51962338138';

  /* Año del pie */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* Imágenes por generar (gen-*.webp): si aún no existen, usa la imagen de respaldo */
  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    var swap = function () {
      if (img.dataset.swapped) return;
      img.dataset.swapped = '1';
      img.src = img.dataset.fallback;
    };
    img.addEventListener('error', swap);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('loading') !== 'lazy') swap();
  });

  /* Campo del hero → WhatsApp con mensaje armado */
  var form = document.querySelector('[data-wa-form]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = (form.querySelector('input').value || '').trim();
      var msg = 'Hola, quiero reservar una cita en Kdent.' + (v ? ' ' + v : '');
      window.open(WA + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  /* Injerto webflow-microinteractions · text-roll: duplica la etiqueta (la copia es aria-hidden).
     El movimiento es CSS (0.3 s, curva de la base); sin JS el botón queda normal. */
  document.querySelectorAll('[data-roll]').forEach(function (el) {
    var t = el.textContent.trim();
    if (!t) return;
    el.textContent = '';
    el.classList.add('roll');
    var a = document.createElement('span');
    a.className = 'roll__t';
    a.textContent = t;
    var b = a.cloneNode(true);
    b.setAttribute('aria-hidden', 'true');
    el.appendChild(a);
    el.appendChild(b);
  });

  /* Injerto playful-micro-motion · rebote elastic.out(1,0.3) con los tiempos medidos de la receta 03.
     Máximo un control con rebote por vista: el campo del hero arriba, los mosaicos abajo. */
  var bounce = !!window.gsap && !reduce.matches;
  if (bounce) {
    doc.classList.add('has-bounce');
    var E = 'power1.inOut';
    /* Mosaicos: el punto "+" de 24 px se estira en pastilla "Consultar" (1 s rebote; texto 0.5 s a 0.2 s) y vuelve (0.5 s + 0.3 s) */
    document.querySelectorAll('.tile').forEach(function (tile) {
      var dot = tile.querySelector('.tile__dot');
      var go = tile.querySelector('.tile__go');
      if (!dot || !go) return;
      var tl = null;
      var open = function () {
        if (tl) tl.kill();
        var w = go.offsetLeft + go.offsetWidth + 10;
        tl = gsap.timeline()
          .to(dot, { width: w, duration: 1, ease: 'elastic.out(1,0.3)' }, 0)
          .to(go, { opacity: 1, duration: 0.5, ease: E }, 0.2);
      };
      var close = function () {
        var kb = false;
        try { kb = tile === document.activeElement && tile.matches(':focus-visible'); } catch (err) { kb = false; }
        if (kb) return;
        if (tl) tl.kill();
        tl = gsap.timeline({ onComplete: function () { gsap.set(dot, { clearProps: 'width' }); } })
          .to(go, { opacity: 0, duration: 0.5, ease: E }, 0)
          .to(dot, { width: 24, duration: 0.3, ease: E }, 0.3);
      };
      tile.addEventListener('pointerenter', open);
      tile.addEventListener('pointerleave', close);
      tile.addEventListener('focus', open);
      tile.addEventListener('blur', close);
    });
    /* Campo del hero: el icono de WhatsApp del botón salta con rebote al enfocar y al escribir la primera letra */
    if (form) {
      var inp = form.querySelector('input');
      var ico = form.querySelector('.field__btn .ico');
      var had = false;
      var pop = function (s) {
        gsap.fromTo(ico, { scale: s, rotation: -30 }, { scale: 1, rotation: 0, duration: 1, ease: 'elastic.out(1,0.3)', overwrite: true });
      };
      if (inp && ico) {
        inp.addEventListener('focus', function () { pop(0.4); });
        inp.addEventListener('input', function () {
          var has = !!inp.value.trim();
          if (has && !had) pop(0.6);
          had = has;
        });
      }
    }
  }

  /* Enlace activo del menú (línea de 2 px en el borde superior de la barra) */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  if ('IntersectionObserver' in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = map[en.target.id];
        if (!a) return;
        if (en.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-current'); l.removeAttribute('aria-current'); });
          a.classList.add('is-current');
          a.setAttribute('aria-current', 'true');
        } else if (a.classList.contains('is-current')) {
          a.classList.remove('is-current');
          a.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* Desplegables: abiertos sin JS; con JS empiezan cerrados. 400 ms "swing" (≈ power1.inOut), cierra el otro, flecha 180° sin transición */
  var faqs = Array.prototype.slice.call(document.querySelectorAll('[data-faq] .faq__item'));
  function setFaq(item, open, animate) {
    var btn = item.querySelector('.faq__toggle');
    var ans = item.querySelector('.faq__answer');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var dur = animate && !reduce.matches && window.gsap ? 0.4 : 0;
    if (open) {
      ans.hidden = false;
      if (dur) gsap.fromTo(ans, { height: 0 }, { height: 'auto', duration: dur, ease: 'power1.inOut', overwrite: true });
      else ans.style.height = '';
    } else {
      if (dur) gsap.to(ans, { height: 0, duration: dur, ease: 'power1.inOut', overwrite: true, onComplete: function () { ans.hidden = true; } });
      else { ans.style.height = '0px'; ans.hidden = true; }
    }
  }
  faqs.forEach(function (item) {
    setFaq(item, false, false);
    item.querySelector('.faq__toggle').addEventListener('click', function () {
      var willOpen = this.getAttribute('aria-expanded') !== 'true';
      faqs.forEach(function (other) { if (other !== item && other.querySelector('.faq__toggle').getAttribute('aria-expanded') === 'true') setFaq(other, false, true); });
      setFaq(item, willOpen, true);
    });
  });

  /* Menú móvil · injerto pinned-slider-menu: cortina azul que cae con borde líquido (Lottie original a 30 fps:
     plano → goteo convexo f12 → lleno f20-25 → cóncavo f37 → plano f45) y enlaces que suben escalonados.
     Hamburguesa de la base (300 ms lineal, ±7 px ±45°). Curvas re-cronometradas a la base (power1). */
  var nav = document.querySelector('[data-nav]');
  var burger = nav && nav.querySelector('.nav__burger');
  var menu = nav && nav.querySelector('.nav__menu');
  var burgerTl = null;
  var menuTl = null;
  var edge = null;
  var curtain = menu && menu.querySelector('.nav__curtain');
  var wave = curtain && curtain.querySelector('path');
  var items = menu ? menu.querySelectorAll('.nav__link .u-line, .btn, .nav__extra') : [];
  var mqMobile = window.matchMedia('(max-width: 767px)');
  var D = function (s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; };
  var F = function (n) { return n / 30; };
  var hasG = !!window.gsap;
  if (hasG && burger) {
    burgerTl = gsap.timeline({ paused: true, defaults: { duration: 0.3, ease: 'none' } })
      .to(burger.querySelector('.l1'), { y: 7, rotation: 45 }, 0)
      .to(burger.querySelector('.l3'), { y: -7, rotation: -45 }, 0)
      .to(burger.querySelector('.l2'), { opacity: 0 }, 0);
  }
  if (hasG && curtain && wave) {
    gsap.set(curtain, { yPercent: -100 });
    gsap.set(wave, { attr: { d: D(0, 0) } });
    edge = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .to(wave, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
  }
  function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; }
  function finishClose() {
    nav.classList.remove('is-open', 'is-tinted');
    if (!hasG) return;
    if (edge) edge.progress(0);
    if (curtain) gsap.set(curtain, { yPercent: -100 });
    gsap.set(menu, { clearProps: 'opacity' });
    gsap.set(items, { clearProps: 'opacity,transform' });
  }
  function openMenu() {
    nav.classList.add('is-open', 'is-tinted');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Cerrar menú');
    lock(true);
    if (!hasG) return;
    if (menuTl) menuTl.kill();
    if (reduce.matches || !edge) {
      /* movimiento reducido: la cortina aparece con un fundido de 0.2 s, sin caída ni onda; X al instante */
      if (burgerTl) burgerTl.progress(1).pause();
      if (curtain) gsap.set(curtain, { yPercent: 0 });
      if (edge) edge.progress(0.5);
      gsap.set(items, { clearProps: 'opacity,transform' });
      menuTl = gsap.timeline().fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' });
      return;
    }
    burgerTl.play();
    gsap.set(menu, { opacity: 1 });
    menuTl = gsap.timeline({ defaults: { ease: 'power1.out' } })
      .to(curtain, { yPercent: 0, duration: 0.7 }, 0)
      .to(edge, { progress: 0.5, duration: 0.8, ease: 'none' }, 0)
      .fromTo(items, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 0.3);
  }
  function closeMenu(instant) {
    if (!nav.classList.contains('is-open')) return;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    lock(false);
    if (menuTl) menuTl.kill();
    if (!hasG) { finishClose(); return; }
    if (instant === true || reduce.matches || !edge) {
      if (burgerTl) burgerTl.progress(0).pause();
      if (instant === true) { finishClose(); return; }
      nav.classList.remove('is-tinted');
      menuTl = gsap.timeline({ onComplete: finishClose }).to(menu, { opacity: 0, duration: 0.2, ease: 'none' });
      return;
    }
    burgerTl.reverse();
    menuTl = gsap.timeline({ defaults: { ease: 'power1.inOut' }, onComplete: finishClose })
      .to(items, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
      .to(edge, { progress: 0.99, duration: 0.8, ease: 'none' }, 0.2)
      .to(curtain, { yPercent: -100, duration: 0.7 }, 0.2)
      .call(function () { nav.classList.remove('is-tinted'); }, null, 0.75);
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) closeMenu(); else openMenu();
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeMenu(); burger.focus(); return; }
      if (e.key !== 'Tab') return;
      /* el foco no se va detrás de la cortina: rota entre la hamburguesa y los enlaces del menú */
      var f = [burger].concat(Array.prototype.slice.call(menu.querySelectorAll('a')));
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    var onMq = function (e) { if (!e.matches) closeMenu(true); };
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', onMq); else if (mqMobile.addListener) mqMobile.addListener(onMq);
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* 1. Encogido del header: 116 → 70 px (106 → 64 en móvil) y capa blanca 0 → 1 en 0.3 s al pasar 1 px de scroll */
  var navBg = nav.querySelector('.nav__bg');
  gsap.set(navBg, { opacity: 0 });
  var mmNav = gsap.matchMedia();
  mmNav.add({ small: '(max-width: 767px)', rm: '(prefers-reduced-motion: reduce)' }, function (ctx) {
    var tall = ctx.conditions.small ? 106 : 116;
    var short = ctx.conditions.small ? 64 : 70;
    var d = ctx.conditions.rm ? 0 : 0.3;
    function apply(scrolled, dur) {
      gsap.to(nav, { '--nav-h': (scrolled ? short : tall) + 'px', duration: ctx.conditions.rm ? 0 : dur, ease: 'power1.out', overwrite: 'auto' });
      gsap.to(navBg, { opacity: scrolled ? 1 : 0, duration: dur, ease: 'power1.out', overwrite: 'auto' });
    }
    var st = ScrollTrigger.create({ start: 1, end: 'max', onToggle: function (self) { apply(self.isActive, d); } });
    apply(st.isActive, 0);
    return function () { st.kill(); gsap.set(nav, { clearProps: '--nav-h' }); };
  });

  /* 2. Historia: un timeline con scrub sobre toda la sección (start "top bottom", end "bottom top"), cortes secos.
        La fuente corta al 50 % y 60 % del recorrido; aquí el punto de corte se calcula para que caiga
        cuando cada número llega a la misma altura relativa del viewport (≈ 42 %), como pasa en la fuente. */
  var story = document.querySelector('.story');
  if (!story) return;
  var screens = story.querySelectorAll('.screen');
  var nums = story.querySelectorAll('.step__num');
  var css = getComputedStyle(doc);
  var BLUE = css.getPropertyValue('--blue').trim() || '#0b5c8a';
  var WHITE = '#ffffff';
  var DIM = 'rgba(10, 34, 56, 0.68)';
  var mmStory = gsap.matchMedia();
  mmStory.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', function () {
    var tl = null;
    function build() {
      if (tl) { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); gsap.set([screens, nums], { clearProps: 'opacity,backgroundColor,color' }); }
      var vh = window.innerHeight;
      var secTop = story.getBoundingClientRect().top + window.scrollY;
      var secH = story.offsetHeight;
      var total = secH + vh;
      var cut = function (el) {
        var off = el.getBoundingClientRect().top + window.scrollY - secTop;
        return Math.min(0.98, Math.max(0.02, (off - 0.42 * vh + vh) / total));
      };
      var c2 = cut(nums[1]);
      var c3 = Math.max(c2 + 0.02, cut(nums[2]));
      tl = gsap.timeline({ scrollTrigger: { trigger: story, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
      tl.to({}, { duration: 1 }, 0)
        .set(screens[0], { opacity: 0 }, c2)
        .set(nums[0], { backgroundColor: WHITE, color: DIM }, c2)
        .set(nums[1], { backgroundColor: BLUE, color: WHITE }, c2)
        .set(screens[1], { opacity: 0 }, c3)
        .set(nums[1], { backgroundColor: WHITE, color: DIM }, c3)
        .set(nums[2], { backgroundColor: BLUE, color: WHITE }, c3);
    }
    build();
    var t;
    var onResize = function () { clearTimeout(t); t = setTimeout(function () { build(); ScrollTrigger.refresh(); }, 200); };
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onResize, { once: true });
    return function () {
      window.removeEventListener('resize', onResize);
      if (tl) { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); }
      gsap.set([screens, nums], { clearProps: 'opacity,backgroundColor,color' });
    };
  });
})();
