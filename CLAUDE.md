# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development

Serve locally with any static server:
```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

No build step, no package manager. GSAP 3.13.0, ScrollTrigger and Lenis 1.3.27 load from jsDelivr with pinned versions and SRI hashes (end of `index.html`); if a version changes, recompute its `integrity` hash.

## Architecture

Pure vanilla HTML/CSS/JS — no framework, no transpiler. The visual system, layout and motion are adapted from the 8B "STRADE" template (MIT, see `licenses/8B-template-MIT.txt`; keep the header comment in `index.html` and the "Diseño base: 8B" footer credit).

| File | Role |
|------|------|
| `index.html` | All page content (both languages baked in as static HTML) |
| `styles.css` | All visual styles: tokens → base → pieces → nav → sections → motion → responsive |
| `script.js` | Language/theme toggles, nav (hide on scroll + mobile menu), footer ASCII hands and all scroll scenes |
| `img/logos/` | Site logo and client logos |
| `img/placeholders/` | Provisional SVGs (marked `data-placeholder` in the HTML): one image per project in `proyectos/` (shown 3:4 in the corridor, 4:3 in the static grid). Replace with real screenshots |

### Bilingual system

Language is controlled by `data-lang` attribute on `<html>` (values: `"es"` / `"en"`).
CSS classes toggle visibility — no JS re-renders:
- `.es-only` — hidden when `data-lang="en"`
- `.en-only` — hidden when `data-lang="es"` (default)

All copy lives directly in `index.html`. To add/edit content, edit the HTML; update both the `.es-only` and `.en-only` sibling spans. After a language switch `script.js` calls `ScrollTrigger.refresh()` because text widths change.

### Theme system

`data-theme="dark"` on `<html>` enables dark mode (attribute absent = light). Language and theme choices persist in `localStorage` (`si-lang`, `si-theme`) and are applied by the inline script in `<head>` before first paint.
All colors, fonts and radii are CSS variables in `:root` / `[data-theme="dark"]` at the top of `styles.css`.

### Design tokens

- Palette from the template: pale green-grey ground (`--bg`), near-black ink, dashed rules (`--rule`), `--soft` behind frames. Accent is bordó (`--accent`, with `--on-accent` and `--btn-hover-ink`); change it in both themes.
- Type: `--display` (Archivo, condensed via `--display-width`, always uppercase) for headings, `--text` (Hanken Grotesk) for everything else.
- Three radii only: `--r-lg` (frames, footer), `--r-md` (cards), `--r-pill` (buttons, badges). No shadows or gradients.
- Facts go on dashed rules (`.specs`, `.work__meta`), not in boxes. Contact channels are icon buttons (`.reach`) in the footer; the last project card ("Siempre construyendo") reuses GitHub/LinkedIn/Instagram from it, recoloured for the page background (`.work__action .reach__icon`). Numbers appear only where the content is a real sequence (Proceso).

### Sections

Order in DOM: Hero (`#hero-landing`: only the h1 and the ASCII block; block left 7 cols, title right 5 cols bottom-aligned, block first on mobile; services, CTA and "first consultation free" were removed on purpose because the rest of the page covers them) → Proceso (`#proceso`) → Qué podemos construir juntos (`#proyectos`, clients and projects together) → footer, which is also Contacto (`footer#contacto`: `.footer__stage` = ASCII hands with the contact icons over the top-right and the "Let's work together" title over the bottom-left, stacked under 600px; then lede + WhatsApp button and location; then ©). No nav links in the footer.

### Header

- Brand: the isotype is inline SVG (`.brand-mark`), redrawn from `img/logos/salvatore_inf_logo_notext.png` (node centres/radii in its 221×191 space): links and nodes in `--ink`, the core in `--accent`. On load the links trace and the nodes pop in by `--i`; on hover they beat in a chain. Next to it `SALVATORE` (display) over `INFORMATICS` (small, spaced, `--muted`); the words hide under 390px.
- Links: each `.nav-link` has a Lucide line icon (`.nav-link__icon`, `pathLength="1"`, stroke `--accent`) that retraces on hover; the underline lives on `.nav-link__label`.

### Motion (`script.js` → `initMotion`)

Built inside `gsap.matchMedia()`: only runs with `prefers-reduced-motion: no-preference`, and rebuilds when crossing 900px. Without the libraries or with reduced motion, every section shows its finished static layout. The idea: things arrive scattered and settle into order.
- `data-motion="slab"` on a heading: each `.ln` slides in from alternating sides. Keep one `.ln` per visual line, inside each language span.
- `data-motion="pop"` (badges) and `data-motion="open"` (frames opening from a centre column).
- Hero title: `motion-wait` on `<html>` hides it until motion starts (removed after 2.5 s regardless).
- Hero block (`script.js` → `asciiBrand`, independent of GSAP): a black `--panel` frame where the isotype (`img/logos/salvatore_inf_logo_notext.png`) is printed in ASCII with the footer's style (shared `glyphAtlas`, colour `--ascii`, brightness from the logo's pink→violet). It alternates with Martín's fastfetch star (`star()`, from `STAR_ART`, braille: each char is 2×4 dots, kept square), centred and as big as `STAR_FIT` of the block allows, written like the logo: every cell that gets dots shows a random flickering glyph, more dots = more opacity, a single dot = a faint glyph. On entering view the glyphs spiral in and build the logo, then swirl into the star and back, looping (`HOLD`, `MORPH`); the clock pauses off-screen. Static logo with reduced motion; the plain PNG shows without JS or if the canvas can't read the image (`data-noascii`, e.g. opened as `file://`).
- Proceso: `processPile` spreads the cards from a pile as you scroll.
- Qué podemos construir juntos: `worksCorridor` pins the section (`data-works` switches the CSS to a full-screen stage on the page background) and scroll drives a 3D corridor (adapted from the "Endless" component). Each `.work` becomes a pair of planes (client logo left, screenshot right) that comes from the back, slows near the viewer (`LINGER`) and passes; far planes get a background-coloured veil (`--dim`). The centre (`.works__now`) shows the nearest project; "Ver ejemplo" ("Ver detalles" on the last, own-projects card) or a click on its screenshot opens description and link. The `.works__list` stays in the DOM visually hidden for screen readers. Without motion: heading + grid of project cards.
- Qué podemos construir juntos intro (`script.js` → `worksIntro`, independent of GSAP): clones the nav `.brand-mark` above the title (`.works__mark`); when the heading comes into view the mark builds (links trace, nodes pop) and then the title and caption fade in, once. While a project is in focus, `worksCorridor` → `placeMark` moves it (CSS `translate` + `scale`, positions measured from the section title and `.works__now`, never from the mark itself) to sit above that project's title, and it beats on each new project; it returns when none is in focus. The project whose logo figure is `.work__logo[data-mark]` (empty, the last one) is the exception: there the mark travels into that left plane, scaled to ~60% of its width, moved by JS frame by frame for the whole trip (`DOCK_MS`, eased from wherever it was towards where the plane is now; a CSS transition retargeted every frame never arrives and ends in a jump) and then follows it (`.is-docked`, no transition); in the static grid that figure gets a still copy of the mark. Under 600px it is offset with `top`, not `transform`, because `scale` would scale a transform offset. Static with reduced motion or without JS.
- Code terminal (`script.js` → `codeScreen`): a `.work__shot[data-code]` gets a black (`--panel`) canvas that types `CODE_SNIPPETS` one after another (prompt in `--panel-ink`, code in `--ascii`, `//`/`#` notes in `--panel-muted`, `✓` output appears whole; the cursor cell flickers random glyphs while typing). Attached to the grid figure on load and to the corridor's right plane (`.works__plane--code`); runs only while visible; first snippet static with reduced motion; the screenshot underneath is the no-JS fallback.
- Lenis smooths wheel scrolling only (touch stays native).

### Background: grain + glyph field

- Grain: `--grain` (SVG `feTurbulence` noise, one per theme) layered over `--bg` on `body` and `.nav`. Strength is the alpha row of its `feColorMatrix`.
- Glyph field (`script.js` → `asciiField`): a fixed `canvas.field` behind everything, created by JS (nothing without JS), using the shared `glyphAtlas` in `--ink` at `--field-alpha` (per theme). Slow value noise decides where glyphs appear, it scrolls at `PARALLAX` of the page, flickers, and brightens around the mouse (`TORCH`). It also runs behind the projects corridor. Static with reduced motion.

### Footer ASCII hands (`script.js` → `asciiHands`)

The hands of Michelangelo's "Creation of Adam" (public domain) head the footer, printed as flickering monospace glyphs on `.hands__canvas`. Shape: outlines traced by hand from the fresco (`ADAM`/`GOD` point lists, in the 1080×250 space of `img/creacion-adan-manos.jpg`); shading: brightness of that grayscale crop. Glyphs are pre-drawn into an atlas; outline cells at full opacity. The hands come together as the band scrolls up to ~15% of the viewport (or the page ends). Independent of GSAP; runs only while visible; static and joined with reduced motion; hidden without JS. The visible window (`view`) must match `.hands` `aspect-ratio` in CSS (desktop and <600px). Colour: `--ascii`.

### Repeated patterns

- Process steps: duplicate a `<li class="step card">`. Each `.step__frame` carries a Lucide line icon (`svg.step__icon`, ISC) whose shapes have `pathLength="1"`; `processPile` draws them in after the cards spread.
- Projects: duplicate a `<li class="work">`: `.work__logo` (client logo; add `on-dark` for a logo with a baked dark background), `.work__shot` (screenshot) and `.work__info` (title, client, description, link or badge). No stack/topics rows (`.work__meta`) on the cards: removed on purpose.

### Removed: Metodología

The Metodología section (4-stage story with Excel/app/chat/terminal mocks in a sideways pinned rail) was removed on 2026-12-02 while a better way to present it is found. Its full HTML/CSS/JS is in `git stash` "checkpoint: STRADE con sección Metodología".

### Unused assets

`img/3d/` and `img/common/` are no longer referenced by the page.
