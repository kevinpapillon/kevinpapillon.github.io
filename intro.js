/* Arrivée sur le site : le plan d'une boîte se trace, avec ses cotes, le serti et la soudure,
   le compteur monte à 100 %, puis on plonge dans l'ouverture de la boîte.
   Une fois par visite, jamais si le visiteur a demandé moins d'animations ; un clic ou une touche passe. */
(() => {
  "use strict";
  const html = document.documentElement;
  const el = document.getElementById("intro");
  if (!el) return;
  if (!html.classList.contains("intro-on") || !el.animate) { html.classList.remove("intro-on"); el.remove(); return; }
  try { sessionStorage.setItem("kp-intro", "1"); } catch (e) {}

  const NS = "http://www.w3.org/2000/svg";
  const W = innerWidth, H = innerHeight;
  const etroit = W < 640;
  const rx = Math.min(W * (etroit ? 0.2 : 0.12), H * 0.16, 128);
  const ry = rx * 0.3;
  const h = rx * 3;                       // une boîte Ø 73 × 110 : hauteur ≈ 1,5 diamètre
  const cx = W / 2;
  const yH = H * (etroit ? 0.38 : 0.44) - h / 2;   // centre de l'ouverture
  const yB = yH + h;
  const s = 1.06 * Math.hypot(Math.max(cx, W - cx) / rx, Math.max(yH, H - yH) / ry);

  const E = (x, y, a, b) => `M${x - a} ${y} A${a} ${b} 0 1 0 ${x + a} ${y} A${a} ${b} 0 1 0 ${x - a} ${y}`;
  const avant = (x, y, a, b) => `M${x - a} ${y} A${a} ${b} 0 0 0 ${x + a} ${y}`;
  const arriere = (x, y, a, b) => `M${x - a} ${y} A${a} ${b} 0 0 1 ${x + a} ${y}`;
  const fleche = (x, y, ang) => {
    const L = 7, l = 2.6, c = Math.cos(ang), sn = Math.sin(ang);
    return `M${x} ${y} L${x - L * c - l * sn} ${y - L * sn + l * c} L${x - L * c + l * sn} ${y - L * sn - l * c} Z`;
  };
  const yCote = yH - ry - 34, xCote = cx + rx + (etroit ? 26 : 44);
  const xRappel = cx - rx - (etroit ? 34 : 70);

  el.innerHTML = `
<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" aria-hidden="true">
  <defs>
    <pattern id="i-grille" width="28" height="28" patternUnits="userSpaceOnUse">
      <rect width="28" height="28" fill="#1d2125"/><path d="M28 0H0V28" fill="none" stroke="rgba(255,255,255,.028)"/>
    </pattern>
    <mask id="i-trou" maskUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}">
      <rect x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" fill="#fff"/>
      <ellipse id="i-trou-e" cx="${cx}" cy="${yH}" rx="${rx}" ry="${ry}" fill="#000"/>
    </mask>
  </defs>
  <g class="i-scene">
    <rect x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" fill="url(#i-grille)" mask="url(#i-trou)"/>
    <ellipse class="i-dedans" cx="${cx}" cy="${yH}" rx="${rx}" ry="${ry}" fill="#111417"/>
    <g class="i-dessin" fill="none" stroke="#cfd6dc" stroke-width="1.3" stroke-linecap="round">
      <line class="i-axe" x1="${cx}" y1="${yH - ry - 52}" x2="${cx}" y2="${yB + ry + 30}" stroke="#7d868f" stroke-width="1" stroke-dasharray="16 4 2 4"/>
      <path class="i-trace" d="M${cx - rx} ${yH} V${yB} M${cx + rx} ${yH} V${yB}"/>
      <path class="i-trace" d="${E(cx, yH, rx, ry)}"/>
      <path class="i-trace" d="${avant(cx, yB, rx, ry)}"/>
      <path class="i-cache" d="${arriere(cx, yB, rx, ry)}" stroke="#7d868f" stroke-dasharray="5 4"/>
      <path class="i-trace i-serti" d="${E(cx, yH - 3, rx + 3.5, ry + 1.2)}" stroke="#dcb860"/>
      <path class="i-trace i-serti" d="${avant(cx, yB + 3, rx + 3.5, ry + 1.2)}" stroke="#dcb860"/>
      <path class="i-trace i-soudure" d="M${cx + rx * 0.42} ${yH + ry * 0.9} V${yB + ry * 0.9}" stroke="#dcb860" stroke-width="1.6"/>
      <circle class="i-etincelle" cx="${cx + rx * 0.42}" cy="${yH + ry * 0.9}" r="3.2" fill="#fff3c4" stroke="none"/>
      <g class="i-cotes" stroke="#9aa4ad" stroke-width="1">
        <path class="i-trace" d="M${cx - rx} ${yH - ry - 8} V${yCote - 6} M${cx + rx} ${yH - ry - 8} V${yCote - 6}"/>
        <path class="i-trace" d="M${cx - rx} ${yCote} H${cx + rx}"/>
        <path class="i-trace" d="M${cx + rx + 8} ${yH} H${xCote + 6} M${cx + rx + 8} ${yB} H${xCote + 6}"/>
        <path class="i-trace" d="M${xCote} ${yH} V${yB}"/>
        <g class="i-texte" fill="#9aa4ad" stroke="none">
          <path d="${fleche(cx - rx, yCote, Math.PI)}"/><path d="${fleche(cx + rx, yCote, 0)}"/>
          <path d="${fleche(xCote, yH, -Math.PI / 2)}"/><path d="${fleche(xCote, yB, Math.PI / 2)}"/>
        </g>
      </g>
      <g class="i-texte" fill="#cfd6dc" stroke="none" font-family="Archivo, system-ui, sans-serif" font-style="italic" style="font-stretch:75%" font-size="${etroit ? 13 : 15}">
        <text x="${cx}" y="${yCote - 7}" text-anchor="middle">Ø 73</text>
        <text x="${xCote + 9}" y="${(yH + yB) / 2 + 5}">110</text>
      </g>
      <g class="i-rappels" stroke="#9aa4ad" stroke-width="1">
        <path d="M${cx - rx - 4} ${yH - 2} L${xRappel + 6} ${yH - ry - 6}"/>
        <path d="M${cx + rx * 0.42 - 2} ${(yH + yB) / 2 + 20} L${xRappel + 6} ${(yH + yB) / 2 + 34}"/>
        <path d="M${cx - rx * 0.6} ${yB + ry * 0.8 + 3} L${xRappel + 6} ${yB + ry + 22}"/>
        <g fill="#dcb860" stroke="none" font-family="Archivo, system-ui, sans-serif" font-style="italic" style="font-stretch:75%" font-size="${etroit ? 13 : 15}" text-anchor="end">
          <text x="${xRappel}" y="${yH - ry - 2}">serti</text>
          <text x="${xRappel}" y="${(yH + yB) / 2 + 38}">soudure</text>
          <text x="${xRappel}" y="${yB + ry + 26}">fond</text>
        </g>
      </g>
    </g>
  </g>
</svg>
<div class="intro-cartouche">
  <div class="ic-nom">Kevin Papillon</div>
  <div class="ic-metier">Conducteur de ligne et mécanicien régleur</div>
  <div class="ic-compteur"><span class="compteur" id="intro-compteur"></span><span class="ic-pc">%</span></div>
</div>`;
  el.classList.add("pret");

  /* ------------------------------------------------------------ minutage (millisecondes) */
  const q = (s) => el.querySelector(s);
  const qa = (s) => [...el.querySelectorAll(s)];
  const anims = [];
  const A = (cible, images, debut, duree, easing = "cubic-bezier(.65,0,.35,1)") => {
    const a = cible.animate(images, { delay: debut, duration: duree, easing, fill: "both" });
    anims.push(a);
    return a;
  };
  const tracer = (p, debut, duree) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = `${L} ${L}`;
    A(p, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], debut, duree);
  };

  A(q(".i-axe"), [{ opacity: 0, transform: "scaleY(0)" }, { opacity: 1, transform: "scaleY(1)" }], 0, 520);
  q(".i-axe").style.transformOrigin = `${cx}px ${(yH + yB) / 2}px`;
  const traits = qa(".i-dessin > .i-trace");
  tracer(traits[0], 120, 620);           // côtés
  tracer(traits[1], 260, 640);           // ouverture
  tracer(traits[2], 320, 560);           // fond, partie vue
  A(q(".i-cache"), [{ opacity: 0 }, { opacity: 1 }], 700, 260);
  qa(".i-serti").forEach((p, i) => tracer(p, 760 + i * 80, 420));
  tracer(q(".i-soudure"), 860, 420);
  A(q(".i-etincelle"), [
    { opacity: 0, transform: "translateY(0)" },
    { opacity: 1, transform: "translateY(0)", offset: 0.05 },
    { opacity: 1, transform: `translateY(${h * 0.98}px)`, offset: 0.95 },
    { opacity: 0, transform: `translateY(${h}px)` },
  ], 860, 420, "linear");
  qa(".i-cotes .i-trace").forEach((p, i) => tracer(p, 1020 + i * 70, 340));
  qa(".i-texte").forEach((g) => A(g, [{ opacity: 0 }, { opacity: 1 }], 1260, 300, "ease"));
  A(q(".i-rappels"), [{ opacity: 0, transform: "translateX(8px)" }, { opacity: 1, transform: "none" }], 1320, 380, "ease-out");
  const cart = q(".intro-cartouche");
  A(cart, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], 180, 480, "cubic-bezier(.2,.8,.2,1)");

  // révélation : l'intérieur de la boîte s'ouvre sur la page, le dessin s'efface, on plonge dans l'ouverture
  const REVEL = 2000, ZOOM = 2150, FIN = 3250;
  A(q(".i-dedans"), [{ opacity: 1 }, { opacity: 0 }], REVEL, 320, "ease");
  A(q(".i-dessin"), [{ opacity: 1 }, { opacity: 0 }], ZOOM + 60, 380, "ease");
  A(cart, [{ opacity: 1 }, { opacity: 0 }], ZOOM - 100, 260, "ease").effect.updateTiming({ fill: "forwards" });

  // la plongée : l'ouverture s'agrandit (le fond, lui, ne bouge pas, comme le fond du site),
  // le dessin grossit en s'effaçant, et la page, plus loin derrière, avance jusqu'à sa vraie taille
  const page = document.querySelector("main");
  const trou = q("#i-trou-e"), dedans = q(".i-dedans"), dessin = q(".i-dessin");
  const M0 = 0.62;
  const yPage = yH + scrollY;
  const entreSort = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  page.style.transformOrigin = `${cx}px ${yPage}px`;
  page.style.willChange = "transform";
  function plongee(t) {
    const p = Math.max(0, Math.min(1, (t - ZOOM) / (FIN - ZOOM)));
    const S = 1 + (s - 1) * Math.pow(p, 2.6);
    trou.setAttribute("rx", rx * S); trou.setAttribute("ry", ry * S);
    dedans.setAttribute("rx", rx * S); dedans.setAttribute("ry", ry * S);
    dessin.setAttribute("transform", `translate(${cx} ${yH}) scale(${S}) translate(${-cx} ${-yH})`);
    const m = M0 + (1 - M0) * entreSort(p);
    page.style.transform = m >= 0.9999 ? "" : `scale(${m})`;
  }
  plongee(0);

  /* ------------------------------------------------------------ compteur à rouleaux */
  const cpt = q("#intro-compteur");
  const bandes = [2, 1, 0].map((rang) => {
    const r = document.createElement("span");
    r.className = "rouleau";
    const b = document.createElement("span");
    b.className = "bande";
    b.innerHTML = "0123456789".split("").map((n) => `<span>${n}</span>`).join("") + "<span>0</span>";
    r.appendChild(b);
    cpt.appendChild(r);
    return { b, rang };
  });
  const regler = (v) => {
    for (const { b, rang } of bandes) {
      const p = 10 ** rang;
      let pos = rang === 0 ? v % 10 : Math.floor(v / p) % 10 + Math.max(0, Math.min(1, (v % p) - (p - 1)));
      if (v >= 100 && rang === 2) pos = 1;
      b.style.transform = `translateY(${-pos * 1.18}em)`;
    }
  };
  const valeur = (t) => {
    const p = Math.max(0, Math.min(1, t / 1750));
    return 100 * (1 - Math.pow(1 - p, 2.2));
  };

  /* ------------------------------------------------------------ déroulement */
  let fini = false;
  const finir = () => {
    if (fini) return;
    fini = true;
    anims.forEach((a) => a.cancel());
    page.style.transform = ""; page.style.transformOrigin = ""; page.style.willChange = "";
    html.classList.remove("intro-on");
    el.remove();
  };
  el.addEventListener("click", finir);
  addEventListener("keydown", finir, { once: true });

  // page d'essai locale : ?intro&t=1200 fige l'intro à cet instant
  const fige = /[?&]t=(\d+)/.exec(location.search);
  if (fige) {
    const t = +fige[1];
    anims.forEach((a) => { a.pause(); a.currentTime = t; });
    regler(valeur(t));
    plongee(t);
    return;
  }
  const t0 = performance.now();
  (function compte(t) {
    if (fini) return;
    const e = t - t0;
    regler(valeur(e));
    plongee(e);
    if (e < FIN) requestAnimationFrame(compte);
  })(t0);
  setTimeout(finir, FIN + 30);
})();
