/* En-tête, chaîne entraînée par le défilement, instruments du pupitre, vidéos, visionneuse. */
(() => {
  "use strict";
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fin = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ------------------------------------------------------------ en-tête */
  const entete = document.getElementById("entete");
  const ouverture = document.querySelector(".ouverture");
  if (entete && ouverture) {
    new IntersectionObserver(([e]) => entete.classList.toggle("clair", !e.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    }).observe(ouverture.querySelector("h1"));
  }

  /* ------------------------------------------------------------ chaîne à rouleaux */
  const chaine = document.getElementById("chaine");
  if (chaine && chaine.getContext) {
    const c = chaine.getContext("2d");
    let decal = window.scrollY, cible = decal, enCours = false, h = 0;
    const PAS = 17;
    const taille = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      h = innerHeight;
      chaine.width = 46 * dpr; chaine.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      dessin();
    };
    const plaque = (y1, y2, l) => {
      const r = l / 2;
      c.beginPath();
      c.arc(23, y1, r, Math.PI, 0);
      c.lineTo(23 + r * 0.72, (y1 + y2) / 2);
      c.lineTo(23 + r, y2);
      c.arc(23, y2, r, 0, Math.PI);
      c.lineTo(23 - r * 0.72, (y1 + y2) / 2);
      c.closePath();
    };
    function dessin() {
      c.clearRect(0, 0, 46, h);
      const d = -((decal * 0.6) % (2 * PAS));
      c.lineWidth = 1;
      // plaques intérieures
      for (let k = -2; k * PAS + d < h + PAS; k++) {
        const y = k * PAS + d;
        if ((k & 1) === 0) {
          plaque(y, y + PAS, 9);
          c.fillStyle = "rgba(120,128,136,.22)"; c.fill();
          c.strokeStyle = "rgba(120,128,136,.55)"; c.stroke();
        }
      }
      // plaques extérieures
      for (let k = -2; k * PAS + d < h + PAS; k++) {
        const y = k * PAS + d;
        if ((k & 1) !== 0) {
          plaque(y, y + PAS, 13);
          c.fillStyle = "rgba(150,158,166,.16)"; c.fill();
          c.strokeStyle = "rgba(120,128,136,.85)"; c.stroke();
        }
      }
      // rouleaux et axes
      for (let k = -2; k * PAS + d < h + PAS; k++) {
        const y = k * PAS + d;
        c.beginPath(); c.arc(23, y, 3.6, 0, Math.PI * 2);
        c.fillStyle = "#8a9299"; c.fill();
        c.beginPath(); c.arc(23, y, 1.3, 0, Math.PI * 2);
        c.fillStyle = "#3b4147"; c.fill();
      }
      // un taquet jaune tous les douze maillons
      for (let k = -24; k * PAS + d < h + PAS; k += 1) {
        const n = k + 2 * Math.floor((decal * 0.6) / (2 * PAS));
        if (((n % 12) + 12) % 12 === 0) {
          const y = k * PAS + d + PAS / 2;
          c.fillStyle = "#f3b900";
          c.fillRect(30, y - 4, 9, 8);
        }
      }
    }
    function avancer() {
      decal += (cible - decal) * 0.16;
      if (Math.abs(cible - decal) < 0.3) decal = cible;
      dessin();
      if (decal !== cible) requestAnimationFrame(avancer); else enCours = false;
    }
    addEventListener("scroll", () => {
      cible = window.scrollY;
      if (reduit) { decal = cible; dessin(); return; }
      if (!enCours) { enCours = true; requestAnimationFrame(avancer); }
    }, { passive: true });
    addEventListener("resize", taille);
    taille();
  }

  /* ------------------------------------------------------------ compteurs à rouleaux */
  function compteur(el, chiffres) {
    el.querySelectorAll(".rouleau").forEach((r) => r.remove());
    const bandes = [];
    for (let i = chiffres - 1; i >= 0; i--) {
      const r = document.createElement("span");
      r.className = "rouleau" + (i % 3 === 2 && i !== chiffres - 1 ? " ecart" : "");
      r.setAttribute("aria-hidden", "true");
      const b = document.createElement("span");
      b.className = "bande";
      b.innerHTML = "0123456789".split("").map((n) => `<span>${n}</span>`).join("") + "<span>0</span>";
      r.appendChild(b);
      el.appendChild(r);
      bandes.push({ b, rang: i });
    }
    // position de chaque rouleau pour une valeur continue, avec la retenue des compteurs mécaniques
    return (v) => {
      for (const { b, rang } of bandes) {
        const p = Math.pow(10, rang);
        let pos = Math.floor(v / p) % 10;
        if (rang === 0) pos = v % 10;
        else {
          const bas = v % p;
          pos += borne(bas - (p - 1), 0, 1);
        }
        b.style.transform = `translateY(${-pos * 1.18}em)`;
      }
    };
  }

  // compteur de l'animation d'ouverture
  const cl = document.getElementById("compteur-ligne");
  if (cl) {
    const regler = compteur(cl, +cl.dataset.chiffres || 5);
    let affiche = 0, voulu = 0, actif = false;
    regler(0);
    const tourner = () => {
      affiche += Math.max(0.04, (voulu - affiche) * 0.12);
      if (affiche >= voulu) { affiche = voulu; actif = false; }
      regler(affiche);
      if (actif) requestAnimationFrame(tourner);
    };
    addEventListener("boite-posee", (e) => {
      voulu = e.detail;
      if (reduit || voulu - affiche > 3) { affiche = voulu - (reduit ? 0 : 0.9); }
      if (!actif) { actif = true; requestAnimationFrame(tourner); }
    });
  }

  /* ------------------------------------------------------------ cadrans du pupitre */
  const NS = "http://www.w3.org/2000/svg";
  function cadran(el, { max, pas, chiffres, unite, bande }) {
    const cx = 100, cy = 96, r = 78;
    const a0 = -225, a1 = 45; // degrés, 0 = vers la droite
    const ang = (v) => ((a0 + (a1 - a0) * (v / max)) * Math.PI) / 180;
    const pt = (v, rr) => [cx + rr * Math.cos(ang(v)), cy + rr * Math.sin(ang(v))];
    let s = `<svg viewBox="0 0 200 192" xmlns="${NS}" aria-hidden="true">`;
    s += `<defs><radialGradient id="g-${unite}" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#f6f5ef"/><stop offset="1" stop-color="#dcdbd3"/></radialGradient></defs>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r + 12}" fill="#15181b"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="none" stroke="#5d656d" stroke-width="3"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="url(#g-${unite})"/>`;
    if (bande) {
      const [b0, b1] = bande;
      const [x0, y0] = pt(b0, r - 4), [x1, y1] = pt(b1, r - 4);
      const grand = (b1 - b0) / max * 270 > 180 ? 1 : 0;
      s += `<path d="M${x0} ${y0} A${r - 4} ${r - 4} 0 ${grand} 1 ${x1} ${y1}" fill="none" stroke="#f3b900" stroke-width="7"/>`;
    }
    for (let v = 0; v <= max + 1e-6; v += pas / 2) {
      const majeur = Math.abs(v / pas - Math.round(v / pas)) < 1e-6;
      const [x0, y0] = pt(v, r);
      const [x1, y1] = pt(v, r - (majeur ? 12 : 6));
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#202326" stroke-width="${majeur ? 2 : 1}"/>`;
    }
    for (const v of chiffres) {
      const [x, y] = pt(v, r - 24);
      s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-family="Archivo, sans-serif" font-weight="600" fill="#202326">${v}</text>`;
    }
    s += `<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="10" font-style="italic" font-family="Archivo, sans-serif" fill="#55595e">${unite}</text>`;
    s += `<g class="aiguille"><path d="M${cx - 3} ${cy + 12} L${cx} ${cy - r + 10} L${cx + 3} ${cy + 12} Z" fill="#c8331f"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="7" fill="#202326"/><circle cx="${cx}" cy="${cy}" r="2.4" fill="#9aa1a7"/></g>`;
    s += `<path d="M${cx - r} ${cy - 10} A${r + 5} ${r + 5} 0 0 1 ${cx + r * 0.6} ${cy - r * 0.75}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="10" stroke-linecap="round" opacity=".35"/>`;
    s += `</svg>`;
    el.innerHTML = s;
    const aiguille = el.querySelector(".aiguille");
    return (v) => {
      const deg = a0 + (a1 - a0) * (borne(v, -max * 0.02, max * 1.02) / max) + 90;
      aiguille.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);
    };
  }

  const pupitre = document.querySelector(".pupitre");
  if (pupitre) {
    const rend = pupitre.querySelector('[data-cadran="rendement"]');
    const cad = pupitre.querySelector('[data-cadran="cadence"]');
    const rec = pupitre.querySelector(".compteur-record");
    const fixeR = cadran(rend, { max: 100, pas: 10, chiffres: [0, 20, 40, 60, 80, 100], unite: "%" });
    const fixeC = cadran(cad, { max: 700, pas: 100, chiffres: [0, 100, 200, 300, 400, 500, 600, 700], unite: "boîtes/min", bande: [300, 600] });
    const fixeRec = compteur(rec, 6);
    fixeR(0); fixeC(0); fixeRec(0);
    let t0 = null, vu = false, cadVal = 0, cadVit = 0;
    const etape = (t) => {
      if (!vu) return;
      if (t0 === null) t0 = t;
      const s = (t - t0) / 1000;
      // rendement : aiguille amortie qui se pose sur 80 %
      const z = 0.45, w = 6;
      const wd = w * Math.sqrt(1 - z * z);
      fixeR(80 * (1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * s))));
      // cadence : l'aiguille vit entre 300 et 600
      const but = s < 0.4 ? 0 : 450 + 105 * Math.sin(s * 0.55) + 32 * Math.sin(s * 1.9 + 1) + 10 * Math.sin(s * 7.3);
      cadVit += ((but - cadVal) * 18 - cadVit * 6.5) / 60;
      cadVal += cadVit / 60;
      fixeC(cadVal);
      // record : 120 000, les rouleaux ralentissent à la fin
      const p = Math.min(1, s / 2.6);
      fixeRec(Math.min(120000, 120000 * (1 - Math.pow(1 - p, 4))));
      requestAnimationFrame(etape);
    };
    if (reduit) { fixeR(80); fixeC(450); fixeRec(120000); }
    else {
      new IntersectionObserver(([e]) => {
        const avant = vu;
        vu = e.isIntersecting;
        if (vu && !avant) requestAnimationFrame(etape);
      }, { threshold: 0.12 }).observe(pupitre);
    }
  }

  /* ------------------------------------------------------------ vidéos des planches */
  const videos = [...document.querySelectorAll(".ouvrir video")];
  const jouer = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  if (fin) {
    for (const v of videos) {
      const b = v.closest(".ouvrir");
      b.addEventListener("mouseenter", () => jouer(v));
      b.addEventListener("mouseleave", () => v.pause());
      b.addEventListener("focus", () => jouer(v));
      b.addEventListener("blur", () => v.pause());
    }
  }
  // les grandes vidéos de tête de chapitre, et toutes les vidéos sur téléphone, tournent quand elles sont bien visibles
  if (!reduit) {
    const auto = videos.filter((v) => !fin || v.closest(".vedette"));
    const io = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (e.intersectionRatio >= 0.6) jouer(e.target); else e.target.pause();
      }
    }, { threshold: [0, 0.6, 1] });
    auto.forEach((v) => io.observe(v));
  }

  /* ------------------------------------------------------------ visionneuse */
  const dlg = document.getElementById("visionneuse");
  const pieces = JSON.parse(document.getElementById("pieces").textContent);
  if (!dlg || !dlg.showModal) return;
  const vue = document.getElementById("vue");
  const loupe = document.getElementById("loupe");
  const porte = document.getElementById("porte-media");
  const croix = document.getElementById("v-croix");
  const btLoupe = document.getElementById("v-loupe");
  let courant = 0, media = null, loupeActive = fin;
  btLoupe.setAttribute("aria-pressed", String(loupeActive));
  const ZOOM = 2.6;

  function montrer(i) {
    courant = (i + pieces.length) % pieces.length;
    const p = pieces[courant];
    if (media) { if (media.tagName === "VIDEO") media.pause(); media.remove(); }
    if (p.type === "photo") {
      media = new Image();
      media.src = p.grand;
      media.alt = p.titre;
      media.decoding = "async";
    } else {
      media = document.createElement("video");
      media.src = p.src;
      media.poster = p.affiche;
      media.controls = true;
      media.playsInline = true;
      media.autoplay = true;
    }
    porte.insertBefore(media, croix);
    document.getElementById("c-titre").textContent = p.titre;
    document.getElementById("c-ligne").textContent = p.ligne;
    document.getElementById("c-poste").textContent = p.poste;
    document.getElementById("c-folio").textContent = `${p.rep} / ${pieces.length}`;
    document.getElementById("c-texte").textContent = p.texte;
    btLoupe.disabled = p.type !== "photo";
    loupe.style.display = "none";
    // précharge la suivante
    const s = pieces[(courant + 1) % pieces.length];
    if (s.type === "photo") { const im = new Image(); im.src = s.grand; }
  }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest(".ouvrir");
    if (!b) return;
    montrer(+b.dataset.i);
    videos.forEach((v) => v.pause());
    dlg.showModal();
  });
  document.getElementById("v-prec").addEventListener("click", () => montrer(courant - 1));
  document.getElementById("v-suiv").addEventListener("click", () => montrer(courant + 1));
  document.getElementById("v-fermer").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    if (media) { if (media.tagName === "VIDEO") media.pause(); media.remove(); media = null; }
  });
  dlg.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft") { montrer(courant - 1); ev.preventDefault(); }
    if (ev.key === "ArrowRight") { montrer(courant + 1); ev.preventDefault(); }
  });
  btLoupe.addEventListener("click", () => {
    loupeActive = !loupeActive;
    btLoupe.setAttribute("aria-pressed", String(loupeActive));
    if (!loupeActive) loupe.style.display = "none";
  });

  // loupe : grossissement sous le curseur, avec réticule et graduations
  croix.addEventListener("click", () => dlg.close());
  vue.addEventListener("pointermove", (ev) => {
    if (ev.target.closest(".croix")) { loupe.style.display = "none"; return; }
    if (!loupeActive || ev.pointerType !== "mouse" || !media || media.tagName !== "IMG") return;
    const r = media.getBoundingClientRect();
    const x = ev.clientX - r.left, y = ev.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) { loupe.style.display = "none"; return; }
    const v = vue.getBoundingClientRect();
    const L = loupe.offsetWidth || 210;
    loupe.style.display = "block";
    loupe.style.transform = `translate(${ev.clientX - v.left - L / 2}px, ${ev.clientY - v.top - L / 2}px)`;
    loupe.style.backgroundImage = `url("${media.currentSrc || media.src}")`;
    loupe.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px`;
    loupe.style.backgroundPosition = `${-(x * ZOOM - L / 2)}px ${-(y * ZOOM - L / 2)}px`;
  });
  vue.addEventListener("pointerleave", () => { loupe.style.display = "none"; });

  // balayage sur écran tactile
  let x0 = null;
  vue.addEventListener("pointerdown", (ev) => { if (ev.pointerType !== "mouse") x0 = ev.clientX; });
  vue.addEventListener("pointerup", (ev) => {
    if (x0 === null) return;
    const dx = ev.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 60 && (!media || media.tagName !== "VIDEO" || Math.abs(dx) > 120)) montrer(courant + (dx < 0 ? 1 : -1));
  });
})();
