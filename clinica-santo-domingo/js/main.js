/* Clínica Santo Domingo v4 — movimiento de "gradient-sky-centered" (IX2 reconstruido con GSAP 3.12.5 + ScrollTrigger).
   Sin JS todo se ve en su posición de reposo; los estados iniciales se aplican aquí. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, w = window;
  var header = d.getElementById("cabecera");
  var toggle = d.querySelector(".menu-toggle");
  var mnav = d.getElementById("menu-movil");
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var anio = d.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();

  /* ---- Menú móvil: cortina con borde líquido (injerto pinned-slider-menu, de tricks-menu-slider) ----
     Cae desde arriba con el borde inferior "goteando" (Lottie original de 30 fps y 47 cuadros, lineal) y los
     enlaces suben enmascarados con escalonado de 0.15 s. Ease de la base (ix2); la subida pasa de expo.out 1.4 s
     a ix2 0.8 s, que llega al 90 % en el mismo tiempo. Sin GSAP: se muestra/oculta al instante (borde ya lleno). */
  var mBg = mnav && mnav.querySelector(".mnav__bg");
  var mIn = mnav && mnav.querySelector(".mnav__in");
  var mWave = mnav && mnav.querySelector(".mnav__wave path");
  var mItems = mnav ? [].slice.call(mnav.querySelectorAll(".mnav__mask")) : [];
  var edge = null, mTl = null;
  function waveD(s, q) { return "M0,0 H100 V" + s + " Q50," + q + " 0," + s + " Z"; }
  function buildEdge() {
    if (edge || !w.gsap || !mBg || !mIn || !mWave) return edge;
    var gsap = w.gsap, F = function (n) { return n / 30; };
    gsap.set(mBg, { yPercent: -100 });
    edge = gsap.timeline({ paused: true, defaults: { ease: "none" } })
      .fromTo(mWave, { attr: { d: waveD(0, 0) } }, { attr: { d: waveD(10.8, 29.2) }, duration: F(12) }) // goteo convexo
      .to(mWave, { attr: { d: waveD(20, 20) }, duration: F(8) })                                       // plano lleno
      .to({}, { duration: F(5) })
      .to(mWave, { attr: { d: waveD(10.8, -9.2) }, duration: F(12) })                                  // cóncavo
      .to(mWave, { attr: { d: waveD(0, 0) }, duration: F(8) })
      .to({}, { duration: F(2) });
    return edge;
  }
  function curtain(open) {
    var gsap = w.gsap;
    if (mTl) { mTl.kill(); mTl = null; }
    if (!buildEdge()) { mnav.hidden = !open; return; }
    if (reduce) {
      // movimiento reducido: fundido de 0.2 s, sin caída, sin onda y sin subida de enlaces
      gsap.set(mBg, { yPercent: 0 });
      edge.progress(0.5);
      gsap.set(mIn, { opacity: 1 });
      gsap.set(mItems, { yPercent: 0 });
      mTl = gsap.fromTo(mnav, { opacity: open ? 0 : 1 }, {
        opacity: open ? 1 : 0, duration: 0.2, ease: "none",
        onComplete: function () { mnav.hidden = !open; gsap.set(mnav, { clearProps: "opacity" }); }
      });
      return;
    }
    mTl = gsap.timeline({ defaults: { ease: easeIx2 } });
    if (open) {
      mTl.to(mBg, { yPercent: 0, duration: 0.7 }, 0)
        .fromTo(edge, { progress: 0 }, { progress: 0.5, duration: 0.8, ease: "none" }, 0)
        .fromTo(mIn, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, 0.4)
        .fromTo(mItems, { yPercent: 125 }, { yPercent: 0, duration: 0.8, stagger: 0.15 }, 0.3);
    } else {
      mTl.to(mIn, { opacity: 0, duration: 0.2, ease: "none" }, 0)
        .to(edge, { progress: 0.99, duration: 0.8, ease: "none" }, 0.2)
        .to(mBg, { yPercent: -100, duration: 0.7 }, 0.2)
        .call(function () { mnav.hidden = true; edge.progress(0); }, null, 1);
    }
  }
  function setMenu(open) {
    if (!toggle || !mnav) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    html.classList.toggle("menu-open", open);
    if (open) {
      mnav.hidden = false;
      showHeader(true);
      var first = mnav.querySelector("a");
      if (first) first.focus();
    }
    curtain(open);
  }
  if (toggle && mnav) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    mnav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
    });
    w.addEventListener("resize", function () { if (w.innerWidth > 1199 && toggle.getAttribute("aria-expanded") === "true") setMenu(false); });
  }

  /* ---- Tono del header según la sección que tiene debajo (sin cambiar fondo) ---- */
  var lightZones = [].slice.call(d.querySelectorAll("[data-tone='light']"));
  var probe = 45;
  function updateTone() {
    var light = false;
    for (var i = 0; i < lightZones.length; i++) {
      var r = lightZones[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { light = true; break; }
    }
    if (header) header.classList.toggle("is-light", light);
  }

  /* ---- Header: se oculta al bajar y vuelve con rebote al subir ---- */
  var hidden = false, lastY = w.pageYOffset;
  function showHeader(force) {
    if (!header || !w.gsap || reduce) return;
    if (hidden || force) {
      hidden = false;
      w.gsap.to(header, { y: 0, duration: 0.4, ease: "bounce.out", overwrite: true });
    }
  }
  function hideHeader() {
    if (!header || !w.gsap || reduce || hidden || html.classList.contains("menu-open")) return;
    hidden = true;
    w.gsap.to(header, { y: -140, duration: 0.5, ease: easeIx2, overwrite: true });
  }
  var easeIx2 = "power1.out";

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    w.requestAnimationFrame(function () {
      ticking = false;
      var y = w.pageYOffset;
      var offset = (d.documentElement.scrollHeight - w.innerHeight) * 0.01;
      if (y > lastY && y > offset) hideHeader();
      else if (y < lastY) showHeader(false);
      lastY = y;
      updateTone();
    });
  }
  w.addEventListener("scroll", onScroll, { passive: true });
  w.addEventListener("resize", updateTone);
  updateTone();

  /* ---- Movimiento con scroll (solo si GSAP cargó y no hay movimiento reducido) ---- */
  function initMotion() {
    if (reduce || !w.gsap || !w.ScrollTrigger) return;
    var gsap = w.gsap, ST = w.ScrollTrigger;
    gsap.registerPlugin(ST);
    if (w.CustomEase) {
      gsap.registerPlugin(w.CustomEase);
      w.CustomEase.create("ix2", "0.25,0.1,0.25,1"); // IX2 "ease"
      easeIx2 = "ix2";
    }
    html.classList.add("has-motion");

    var mm = gsap.matchMedia();
    mm.add({ desk: "(min-width: 761px)", mob: "(max-width: 760px)" }, function (ctx) {
      var k = ctx.conditions.desk ? 1 : 0.5;     // recorridos de parallax a la mitad en móvil
      var kc = ctx.conditions.desk ? 1 : 0.35;   // collage móvil: más corto para no tapar los titulares
      var smooth = 0.6;                          // equivalente al suavizado 50 de IX2

      // Hero: tres capas que se separan (rango top bottom → bottom top, keyframes 0% → 90%)
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".hero", start: "top bottom", end: "bottom top", scrub: smooth }
      })
        .fromTo(".sky--back", { y: 0 }, { y: 180 * k, duration: 0.9 }, 0)
        .fromTo(".sky--mid", { y: 0 }, { y: 90 * k, duration: 0.9 }, 0)
        .fromTo(".sky--front", { y: 100 * k }, { y: 60 * k, duration: 0.9 }, 0)
        .to({}, { duration: 0.1 });

      // Collage: ocho profundidades (+500 … −200 px), tres tarjetas fijas
      gsap.utils.toArray(".card[data-y]").forEach(function (card) {
        if (w.getComputedStyle(card).display === "none") return;
        gsap.fromTo(card, { y: 0 }, {
          y: parseFloat(card.getAttribute("data-y")) * kc,
          ease: "none",
          scrollTrigger: { trigger: ".collage", start: "top bottom", end: "bottom top", scrub: smooth }
        });
      });

      // Palabra gigante: de (x 20 %, y 10vh) a (x −100 %) con la misma entrada que antes ("top 40%" = 20 % del
      // rango de 200vh). La salida ya no es fija: termina cuando la palabra toca el borde inferior de la sección
      // y queda a 5vh del borde superior de la pantalla (en 200vh era "bottom 45%", casi lo mismo en escritorio).
      // Así la sección baja a 150vh sin recortar la palabra y sin la franja durazno vacía, sobre todo en móvil.
      var word = d.querySelector(".slide__word");
      var slide = d.querySelector(".slide");
      if (word && slide) {
        gsap.fromTo(word,
          { xPercent: 20, y: function () { return w.innerHeight * 0.1; } },
          {
            xPercent: -100, ease: "none",
            y: function () { return Math.max(w.innerHeight * 0.1, slide.offsetHeight - word.offsetHeight); },
            scrollTrigger: {
              trigger: slide, start: "top 40%", scrub: smooth, invalidateOnRefresh: true,
              end: function () { return "bottom " + Math.round(word.offsetHeight + w.innerHeight * 0.05) + "px"; }
            }
          });
      }
    });

    // Tarjetas del collage: microinteracción con rebote (injerto playful-micro-motion, de daily-direction).
    // Entrada con la firma elastic.out(1,0.3) en 1 s (receta 03) y amplitud pequeña para una clínica;
    // salida en 0.3 s con el ease de la base. Con mouse: al pasar; en táctil: un apretón al tocar.
    // Solo toca scale/rotation, así no choca con el parallax (y) de las mismas tarjetas.
    var bounce = "elastic.out(1,0.3)";
    gsap.utils.toArray(".collage .card").forEach(function (card, i) {
      var ico = card.querySelector(".tile__ico");
      var tilt = i % 2 ? 1.5 : -1.5;
      card.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        card.classList.add("is-up");
        gsap.to(card, { scale: 1.04, rotation: tilt, duration: 1, ease: bounce, overwrite: "auto" });
        if (ico) gsap.to(ico, { scale: 1.2, rotation: -10, duration: 1, ease: bounce, overwrite: "auto" });
      });
      card.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        card.classList.remove("is-up");
        gsap.to(card, { scale: 1, rotation: 0, duration: 0.3, ease: easeIx2, overwrite: "auto" });
        if (ico) gsap.to(ico, { scale: 1, rotation: 0, duration: 0.3, ease: easeIx2, overwrite: "auto" });
      });
      card.addEventListener("pointerup", function (e) {
        if (e.pointerType === "mouse") return;
        gsap.fromTo(card, { scale: 0.95 }, { scale: 1, duration: 1, ease: bounce, overwrite: "auto" });
        if (ico) gsap.fromTo(ico, { scale: 0.8 }, { scale: 1, duration: 1, ease: bounce, overwrite: "auto" });
      });
    });

    // Los rangos dependen de secciones de 150–250vh: recalcular cuando cargan imágenes y fuentes
    w.addEventListener("load", function () { ST.refresh(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ST.refresh(); });
  }

  if (d.readyState === "complete") initMotion();
  else w.addEventListener("DOMContentLoaded", initMotion);
})();
