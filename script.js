// Salvatore Informatics — interactividad y movimiento
// Idioma, tema, nav y escenas de scroll (GSAP + ScrollTrigger + Lenis).
// Sin las librerías o con "reducir movimiento", la página se ve completa y estática.

const root = document.documentElement;

function store(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* modo privado */ }
}

// Recalcula las escenas cuando cambia el largo de los textos (p. ej. al cambiar de idioma)
function refreshMotion() {
  if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
}

// ── Idioma ────────────────────────────────────────────────────────────────────
function setLang(l) {
  root.dataset.lang = l;
  root.lang = l;
  document.querySelectorAll(".lang-btn").forEach(b => {
    const on = b.dataset.lang === l;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  store("si-lang", l);
  refreshMotion();
}

// ── Tema ──────────────────────────────────────────────────────────────────────
function setTheme(t) {
  if (t === "dark") root.dataset.theme = "dark";
  else delete root.dataset.theme;
  store("si-theme", t);
}

// ── Nav: se oculta al bajar, vuelve al subir; menú en móvil ───────────────────
function initNav() {
  const nav = document.getElementById("nav");
  const btn = document.getElementById("menu-btn");
  const setOpen = open => {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.querySelectorAll(".nav-link").forEach(a => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });

  let last = window.scrollY, ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY, delta = y - last;
    if (Math.abs(delta) < 4) return;
    if (delta > 0 && y > nav.offsetHeight * 2 && !nav.classList.contains("open")) nav.setAttribute("data-hidden", "");
    else if (delta < 0) nav.removeAttribute("data-hidden");
    last = y;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  nav.addEventListener("focusin", () => nav.removeAttribute("data-hidden"));
}

// ── ASCII: caracteres y atlas compartidos (manos del footer y logo del inicio) ──
const DENSE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789{}[]()<>/\\|;:+=_*#$%&?!";
const FAINT = ".,:;'`^-~";
const GLYPHS = DENSE + FAINT;

// Cada carácter se dibuja una sola vez en una tira; después sólo se copia
function glyphAtlas(cw, ch, dpr, el) {
  const gw = Math.ceil(cw * dpr), gh = Math.ceil(ch * dpr);
  const atlas = document.createElement("canvas");
  atlas.width = gw * GLYPHS.length;
  atlas.height = gh;
  const a = atlas.getContext("2d");
  a.fillStyle = getComputedStyle(el).getPropertyValue("--ascii").trim() || "#c4566f";
  a.font = `${Math.round(ch * .78 * dpr)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  a.textAlign = "center";
  a.textBaseline = "middle";
  [...GLYPHS].forEach((c, i) => a.fillText(c, i * gw + gw / 2, gh / 2));
  return atlas;
}

// ── Footer: manos en ASCII ────────────────────────────────────────────────────
// Las manos de "La creación de Adán" (contorno calcado + luces de la pintura) en un lienzo
// oculto; cada celda de una grilla monoespaciada toma un carácter según cuánto
// la cubre el dibujo. Las manos se acercan a medida que llegás al final de la
// página y los caracteres titilan. Corre sin GSAP, sólo mientras el footer está
// a la vista; con "reducir movimiento" queda quieto con las manos ya juntas.
function asciiHands() {
  const band = document.querySelector(".hands");
  const canvas = band && band.querySelector("canvas");
  if (!canvas || !canvas.getContext || !window.ResizeObserver) return;
  const ctx = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  const mctx = mask.getContext("2d", { willReadFrequently: true });
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TRAVEL = 110;   // cuánto se separan las manos al empezar (unidades del dibujo)
  const SPLIT = 536;    // x que separa una mano de la otra

  // Contornos calcados de "La creación de Adán" (Miguel Ángel, dominio público) en el
  // espacio del recorte img/creacion-adan-manos.jpg, escalado a 1080×250.
  const ADAM = [
    0,140, 50,128, 100,118, 150,108, 200,96, 250,80, 290,64, 300,56, 320,49, 350,51, 390,60,
    400,62, 440,65, 450,72, 457,81, 470,87, 488,93, 500,99, 508,108, 517,120, 525,133, 531,143,  // dorso → índice
    523,148, 513,145, 507,138, 498,128,                                                         // bajo el índice
    500,140, 505,157, 507,173, 503,177, 498,175, 495,163, 491,150,                              // mayor
    489,147, 490,160, 488,176, 484,177, 480,172, 475,157, 470,143, 465,133,                     // anular
    457,129, 460,153, 462,167, 457,174, 450,173, 446,166,                                       // meñique
    437,178, 433,173, 431,163, 423,148, 410,138, 390,132, 372,132, 360,130,                     // pulgar y palma
    350,115, 340,110, 315,125, 300,140, 290,150, 250,162, 200,172, 150,182, 100,190, 50,205, 0,215
  ];
  const GOD = [
    540,128, 550,123, 568,117, 585,113, 602,112, 618,113, 628,111, 652,105, 677,97,             // índice
    700,90, 720,85, 740,80, 750,78, 800,70, 850,58, 900,45, 950,32, 1000,20, 1050,10, 1080,5,
    1080,150, 900,150, 850,152, 780,147, 750,150, 730,170, 710,180, 700,185, 685,185,
    680,188, 679,202, 678,218, 672,225, 667,223, 662,208, 662,188,                              // meñique
    660,182, 652,187, 650,195, 647,212, 643,222, 638,229, 635,228, 631,212,                     // anular
    632,200, 630,225, 625,231, 620,230, 615,218, 612,198, 613,185,                              // mayor
    607,180, 604,170, 610,163, 622,155, 630,148,                                                // pulgar
    625,145, 610,137, 590,135, 568,138, 552,140, 542,137
  ];
  function outline(g, pts, dx) {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g[i ? "lineTo" : "moveTo"](pts[i] + dx, pts[i + 1]);
    g.closePath();
    g.fill();
  }
  // Luces y sombras de la pintura: dan el volumen dentro del contorno
  const photo = new Image();
  photo.src = "img/creacion-adan-manos.jpg";
  photo.addEventListener("load", () => { dirty = true; if (still.matches || !visible) draw(); });
  let noTone = false;
  const tone = document.createElement("canvas");
  const tctx = tone.getContext("2d", { willReadFrequently: true });

  let cols = 0, rows = 0, cw = 0, ch = 0, dpr = 1, view = null, atlas = null;
  let glyph = null, seed = null, cover = null, light = null;
  let shown = still.matches ? 1 : 0, raf = 0, visible = false, lastFlicker = 0, dirty = true;

  function setup() {
    const W = band.clientWidth, H = band.clientHeight;
    if (!W || !H) return;
    const small = W < 600;
    // Ventana del dibujo que se muestra (su proporción es la del .hands en CSS)
    view = small ? { x: 370, w: 340, y: 40, h: 200 } : { x: 250, w: 580, y: 30, h: 210 };
    cw = small ? 4.5 : W >= 1200 ? 5 : 6;
    ch = Math.round(cw * 1.55);
    cols = Math.floor(W / cw);
    rows = Math.floor(H / ch);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    mask.width = tone.width = cols * 2;
    mask.height = tone.height = rows * 2;
    glyph = new Uint8Array(cols * rows).map(() => Math.random() * DENSE.length);
    seed = new Float32Array(cols * rows).map(() => Math.random());
    cover = new Float32Array(cols * rows);
    light = new Float32Array(cols * rows).fill(.6);
    atlas = glyphAtlas(cw, ch, dpr, band);
    dirty = true;
    if (still.matches || !visible) draw();
  }

  function rasterize() {
    const mw = mask.width, mh = mask.height;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mw, mh);
    mctx.setTransform(mw / view.w, 0, 0, mh / view.h, -view.x * mw / view.w, -view.y * mh / view.h);
    mctx.fillStyle = "#000";
    const dx = -TRAVEL * (1 - shown);
    outline(mctx, ADAM, dx);
    outline(mctx, GOD, -dx);
    const px = mctx.getImageData(0, 0, mw, mh).data;
    const lit = !noTone && photo.complete && photo.naturalWidth;
    let tp = null;
    if (lit) {
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.clearRect(0, 0, mw, mh);
      tctx.setTransform(mw / view.w, 0, 0, mh / view.h, -view.x * mw / view.w, -view.y * mh / view.h);
      // Cada mitad de la pintura viaja con su mano
      for (const [x0, x1, off] of [[0, SPLIT, dx], [SPLIT, 1080, -dx]]) {
        tctx.save();
        tctx.beginPath();
        tctx.rect(x0 + off, 0, x1 - x0, 250);
        tctx.clip();
        tctx.drawImage(photo, x0 / 2, 0, (x1 - x0) / 2, 125, x0 + off, 0, x1 - x0, 250);
        tctx.restore();
      }
      // Abierta como archivo (file://) el navegador no deja leer la imagen: sin sombreado
      try { tp = tctx.getImageData(0, 0, mw, mh).data; } catch { noTone = true; }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = ((r * 2) * mw + c * 2) * 4, j = i + mw * 4, n = r * cols + c;
        cover[n] = (px[i + 3] + px[i + 7] + px[j + 3] + px[j + 7]) / 1020;
        if (tp) light[n] = (tp[i] + tp[i + 4] + tp[j] + tp[j + 4]) / 1020;
      }
    }
  }

  function paint() {
    const gw = atlas.width / GLYPHS.length, gh = atlas.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let n = 0; n < cover.length; n++) {
      const k = cover[n];
      if (k < .06) continue;
      // Bordes ralos y "desarmándose": sólo algunas celdas, con caracteres finos
      if (k < .35 && seed[n] > k * 2.5) continue;
      const g = k < .3 ? DENSE.length + (glyph[n] % FAINT.length) : glyph[n];
      // El contorno (celda llena con un vecino vacío) va a pleno; el relleno, más tenue
      const c = n % cols;
      const edge = k > .5 && Math.min(
        c > 0 ? cover[n - 1] : 0, c < cols - 1 ? cover[n + 1] : 0,
        n >= cols ? cover[n - cols] : 0, n + cols < cover.length ? cover[n + cols] : 0) < .25;
      // Dentro, el brillo sigue a la pintura: piel iluminada más brillante, sombras más tenues
      const shade = Math.min(1, Math.max(0, (light[n] - .25) / .6));
      ctx.globalAlpha = edge ? 1 : (.15 + .85 * shade) * Math.min(1, .3 + k);
      ctx.drawImage(atlas, g * gw, 0, gw, gh, Math.round((n % cols) * cw * dpr), Math.round(Math.floor(n / cols) * ch * dpr), gw, gh);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!atlas) return;
    rasterize();
    paint();
    dirty = false;
  }

  // 0 cuando las manos asoman por abajo; 1 cuando su borde superior llega al 15 %
  // de la pantalla (o al llegar al final de la página, si no da el recorrido)
  function progress() {
    const vh = window.innerHeight;
    const byBand = (vh - band.getBoundingClientRect().top) / (vh * .85);
    const left = document.documentElement.scrollHeight - (window.scrollY + vh);
    const byEnd = 1 - left / (vh * .9);
    return Math.min(1, Math.max(0, byBand, byEnd));
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!atlas) return;
    const target = progress();
    const moving = Math.abs(target - shown) > .0005;
    if (moving) shown += (target - shown) * .12;
    const flicker = t - lastFlicker > 90;
    if (flicker) {
      lastFlicker = t;
      for (let n = 0; n < glyph.length; n += 1 + Math.floor(Math.random() * 14)) glyph[n] = Math.random() * DENSE.length;
    }
    if (moving || dirty) rasterize();
    if (moving || dirty || flicker) { paint(); dirty = false; }
  }

  new ResizeObserver(setup).observe(band);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !still.matches) raf = requestAnimationFrame(frame);
  }).observe(band);
  still.addEventListener?.("change", () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (still.matches) shown = 1;
    else if (visible) raf = requestAnimationFrame(frame);
    setup();
  });
}

// ── Qué podemos construir juntos: terminal que escribe código ──────────────────────────
// Para "Siempre construyendo": un canvas negro sobre la captura donde se tipean, uno tras
// otro, fragmentos cortos (comando → código → resultado). La celda del cursor titila con
// glifos al azar, como el resto del ASCII. Sólo avanza a la vista; con movimiento reducido
// queda el primer fragmento escrito. Devuelve una función que la desarma.
const CODE_SNIPPETS = [
  ["$ git checkout -b next-idea", "", "const ideas = backlog.filter(isUseful)", "", "for (const idea of ideas) {", "  const app = prototype(idea)", "  await test(app)", "  ship(app)", "}", "", "$ git push", "✓ deployed"],
  ["$ python3 -m venv venv", "", "def automate(task):", "    steps = split(task)", "    for step in steps:", "        run(step)", "    return report(steps)", "", "$ pytest -q", "✓ 42 passed"],
  ["$ npm create app@latest", "", "// another idea, another repo", "export default function Next() {", "  return <Idea status=\"wip\" />", "}", "", "$ git commit -m \"first draft\"", "✓ 1 file changed"]
];
function codeScreen(box) {
  const canvas = document.createElement("canvas");
  if (!canvas.getContext) return () => {};
  canvas.className = "code-screen";
  canvas.setAttribute("aria-hidden", "true");
  box.append(canvas);
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLS = 42;            // ancho en caracteres (entra la línea más larga)
  let W, H, dpr, cw, ch, fs, pad, rows, colors;
  let lines = [], snip = 0, row = 0, col = 0, timer = 0, visible = false, blink = true;

  const kind = t => t.startsWith("$") ? "prompt" : t.startsWith("✓") ? "ok" : /^\s*(\/\/|#)/.test(t) ? "note" : "code";
  function setup() {
    W = box.clientWidth; H = box.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cw = W / (COLS + 3);
    fs = cw / .6;
    ch = fs * 1.5;
    pad = cw * 1.5;
    rows = Math.max(4, Math.floor((H - pad * 2) / ch) - 2);
    const cs = getComputedStyle(box);
    colors = {
      bg: cs.getPropertyValue("--panel").trim() || "#121411",
      code: cs.getPropertyValue("--ascii").trim() || "#c4566f",
      prompt: cs.getPropertyValue("--panel-ink").trim() || "#fff",
      ok: cs.getPropertyValue("--panel-ink").trim() || "#fff",
      note: cs.getPropertyValue("--panel-muted").trim() || "#a9ae9f"
    };
    draw();
  }
  function draw() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.font = `${fs.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = "top";
    // Barra de la ventana
    ctx.fillStyle = colors.note;
    ctx.globalAlpha = .7;
    ctx.fillText("● ● ●   ~/always-building", pad, pad);
    ctx.globalAlpha = 1;
    const top = pad + ch * 1.6;
    const shown = lines.slice(-rows);
    shown.forEach((t, i) => {
      ctx.fillStyle = colors[kind(t)];
      ctx.fillText(t, pad, top + i * ch);
    });
    // Cursor: mientras escribe, la celda titila con un glifo; quieto, un bloque que parpadea
    const last = shown.length ? shown.length - 1 : 0;
    const x = pad + (shown[last] || "").length * cw, y = top + last * ch;
    if (typing()) {
      ctx.fillStyle = colors.code;
      ctx.globalAlpha = .55;
      ctx.fillText(DENSE[Math.floor(Math.random() * DENSE.length)], x, y);
      ctx.globalAlpha = 1;
    } else if (blink) {
      ctx.fillStyle = colors.code;
      ctx.fillRect(x, y + ch * .08, cw * .9, fs * 1.05);
    }
  }
  const typing = () => row < CODE_SNIPPETS[snip].length;

  function step() {
    timer = 0;
    if (!visible) return;
    const src = CODE_SNIPPETS[snip];
    let wait;
    if (row >= src.length) {
      // Fin del fragmento: espera, deja una línea en blanco y sigue con el próximo
      snip = (snip + 1) % CODE_SNIPPETS.length;
      row = col = 0;
      lines.push("");
      wait = 300;
    } else {
      const t = src[row];
      if (col === 0) lines.push("");
      if (kind(t) === "ok") {
        // Una salida aparece entera, después de "correr"
        lines[lines.length - 1] = t;
        row++; col = 0; wait = row >= src.length ? 2200 : 500;
      } else if (col < t.length) {
        col++;
        lines[lines.length - 1] = t.slice(0, col);
        wait = 28 + Math.random() * 45 + (t[col - 1] === " " ? 30 : 0);
      } else {
        row++; col = 0;
        wait = kind(t) === "prompt" ? 650 : t === "" ? 120 : 220;
      }
    }
    if (lines.length > 200) lines = lines.slice(-rows);
    draw();
    timer = setTimeout(step, wait);
  }
  const blinker = still ? 0 : setInterval(() => { blink = !blink; if (visible && !typing()) draw(); }, 530);

  if (still) {
    lines = CODE_SNIPPETS[0].slice();
    row = CODE_SNIPPETS[0].length;
  }
  const ro = new ResizeObserver(setup);
  ro.observe(box);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !still && !timer) timer = setTimeout(step, 400);
  });
  io.observe(box);
  const mo = new MutationObserver(setup);
  mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  return () => { clearTimeout(timer); clearInterval(blinker); ro.disconnect(); io.disconnect(); mo.disconnect(); canvas.remove(); };
}

// ── Fondo: campo de glifos ────────────────────────────────────────────────────
// Los mismos caracteres del logo y las manos, en reposo detrás de la página: un ruido
// lento decide dónde aparecen (manchas que derivan y se desplazan más despacio que el
// scroll), titilan apenas y se encienden cerca del cursor. También corre detrás del
// pasillo de proyectos. Con "reducir movimiento" queda quieto; sin JS, nada.
function asciiField() {
  const canvas = document.createElement("canvas");
  if (!canvas.getContext) return;
  canvas.className = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SCALE = 210;    // tamaño de las manchas (px)
  const LEVEL = .54;    // umbral del ruido: más alto, menos glifos
  const TORCH = 170;    // radio del cursor (px)
  const PARALLAX = .45; // el campo se mueve a esta fracción del scroll

  // Ruido de valor sobre una red de 64×64 que se repite
  const lattice = new Float32Array(64 * 64).map(() => Math.random());
  const at = (x, y) => lattice[(y & 63) * 64 + (x & 63)];
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return a + (b - a) * v;
  }

  let ALPHA = .11;      // opacidad máxima en reposo (--field-alpha en CSS, por tema)
  let W = 0, H = 0, cw, ch, cols, rows, dpr, atlas, glyph;
  let mx = -1e4, my = -1e4, lastPaint = 0, lastY = -1, moved = true;

  function setup() {
    W = window.innerWidth; H = window.innerHeight;
    cw = W < 600 ? 9 : 11;
    ch = Math.round(cw * 1.55);
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / ch);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    atlas = glyphAtlas(cw, ch, dpr, canvas);
    ALPHA = parseFloat(getComputedStyle(canvas).getPropertyValue("--field-alpha")) || .11;
    glyph = new Uint8Array(cols * (rows + 2)).map(() => Math.random() * GLYPHS.length);
    moved = true;
    if (still.matches) paint(0);
  }

  function paint(t) {
    const gw = atlas.width / GLYPHS.length, gh = atlas.height;
    const scroll = window.scrollY * PARALLAX;
    const drift = still.matches ? 0 : t * .000012;
    // El campo avanza de a filas enteras para que los glifos no tiemblen al scrollear
    const shift = Math.floor(scroll / ch), off = scroll - shift * ch;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r <= rows; r++) {
      const py = r * ch - off;
      const fy = (r + shift) * ch / SCALE;
      const gr = ((r + shift) % (rows + 2)) * cols;
      for (let c = 0; c < cols; c++) {
        const px = c * cw;
        const fx = px / SCALE + drift;
        let v = noise(fx, fy) * .65 + noise(fx * 2.3 + 17, fy * 2.3 + drift * 3) * .35;
        const dx = px + cw / 2 - mx, dy = py + ch / 2 - my;
        const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / TORCH);
        v += near * near * .35;
        if (v < LEVEL) continue;
        const k = Math.min(1, (v - LEVEL) / (1 - LEVEL));
        const n = glyph[gr + c];
        const g = k < .3 ? DENSE.length + (n % FAINT.length) : n % DENSE.length;
        ctx.globalAlpha = Math.min(.35, ALPHA * (.3 + .7 * k) + near * near * .22);
        ctx.drawImage(atlas, g * gw, 0, gw, gh, Math.round(px * dpr), Math.round(py * dpr), gw, gh);
      }
    }
    ctx.globalAlpha = 1;
    lastPaint = t;
    lastY = window.scrollY;
    moved = false;
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!atlas || still.matches) return;
    const scrolled = window.scrollY !== lastY;
    if (!scrolled && !moved && t - lastPaint < 110) return;
    if (t - lastPaint >= 110) {
      for (let n = 0; n < glyph.length; n += 1 + Math.floor(Math.random() * 18)) glyph[n] = Math.random() * GLYPHS.length;
    }
    paint(t);
  }

  window.addEventListener("resize", setup);
  window.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY; moved = true;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { mx = my = -1e4; moved = true; });
  // Quieto: se vuelve a dibujar sólo al scrollear
  window.addEventListener("scroll", () => { if (still.matches && atlas) paint(0); }, { passive: true });
  // El color sale de --ink: al cambiar de tema se rehace el atlas
  new MutationObserver(setup).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  still.addEventListener?.("change", setup);
  setup();
  requestAnimationFrame(frame);
}

// ── Inicio: logo ⇄ estrella en ASCII ──────────────────────────────────────────
// El isotipo, leído celda por celda con el estilo de las manos del footer, y la
// estrella del fastfetch de Martín (arte en braille) en grande, escrita con los mismos
// caracteres. Al entrar en pantalla los caracteres llegan
// girando y arman el logo; después se arremolinan en la estrella y vuelven al logo,
// y así. Quietos, titilan. Con "reducir movimiento" queda el logo armado. Si la imagen no se puede leer (abierto como file://) queda el PNG.
function asciiBrand() {
  const frame = document.querySelector(".hero__photo");
  const canvas = frame && frame.querySelector(".hero__ascii");
  const source = frame && frame.querySelector(".hero__logo");
  const fail = () => frame && frame.setAttribute("data-noascii", "");
  if (!canvas || !source || !canvas.getContext || !window.ResizeObserver) return fail();
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const BUILD = 2800, MORPH = 2600;   // ms: primer armado y cada cambio
  const HOLD = [3400, 5200];          // ms quieto: logo, estrella
  const SPAN = .32;                   // parte del cambio que viaja cada carácter
  // La estrella del fastfetch de Martín (arte en braille; cada carácter son 2×4 puntos)
  // y qué parte del bloque ocupa como máximo (alto y ancho)
  const STAR_FIT = .9;
  const STAR_ART = [
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠟⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣭⡆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣹⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⡁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣀⣤⠤⢤⣀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣠⠴⠒⢋⣉⣀⣠⣄⣀⣈⡇",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣸⡆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣠⣴⣾⣯⠴⠚⠉⠉⠀⠀⠀⠀⣤⠏⣿",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡿⡇⠁⠀⠀⠀⠀⡄⠀⠀⠀⠀⠀⠀⠀⠀⣠⣴⡿⠿⢛⠁⠁⣸⠀⠀⠀⠀⠀⣤⣾⠵⠚⠁",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠰⢦⡀⠀⣠⠀⡇⢧⠀⠀⢀⣠⡾⡇⠀⠀⠀⠀⠀⣠⣴⠿⠋⠁⠀⠀⠀⠀⠘⣿⠀⣀⡠⠞⠛⠁⠂⠁⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡈⣻⡦⣞⡿⣷⠸⣄⣡⢾⡿⠁⠀⠀⠀⣀⣴⠟⠋⠁⠀⠀⠀⠀⠐⠠⡤⣾⣙⣶⡶⠃⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣂⡷⠰⣔⣾⣖⣾⡷⢿⣐⣀⣀⣤⢾⣋⠁⠀⠀⠀⣀⢀⣀⣀⣀⣀⠀⢀⢿⠑⠃⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠠⡦⠴⠴⠤⠦⠤⠤⠤⠤⠤⠴⠶⢾⣽⣙⠒⢺⣿⣿⣿⣿⢾⠶⣧⡼⢏⠑⠚⠋⠉⠉⡉⡉⠉⠉⠹⠈⠁⠉⠀⠨⢾⡂⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠂⠀⠀⠀⠂⠐⠀⠀⠀⠈⣇⡿⢯⢻⣟⣇⣷⣞⡛⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣠⣆⠀⠀⠀⠀⢠⡷⡛⣛⣼⣿⠟⠙⣧⠅⡄⠀⠀⠀⠀⠀⠀⠰⡆⠀⠀⠀⠀⢠⣾⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣴⢶⠏⠉⠀⠀⠀⠀⠀⠿⢠⣴⡟⡗⡾⡒⠖⠉⠏⠁⠀⠀⠀⠀⣀⢀⣠⣧⣀⣀⠀⠀⠀⠚⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⣠⢴⣿⠟⠁⠀⠀⠀⠀⠀⠀⠀⣠⣷⢿⠋⠁⣿⡏⠅⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠙⣿⢭⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⢀⡴⢏⡵⠛⠀⠀⠀⠀⠀⠀⠀⣀⣴⠞⠛⠀⠀⠀⠀⢿⠀⠂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠂⢿⠘⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⣀⣼⠛⣲⡏⠁⠀⠀⠀⠀⠀⢀⣠⡾⠋⠉⠀⠀⠀⠀⠀⠀⢾⡅⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⡴⠟⠀⢰⡯⠄⠀⠀⠀⠀⣠⢴⠟⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⣹⠆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⡾⠁⠁⠀⠘⠧⠤⢤⣤⠶⠏⠙⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢾⡃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠘⣇⠂⢀⣀⣀⠤⠞⠋⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣼⠇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠈⠉⠉⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠾⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢼⡆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢰⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
    "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠛⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀"
  ];
  // Los puntos encendidos del braille, en una grilla de 2 por carácter de ancho y 4 de alto
  const STAR_DOTS = [], STAR_W = STAR_ART[0].length * 2, STAR_H = STAR_ART.length * 4;
  const BRAILLE = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]];   // bit → [x, y]
  STAR_ART.forEach((line, row) => [...line].forEach((chr, col) => {
    const bits = chr.codePointAt(0) - 0x2800;
    BRAILLE.forEach(([x, y], b) => { if (bits & (1 << b)) STAR_DOTS.push([col * 2 + x, row * 4 + y]); });
  }));

  let cols = 0, rows = 0, cw = 0, ch = 0, dpr = 1, atlas = null, maxR = 1, cx = 0, cy = 0;
  let shapes = [], cur = 0, parts = null;   // parts: caracteres en viaje (null = quieto)
  let clock = 0, phaseAt = 0, phase = "build", raf = 0, visible = false, last = 0, lastFlicker = 0;

  // Pinta algo en una grilla de 2×2 muestras por celda y devuelve las celdas cubiertas
  function sample(paintOn, fill = 1) {
    const s = document.createElement("canvas");
    s.width = cols * 2;
    s.height = rows * 2;
    const g = s.getContext("2d", { willReadFrequently: true });
    g.scale(2 / cw, 2 / ch);   // se dibuja en píxeles reales del bloque
    paintOn(g);
    const px = g.getImageData(0, 0, s.width, s.height).data;
    const sw = s.width, cover = new Float32Array(cols * rows), red = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = ((r * 2) * sw + c * 2) * 4, j = i + sw * 4, n = r * cols + c;
        cover[n] = (px[i + 3] + px[i + 7] + px[j + 3] + px[j + 7]) / 1020;
        red[n] = (px[i] + px[i + 4] + px[j] + px[j + 4]) / 1020;
      }
    }
    const cells = [];
    for (let n = 0; n < cover.length; n++) {
      const k = cover[n], seed = Math.random();
      // Bordes ralos, como en las manos
      if (k < .06 || (k < .35 && seed > k * 2.5)) continue;
      const c = n % cols, r = Math.floor(n / cols);
      const x = c * cw, y = r * ch, dx = x + cw / 2 - cx, dy = y + ch / 2 - cy;
      const edge = k > .5 && Math.min(
        c > 0 ? cover[n - 1] : 0, c < cols - 1 ? cover[n + 1] : 0,
        r > 0 ? cover[n - cols] : 0, r < rows - 1 ? cover[n + cols] : 0) < .25;
      // El rosa (izquierda) más brillante, el violeta más tenue
      const shade = Math.min(1, Math.max(0, (red[n] - .35) / .6));
      cells.push({
        x, y, k, rad: Math.hypot(dx, dy), ang: Math.atan2(dy, dx),
        alpha: edge ? 1 : (.45 + .55 * shade) * Math.min(1, .4 + k) * fill,
        glyph: Math.floor(Math.random() * DENSE.length)
      });
    }
    return cells;
  }

  function drawLogo(g, W, H) {
    const iw = source.naturalWidth, ih = source.naturalHeight;
    let lh = H * .78, lw = lh * iw / ih;
    if (lw > W * .8) { lw = W * .8; lh = lw * ih / iw; }
    g.drawImage(source, (W - lw) / 2, (H - lh) / 2, lw, lh);
  }

  // La estrella en la grilla, centrada y lo más grande que entra (los puntos del
  // braille quedan cuadrados). Se escribe como el logo: cada celda con puntos lleva
  // un carácter cualquiera que cambia; cuantos más puntos le caen, más se ve, y las
  // que reciben uno solo quedan con un carácter tenue
  function star() {
    const W = cols * cw, H = rows * ch;
    const h = Math.min(H * STAR_FIT, W * STAR_FIT * STAR_H / STAR_W), w = h * STAR_W / STAR_H;
    const x0 = (W - w) / 2, y0 = (H - h) / 2;
    const count = new Map();
    for (const [dx, dy] of STAR_DOTS) {
      const px = x0 + (dx + .5) * w / STAR_W, py = y0 + (dy + .5) * h / STAR_H;
      const n = Math.floor(py / ch) * cols + Math.floor(px / cw);
      count.set(n, (count.get(n) || 0) + 1);
    }
    return [...count].map(([n, m]) => {
      const c = n % cols, r = Math.floor(n / cols), x = c * cw, y = r * ch;
      const dx = x + cw / 2 - cx, dy = y + ch / 2 - cy, k = Math.min(1, m / 4);
      return { x, y, k, rad: Math.hypot(dx, dy), ang: Math.atan2(dy, dx),
        alpha: .5 + .5 * Math.min(1, m / 3), glyph: Math.floor(Math.random() * DENSE.length) };
    });
  }

  // Un viaje en espiral entre dos lugares (o desde afuera / hacia afuera)
  function trip(from, to, delay) {
    const out = { r: (from || to).rad + maxR * .9, a: (from || to).ang - 2.4 };
    const a = from ? { r: from.rad, a: from.ang } : out;
    const b = to ? { r: to.rad, a: to.ang } : { r: from.rad + maxR * .9, a: from.ang + 2.4 };
    let turn = ((b.a - a.a) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    if (from && to) turn += Math.PI * .6;   // entre dos formas, un poco más de vuelta
    return { from, to, r0: a.r, a0: a.a, r1: b.r, turn, bulge: from && to ? maxR * .22 : 0, delay };
  }

  // Empareja los caracteres de una forma con los de la otra, en orden de ángulo;
  // los que sobran salen o entran desde afuera
  function morph(A, B) {
    const byAng = (p, q) => p.ang - q.ang;
    const a = [...A].sort(byAng), b = [...B].sort(byAng);
    const n = Math.min(a.length, b.length), big = a.length > b.length ? a : b;
    const pick = new Set(Array.from({ length: n }, (_, i) => Math.floor(i * big.length / n)));
    const rest = big.filter((_, i) => !pick.has(i)), kept = big.filter((_, i) => pick.has(i));
    const [pa, pb] = big === a ? [kept, b] : [a, kept];
    const list = pa.map((p, i) => trip(p, pb[i], (p.rad / maxR) * .3 + Math.random() * .3));
    for (const p of rest) list.push(big === a ? trip(p, null, Math.random() * .4) : trip(null, p, .3 + Math.random() * .38));
    return list;
  }

  function setup() {
    const W = frame.clientWidth, H = frame.clientHeight;
    if (!W || !H || !source.naturalWidth) return;
    cw = W < 600 ? 4.5 : 5;
    ch = Math.round(cw * 1.55);
    cols = Math.floor(W / cw);
    rows = Math.floor(H / ch);
    cx = cols * cw / 2;
    cy = rows * ch / 2;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    try {
      shapes = [sample(g => drawLogo(g, W, H)), star()];
    } catch { return fail(); }
    maxR = Math.max(1, ...shapes.flat().map(p => p.rad));
    atlas = glyphAtlas(cw, ch, dpr, frame);
    if (still.matches) { cur = 0; parts = null; phase = "hold"; }
    else if (phase === "build" && !clock) parts = shapes[0].map(p => trip(null, p, (p.rad / maxR) * .45 + ((p.ang + Math.PI) / (2 * Math.PI)) * .2 + Math.random() * .06));
    else { parts = null; phase = "hold"; phaseAt = clock; }   // al cambiar de tamaño, quieto en la forma actual
    paint();
  }

  function paint() {
    if (!atlas) return;
    const gw = atlas.width / GLYPHS.length, gh = atlas.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const put = (g, x, y, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(atlas, g * gw, 0, gw, gh, Math.round(x * dpr), Math.round(y * dpr), gw, gh);
    };
    const settled = p => (p.k < .3 ? DENSE.length + (p.glyph % FAINT.length) : p.glyph);
    if (!parts) {
      for (const p of shapes[cur]) put(settled(p), p.x, p.y, p.alpha);
    } else {
      const T = (clock - phaseAt) / (phase === "build" ? BUILD : MORPH);
      for (const p of parts) {
        const q = Math.min(1, Math.max(0, (T - p.delay) / SPAN));
        if (!p.from && q <= 0) continue;
        if (p.to && q >= 1) { put(settled(p.to), p.to.x, p.to.y, p.to.alpha); continue; }
        if (!p.to && q >= 1) continue;
        const e = 1 - Math.pow(1 - q, 3);
        const ang = p.a0 + p.turn * e, rad = p.r0 + (p.r1 - p.r0) * e + Math.sin(Math.PI * e) * p.bulge;
        const alpha = (p.from ? p.from.alpha : 0) * (1 - e) + (p.to ? p.to.alpha : 0) * e;
        const fade = p.from ? (p.to ? 1 : 1 - q) : Math.min(1, q * 2.5);
        const g = q > 0 ? Math.floor(Math.random() * DENSE.length) : settled(p.from);
        put(g, cx - cw / 2 + Math.cos(ang) * rad, cy - ch / 2 + Math.sin(ang) * rad, alpha * fade);
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(t) {
    raf = requestAnimationFrame(tick);
    if (!atlas) return;
    const dt = last ? Math.min(t - last, 50) : 0;   // el reloj se frena mientras no se ve
    clock += dt;
    last = t;
    const age = clock - phaseAt;
    if (parts) {
      if (age < (phase === "build" ? BUILD : MORPH) * 1.05) return paint();
      parts = null;
      phase = "hold";
      phaseAt = clock;
    } else if (age > HOLD[cur]) {
      parts = morph(shapes[cur], shapes[1 - cur]);
      cur = 1 - cur;
      phase = "morph";
      phaseAt = clock;
      return paint();
    }
    if (t - lastFlicker > 90) {
      lastFlicker = t;
      const cells = shapes[cur];
      for (let i = 0; i < cells.length; i += 1 + Math.floor(Math.random() * 14)) cells[i].glyph = Math.floor(Math.random() * DENSE.length);
      paint();
    }
  }

  const run = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    if (visible && !still.matches) raf = requestAnimationFrame(tick);
  };
  const begin = () => {
    new ResizeObserver(setup).observe(frame);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(frame);
  };
  Promise.resolve(source.decode ? source.decode().catch(() => null) : null)
    .then(() => (source.naturalWidth ? begin() : fail()));
  still.addEventListener?.("change", () => {
    if (still.matches) { cur = 0; parts = null; phase = "hold"; }
    run();
    paint();
  });
}

// Qué podemos construir juntos: la sección queda fija y el scroll recorre un pasillo 3D
// (adaptado del componente "Endless"). Cada par —logo del cliente a la izquierda,
// captura del proyecto a la derecha— llega desde el fondo, se frena cerca y sigue
// de largo. El centro muestra el proyecto del par más cercano; "Ver detalles" (o un
// click en la captura) abre su descripción y link.
function worksCorridor(small) {
  const section = document.getElementById("proyectos");
  const stage = section && section.querySelector(".works__stage");
  const items = stage ? [...stage.querySelectorAll(".work")] : [];
  const N = items.length;
  if (!N) return null;

  const Z_FAR = -2400;  // profundidad de entrada
  const Z_NEAR = 760;   // pasa al lado de quien mira
  const AHEAD = 3;      // cuántos pares se ven acercándose
  const ANGLE = small ? 18 : 24;
  const LINGER = .8;    // 0..1: cuánto se frena cada par al estar cerca

  section.setAttribute("data-works", "");
  const scene = document.createElement("div");
  scene.className = "works__scene";
  scene.setAttribute("aria-hidden", "true");
  const world = document.createElement("div");
  world.className = "works__world";
  scene.append(world);
  stage.prepend(scene);
  const now = document.createElement("div");
  now.className = "works__now";
  stage.append(now);

  const planes = [];
  const codeStops = [];
  // Proyecto cuya placa de logo ocupa el isotipo viajero (figure.work__logo[data-mark])
  const dock = items.findIndex(item => item.querySelector(".work__logo[data-mark]"));
  let dockPlane = null;
  items.forEach((item, i) => {
    const logo = item.querySelector(".work__logo");
    const shot = item.querySelector(".work__shot");
    const left = document.createElement("div");
    left.className = "works__plane works__plane--logo" + (logo.classList.contains("on-dark") ? " on-dark" : "");
    const logoImg = !logo.hasAttribute("data-mark") && logo.querySelector("img");
    if (logoImg) left.append(logoImg.cloneNode());
    if (i === dock) dockPlane = left;
    const right = document.createElement("div");
    right.className = "works__plane works__plane--shot";
    right.append(shot.querySelector("img").cloneNode());
    if (shot.hasAttribute("data-code")) {
      right.classList.add("works__plane--code");
      codeStops.push(codeScreen(right));
    }
    [left, right].forEach(el => { const img = el.querySelector("img"); if (img) img.loading = "eager"; });
    right.style.cursor = "pointer";
    right.addEventListener("click", () => { if (i === current) toggle(true); });
    world.append(left, right);
    planes.push({ el: left, side: -1, i }, { el: right, side: 1, i });
  });

  // El isotipo de la entrada (worksIntro) viaja del título de la sección al del proyecto en foco.
  // Las posiciones salen del layout (título de la sección y caja del centro), no del isotipo
  // mismo, porque puede estar a mitad de una transición.
  const mark = section.querySelector(".works__mark");
  const headTitle = section.querySelector(".works__head .works__title");
  const MARK_SCALE = .6;
  function placeMark() {
    if (!mark || !headTitle) return;
    if (current < 0) { mark.style.translate = ""; mark.style.scale = ""; return; }
    const t = headTitle.getBoundingClientRect();
    const h = mark.clientHeight;
    const fromX = t.left + t.width / 2;
    const fromY = t.top - parseFloat(getComputedStyle(mark).marginBottom) - h / 2;
    let toX, toY, scale;
    if (current === dock && dockPlane) {
      // Último proyecto: al centro de su placa de logo, ocupando buena parte. La placa se
      // mueve con el scroll, así que el viaje se calcula acá cuadro a cuadro (desde donde
      // estaba al llegar hacia donde está la placa ahora) y no con una transición CSS,
      // que al cambiarle el destino en cada cuadro nunca llega y termina en un salto.
      const p = dockPlane.getBoundingClientRect();
      const dx = p.left + p.width / 2 - fromX;
      const dy = p.top + p.height / 2 - fromY;
      const ds = p.width * .6 / mark.clientWidth;
      const k = Math.min(1, (performance.now() - dockFrom.t) / DOCK_MS);
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      mark.style.translate = `${(dockFrom.x + (dx - dockFrom.x) * e).toFixed(1)}px ${(dockFrom.y + (dy - dockFrom.y) * e).toFixed(1)}px`;
      mark.style.scale = (dockFrom.s + (ds - dockFrom.s) * e).toFixed(3);
      return;
    } else {
      const n = now.getBoundingClientRect();
      toX = n.left + n.width / 2;
      // Sobre el borde de la caja: abierta tiene fondo, así no lo tapa
      toY = n.top - 12 - h * MARK_SCALE / 2;
      scale = MARK_SCALE;
    }
    mark.style.translate = `${Math.round(toX - fromX)}px ${Math.round(toY - fromY)}px`;
    mark.style.scale = scale.toFixed(3);
  }
  function beat() {
    if (!mark) return;
    mark.classList.remove("is-beat");
    void mark.getBoundingClientRect();
    mark.classList.add("is-beat");
  }

  const DOCK_MS = 800;
  let current = -1, offX = 0, dockRaf = 0, dockFrom = null;
  function show(i) {
    if (i === current) return;
    current = i;
    cancelAnimationFrame(dockRaf);
    if (i === dock && mark) {
      // Parte de donde está ahora (aunque venga a mitad de una transición) y desde acá
      // lo mueve placeMark, sin transición CSS
      const cs = getComputedStyle(mark);
      const [x = 0, y = 0] = cs.translate === "none" ? [] : cs.translate.split(" ").map(parseFloat);
      const sc = cs.scale === "none" ? 1 : parseFloat(cs.scale);
      mark.style.translate = `${x}px ${y}px`;
      mark.style.scale = String(sc);
      mark.classList.add("is-docked");
      dockFrom = { x, y, s: sc, t: performance.now() };
      // Si el scroll se detiene a mitad del viaje, el viaje sigue igual
      const tick = () => {
        placeMark();
        if (current === dock && performance.now() - dockFrom.t < DOCK_MS) dockRaf = requestAnimationFrame(tick);
      };
      dockRaf = requestAnimationFrame(tick);
    } else {
      mark?.classList.remove("is-docked");
    }
    section.classList.toggle("has-current", i >= 0);
    now.classList.remove("is-open");
    if (i < 0) { now.replaceChildren(); placeMark(); return; }
    const info = items[i].querySelector(".work__info");
    const more = document.createElement("button");
    more.type = "button";
    more.className = "works__more";
    more.setAttribute("aria-expanded", "false");
    more.innerHTML = moreLabel(i);
    more.addEventListener("click", () => toggle());
    const detail = document.createElement("div");
    detail.className = "works__detail";
    detail.append(...[".work__desc", ".work__action"].map(sel => info.querySelector(sel).cloneNode(true)));
    now.replaceChildren(info.querySelector(".work__title").cloneNode(true), info.querySelector(".work__client").cloneNode(true), detail, more);
    placeMark();
    beat();
  }
  // Cada tarjeta es un ejemplo de un tipo de trabajo; la última (proyectos propios) no
  function moreLabel(i) {
    return i === dock
      ? '<span class="es-only">Ver detalles</span><span class="en-only">View details</span>'
      : '<span class="es-only">Ver ejemplo</span><span class="en-only">See example</span>';
  }
  function toggle(force) {
    const open = now.classList.toggle("is-open", force);
    const more = now.querySelector(".works__more");
    if (!more) return;
    more.setAttribute("aria-expanded", String(open));
    more.innerHTML = open
      ? '<span class="es-only">Cerrar</span><span class="en-only">Close</span>'
      : moreLabel(current);
    placeMark();
  }

  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight;
    let w = small ? Math.min(W * .34, 230) : Math.min(W * .22, 380);
    w = Math.min(w, H * .58 * .75);   // que el plano cercano entre en el alto
    offX = W * (small ? .31 : .33);
    stage.style.setProperty("--plane-w", `${Math.round(w)}px`);
  }

  function render(p) {
    // r recorre los pares; s lo frena cerca de cada entero (el par queda "en foco")
    const r = -1.4 + p * (N + .5);
    const s = r - LINGER * Math.sin(2 * Math.PI * r) / (2 * Math.PI);
    for (const { el, side, i } of planes) {
      const u = s - i;
      if (u < -AHEAD - .1 || u > 1.05) { el.style.opacity = "0"; el.style.visibility = "hidden"; continue; }
      const z = u <= 0 ? u / AHEAD * -Z_FAR : u * Z_NEAR;
      // Entra y sale con un fundido; los del fondo quedan velados (del color del fondo,
      // no transparencia), así el texto del centro se lee
      const fade = Math.min(1, (u + AHEAD) / .5, (1 - u) / .3);
      el.style.visibility = "visible";
      el.style.opacity = String(Math.max(0, fade));
      el.style.setProperty("--dim", u < -.4 ? Math.min(.7, (-.4 - u) * .32).toFixed(3) : "0");
      el.style.zIndex = String(Math.round(z + 3000));
      el.style.transform = `translate(-50%, -50%) translate3d(${side * offX}px, 0, ${z}px) rotateY(${-side * ANGLE}deg)`;
    }
    const near = Math.round(s);
    show(s > -.55 && near < N && Math.abs(s - near) < .45 ? near : -1);
    if (current === dock) placeMark();
  }

  layout();
  let progress = 0;
  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: () => `+=${Math.round(window.innerHeight * (N + .5) * .9)}`,
    pin: true,
    scrub: true,
    invalidateOnRefresh: true,
    onRefresh: () => { layout(); render(progress); placeMark(); },
    onUpdate: self => { progress = self.progress; render(progress); }
  });
  render(0);

  return () => {
    scene.remove();
    now.remove();
    section.removeAttribute("data-works");
    section.classList.remove("has-current");
    stage.style.removeProperty("--plane-w");
    cancelAnimationFrame(dockRaf);
    codeStops.forEach(stop => stop());
    if (mark) { mark.style.translate = ""; mark.style.scale = ""; mark.classList.remove("is-beat", "is-docked"); }
  };
}

// ── Movimiento ────────────────────────────────────────────────────────────────
// Idea del template: las cosas llegan desordenadas y se ordenan.

// Líneas de un titular que entran desde lados alternos (una .ln por línea, por idioma)
function slab(el) {
  const tl = gsap.timeline();
  const groups = new Map();
  el.querySelectorAll(".ln").forEach(ln => {
    if (!groups.has(ln.parentElement)) groups.set(ln.parentElement, []);
    groups.get(ln.parentElement).push(ln);
  });
  if (!groups.size) groups.set(el, [el]);
  groups.forEach(lines => {
    tl.fromTo(lines,
      {
        xPercent: i => (i % 2 ? 22 : -22),
        clipPath: i => (i % 2 ? "inset(-15% 0% -15% 100%)" : "inset(-15% 100% -15% 0%)")
      },
      { xPercent: 0, clipPath: "inset(-15% 0% -15% 0%)", duration: .9, ease: "power3.out", stagger: .09, clearProps: "clipPath" },
      0);
  });
  return tl;
}

// Badge que aparece con un giro
function pop(el) {
  return gsap.timeline().fromTo(el, { scale: 0, rotation: -35 },
    { scale: 1, rotation: 0, duration: .6, ease: "back.out(2.2)", clearProps: "transform" });
}

// Marco que se abre desde una columna central
function open(el) {
  const radius = getComputedStyle(el).borderTopLeftRadius || "0px";
  const img = el.querySelector("img");
  const tl = gsap.timeline().fromTo(el,
    { clipPath: `inset(0% 44% 0% 44% round ${radius})` },
    { clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: 1.1, ease: "power3.inOut", clearProps: "clipPath" }, 0);
  if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.3, ease: "power3.out", clearProps: "transform" }, 0);
  return tl;
}

const EFFECTS = { slab, pop, open };

function revealOnScroll() {
  document.querySelectorAll("[data-motion]").forEach(el => {
    const effect = EFFECTS[el.dataset.motion];
    if (!effect) return;
    const anim = effect(el);
    if (el.closest(".hero")) {
      anim.delay(el.dataset.motion === "pop" ? .9 : .1);
      return;
    }
    anim.pause();
    ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, animation: anim });
  });
}

// Proceso: las tarjetas arrancan apiladas y giradas, y se despliegan con el scroll
function processPile() {
  const list = document.querySelector(".steps");
  const cards = list ? [...list.children] : [];
  if (cards.length < 2) return;
  const first = cards[0];
  const oneRow = () => cards.every(c => c.offsetTop === first.offsetTop);
  const turns = [-8, 4, 9, -5, 6];
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: list, start: "top 90%", end: () => (oneRow() ? "center 55%" : "top 20%"),
      scrub: .5, invalidateOnRefresh: true
    }
  });
  cards.forEach((card, i) => tl.fromTo(card, {
    x: () => oneRow()
      ? (list.clientWidth / 2 - (card.offsetLeft + card.offsetWidth / 2)) * .9
      : (first.offsetLeft - card.offsetLeft) * .9,
    y: () => oneRow()
      ? Math.abs(i - (cards.length - 1) / 2) * 14
      : (first.offsetTop - card.offsetTop) * .9,
    rotation: turns[i % turns.length]
  }, { x: 0, y: 0, rotation: 0, ease: "power2.inOut", duration: 1 }, i * .05));
  // Cuando las tarjetas se despliegan, cada ícono se dibuja trazo a trazo
  cards.forEach((card, i) => {
    const strokes = card.querySelectorAll(".step__icon > *");
    if (strokes.length) tl.fromTo(strokes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", duration: .35, stagger: .04 }, .75 + i * .06);
  });
}

// Scroll suave con la rueda del mouse (el táctil queda nativo)
function smoothScroll() {
  if (!window.Lenis) return null;
  const lenis = new Lenis({ lerp: .085, anchors: true });
  const tick = time => lenis.raf(time * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); };
}

function initMotion() {
  const ready = () => root.classList.remove("motion-wait");
  if (!window.gsap || !window.ScrollTrigger) return ready();
  gsap.registerPlugin(ScrollTrigger);

  // Se arma de nuevo al cruzar 900px o al cambiar la preferencia de movimiento
  gsap.matchMedia().add({
    desk: "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
    phone: "(max-width: 899.98px) and (prefers-reduced-motion: no-preference)"
  }, ctx => {
    // Las escenas se crean de arriba hacia abajo: el pin de Qué podemos construir juntos agrega altura
    const small = ctx.conditions.phone || window.matchMedia("(pointer: coarse)").matches;
    const cleanups = [smoothScroll()];
    processPile();
    cleanups.push(worksCorridor(small));
    revealOnScroll();
    ScrollTrigger.sort();
    ready();
    return () => cleanups.forEach(fn => fn && fn());
  });
  ready();
}

// ── Qué podemos construir juntos: entrada con el isotipo ──────────────────────────────
// Copia el isotipo del nav sobre el título; al llegar a la sección se arma (enlaces que
// se trazan, nodos en orden) y recién después aparecen el título y la bajada. Una sola vez.
function worksIntro() {
  const head = document.querySelector(".works__head");
  const mark = document.querySelector(".nav__brand .brand-mark");
  if (!head || !mark) return;
  // Placa del último proyecto: sin JS queda vacía; acá lleva el isotipo quieto (en el pasillo
  // no se ve: la ocupa el que viaja)
  document.querySelectorAll(".work__logo[data-mark]").forEach(fig => fig.append(mark.cloneNode(true)));
  const copy = mark.cloneNode(true);
  copy.classList.add("works__mark");
  head.prepend(copy);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
  head.setAttribute("data-intro", "");
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    head.classList.add("is-in");
    io.disconnect();
  }, { threshold: .45 });
  io.observe(head);
}

// ── Inicio ────────────────────────────────────────────────────────────────────
document.querySelectorAll(".lang-btn").forEach(btn => {
  const on = btn.dataset.lang === (root.dataset.lang || "es");
  btn.classList.toggle("on", on);
  btn.setAttribute("aria-pressed", String(on));
  btn.addEventListener("click", () => setLang(btn.dataset.lang));
});

document.getElementById("theme-btn").addEventListener("click", () =>
  setTheme(root.dataset.theme === "dark" ? "light" : "dark")
);

document.getElementById("year").textContent = new Date().getFullYear();

initNav();
asciiField();
worksIntro();
document.querySelectorAll(".work__shot[data-code]").forEach(codeScreen);
asciiHands();
asciiBrand();

// Las medidas dependen de las fuentes: se espera a que carguen (máximo 1,2 s)
Promise.race([
  document.fonts ? document.fonts.ready : Promise.resolve(),
  new Promise(r => setTimeout(r, 1200))
]).then(initMotion);
