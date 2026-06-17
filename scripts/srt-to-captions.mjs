#!/usr/bin/env node
/**
 * Parse edge-tts SRT → Remotion-compatible caption JSON (Caption[] format).
 * Output: JSON array matching @remotion/captions Caption type.
 *
 * Usage: node srt-to-captions.mjs [options] <input.srt> <output.json>
 *
 * Options:
 *   --offset SECONDS    Shift all timestamps forward (for combined audio with intro)
 *   --pages             Also output TikTok-style page grouping (for debugging)
 *   --html              Also output old-style caption-overlay.html (legacy)
 *
 * Output format (Caption[]):
 *   [{ text: string, startMs: number, endMs: number, timestampMs: null, confidence: null }]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// Parse args
let OFFSET = 0;
let outputPages = false;
let outputHtml = false;
const args = process.argv.slice(2);

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--offset" && args[i + 1]) {
    OFFSET = parseFloat(args[i + 1]);
    args.splice(i, 2);
    i--;
  } else if (args[i] === "--pages") {
    outputPages = true;
    args.splice(i, 1);
    i--;
  } else if (args[i] === "--html") {
    outputHtml = true;
    args.splice(i, 1);
    i--;
  }
}

const srtPath = resolve(args[0] || "assets/narration.srt");
const outPath = resolve(args[1] || "public/captions.json");

function toMs(t) {
  const [h, m, rest] = t.trim().split(":");
  const [s, ms] = rest.split(",");
  return (
    (parseInt(h, 10) * 3600 +
      parseInt(m, 10) * 60 +
      parseInt(s, 10)) *
      1000 +
    parseInt(ms, 10)
  );
}

function parseSrt(content) {
  return content
    .trim()
    .split(/\n\n+/)
    .map((block) => {
      const lines = block.trim().split("\n");
      if (lines.length < 3) return null;
      const [start, end] = lines[1].split(" --> ").map(toMs);
      return { startMs: start + OFFSET * 1000, endMs: end + OFFSET * 1000 };
    })
    .filter(Boolean);
}

/** TTS script uses spoken brand「AI小儿科」; on-screen captions show the site URL. */
function toDisplayText(text) {
  return text.replace(/AI\s*小儿科/g, "aixiaoerke.com");
}

function parseSrtText(content) {
  return content
    .trim()
    .split(/\n\n+/)
    .map((block) => {
      const lines = block.trim().split("\n");
      if (lines.length < 3) return null;
      const text = lines.slice(2).join(" ").trim();
      return toDisplayText(text);
    })
    .filter(Boolean);
}

const rawContent = readFileSync(srtPath, "utf8");
const timings = parseSrt(rawContent);
const texts = parseSrtText(rawContent);

// Build Caption[] — split text into words for @remotion/captions
// Each SRT entry becomes a single caption with full text
// @remotion/captions parseSrt handles per-word splitting natively,
// so we keep each SRT line as one caption entry.
const captions = timings.map((t, i) => ({
  text: " " + texts[i], // leading space for whiteSpace: "pre"
  startMs: Math.round(t.startMs),
  endMs: Math.round(t.endMs),
  timestampMs: null,
  confidence: null,
}));

const outJson = JSON.stringify(captions, null, 2);
writeFileSync(outPath, outJson);
console.log(`Wrote ${captions.length} captions → ${outPath}`);
console.log(`Duration: ${(captions[captions.length - 1].endMs / 1000).toFixed(2)}s`);

// Optional: output TikTok-style page timing for debugging
if (outputPages) {
  const PAGE_WINDOW_MS = 1200;
  const pages = [];
  let pageStartMs = captions[0].startMs;
  let pageTexts = [];
  for (const c of captions) {
    if (c.startMs - pageStartMs >= PAGE_WINDOW_MS && pageTexts.length > 0) {
      pages.push({ startMs: pageStartMs, text: pageTexts.join(" ") });
      pageStartMs = c.startMs;
      pageTexts = [];
    }
    pageTexts.push(c.text.trim());
  }
  if (pageTexts.length > 0) {
    pages.push({ startMs: pageStartMs, text: pageTexts.join(" ") });
  }
  const pagesPath = outPath.replace(/\.json$/, "-pages.json");
  writeFileSync(pagesPath, JSON.stringify(pages, null, 2));
  console.log(`Wrote ${pages.length} pages → ${pagesPath}`);
}

// Legacy: output HyperFrames caption-overlay.html if --html flag
if (outputHtml) {
  const htmlPath = outPath.replace(/\.json$/, ".html");
  const captionDivs = captions
    .map(
      (c, i) =>
        `  <div class="caption-group" id="cg-${i}">${c.text.trim()}</div>`,
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="zh">
<head>
<meta charset="UTF-8" />
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1920px; height: 1080px; overflow: hidden; background: transparent; }
body { font-family: sans-serif; }
#caption-root {
  position: absolute; inset: 0; pointer-events: none; z-index: 1;
}
.caption-group {
  position: absolute; bottom: 80px; left: 0; right: 0;
  margin: 0 auto; max-width: 1600px; width: 90%;
  text-align: center; font-size: 32px; font-weight: 600;
  line-height: 1.5; color: #e8e8f0; padding: 12px 28px;
  background: rgba(0, 0, 0, 0.72); border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
  opacity: 0; visibility: hidden;
}
</style>
</head>
<body>
<div id="caption-root">${captionDivs}
</div>
</body>
</html>`;

  writeFileSync(htmlPath, html);
  console.log(`Wrote legacy HTML caption overlay → ${htmlPath}`);
}
