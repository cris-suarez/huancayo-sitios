/* Leopardo v4 · movimiento de la fuente ember-dark-float rehecho con GSAP 3.12.5 + ScrollTrigger.
   Todo es LINEAL (las curvas IX2 vacías = linear). Sin JS el sitio se ve completo. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.getElementById('nav');
  var boton = nav ? nav.querySelector('.nav__boton') : null;

  /* año del pie */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = String(new Date().getFullYear());

  /* ---------- menú móvil (si hay GSAP, lo anima la cortina del enriquecimiento) ---------- */
  var animarCortina = null;
  function menuAbierto() { return !!boton && boton.getAttribute('aria-expanded') === 'true'; }
  function fijarMenu(abrir) {
    if (!nav || !boton) return;
    boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    boton.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    if (animarCortina) animarCortina(abrir); else nav.classList.toggle('is-abierto', abrir);
  }
  function cerrarMenu() { if (menuAbierto()) fijarMenu(false); }
  if (boton) {
    boton.addEventListener('click', function () { fijarMenu(!menuAbierto()); });
    nav.querySelectorAll('.nav__panel a').forEach(function (a) { a.addEventListener('click', cerrarMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cerrarMenu(); } });
  }

  /* ---------- nav carbón sobre la sala crema + enlace activo ---------- */
  if ('IntersectionObserver' in window && nav) {
    var clara = document.getElementById('historia');
    if (clara) {
      new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) { nav.classList.toggle('nav--clara', en.isIntersecting); });
      }, { rootMargin: '0px 0px -92% 0px' }).observe(clara);
    }
    var enlaces = document.querySelectorAll('.nav__link, .nav__panel a');
    var salas = document.querySelectorAll('main section[id]');
    var obsActivo = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = '#' + en.target.id;
        enlaces.forEach(function (a) { a.classList.toggle('is-activo', a.getAttribute('href') === id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    salas.forEach(function (s) { obsActivo.observe(s); });
  }

  /* ---------- reserva: arma el mensaje de WhatsApp ---------- */
  var form = document.getElementById('form-reserva');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
      var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var momentos = ['r-caldo', 'r-almuerzo'].map(function (id) { return document.getElementById(id); })
        .filter(function (el) { return el && el.checked; }).map(function (el) { return el.value; });
      var lineas = ['Hola Leopardo, quiero reservar una mesa.', 'Nombre: ' + v('r-nombre')];
      if (v('r-celular')) lineas.push('Celular: ' + v('r-celular'));
      lineas.push('Personas: ' + v('r-personas'), 'Día: ' + v('r-dia'), 'Hora: ' + v('r-hora'));
      if (momentos.length) lineas.push('Para: ' + momentos.join(' y '));
      if (v('r-pedido')) lineas.push('Pedido especial: ' + v('r-pedido'));
      var texto = lineas.join('\n');
      document.getElementById('r-texto').value = texto;
      var url = 'https://wa.me/51950715105?text=' + encodeURIComponent(texto);
      var w = window.open(url, '_blank');
      if (w) { w.opener = null; } else { window.location.href = url; }
    });
  }

  /* ================= Enriquecimiento (segunda pasada) =================
     Injertos de pinned-slider-menu (tricks-menu-slider) pasados por la base ember-dark-float:
     colores por token, GSAP siempre lineal (ease 'none') y transiciones CSS con --t.
     Corren antes de los return de "movimiento" porque el slider y la cortina también sirven con movimiento reducido. */
  if (window.gsap) {
    /* A · Lente de La casa: bucle de 3 fotos (1 en ≤767), flechas, swipe/arrastre y teclado */
    var lente = document.querySelector('.lente');
    var pista = lente ? lente.querySelector('.lente__pista') : null;
    if (pista && pista.children.length > 1) {
      var originales = Array.prototype.slice.call(pista.children);
      while (pista.children.length < 5) { /* copias decorativas para que el bucle nunca muestre huecos */
        originales.forEach(function (li) {
          var copia = li.cloneNode(true);
          copia.setAttribute('aria-hidden', 'true');
          copia.querySelectorAll('img').forEach(function (im) { im.alt = ''; });
          pista.appendChild(copia);
        });
      }
      pista.insertBefore(pista.lastElementChild, pista.firstElementChild); /* la foto 1 queda primera a la vista */
      lente.classList.add('lente--activa');
      var flechas = lente.querySelector('.lente__flechas');
      if (flechas) flechas.hidden = false;
      var ancho = function () { return pista.children[0].getBoundingClientRect().width; };
      var ocupado = false, x0 = null;
      var colocar = function () { gsap.set(pista, { x: -ancho() }); };
      colocar();
      window.addEventListener('resize', colocar);
      var mover = function (d) {
        if (ocupado) return;
        ocupado = true;
        var w = ancho();
        if (d < 0) { pista.insertBefore(pista.lastElementChild, pista.firstElementChild); gsap.set(pista, { x: -2 * w }); }
        gsap.to(pista, {
          x: d > 0 ? -2 * w : -w, duration: reducido ? 0 : 0.5, ease: 'none',
          onComplete: function () {
            if (d > 0) { pista.appendChild(pista.firstElementChild); gsap.set(pista, { x: -w }); }
            ocupado = false;
          }
        });
      };
      lente.querySelectorAll('[data-dir]').forEach(function (b) {
        b.addEventListener('click', function () { mover(+b.getAttribute('data-dir')); });
      });
      lente.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') mover(-1); else if (e.key === 'ArrowRight') mover(1);
      });
      pista.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      window.addEventListener('pointerup', function (e) {
        if (x0 !== null && Math.abs(e.clientX - x0) > 40) mover(e.clientX < x0 ? 1 : -1);
        x0 = null;
      });
      window.addEventListener('pointercancel', function () { x0 = null; });
    }

    /* B · Cursor doble con retardo en tono brasa: punto 0.18 / aro 0.10 por cuadro. Solo puntero fino ≥992 y sin movimiento reducido */
    var fino = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 992px)').matches;
    if (fino && !reducido) {
      var cur = document.createElement('div');
      cur.className = 'cur';
      cur.setAttribute('aria-hidden', 'true');
      cur.innerHTML = '<div class="cur__punto"></div><div class="cur__aro"><span class="cur__txt"></span></div>';
      document.body.appendChild(cur);
      var curTxt = cur.querySelector('.cur__txt');
      var vista = document.documentElement; /* clientWidth/Height = caja del fixed, sin la barra de scroll */
      var raton = { x: vista.clientWidth / 2, y: vista.clientHeight / 2 };
      var partes = [[cur.querySelector('.cur__punto'), 0.18, { x: 0, y: 0 }], [cur.querySelector('.cur__aro'), 0.10, { x: 0, y: 0 }]];
      window.addEventListener('pointermove', function (e) { raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
      gsap.ticker.add(function () {
        var r = gsap.ticker.deltaRatio();
        var cx = vista.clientWidth / 2, cy = vista.clientHeight / 2;
        partes.forEach(function (p) {
          var a = 1 - Math.pow(1 - p[1], r);
          p[2].x += (raton.x - cx - p[2].x) * a;
          p[2].y += (raton.y - cy - p[2].y) * a;
          gsap.set(p[0], { x: p[2].x, y: p[2].y });
        });
      });
      document.addEventListener('pointerover', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-cursor],[data-cursor-ring]') : null;
        cur.classList.toggle('is-grande', !!t && t.hasAttribute('data-cursor'));
        cur.classList.toggle('is-aro', !!t && t.hasAttribute('data-cursor-ring'));
        if (t && t.getAttribute('data-cursor')) curTxt.textContent = t.getAttribute('data-cursor');
      });
    }

    /* C · Menú cortina con borde líquido (móvil). Borde = Lottie original: 30 fps, 47 cuadros, lineal.
       Plano 0 → f12 goteo convexo → f20-25 plano lleno → f37 cóncavo → f45 plano 0 */
    var panel = document.getElementById('menu-movil');
    if (panel && boton) {
      root.classList.add('cortina-on');
      var capa = document.createElement('div');
      capa.className = 'cortina';
      capa.setAttribute('aria-hidden', 'true');
      capa.innerHTML = '<div class="cortina__relleno"></div><svg class="cortina__onda" viewBox="0 0 100 20" preserveAspectRatio="none" focusable="false"><path d="M0,0 H100 V0 Q50,0 0,0 Z"/></svg>';
      panel.insertBefore(capa, panel.firstChild);
      var onda = capa.querySelector('path');
      var piezas = panel.querySelectorAll('a, .nav__panel-pie');
      var D = function (s, q) { return 'M0,0 H100 V' + s + ' Q50,' + q + ' 0,' + s + ' Z'; };
      var F = function (n) { return n / 30; };
      var borde = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
        .to(onda, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
        .to(onda, { attr: { d: D(20, 20) }, duration: F(8) })
        .to({}, { duration: F(5) })
        .to(onda, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
        .to(onda, { attr: { d: D(0, 0) }, duration: F(8) })
        .to({}, { duration: F(2) });
      var tlCortina = null;
      gsap.set(capa, { yPercent: -100 });
      var recogida = function () {
        nav.classList.remove('is-abierto');
        borde.progress(0);
        gsap.set(capa, { yPercent: -100 });
        gsap.set(panel, { clearProps: 'opacity' });
      };
      animarCortina = function (abrir) {
        if (tlCortina) tlCortina.kill();
        document.body.style.overflow = abrir ? 'hidden' : '';
        if (abrir) nav.classList.add('is-abierto'); /* se quita al terminar de subir, así la marca no cambia antes de tiempo */
        if (reducido) { /* fundido de 0.2 s: sin caída, sin onda, sin subida de enlaces */
          gsap.set(capa, { yPercent: 0 });
          borde.progress(0.5);
          gsap.set(piezas, { y: 0, opacity: 1 });
          tlCortina = gsap.fromTo(panel, { opacity: abrir ? 0 : 1 }, { opacity: abrir ? 1 : 0, duration: 0.2, ease: 'none', onComplete: abrir ? null : recogida });
          return;
        }
        tlCortina = gsap.timeline({ defaults: { ease: 'none' } });
        if (abrir) {
          tlCortina.to(capa, { yPercent: 0, duration: 0.7 }, 0)
            .fromTo(borde, { progress: 0 }, { progress: 0.5, duration: 0.8 }, 0)
            .fromTo(piezas, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 }, 0.3);
        } else {
          tlCortina.to(piezas, { opacity: 0, duration: 0.2 }, 0)
            .to(borde, { progress: 0.99, duration: 0.8 }, 0.2)
            .to(capa, { yPercent: -100, duration: 0.7 }, 0.2)
            .call(recogida, null, 1);
        }
      };
      /* si se agranda la ventana con el menú abierto, se cierra al instante (el panel no existe en ≥992) */
      if (window.matchMedia) {
        var mqAncho = window.matchMedia('(min-width: 992px)');
        var alAgrandar = function (e) { if (e.matches && menuAbierto()) { fijarMenu(false); if (tlCortina) tlCortina.progress(1); } };
        if (mqAncho.addEventListener) mqAncho.addEventListener('change', alAgrandar); else if (mqAncho.addListener) mqAncho.addListener(alAgrandar);
      }
    }
  }

  /* ---------- movimiento ---------- */
  var flotar = document.querySelector('.hero__flotar');
  var hundir = document.querySelector('.hero__hundir');
  var orbe = document.querySelector('.riel__orbe');
  var barra = document.querySelector('.riel__barra');

  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove('js-motion');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  if (reducido) {
    /* objeto quieto en y:0, orbe aparcado arriba, sin pulsos ni escalas (CSS) */
    gsap.set([flotar, hundir, orbe], { clearProps: 'transform' });
    root.classList.remove('js-motion');
    return;
  }

  /* 1 · Flotar de entrada: y 700 antes del primer pintado (clase js-motion en <head>), y:0 en window.load, 0.5 s lineal */
  gsap.set(flotar, { y: 700 });
  root.classList.remove('js-motion');
  function entrar() { gsap.to(flotar, { y: 0, duration: 0.5, ease: 'none' }); }
  if (document.readyState === 'complete') entrar(); else window.addEventListener('load', entrar, { once: true });

  /* clic en cualquier enlace del nav repite y:0 (0.5 s, lineal) */
  document.querySelectorAll('.nav__link, .nav__marca, .nav__panel a').forEach(function (a) {
    a.addEventListener('click', function () { gsap.to(flotar, { y: 0, duration: 0.5, ease: 'none' }); });
  });

  /* 2 · Hundir con el progreso de TODA la página: 0–10 % opacity 1→0, 0–20 % y 0→700; scrub 0.1 (lerp 0.5/frame) */
  var hund = gsap.timeline({
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: function () { return '+=' + Math.max(1, ScrollTrigger.maxScroll(window) * 0.2); },
      scrub: 0.1,
      invalidateOnRefresh: true
    }
  });
  hund.to(hundir, { opacity: 0, duration: 0.5, ease: 'none' }, 0)
      .to(hundir, { y: 700, duration: 1, ease: 'none' }, 0);

  /* 3 · Orbe de progreso: y 0→448 px lineal en el 0–100 % del scroll total, scrub 0.1.
         En pantallas bajas el recorrido se acorta para que el orbe no salga de la vista. */
  function recorrido() {
    var alto = barra ? barra.getBoundingClientRect().height : 425;
    return Math.min(448, alto + 23);
  }
  gsap.to(orbe, {
    y: recorrido,
    ease: 'none',
    scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.1, invalidateOnRefresh: true }
  });

  /* 4 · Hover de etiquetas del nav: gemelo brasa cae desde y:-20 (entrada 0.2 s, salida 0.3 s, lineal) */
  root.classList.add('nav-gemelo');
  document.querySelectorAll('.nav__link').forEach(function (link) {
    var base = link.querySelector('.nav__base');
    var gemelo = link.querySelector('.nav__gemelo');
    if (!base || !gemelo) return;
    gsap.set(gemelo, { y: -20, opacity: 0 });
    function dentro() {
      gsap.to(base, { y: 30, opacity: 0, duration: 0.2, ease: 'none', overwrite: true });
      gsap.to(gemelo, { y: 0, opacity: 1, duration: 0.2, ease: 'none', overwrite: true });
    }
    function fuera() {
      gsap.to(gemelo, { y: -20, opacity: 0, duration: 0.3, ease: 'none', overwrite: true });
      gsap.to(base, { y: 0, opacity: 1, duration: 0.3, ease: 'none', overwrite: true });
    }
    link.addEventListener('mouseenter', dentro);
    link.addEventListener('mouseleave', fuera);
    link.addEventListener('focus', dentro);
    link.addEventListener('blur', fuera);
  });

  /* refresco tras cargar fuentes e imágenes (cambian alturas) */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
