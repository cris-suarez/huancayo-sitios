/* BioSonrisa v4 — movimiento de la fuente "warm-cream-frame" (IX2) reconstruido con GSAP 3.12.5 + ScrollTrigger.
   Todas las entradas: 1000 ms, power3.out (= outQuart de IX2), disparo "top bottom", una sola vez.
   Los estados iniciales se aplican SOLO desde aquí: sin JS o sin GSAP todo se ve en su estado final. */
(function () {
  "use strict";
  var d = document;
  var root = d.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Año del pie */
  var y = d.getElementById("y");
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- Menú móvil (details) ---------- */
  var mnav = d.querySelector(".mnav");
  if (mnav) {
    var summary = mnav.querySelector("summary");
    var sync = function () {
      summary.setAttribute("aria-expanded", mnav.open ? "true" : "false");
      summary.setAttribute("aria-label", mnav.open ? "Cerrar menú" : "Abrir menú");
    };
    sync();
    mnav.addEventListener("toggle", sync);
    Array.prototype.forEach.call(mnav.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () { mnav.open = false; });
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mnav.open) { mnav.open = false; summary.focus(); }
    });
    d.addEventListener("click", function (e) {
      if (mnav.open && !mnav.contains(e.target)) mnav.open = false;
    });
  }

  /* ---------- Scroll de anclas (medido en la fuente) ----------
     easeInOutCubic, duración = 472.143 · ln(|distancia| + 125) − 2000 ms; salto instantáneo con movimiento reducido. */
  var easeInOutCubic = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  d.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute("href");
    if (!hash || hash.length < 2) return;
    var target = d.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();

    var start = window.pageYOffset;
    var max = Math.max(0, root.scrollHeight - window.innerHeight);
    var end = Math.min(max, Math.max(0, target.getBoundingClientRect().top + start));
    var dist = end - start;
    var focusTarget = function () {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
    };
    if (window.history && history.pushState) history.pushState(null, "", hash);

    if (reduce || Math.abs(dist) < 2) { window.scrollTo(0, end); focusTarget(); return; }
    var dur = Math.max(250, 472.143 * Math.log(Math.abs(dist) + 125) - 2000);
    var t0 = null;
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      window.scrollTo(0, start + dist * easeInOutCubic(p));
      if (p < 1) window.requestAnimationFrame(step); else focusTarget();
    };
    window.requestAnimationFrame(step);
  });

  /* ========== Enriquecimiento (segunda pasada) ==========
     Va antes de las entradas porque estas cortan el script si no hay GSAP o hay movimiento reducido.
     Easing de la base (power3.out) salvo el rebote, que es la firma del injerto. */
  var G = window.gsap || null;

  /* ---------- Galería con bordes curvos (pinned-slider-menu / tricks-menu-slider) ----------
     Con GSAP: bucle centrado, .4 s power3.out (0 s con movimiento reducido), flechas, teclado y swipe.
     Sin GSAP: el desplazamiento nativo con imán del CSS y las flechas hacen scrollBy. Sin JS: solo desplazamiento nativo. */
  var lens = d.querySelector(".lens");
  if (lens) {
    var view = lens.querySelector(".lens__view");
    var track = lens.querySelector(".lens__track");
    var lensNav = lens.querySelector(".lens__nav");
    var slideW = function () { return track.firstElementChild.offsetWidth; };
    var go;
    if (G && track.children.length >= 5) {
      lens.classList.add("is-loop");
      view.removeAttribute("tabindex"); // en bucle se maneja con las flechas y el teclado
      var busy = false;
      var offset = function () { // centra las fotos completas y deja asomar las vecinas
        var w = slideW(), n = Math.max(1, Math.floor(view.clientWidth / w));
        return (view.clientWidth - n * w) / 2;
      };
      var rest = function () { if (!busy) G.set(track, { x: offset() - slideW() }); };
      rest();
      window.addEventListener("resize", rest);
      go = function (dir) {
        if (busy) return;
        busy = true;
        var w = slideW(), o = offset();
        if (dir < 0) { track.insertBefore(track.lastElementChild, track.firstElementChild); G.set(track, { x: o - 2 * w }); }
        G.to(track, {
          x: dir > 0 ? o - 2 * w : o - w,
          duration: reduce ? 0 : 0.4, ease: "power3.out",
          onComplete: function () {
            if (dir > 0) { track.appendChild(track.firstElementChild); G.set(track, { x: o - w }); }
            busy = false;
          }
        });
      };
      var x0 = null;
      track.addEventListener("pointerdown", function (e) { if (e.isPrimary) x0 = e.clientX; });
      window.addEventListener("pointerup", function (e) {
        if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1);
        x0 = null;
      });
      window.addEventListener("pointercancel", function () { x0 = null; });
    } else {
      go = function (dir) { view.scrollBy({ left: dir * slideW(), behavior: reduce ? "auto" : "smooth" }); };
    }
    Array.prototype.forEach.call(lens.querySelectorAll("[data-dir]"), function (b) {
      b.addEventListener("click", function () { go(Number(b.getAttribute("data-dir"))); });
    });
    lens.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    if (lensNav) lensNav.hidden = false;
  }

  /* ---------- Tarjetas con rebote (playful-micro-motion / daily-direction) ----------
     Ratón: scale 1 -> 1.05 con elastic.out(1,0.3) en 1 s; al salir, 0.3 s power1.inOut (valores medidos).
     Táctil: al tocar, se hunde a 0.96 y rebota. Con movimiento reducido no se activa (queda el hover de la base sin escala). */
  if (G && !reduce) {
    root.classList.add("fx-bounce");
    Array.prototype.forEach.call(d.querySelectorAll(".card"), function (card) {
      var lastType = "mouse";
      card.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") G.to(card, { scale: 1.05, duration: 1, ease: "elastic.out(1,0.3)", overwrite: "auto" });
      });
      card.addEventListener("pointerleave", function (e) {
        if (e.pointerType === "mouse") G.to(card, { scale: 1, duration: 0.3, ease: "power1.inOut", overwrite: "auto" });
      });
      card.addEventListener("pointerdown", function (e) { lastType = e.pointerType || "mouse"; });
      card.addEventListener("click", function () {
        if (lastType === "mouse") return;
        G.killTweensOf(card);
        G.timeline()
          .to(card, { scale: 0.96, duration: 0.15, ease: "power1.inOut" })
          .to(card, { scale: 1, duration: 1, ease: "elastic.out(1,0.3)" });
      });
    });
  }

  /* ---------- Entradas IX2 ---------- */
  var late = !root.classList.contains("ix"); // el respaldo de 3 s ya mostró la página: no volver a ocultar
  if (reduce || late || !window.gsap || !window.ScrollTrigger) {
    root.classList.remove("ix");
    return;
  }
  window.__ixReady = true;
  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);

  var EASE = "power3.out";
  var FROM = {
    fade:   { opacity: 0 },                 // fadeIn
    top:    { opacity: 0, y: -100 },        // slideInTop (nav)
    right:  { opacity: 0, x: 100 },         // slideInRight (fotos enmarcadas)
    left:   { opacity: 0, x: -100 },        // slideInLeft (botones)
    bottom: { opacity: 0, y: 100 },         // slideInBottom (envoltorio de cada tarjeta)
    grow:   { opacity: 0, scale: 0.75 }     // growIn (racimos de puntos)
  };

  var page = d.querySelector(".page");
  var items = gsap.utils.toArray("[data-ix]");

  items.forEach(function (el) { gsap.set(el, FROM[el.getAttribute("data-ix")] || FROM.fade); });
  gsap.set(page, { opacity: 0 });
  root.classList.remove("ix");

  /* 1. Página completa: opacity 0 -> 1, sin retraso */
  gsap.to(page, { opacity: 1, duration: 1, ease: EASE });

  /* 2..11. Cada elemento con su propio disparador (sin stagger programado: los de una fila llegan juntos) */
  items.forEach(function (el) {
    var delay = parseFloat(el.getAttribute("data-delay")) || 0;
    window.ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      once: true,
      onEnter: function () {
        gsap.to(el, {
          opacity: 1, x: 0, y: 0, scale: 1,
          duration: 1, delay: delay, ease: EASE,
          clearProps: "transform"
        });
      }
    });
  });

  /* Las fotos cargan perezosamente: recalcular posiciones cuando llegan */
  window.addEventListener("load", function () { window.ScrollTrigger.refresh(); });
})();
