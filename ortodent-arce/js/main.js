/* Ortodent Arce v4 — movimiento (GSAP 3.12.5 + ScrollTrigger + ScrollToPlugin).
   Sin JS todo se ve: este archivo solo añade el menú móvil, el marcador activo del índice,
   el deslizamiento de anclas y un parallax suave (añadido propio).
   Segunda pasada (injertos, ver CAMBIOS-v4.md): menú cortina con borde líquido + hamburguesa en tres
   tiempos, línea de tiempo con riel en los pasos del implante y pestaña "Pedir cita" con rebote en
   la lista de especialidades. Todo se monta desde aquí; sin JS (o sin GSAP) el contenido queda igual. */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  html.classList.add("js");

  var hasGsap = !!(window.gsap && window.ScrollTrigger && window.ScrollToPlugin);
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceMQ.matches; }
  function tok(name) { return getComputedStyle(html).getPropertyValue(name).trim(); }

  /* Curvas de la base para todo lo injertado: power2.inOut (anclas) y la curva de las flechas
     en CSS, cubic-bezier(.2,.7,.2,1), traducida a función para GSAP (Newton sobre x(t)). */
  var EASE_BASE = "power2.inOut";
  function bezier(x1, y1, x2, y2) {
    function a(p1, p2) { return 1 - 3 * p2 + 3 * p1; }
    function b(p1, p2) { return 3 * p2 - 6 * p1; }
    function c(p1) { return 3 * p1; }
    function at(t, p1, p2) { return ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t; }
    function slope(t, p1, p2) { return 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1); }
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
  var EASE_MOVE = bezier(0.2, 0.7, 0.2, 1);

  /* ---- Menú móvil (≤991px): cortina con borde líquido (pinned-slider-menu, receta 1) ----
     Tiempos medidos de la receta: cortina 0.7 s, borde 0.8 s, enlaces 1.4 s con escalonado de 0.15 s
     desde y=300 dentro de su máscara; cierre: enlaces fuera en 0.2 s, borde cóncavo y subida a 0.2 s.
     Las curvas sine.out / expo.out de la receta se cambiaron por las de la base. */
  var toggle = d.querySelector(".nav__toggle");
  var menu = d.getElementById("menu");
  var menuOpen = false, menuTl = null, burgerTl = null;
  var bars = toggle ? toggle.querySelectorAll(".nav__bars i") : [];
  var menuLinks = menu ? Array.prototype.slice.call(menu.querySelectorAll("a")) : [];
  var masks = [], curtain = null, wave = null, edge = null;

  if (menu) {
    menuLinks.forEach(function (a) {
      var m = d.createElement("span");
      m.className = "nav__mask";
      while (a.firstChild) m.appendChild(a.firstChild);
      a.appendChild(m);
      masks.push(m);
    });
    curtain = d.createElement("div");
    curtain.className = "curtain";
    curtain.setAttribute("aria-hidden", "true");
    curtain.innerHTML = '<div class="curtain__fill"></div>' +
      '<svg class="curtain__wave" viewBox="0 0 100 20" preserveAspectRatio="none" focusable="false"><path d="M0,0 H100 V0 Q50,0 0,0 Z"/></svg>';
    menu.insertBefore(curtain, menu.firstChild);
    wave = curtain.querySelector("path");
  }

  if (hasGsap && wave) {
    /* Borde líquido = Lottie original (30 fps, 47 cuadros, lineal): plano 0 → f12 gota convexa →
       f20-25 plano lleno → f37 cóncavo → f45 plano 0. */
    var D = function (s, q) { return "M0,0 H100 V" + s + " Q50," + q + " 0," + s + " Z"; };
    var F = function (n) { return n / 30; };
    edge = gsap.timeline({ paused: true, defaults: { ease: "none" } })
      .to(wave, { attr: { d: D(10.8, 29.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(20, 20) }, duration: F(8) })
      .to({}, { duration: F(5) })
      .to(wave, { attr: { d: D(10.8, -9.2) }, duration: F(12) })
      .to(wave, { attr: { d: D(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
    gsap.set(curtain, { yPercent: -100 });
  }

  /* Hamburguesa → X en tres tiempos (playful-micro-motion, receta 07): la barra del medio sale
     por la derecha, las otras dos se juntan (y = 7) y giran ±45°. Pasos de 0.3 s a 0 / 0.2 / 0.5. */
  function burger(open, instant) {
    if (bars.length < 3) return;
    var t = bars[0], m = bars[1], u = bars[2];
    if (burgerTl) burgerTl.kill();
    if (!hasGsap) { toggle.classList.toggle("is-x", open); return; }
    burgerTl = gsap.timeline({ defaults: { ease: EASE_BASE, duration: 0.3 } });
    if (open) {
      burgerTl.to(m, { x: 48 }, 0).to(t, { y: 7 }, 0.2).to(u, { y: -7 }, 0.2)
        .to(t, { rotation: 45 }, 0.5).to(u, { rotation: -45 }, 0.5)
        .to(toggle, { color: tok("--ground") }, 0);
    } else {
      burgerTl.to([t, u], { rotation: 0 }, 0).to([t, u], { y: 0 }, 0.2).to(m, { x: 0 }, 0.4)
        .to(toggle, { color: tok("--white") }, 0);
    }
    if (instant) burgerTl.progress(1);
  }

  function finishClose() {
    html.classList.remove("menu-open");
    if (!hasGsap) return;
    if (edge) edge.progress(0);
    if (curtain) gsap.set(curtain, { yPercent: -100 });
    gsap.set([menu].concat(menuLinks, masks), { clearProps: "opacity,transform" });
  }

  function setMenu(open, instant) {
    if (!toggle || !menu || open === menuOpen) return;
    menuOpen = open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.querySelector(".sr").textContent = open ? "Cerrar menú" : "Abrir menú";
    d.body.style.overflow = open ? "hidden" : "";
    if (menuTl) { menuTl.kill(); menuTl = null; }
    if (open) html.classList.add("menu-open");
    burger(open, instant || reduced());
    if (!hasGsap || !edge) { if (!open) finishClose(); return; }

    if (instant) {
      if (open) { gsap.set(curtain, { yPercent: 0 }); edge.progress(0.5); } else finishClose();
      return;
    }
    if (reduced()) {
      /* Movimiento reducido: la cortina aparece/desaparece con un fundido de 0.2 s, sin caída ni onda */
      gsap.set(curtain, { yPercent: 0 });
      edge.progress(0.5);
      gsap.set(menuLinks.concat(masks), { opacity: 1, y: 0 });
      menuTl = gsap.timeline().fromTo(menu, { opacity: open ? 0 : 1 }, {
        opacity: open ? 1 : 0, duration: 0.2, ease: "none",
        onComplete: function () { if (!open) finishClose(); }
      });
      return;
    }
    menuTl = gsap.timeline();
    if (open) {
      menuTl.to(curtain, { yPercent: 0, duration: 0.7, ease: EASE_BASE }, 0)
        .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: EASE_BASE }, 0)
        .fromTo(menuLinks, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, 0.4)
        .fromTo(masks, { y: 300, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: EASE_MOVE, stagger: 0.15 }, 0.3);
    } else {
      menuTl.to(menuLinks, { opacity: 0, duration: 0.2, ease: "none" }, 0)
        .to(edge, { progress: 0.99, duration: 0.8, ease: EASE_BASE }, 0.2)
        .to(curtain, { yPercent: -100, duration: 0.7, ease: EASE_BASE }, 0.2)
        .call(finishClose, null, 1);
    }
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(!menuOpen); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuOpen) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 991) setMenu(false, true); });
  }

  var links = Array.prototype.slice.call(d.querySelectorAll(".index__list a"));
  var targets = links.map(function (a) { return d.querySelector(a.getAttribute("href")); });

  function targetY(el, id) {
    if (id === "#inicio" || !el) return 0;
    return el.getBoundingClientRect().top + window.pageYOffset;
  }

  /* ---- Anclas: deslizamiento easeInOutCubic con la duración medida en la fuente ----
     duración(ms) = 472.143 · ln(|distancia| + 125) − 2000 ; sin offset de cabecera (la nav no es fija). */
  d.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var el = d.querySelector(id);
    if (!el) return;
    e.preventDefault();
    var y = targetY(el, id);
    var done = function () {
      if (id !== "#inicio") {
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
      }
    };
    if (history.pushState) history.pushState(null, "", id);
    if (!hasGsap || reduced()) {
      window.scrollTo(0, y);
      done();
      return;
    }
    var dist = Math.abs(y - window.pageYOffset);
    var dur = Math.max(0.28, (472.143 * Math.log(dist + 125) - 2000) / 1000);
    gsap.to(window, { scrollTo: { y: y, autoKill: true }, duration: dur, ease: "power2.inOut", onComplete: done });
  });

  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  /* ---- Índice fijo: marcador activo por progreso de página (IX2 PAGE_SCROLL, suavizado 70) ----
     El original usa tramos fijos (0–24 / 25–46 / 47–74 / 75–100 %) calculados para su página;
     aquí cada tramo empieza cuando el capítulo llega a media pantalla, recalculado en cada refresh. */
  var bounds = [], current = -1;
  var ON_BORDER = "rgba(255,255,255,0.5)", OFF_BORDER = "rgba(255,255,255,0)";
  var ON_TEXT = "rgba(255,255,255,1)", OFF_TEXT = "rgba(255,255,255,0.62)";

  function measure() {
    var max = ScrollTrigger.maxScroll(window) || 1;
    bounds = targets.map(function (t, i) {
      if (i === 0 || !t) return 0;
      var p = (targetY(t) - window.innerHeight * 0.5) / max;
      return Math.min(0.985, Math.max(0.01, p));
    });
  }
  function setActive(progress, instant) {
    var idx = 0;
    for (var i = 0; i < bounds.length; i++) if (progress >= bounds[i]) idx = i;
    if (idx === current) return;
    current = idx;
    links.forEach(function (a, i) {
      var on = i === idx;
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      gsap.to(a, {
        borderRightColor: on ? ON_BORDER : OFF_BORDER,
        color: on ? ON_TEXT : OFF_TEXT,
        duration: instant || reduced() ? 0 : 0.15,
        ease: "power1.out",
        overwrite: true
      });
    });
  }
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: function (self) { setActive(self.progress); },
    onRefresh: function (self) { measure(); current = -1; setActive(self.progress, true); }
  });

  /* ---- Línea de tiempo con riel (Relume Timeline, bundle webflow-microinteractions) ----
     El relleno escala 1:1 con el scroll y su punta queda siempre en el centro de la pantalla,
     a la altura del punto anclado (scrub, como el parallax de la base). Cada paso pasa de 0.25 a 1
     al cruzar el centro (0.5 s en CSS). Fecha y punto se anclan con CSS (sticky), sin JS.
     Con movimiento reducido se mantiene: no desplaza contenido, solo cambia opacidad y color. */
  var tlEl = d.querySelector(".tl");
  if (tlEl) {
    tlEl.classList.add("is-ready");
    var pin0 = tlEl.querySelector(".tl__pin");
    var half = function () { return pin0 ? Math.round(pin0.offsetHeight / 2) : 0; };
    gsap.fromTo(tlEl.querySelector(".tl__fill"), { scaleY: 0 }, {
      scaleY: 1,
      ease: "none",
      scrollTrigger: {
        trigger: tlEl,
        start: function () { return "top center+=" + half(); },
        end: function () { return "bottom center+=" + half(); },
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    gsap.utils.toArray(".tl__item", tlEl).forEach(function (item) {
      var on = function () { item.classList.add("is-on"); };
      ScrollTrigger.create({
        trigger: item.querySelector(".tl__when"),
        start: "top center",
        onEnter: on,
        onLeave: on,
        onEnterBack: on,
        onLeaveBack: function () { item.classList.remove("is-on"); },
        onRefresh: function (self) { item.classList.toggle("is-on", self.scroll() >= self.start); }
      });
    });
  }

  /* ---- Pestaña "Pedir cita" con rebote (playful-micro-motion, receta 03) ----
     Abre: ancho 26px → completo en 1 s con back.out(1.4) (la receta pide cambiar el elastic por este
     en marcas serias) y texto 0 → 1 en 0.5 s a los 0.2 s. Cierra: texto fuera en 0.5 s y ancho de
     vuelta en 0.3 s a los 0.3 s. Solo un tratamiento rebota a la vez (el que tiene el puntero o el foco). */
  var canHover = window.matchMedia("(hover: hover)").matches;
  Array.prototype.forEach.call(d.querySelectorAll(".treat-list a"), function (a) {
    var tag = d.createElement("span");
    tag.className = "treat-tag";
    tag.setAttribute("aria-hidden", "true");
    tag.innerHTML = '<span class="treat-tag__t">Pedir cita</span><svg focusable="false"><use href="#i-wa"/></svg>';
    a.appendChild(tag);
    var txt = tag.firstChild, tl = null, REST = 26;
    function open() {
      if (tl) tl.kill();
      var cur = tag.style.width;
      tag.style.width = "auto";
      var full = tag.offsetWidth;
      tag.style.width = cur;
      tl = gsap.timeline()
        .to(tag, { opacity: 1, duration: 0.2, ease: EASE_BASE }, 0)
        .to(tag, { width: full, duration: 1, ease: "back.out(1.4)" }, 0)
        .to(txt, { opacity: 1, duration: 0.5, ease: EASE_BASE }, 0.2);
      if (reduced()) tl.progress(1);
    }
    function close() {
      if (d.activeElement === a && isFocusVisible(a)) return;   /* sigue abierta mientras tenga el foco de teclado */
      if (tl) tl.kill();
      tl = gsap.timeline()
        .to(txt, { opacity: 0, duration: 0.5, ease: EASE_BASE }, 0)
        .to(tag, { width: REST, duration: 0.3, ease: EASE_BASE }, 0.3)
        .to(tag, { opacity: 0, duration: 0.2, ease: EASE_BASE }, 0.45);
      if (reduced()) tl.progress(1);
    }
    if (canHover) {
      a.addEventListener("pointerenter", open);
      a.addEventListener("pointerleave", close);
    }
    a.addEventListener("focus", function () { if (isFocusVisible(a)) open(); });
    a.addEventListener("blur", function () { setTimeout(close); });
  });
  function isFocusVisible(el) {
    try { return el.matches(":focus-visible"); } catch (err) { return d.activeElement === el; }
  }

  /* ---- Profundidad por capas (añadido propio, el original es estático) ---- */
  var mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    gsap.to(".stage__photo", {
      yPercent: 14,
      ease: "none",
      scrollTrigger: { trigger: ".stage", start: "top top", end: "bottom top", scrub: true }
    });
    gsap.utils.toArray(".ghost").forEach(function (g) {
      gsap.fromTo(g, { y: 36 }, {
        y: -36,
        ease: "none",
        scrollTrigger: { trigger: g.closest(".chapter__row"), start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  });

  /* Los títulos de 65px mueven el layout al cargar la fuente */
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
