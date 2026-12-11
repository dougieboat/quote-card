import { quotes, CATEGORIES, KINDS } from "../data/quotes.js";

// Brand palette (matches the dougieboat profile header: #5B6EE1 → #A2AEEB).
const THEMES = {
  light: { text: "#1f2328", muted: "#59636e", accent: "#5B6EE1", accent2: "#A2AEEB", track: "#d1d9e0" },
  dark:  { text: "#e6edf3", muted: "#9198a1", accent: "#A2AEEB", accent2: "#5B6EE1", track: "#3d444d" },
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v, fallback) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

// Minutes between quotes: default 10, 0 turns rotation off, decimals allowed (min 0.1).
const minutes = (v) => {
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return 10;
  if (n <= 0) return 0;
  return Math.round(clamp(n, 0.1, 1440) * 100) / 100;
};

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Read and sanitize the query options. */
export function parseOptions(query = {}) {
  const pick = (v) => (Array.isArray(v) ? v[0] : v);
  const list = (v) =>
    String(pick(v) ?? "")
      .toLowerCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const theme = String(pick(query.theme) ?? "auto").toLowerCase();
  const bg = String(pick(query.bg) ?? "card").toLowerCase();
  return {
    interval: minutes(pick(query.interval)),                 // minutes; 0 = no rotation
    count: clamp(int(pick(query.count), 6), 1, 24),          // quotes per card
    width: clamp(int(pick(query.width), 600), 320, 1000),
    theme: ["light", "dark", "auto"].includes(theme) ? theme : "auto",
    bg: ["card", "transparent"].includes(bg) ? bg : "card",
    categories: list(query.category).filter((c) => CATEGORIES.includes(c) || KINDS.includes(c)),
    id: int(pick(query.id), 0),
  };
}

/** Pick `count` distinct random quotes, honouring the category/kind filter. */
export function selectQuotes({ categories, count, id, interval }) {
  if (id) {
    const q = quotes.find((x) => x.id === id);
    if (q) return [q];
  }
  let pool = categories.length
    ? quotes.filter((q) => categories.includes(q.category) || categories.includes(q.kind))
    : quotes;
  if (!pool.length) pool = quotes;
  const a = pool.slice();
  const n = Math.min(interval > 0 ? count : 1, a.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Greedy word wrap using an average glyph width. */
function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    if (!line) line = w;
    else if ((line + " " + w).length <= maxChars) line += " " + w;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function attribution(q) {
  const by = q.source === "KJV" ? `${q.by} (KJV)` : q.by;
  return (q.attributed ? "attributed to " : "") + by;
}

const sourceLine = (q) => (q.source === "KJV" ? "" : q.source);

const SERIF = "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";

/** Build the SVG card. */
export function renderCard(list, opts) {
  const { width: W, interval, theme, bg } = opts;
  const rotate = interval > 0 && list.length > 1;

  const pad = { l: 78, r: 28, t: 30, b: rotate ? 34 : 26 };
  const fs = 17;            // quote font size
  const lh = 26;            // quote line height
  const textW = W - pad.l - pad.r;
  const maxChars = Math.max(18, Math.floor(textW / (fs * 0.5)));
  const metaChars = Math.max(20, Math.floor(textW / (12.5 * 0.55)));

  const blocks = list.map((q) => {
    const lines = wrap(`${q.text}`, maxChars);
    const src = sourceLine(q) ? wrap(sourceLine(q), metaChars).slice(0, 2) : [];
    const h = lines.length * lh + 14 + 20 + src.length * 18;
    return { q, lines, src, h };
  });
  const contentH = Math.max(...blocks.map((b) => b.h));
  const H = Math.round(pad.t + contentH + pad.b);

  // ── Styles ────────────────────────────────────────────────────────────
  const vars = (t) =>
    `--text:${t.text};--muted:${t.muted};--accent:${t.accent};--accent2:${t.accent2};--track:${t.track};`;
  let css = theme === "auto"
    ? `svg{${vars(THEMES.light)}}@media (prefers-color-scheme: dark){svg{${vars(THEMES.dark)}}}`
    : `svg{${vars(THEMES[theme])}}`;

  css += `
.q{font:italic ${fs}px ${SERIF};fill:var(--text)}
.by{font:600 13px ${SANS};fill:var(--accent);letter-spacing:.2px}
.src{font:12.5px ${SANS};fill:var(--muted)}
.mark{font:700 56px ${SERIF};fill:var(--accent);opacity:.35}
.dot{fill:var(--track)}
.dot.on{fill:var(--accent)}
.track{fill:var(--track)}
.bar{fill:url(#g)}`;

  const N = blocks.length;
  if (rotate) {
    const T = N * interval * 60; // full cycle, seconds
    const slot = 100 / N;
    const fade = Math.min((1.2 / T) * 100, slot / 4);
    const f = (n) => `${Math.max(0, Math.min(100, n)).toFixed(4)}%`;
    for (let i = 0; i < N; i++) {
      const s = i * slot;
      const e = (i + 1) * slot;
      const frames = i === 0
        ? `0%{opacity:1}${f(e - fade)}{opacity:1}${f(e)}{opacity:0}${f(100 - fade)}{opacity:0}100%{opacity:1}`
        : `0%{opacity:0}${f(s - fade)}{opacity:0}${f(s)}{opacity:1}${f(e - fade)}{opacity:1}${f(e)}{opacity:0}100%{opacity:0}`;
      css += `@keyframes k${i}{${frames}}.s${i}{animation:k${i} ${T}s linear infinite}`;
    }
    css += `
@keyframes p{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.bar{transform-box:fill-box;transform-origin:left center;animation:p ${interval * 60}s linear infinite}
@media (prefers-reduced-motion: reduce){.bar{animation:none;transform:scaleX(1);opacity:.5}}`;
  }

  // ── Content ───────────────────────────────────────────────────────────
  const slides = blocks
    .map((b, i) => {
      let y = pad.t + 18;
      const qLines = b.lines
        .map((ln, j) => `<tspan x="${pad.l}" y="${y + j * lh}">${esc(ln)}</tspan>`)
        .join("");
      y += (b.lines.length - 1) * lh + 14 + 20;
      const by = `<text class="by" x="${pad.l}" y="${y}">— ${esc(attribution(b.q))}</text>`;
      const src = b.src
        .map((ln, j) => `<text class="src" x="${pad.l}" y="${y + 18 * (j + 1)}">${esc(ln)}</text>`)
        .join("");
      const vis = rotate ? ` class="s${i}"${i ? ' opacity="0"' : ""}` : "";
      return `<g${vis}><text class="q">${qLines}</text>${by}${src}</g>`;
    })
    .join("");

  const frame = bg === "card"
    ? `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="#5B6EE1" fill-opacity="0.06" stroke="#8b949e" stroke-opacity="0.3"/>`
    : "";

  let footer = "";
  if (rotate) {
    const barW = Math.min(160, W - pad.l - pad.r - N * 14 - 16);
    const y = H - 18;
    const dots = blocks
      .map((_, i) => {
        const cx = pad.l + 4 + i * 12;
        return `<circle class="dot" cx="${cx}" cy="${y}" r="3"/><circle class="dot on s${i}" cx="${cx}" cy="${y}" r="3"${i ? ' opacity="0"' : ""}/>`;
      })
      .join("");
    const bx = W - pad.r - barW;
    footer = `${dots}<rect class="track" x="${bx}" y="${y - 1.5}" width="${barW}" height="3" rx="1.5"/><rect class="bar" x="${bx}" y="${y - 1.5}" width="${barW}" height="3" rx="1.5"/>`;
  }

  const label = blocks.map((b) => `"${b.q.text}" — ${attribution(b.q)}`).join(" | ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${esc(label)}</title>
<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#5B6EE1"/><stop offset="1" stop-color="#A2AEEB"/></linearGradient></defs>
<style>${css}</style>
${frame}
<rect x="22" y="${pad.t - 4}" width="4" height="${H - pad.t - pad.b + 8}" rx="2" fill="url(#g)"/>
<text class="mark" x="36" y="${pad.t + 38}">“</text>
${slides}
${footer}
</svg>`;
}

/** Shared request handler (works in Vercel and in plain Node http). */
export function handle(query, res) {
  const opts = parseOptions(query);
  const list = selectQuotes(opts);
  const format = String((Array.isArray(query.format) ? query.format[0] : query.format) ?? "svg");

  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (format === "json") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.statusCode = 200;
    res.end(JSON.stringify({ count: list.length, interval: opts.interval, quotes: list }, null, 2));
    return;
  }
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.statusCode = 200;
  res.end(renderCard(list, opts));
}
