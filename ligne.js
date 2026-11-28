/* Animation d'ouverture : une ligne de boîtes métalliques entraînée par une croix de Malte.
   Le convoyeur avance d'un pas à chaque tour de la manivelle, puis reste à l'arrêt pendant
   que les postes travaillent : formage, soudure, rétreint, sertissage, palettisation. */
(() => {
  "use strict";
  const cv = document.getElementById("ligne");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const C = {
    fond: "#1d2125",
    trait: "#59626b",
    clair: "#8d969f",
    texte: "#a9b2ba",
    laiton: "#dcb860",
    laitonFonce: "#8e7537",
    vert: "#33b07b",
    jaune: "#ffcf3a",
    chaud: "#fff3c4",
    bois: "#9b7a55",
  };

  const lisse = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ent = (q, a, b) => lisse((q - a) / (b - a)); // progression lissée de q entre a et b
  const melange = (a, b, t) => a + (b - a) * t;
  function couleur(c1, c2, t) {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return `rgb(${a.map((v, i) => Math.round(melange(v, b[i], t))).join(",")})`;
  }

  let W = 0, H = 0, g = null;
  let cycle = 20.0;            // phase continue : un cycle = une boîte
  let cadence = 40;            // boîtes par minute
  let place = 0;               // boîtes posées sur la palette depuis l'arrivée
  const base = Math.floor(cycle - 0.57);
  let dernier = null, visible = true, etincelles = [];

  function mesurer() {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    geometrie();
    if (reduit) dessiner(0);
  }

  function geometrie() {
    const etroit = W < 640;
    const N = etroit ? 5 : 7;
    const S = etroit ? { forme: 0, soude: 1, retreint: 2, serti: 3, sortie: 4 }
                     : { forme: 0, soude: 1, retreint: 3, serti: 5, sortie: 6 };
    const palW = Math.min(W * (etroit ? 0.26 : 0.21), 250);
    const x0 = W * (etroit ? 0.14 : 0.1);
    const x1 = W - palW - W * 0.05;
    const P = (x1 - x0) / N;
    const canW = Math.min(P * 0.5, H * 0.16);
    const canH = canW * 1.22;
    const ry = canW * 0.17;
    const yC = H * 0.64;
    const sol = H * 0.94;
    const parCouche = 4, couches = 3;
    const sP = Math.min(0.82, (palW * 0.9) / (parCouche * canW * 1.06));
    const cwP = canW * sP, chP = canH * sP;
    const palX = x1 + W * 0.03;
    const palDessus = sol - 13;
    const a = Math.max(9, Math.min(34, P * 0.3, (sol - yC - 30) / 2.5)); // rayon de manivelle
    const Cg = a * Math.SQRT2;
    const yG = yC + 24 + a * 1.05;
    const xG = x0 + P * 0.35 + a * 0.2;
    g = {
      etroit, N, S, P, x0, x1, canW, canH, ry, yC, sol, palW, palX, palDessus, parCouche, couches,
      cap: parCouche * couches, sP, cwP, chP, a, Cg,
      croix: { x: xG + Cg * 0.5, y: yG }, mani: { x: xG + Cg * 0.5 - Cg, y: yG },
      rail: Math.max(10, H * 0.07),
      haut: H * 0.12,
    };
  }

  const xEmplacement = (u) => g.x0 + g.P * (u + 0.5);

  /* ------------------------------------------------------------ cinématique */
  function etat() {
    const k = Math.floor(cycle);
    const f = cycle - k;
    const arret = f < 0.75;
    const q = arret ? f / 0.75 : 1;
    // croix de Malte à 4 fentes : la manivelle tourne d'un quart de tour pendant l'entraînement
    const psi = (f - 0.75) * 2 * Math.PI - Math.PI / 4;
    let e = 0;
    if (!arret) {
      const beta = Math.atan2(g.a * Math.sin(psi), g.Cg - g.a * Math.cos(psi));
      e = borne((beta + Math.PI / 4) / (Math.PI / 2));
    }
    return { k, f, arret, q, e, p: k + e, psi };
  }

  /* ------------------------------------------------------------ dessin d'une boîte */
  function boite(cx, yb, w, h, o) {
    const rx = w / 2, ry = g.ry * (w / g.canW);
    const col = o.col || 0;
    const rxH = rx * (1 - 0.13 * col);
    const yT = yb - h;
    const epaule = h * 0.12 * col;
    const forme = o.forme === undefined ? 1 : o.forme;
    ctx.save();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = C.laiton;

    const ext = Math.PI * forme;
    const a0 = Math.PI / 2 - ext, a1 = Math.PI / 2 + ext;
    if (forme < 0.5) {
      // la tôle commence à s'enrouler autour du mandrin : on ne voit que l'avant
      ctx.beginPath();
      ctx.ellipse(cx, yT, rx, ry, 0, a0, a1);
      ctx.lineTo(cx + rx * Math.cos(a1), yb + ry * Math.sin(a1));
      ctx.ellipse(cx, yb, rx, ry, 0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = "rgba(220,184,96,.10)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // corps
    const grad = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    grad.addColorStop(0, "rgba(220,184,96,.05)");
    grad.addColorStop(0.32, "rgba(255,236,170,.22)");
    grad.addColorStop(0.55, "rgba(220,184,96,.08)");
    grad.addColorStop(1, "rgba(120,96,40,.14)");
    ctx.beginPath();
    ctx.moveTo(cx - rxH, yT);
    ctx.lineTo(cx - rx, yT + epaule);
    ctx.lineTo(cx - rx, yb);
    ctx.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, yT + epaule);
    ctx.lineTo(cx + rxH, yT);
    ctx.ellipse(cx, yT, rxH, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - rxH, yT); ctx.lineTo(cx - rx, yT + epaule); ctx.lineTo(cx - rx, yb);
    ctx.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, yT + epaule); ctx.lineTo(cx + rxH, yT);
    ctx.stroke();

    // soudure : ligne verticale qui tourne avec la boîte pendant le sertissage
    const rot = o.rot || 0;
    if (forme >= 1 && Math.cos(rot) > 0.05) {
      const xs = cx + rx * Math.sin(rot);
      const haut = yT + ry * Math.cos(rot) * 0.9 + epaule * 0.6, bas = yb + ry * Math.cos(rot) * 0.9;
      const fait = o.soude === undefined ? 0 : o.soude;
      const ys = melange(haut, bas, fait);
      if (fait < 1) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(141,150,159,.8)";
        ctx.beginPath(); ctx.moveTo(xs, ys); ctx.lineTo(xs, bas); ctx.stroke();
        ctx.restore();
      }
      if (fait > 0) {
        const chaleur = o.chaleur || 0;
        ctx.save();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = chaleur > 0 ? couleur("#8e7537", "#fff3c4", chaleur) : C.laitonFonce;
        if (chaleur > 0.3) { ctx.shadowColor = "#ffcf3a"; ctx.shadowBlur = 10 * chaleur; }
        ctx.beginPath(); ctx.moveTo(xs, haut); ctx.lineTo(xs, ys); ctx.stroke();
        ctx.restore();
      }
    }

    if (forme < 1) {
      // presque fermée : il reste un jour à l'arrière, entre les deux bords de la tôle
      ctx.beginPath();
      ctx.ellipse(cx, yT, rxH, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#15181b";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, yT, rxH, ry, 0, a0, a1);
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha *= 0.55;
      for (const a of [a0, a1]) {
        ctx.beginPath();
        ctx.moveTo(cx + rx * Math.cos(a), yT + ry * Math.sin(a));
        ctx.lineTo(cx + rx * Math.cos(a), yb + ry * Math.sin(a));
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
      return;
    }

    // ouverture ou couvercle
    ctx.beginPath();
    ctx.ellipse(cx, yT, rxH, ry, 0, 0, Math.PI * 2);
    if (o.couvercle) {
      ctx.fillStyle = "#4a4436";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, yT + 1, rxH * 0.78, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(220,184,96,.55)";
      ctx.stroke();
      if (o.serti > 0) {
        ctx.lineWidth = 1 + 1.6 * o.serti;
        ctx.strokeStyle = C.laiton;
        ctx.beginPath();
        ctx.ellipse(cx, yT - 1, rxH + 1, ry + 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#15181b";
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------ éléments fixes */
  function trait(x1, y1, x2, y2, c = C.trait, l = 1) {
    ctx.strokeStyle = c; ctx.lineWidth = l;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function etiquette(txt, x, y, xv, yv) {
    ctx.save();
    ctx.font = `italic 500 ${g.etroit ? 11 : 13}px Archivo, system-ui, sans-serif`;
    ctx.fontStretch = "condensed";
    ctx.fillStyle = C.texte;
    ctx.textAlign = "center";
    ctx.fillText(txt, x, y);
    if (xv !== undefined) {
      ctx.strokeStyle = "rgba(141,150,159,.55)";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(xv, yv); ctx.stroke();
      ctx.beginPath(); ctx.arc(xv, yv, 1.6, 0, Math.PI * 2); ctx.fillStyle = C.clair; ctx.fill();
    }
    ctx.restore();
  }

  function sol() {
    trait(0, g.sol, W, g.sol, C.trait, 1);
    ctx.save();
    ctx.strokeStyle = "rgba(89,98,107,.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 4; x < W; x += 11) { ctx.moveTo(x, g.sol); ctx.lineTo(x - 7, g.sol + 7); }
    ctx.stroke();
    ctx.restore();
  }

  function pignon(x, y, r, ang, dents = 10) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.strokeStyle = C.clair; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < dents; i++) {
      const a0 = (i / dents) * Math.PI * 2, a1 = ((i + 0.5) / dents) * Math.PI * 2;
      ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
      ctx.lineTo(Math.cos(a0) * (r + 3), Math.sin(a0) * (r + 3));
      ctx.lineTo(Math.cos(a1) * (r + 3), Math.sin(a1) * (r + 3));
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function convoyeur(s) {
    const xa = g.x0 - g.P * 0.2, xb = g.x1 + g.P * 0.12;
    const yA = g.yC + 5, yR = g.yC + 19, r = 7;
    const avance = s.p * g.P;
    // brins de chaîne
    ctx.save();
    ctx.strokeStyle = C.vert; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xa, g.yC); ctx.lineTo(xb, g.yC); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xa, yA + r * 0.5 + 6); ctx.lineTo(xb, yA + r * 0.5 + 6); ctx.stroke();
    ctx.strokeStyle = "rgba(51,176,123,.55)";
    ctx.beginPath(); ctx.moveTo(xa, yR + 5); ctx.lineTo(xb, yR + 5); ctx.stroke();
    // maillons qui défilent
    const pas = 9;
    ctx.fillStyle = "rgba(51,176,123,.8)";
    const d = ((avance % pas) + pas) % pas;
    for (let x = xa + d; x < xb; x += pas) ctx.fillRect(x, g.yC + 2, 1.4, 6);
    for (let x = xb - d; x > xa; x -= pas) ctx.fillRect(x, yR + 2, 1.2, 3);
    // taquets derrière chaque boîte
    ctx.fillStyle = C.vert;
    for (let u = -1; u <= g.N; u++) {
      const x = g.x0 + g.P * (u + (s.p % 1) + 0.5) - g.canW * 0.62;
      if (x > xa + 3 && x < xb - 3) ctx.fillRect(x - 1.5, g.yC - 6, 3, 6);
    }
    ctx.restore();
    pignon(xa, yA + 7, r, avance / r);
    pignon(xb, yA + 7, r, avance / r);
    return { xa, ya: yA + 7, r };
  }

  function croixDeMalte(s, tete) {
    const { a, Cg } = g;
    const M = g.mani, X = g.croix;
    const phi = (s.f - 0.75) * 2 * Math.PI - Math.PI / 4;
    // manivelle : disque de verrouillage avec son dégagement, et le doigt
    ctx.save();
    ctx.strokeStyle = C.clair; ctx.lineWidth = 1.1;
    ctx.translate(M.x, M.y);
    ctx.rotate(phi);
    const rv = a * 0.62;
    ctx.beginPath();
    ctx.arc(0, 0, rv, 0.95, Math.PI * 2 - 0.95);
    ctx.arc(rv * 1.35, 0, rv * 0.72, Math.PI + 1.25, Math.PI - 1.25, true);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(a, 0, 2.6, 0, Math.PI * 2); ctx.fillStyle = C.jaune; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fillStyle = C.clair; ctx.fill();
    ctx.restore();

    // croix : quatre fentes, et entre elles les creux qui épousent le disque de verrouillage
    const theta = -(s.k + (s.arret ? 0 : s.e)) * (Math.PI / 2);
    const R = a * 1.02, fente = Math.max(2.2, a * 0.12), fond = Math.max(fente + 2, Cg - a - 1);
    const rL = a * 0.62 + 1.5;
    const sigma = Math.asin(fente / R);
    const delta = Math.acos((R * R + Cg * Cg - rL * rL) / (2 * R * Cg));
    const norm = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    ctx.save();
    ctx.translate(X.x, X.y);
    ctx.rotate(theta);
    ctx.strokeStyle = C.clair; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const d = Math.PI / 4 + i * (Math.PI / 2);      // axe de la fente
      const u = [Math.cos(d), Math.sin(d)], v = [-Math.sin(d), Math.cos(d)];
      const L = Math.sqrt(R * R - fente * fente);
      ctx.moveTo(u[0] * L + v[0] * fente, u[1] * L + v[1] * fente);
      ctx.lineTo(u[0] * fond + v[0] * fente, u[1] * fond + v[1] * fente);
      ctx.arc(u[0] * fond, u[1] * fond, fente, d + Math.PI / 2, d + 1.5 * Math.PI);
      ctx.lineTo(u[0] * L - v[0] * fente, u[1] * L - v[1] * fente);
      // bord extérieur de part et d'autre de la fente
      ctx.moveTo(R * Math.cos(d + sigma), R * Math.sin(d + sigma));
      ctx.arc(0, 0, R, d + sigma, d + Math.PI / 4 - delta);
      ctx.moveTo(R * Math.cos(d - Math.PI / 4 + delta), R * Math.sin(d - Math.PI / 4 + delta));
      ctx.arc(0, 0, R, d - Math.PI / 4 + delta, d - sigma);
      // creux de verrouillage, centré là où se trouve la manivelle quand la croix est à l'arrêt
      const m = d + Math.PI / 4;
      const c = [Cg * Math.cos(m), Cg * Math.sin(m)];
      const p1 = [R * Math.cos(m - delta), R * Math.sin(m - delta)];
      const p2 = [R * Math.cos(m + delta), R * Math.sin(m + delta)];
      const a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]);
      const a2 = Math.atan2(p2[1] - c[1], p2[0] - c[0]);
      const horaire = norm(m + Math.PI - a1) < norm(a2 - a1);
      ctx.moveTo(p1[0], p1[1]);
      ctx.arc(c[0], c[1], rL, a1, a2, !horaire);
    }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fillStyle = C.clair; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, a * 0.28, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // courroie entre l'arbre de la croix et le pignon de tête du convoyeur
    ctx.save();
    ctx.strokeStyle = "rgba(141,150,159,.6)"; ctx.lineWidth = 1;
    const rp = a * 0.28;
    ctx.beginPath();
    ctx.moveTo(X.x - rp, X.y); ctx.lineTo(tete.xa - tete.r, tete.ya);
    ctx.moveTo(X.x + rp, X.y); ctx.lineTo(tete.xa + tete.r, tete.ya);
    ctx.stroke();
    ctx.restore();
  }

  function bati(x, yBas, larg) {
    // poutre haute et carter d'un poste
    const yH = g.haut;
    ctx.save();
    ctx.strokeStyle = C.trait; ctx.lineWidth = 1;
    ctx.strokeRect(x - larg / 2, yH, larg, 18);
    ctx.beginPath(); ctx.moveTo(x - larg * 0.3, yH + 4); ctx.lineTo(x + larg * 0.3, yH + 4); ctx.stroke();
    ctx.restore();
    return yH + 18;
  }

  /* ------------------------------------------------------------ dessin complet */
  function dessiner(dt) {
    ctx.clearRect(0, 0, W, H);
    if (!g) return;
    const s = etat();
    const S = g.S;
    sol();

    // magasin de tôles
    const xm = g.x0 * 0.45;
    const hm = g.canH * 1.15;
    trait(xm - g.canW * 0.5, g.yC - hm, xm - g.canW * 0.5, g.yC, C.clair);
    trait(xm + g.canW * 0.5, g.yC - hm, xm + g.canW * 0.5, g.yC - 10, C.clair);
    ctx.save(); ctx.strokeStyle = "rgba(220,184,96,.7)"; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = g.yC - 6 - i * (hm / 11);
      ctx.beginPath(); ctx.moveTo(xm - g.canW * 0.46, y); ctx.lineTo(xm + g.canW * 0.46, y - 2); ctx.stroke();
    }
    ctx.restore();
    trait(xm - g.canW * 0.7, g.yC, g.x0 - g.P * 0.2, g.yC, C.trait);
    // tôle poussée vers le formage
    if (s.arret && s.q < 0.2) {
      const t = ent(s.q, 0, 0.18);
      const x = melange(xm, xEmplacement(S.forme), t);
      ctx.save(); ctx.strokeStyle = C.chaud; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - g.canW * 0.45, g.yC - 5); ctx.lineTo(x + g.canW * 0.45, g.yC - 7); ctx.stroke();
      ctx.restore();
    }

    const tete = convoyeur(s);
    croixDeMalte(s, tete);

    // postes : bâtis
    const xs = xEmplacement(S.soude), xr = xEmplacement(S.retreint), xse = xEmplacement(S.serti);
    const topBoite = g.yC - g.canH;
    const bS = bati(xs, topBoite, g.P * 0.62);
    const bR = bati(xr, topBoite, g.P * 0.62);
    const bSe = bati(xse, topBoite, g.P * 0.62);

    // boîtes sur le convoyeur
    const enMain = []; // boîte tenue par la pince
    for (let u = 0; u <= g.N - 1 + 1e-9; u++) {
      const j = s.k - u;                       // numéro de la boîte arrêtée à l'emplacement u
      const pos = s.arret ? u : u + s.e;      // position réelle
      if (pos > g.N - 1 + 1e-6) continue;
      const etape = Math.floor(pos + 1e-6), mobile = !s.arret;
      const ici = (st) => s.arret && u === st;
      const passe = (st) => pos > st + 1e-6;
      const o = {};
      if (ici(S.forme)) {
        if (s.q < 0.1) continue;
        o.forme = ent(s.q, 0.12, 0.7);
      }
      o.soude = passe(S.soude) ? 1 : ici(S.soude) ? ent(s.q, 0.12, 0.82) : 0;
      // la soudure refroidit pendant un peu plus d'un cycle après le passage du galet
      o.chaleur = o.soude > 0 ? 1 - borne((cycle - (j + S.soude + 0.62)) / 1.4) : 0;
      o.col = passe(S.retreint) ? 1 : ici(S.retreint) ? ent(s.q, 0.22, 0.42) : 0;
      if (passe(S.serti)) { o.couvercle = true; o.serti = 1; }
      else if (ici(S.serti)) {
        o.couvercle = s.q > 0.22;
        o.serti = ent(s.q, 0.38, 0.85);
        o.rot = 4 * Math.PI * ent(s.q, 0.32, 0.9);
      }
      if (ici(S.sortie) && s.f > 0.11) {
        enMain.push({ j, o });
        continue;
      }
      boite(xEmplacement(pos), g.yC, g.canW, g.canH, o);
    }

    // soudeuse : galet qui descend le long de la soudure
    {
      let y = bS + 6;
      const enCours = s.arret && s.q > 0.06 && s.q < 0.9;
      if (enCours) y = melange(topBoite + 2, g.yC - 3, ent(s.q, 0.12, 0.82));
      else if (s.arret && s.q >= 0.9) y = melange(g.yC - 3, bS + 6, ent(s.q, 0.9, 1));
      trait(xs, bS, xs, y - 5, C.clair, 1.2);
      ctx.save();
      ctx.translate(xs, y); ctx.rotate(cycle * 9);
      ctx.strokeStyle = C.clair; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.moveTo(0, -5); ctx.lineTo(0, 5); ctx.stroke();
      ctx.restore();
      if (enCours && s.q > 0.12 && s.q < 0.82 && !reduit) {
        const n = Math.min(6, 1 + Math.floor((dt || 0.016) * 160));
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
          const v = 60 + Math.random() * 140;
          etincelles.push({ x: xs + 2, y, vx: Math.cos(a) * v + 30, vy: Math.sin(a) * v, vie: 0.2 + Math.random() * 0.35, age: 0 });
        }
      }
    }

    // rétreint : matrice qui descend sur le haut de la boîte
    {
      let d = 0;
      if (s.arret) d = s.q < 0.6 ? ent(s.q, 0.08, 0.3) : 1 - ent(s.q, 0.62, 0.86);
      const yBas = melange(bR + 10, topBoite + g.canH * 0.13, d);
      trait(xr, bR, xr, yBas - g.canH * 0.2, C.clair, 1.2);
      const l = g.canW * 1.06, hh = g.canH * 0.2;
      ctx.save(); ctx.strokeStyle = C.clair; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(xr - l / 2, yBas - hh); ctx.lineTo(xr + l / 2, yBas - hh);
      ctx.lineTo(xr + l / 2, yBas); ctx.lineTo(xr - l / 2, yBas); ctx.closePath(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xr - l * 0.42, yBas); ctx.lineTo(xr - l * 0.32, yBas - hh * 0.7);
      ctx.lineTo(xr + l * 0.32, yBas - hh * 0.7); ctx.lineTo(xr + l * 0.42, yBas);
      ctx.stroke();
      ctx.restore();
    }

    // sertisseuse : magasin de couvercles, mandrin et molettes
    {
      const xC = xse, yMag = bSe + 4;
      const yFin = topBoite - 14;
      ctx.save(); ctx.strokeStyle = C.trait; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xC - g.canW * 0.48, yMag); ctx.lineTo(xC - g.canW * 0.48, yFin - g.canH * 0.15);
      ctx.moveTo(xC + g.canW * 0.48, yMag); ctx.lineTo(xC + g.canW * 0.48, yFin - g.canH * 0.15);
      ctx.stroke();
      ctx.strokeStyle = "rgba(220,184,96,.75)";
      const nb = Math.max(2, Math.floor((yFin - g.canH * 0.15 - yMag) / 5));
      for (let i = 0; i < nb; i++) {
        const y = yFin - g.canH * 0.15 - 3 - i * 4.5;
        ctx.beginPath(); ctx.ellipse(xC, y, g.canW * 0.43, g.ry * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      if (s.arret && s.q < 0.22) {
        // le couvercle tombe
        const t = (s.q / 0.22) ** 2;
        const y = melange(yFin - g.canH * 0.15 + 2, topBoite, t);
        ctx.save(); ctx.strokeStyle = C.laiton; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(xC, y, g.canW * 0.44, g.ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      // mandrin
      let dm = 0;
      if (s.arret) dm = s.q < 0.85 ? ent(s.q, 0.2, 0.3) : 1 - ent(s.q, 0.86, 0.96);
      const yM = melange(yFin - 4, topBoite - 3, dm);
      trait(xC, yMag, xC, yM, C.clair, 1.4);
      ctx.save(); ctx.strokeStyle = C.clair; ctx.lineWidth = 1.1;
      ctx.strokeRect(xC - g.canW * 0.2, yM - 5, g.canW * 0.4, 5);
      ctx.restore();
      // molettes : première opération puis deuxième opération
      const m1 = s.arret ? ent(s.q, 0.36, 0.44) * (1 - ent(s.q, 0.56, 0.62)) : 0;
      const m2 = s.arret ? ent(s.q, 0.6, 0.68) * (1 - ent(s.q, 0.82, 0.88)) : 0;
      const rm = Math.max(3.5, g.canW * 0.11);
      const dx1 = melange(g.canW * 0.95, g.canW * 0.5 + rm, m1);
      const dx2 = melange(g.canW * 0.95, g.canW * 0.5 + rm, m2);
      for (const [dx, sens] of [[-dx1, -1], [dx2, 1]]) {
        ctx.save();
        ctx.translate(xC + dx, topBoite - 1);
        ctx.rotate(cycle * 14 * sens);
        ctx.strokeStyle = C.clair; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, rm, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-rm, 0); ctx.lineTo(rm, 0); ctx.stroke();
        ctx.restore();
        trait(xC + dx, topBoite - 1 - rm, xC + dx, topBoite - g.canH * 0.55, "rgba(89,98,107,.8)");
      }
    }

    // palettiseur : portique, pince, palette
    palettiseur(s, enMain);

    // étincelles de soudure
    if (dt > 0) {
      ctx.save();
      ctx.lineCap = "round";
      etincelles = etincelles.filter((p) => (p.age += dt) < p.vie);
      for (const p of etincelles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
        const t = p.age / p.vie;
        ctx.strokeStyle = couleur("#fff3c4", "#ff8a1f", t);
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.restore();
    }

    // légendes
    const yl = g.haut - 10;
    etiquette("magasin", xm, g.yC - hm - 12);
    etiquette(g.etroit ? "soudure" : "soudeuse", xs, yl);
    etiquette("rétreint", xr, yl);
    etiquette(g.etroit ? "serti" : "sertisseuse", xse, yl);
    etiquette("palettiseur", g.palX + g.palW * 0.5, g.rail - 2 > 14 ? g.rail - 4 : g.rail + 30);
    if (!g.etroit) etiquette("croix de Malte", g.croix.x + g.a * 2.6, g.sol - 8, g.croix.x + g.a * 0.9, g.croix.y);
  }

  function positionPalette(idx) {
    const c = idx % g.parCouche, l = Math.floor(idx / g.parCouche);
    const pas = g.cwP * 1.06;
    const x = g.palX + (g.palW - pas * g.parCouche) / 2 + pas * (c + 0.5);
    const yb = g.palDessus - l * (g.chP + 3);
    return { x, yb };
  }

  function palette(x, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = C.bois; ctx.lineWidth = 1;
    const y = g.palDessus;
    ctx.strokeRect(x, y, g.palW, 4);
    ctx.strokeRect(x, y + 10, g.palW, 3);
    for (const fx of [0, 0.5, 1]) ctx.strokeRect(x + fx * (g.palW - 12), y + 4, 12, 6);
    ctx.restore();
  }

  function palettiseur(s, enMain) {
    const xSort = xEmplacement(g.S.sortie);
    const rail = g.rail;
    trait(xSort - g.P * 0.4, rail, g.palX + g.palW + 6, rail, C.clair, 1.2);
    trait(g.palX + g.palW + 6, rail, g.palX + g.palW + 6, g.sol, C.trait);

    const jCour = s.k - g.S.sortie;            // boîte servie pendant ce cycle
    const idx = ((jCour % g.cap) + g.cap) % g.cap;
    const groupe = Math.floor(jCour / g.cap);
    const tau = s.f;
    const pose = tau >= 0.57;

    // palette pleine qui s'en va, palette vide qui arrive
    let xPal = g.palX, aPal = 1;
    if (idx === 0 && tau < 0.42) {
      const sortie = ent(tau, 0, 0.3);
      palette(g.palX + sortie * g.palW * 1.4, 1 - sortie);
      for (let i = 0; i < g.cap; i++) {
        const pp = positionPalette(i);
        boite(pp.x + sortie * g.palW * 1.4, pp.yb, g.cwP, g.chP, { couvercle: true, serti: 1, alpha: 1 - sortie, soude: 1, col: 1 });
      }
      aPal = ent(tau, 0.15, 0.4);
    }
    palette(xPal, aPal);
    const n = idx + (pose ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const pp = positionPalette(i);
      boite(pp.x, pp.yb, g.cwP, g.chP, { couvercle: true, serti: 1, soude: 1, col: 1 });
      if ((i + 1) % g.parCouche === 0 && i + 1 < g.cap) {
        const y = pp.yb - g.chP - 2;
        const larg = g.cwP * 1.06 * g.parCouche + 6;
        ctx.save(); ctx.strokeStyle = "#b9a37a"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(g.palX + (g.palW - larg) / 2, y); ctx.lineTo(g.palX + (g.palW + larg) / 2, y); ctx.stroke();
        ctx.restore();
      }
    }
    // compteur : une boîte de plus à chaque dépose (instant 0,57 du cycle)
    const total = Math.floor(cycle - 0.57) - base;
    if (total > place) { place = total; window.dispatchEvent(new CustomEvent("boite-posee", { detail: place })); }

    // trajectoire de la pince
    const cible = positionPalette(idx);
    const hautPile = g.palDessus - g.couches * (g.chP + 3);
    const ybTransport = Math.min(hautPile, g.yC - g.canH) - 10;
    let x, yb, ech, tient;
    const ech0 = 1, ech1 = g.sP;
    if (tau < 0.1) { x = xSort; yb = melange(ybTransport, g.yC, ent(tau, 0, 0.1)); ech = ech0; tient = false; }
    else if (tau < 0.14) { x = xSort; yb = g.yC; ech = ech0; tient = tau > 0.11; }
    else if (tau < 0.22) { x = xSort; yb = melange(g.yC, ybTransport, ent(tau, 0.14, 0.22)); ech = ech0; tient = true; }
    else if (tau < 0.45) { const t = ent(tau, 0.22, 0.45); x = melange(xSort, cible.x, t); yb = ybTransport; ech = melange(ech0, ech1, t); tient = true; }
    else if (tau < 0.57) { x = cible.x; yb = melange(ybTransport, cible.yb, ent(tau, 0.45, 0.55)); ech = ech1; tient = true; }
    else if (tau < 0.67) { x = cible.x; yb = melange(cible.yb, ybTransport, ent(tau, 0.59, 0.67)); ech = ech1; tient = false; }
    else { x = melange(cible.x, xSort, ent(tau, 0.67, 1)); yb = ybTransport; ech = melange(ech1, ech0, ent(tau, 0.67, 1)); tient = false; }
    const w = g.canW * ech, h = g.canH * ech;
    if (tient) {
      const m = enMain[0];
      boite(x, yb, w, h, m ? m.o : { couvercle: true, serti: 1, soude: 1, col: 1 });
    }
    // chariot, tige, pince
    const yPince = yb - h - 2;
    ctx.save();
    ctx.strokeStyle = C.clair; ctx.lineWidth = 1.1;
    ctx.strokeRect(x - 12, rail - 6, 24, 10);
    ctx.beginPath(); ctx.moveTo(x, rail + 4); ctx.lineTo(x, yPince); ctx.stroke();
    const ouv = tient ? w * 0.5 + 1.5 : w * 0.62;
    ctx.beginPath();
    ctx.moveTo(x - ouv, yPince + h * 0.32); ctx.lineTo(x - ouv, yPince); ctx.lineTo(x + ouv, yPince); ctx.lineTo(x + ouv, yPince + h * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------ boucle */
  let tourne = false;
  function boucle(t) {
    if (!visible || document.hidden) { dernier = null; tourne = false; return; }
    const dt = dernier === null ? 0.016 : Math.min(0.05, (t - dernier) / 1000);
    dernier = t;
    cycle += dt * (cadence / 60);
    dessiner(dt);
    requestAnimationFrame(boucle);
  }
  function relancer() {
    if (reduit) { dessiner(0); return; }
    if (!tourne && visible && !document.hidden) { tourne = true; requestAnimationFrame(boucle); }
  }

  /* ------------------------------------------------------------ bouton de cadence */
  const bouton = document.getElementById("bouton");
  const sortieCadence = document.getElementById("cadence");
  const MIN = 10, MAX = 600;
  const versAngle = (v) => -135 + 270 * (Math.log(v / MIN) / Math.log(MAX / MIN));
  const depuisAngle = (a) => MIN * Math.pow(MAX / MIN, borne((a + 135) / 270));
  function fixer(v) {
    cadence = Math.round(borne(v, MIN, MAX));
    if (bouton) {
      bouton.querySelector(".bouton-tete").style.transform = `rotate(${versAngle(cadence)}deg)`;
      bouton.setAttribute("aria-valuenow", cadence);
      bouton.setAttribute("aria-valuetext", `${cadence} boîtes par minute`);
    }
    if (sortieCadence) sortieCadence.textContent = cadence;
  }
  if (bouton) {
    fixer(cadence);
    let actif = false;
    const angle = (ev) => {
      const r = bouton.getBoundingClientRect();
      let a = (Math.atan2(ev.clientX - (r.left + r.width / 2), -(ev.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
      if (a > 150) a = -135; // zone morte en bas
      return borne(a, -135, 135);
    };
    bouton.addEventListener("pointerdown", (ev) => { actif = true; bouton.setPointerCapture(ev.pointerId); fixer(depuisAngle(angle(ev))); });
    bouton.addEventListener("pointermove", (ev) => { if (actif) fixer(depuisAngle(angle(ev))); });
    bouton.addEventListener("pointerup", () => { actif = false; });
    bouton.addEventListener("pointercancel", () => { actif = false; });
    bouton.addEventListener("keydown", (ev) => {
      const pas = { ArrowUp: 1.15, ArrowRight: 1.15, ArrowDown: 1 / 1.15, ArrowLeft: 1 / 1.15, PageUp: 1.6, PageDown: 1 / 1.6 }[ev.key];
      if (pas) { fixer(cadence * pas + (pas > 1 ? 1 : -1)); ev.preventDefault(); }
      if (ev.key === "Home") { fixer(MIN); ev.preventDefault(); }
      if (ev.key === "End") { fixer(MAX); ev.preventDefault(); }
    });
  }

  /* ------------------------------------------------------------ démarrage */
  new ResizeObserver(mesurer).observe(cv);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; relancer(); }).observe(cv);
  document.addEventListener("visibilitychange", relancer);
  if (document.fonts) document.fonts.ready.then(() => reduit && dessiner(0));
  mesurer();
  if (reduit) { cycle = 20.45; dessiner(0); } else relancer();
  // page d'essai locale : permet de dessiner un instant précis du cycle
  if (/[?&]essai/.test(location.search)) window.essaiLigne = (c) => { visible = false; cycle = c; dessiner(0.016); };
})();
