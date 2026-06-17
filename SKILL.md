---
name: ai-news-video
description: "Use when asked to turn aixiaoerke.com AI news into short Remotion videos, daily or weekly AI news briefings, narrated video summaries from news headlines."
---

# AI News Video

Turn AI news articles from aixiaoerke.com into short news briefings using **Remotion** (React-based video framework). The default style is clear and credible: natural narration, well-structured key points, and motion/captions that support understanding.

## Quick Start

1. **Fetch news:** `node scripts/fetch-news.mjs --size 10`
2. **Fetch detail for selected articles:** `node scripts/fetch-detail.mjs --ids ID,ID,ID --output .hyperframes/article-details.md`
3. **Extract 3 key points per article:** read `.hyperframes/article-details.md`, analyze each article's full content, and fill in the 3 key points (see [Phase 1.5](#15-content-deep-view--key-points-extraction))
4. **Write a narration script:** each news item covers its 3 key points
5. **Establish design:** copy design-template.md → `design.md`
6. **Expand prompt:** write `.hyperframes/expanded-prompt.md`
7. **Generate audio** using `edge-tts` with `zh-CN-YunyangNeural`
8. **Parse SRT** to JSON captions for Remotion
9. **Scaffold Remotion project** → build components
10. **Generate video cover:** `node scripts/generate-cover.mjs`
11. **Render cover into video:** insert cover as first Sequence
12. **Render:** `npx remotion render src/Root.tsx AiNewsVideo output.mp4`

## Remotion Overview

This skill uses **Remotion** — a React-based framework for programmatic video. Key concepts:

| HyperFrames Concept | Remotion Equivalent |
|---------------------|---------------------|
| `index.html` with GSAP timeline | `src/` React TSX components |
| Scene clips (`data-track`, `data-start`) | `<Sequence>` with `from` / `durationInFrames` |
| Crossfade transitions (overlapping clips) | `<TransitionSeries>` with `fade()` / `slide()` |
| Karaoke overlay track | `@remotion/captions` + `createTikTokStyleCaptions()` |
| GSAP `fromTo()` / `to()` | `useCurrentFrame()` + `interpolate()` + `Easing` |
| `assets/gsap.min.js` | `public/` folder + `staticFile()` |
| `npx hyperframes render` | `npx remotion render` |
| `sans-serif` fallback | `@remotion/google-fonts` (Google Fonts) |

## Prerequisites

```bash
# Node.js 18+ required. Install Remotion dependencies:
npx create-video@latest --yes --blank --no-tailwind ai-news-video
cd ai-news-video

# Add required packages
npx remotion add @remotion/captions
npx remotion add @remotion/transitions
npx remotion add @remotion/media
npx remotion add @remotion/google-fonts
```

### 2. Write Narration Script

Write the script in `.hyperframes/script.txt`. Use pure Chinese text — no English words needed since edge-tts handles Chinese natively.

**Tone target:** clear tech commentator, natural and credible. Every item should cover: "what happened, why it matters, what changes next?" Use straightforward sentences, supporting data, and logical flow. Avoid hype or invented drama.

**Narration pace:** edge-tts `zh-CN-YunyangNeural` at `--rate=+5%` speaks with clear, natural pacing. With 3 key points per news item, each paragraph should be **45-70 chars** (12-18 seconds): fast enough to feel urgent, still clear enough for karaoke captions.

**Script structure:**

```
[OPENING] AI圈又加速了！今天是6月8日，欢迎收看AI资讯速递。

[NEWS 1 title]
[Hook] [Point 1: core fact] [Point 2: key data] [Point 3: significance / what changes next]

[NEWS 2 title]
[Point 1] [Point 2] [Point 3]

...

[CLOSING] 这就是今天最值得盯住的AI动态。了解更多资讯可访问AI小儿科，我们下期继续追！
```

**TTS vs on-screen brand (fixed rule):** Closing narration in `script.txt` always says **「可访问AI小儿科」** — edge-tts pronounces the Chinese brand name cleanly. **Subtitles and scene HTML** always show **`aixiaoerke.com`** (closing card URL, CTA copy). The SRT-to-captions script maps `AI小儿科` → `aixiaoerke.com` in caption text automatically; do not put the domain in `script.txt`.

| Layer | Closing site reference |
|-------|------------------------|
| `script.txt` / audio | `可访问AI小儿科` |
| SRT → captions | `aixiaoerke.com` (auto-mapped) |
| Closing scene HTML | `aixiaoerke.com` |

**Natural 3-point example:**
> NBA中国直接把AI带进赛场！NBA Chat由阿里千问驱动，融合历史数据和球员分析。更关键的是，体育娱乐正在变成大模型落地的新战场.

### 3. Design System

<HARD-GATE>
Before writing ANY code, establish visual identity. If you reach for ad-hoc colors or skip `design.md`, stop.
</HARD-GATE>

1. **If `design.md` exists** in the project root — use its exact hex codes, fonts, and motion rules
2. **If not** — copy [design-template.md](references/design-template.md) to `design.md` and customize channel name if needed

All scenes share the same skeleton (badge → headline → key points). Only content and glow hue rotate per scene. See design-template for palette, typography, depth layers, and timing defaults.

The design system is implemented as a TypeScript constants module (see [Build Composition](#7-build-composition)).

### 4. Prompt Expansion (Mandatory)

Write `.hyperframes/expanded-prompt.md` before building Remotion components. Use [expanded-prompt-template.md](references/expanded-prompt-template.md).

Read:
- `design.md`
- `key-points.md` (the filled key points per article)
- [news-video-patterns.md](references/news-video-patterns.md) — pick scene type per news item
- [workflow.md](references/workflow.md)

The expansion must include: rhythm declaration, per-scene type + mood + depth layers + animation verbs, transition choreography, caption plan. Each news scene must account for the 3 key points — either as animated bullet points or a key-points card.

**Skip only** for single-scene edits or trivial timing fixes.

### 5. Generate TTS Audio (edge-tts)

**edge-tts** uses Microsoft's online TTS service. Requires internet access.

**Recommended voice:** `zh-CN-YunyangNeural` (News, Professional) — clear, natural, no AI flavor

**Other Chinese voices:**
- `zh-CN-YunxiNeural` — Male, Novel, Lively/Sunshine; alternate when a slightly livelier tone is desired
- `zh-CN-YunyangNeural` — Male, News, Professional
- `zh-CN-XiaoxiaoNeural` — Female, News/Novel, Warm
- `zh-CN-XiaoyiNeural` — Female, Cartoon/Novel, Lively

```bash
pip install edge-tts

edge-tts --voice zh-CN-YunyangNeural --rate=+5% \
  -f .hyperframes/script.txt \
  --write-media assets/narration.mp3 \
  --write-subtitles assets/narration.srt

ffprobe -v quiet -show_entries format=duration -of csv=p=0 assets/narration.mp3
```

**Parse SRT into Remotion-compatible JSON captions:**

```bash
node scripts/srt-to-captions.mjs assets/narration.srt public/captions.json
```

The script converts SRT entries to the `@remotion/captions` `Caption[]` format:
```json
[
  { "text": " 欢迎收看AI资讯速递", "startMs": 0, "endMs": 5200, "timestampMs": null, "confidence": null },
  ...
]
```

Then convert to TikTok-style pages for display:

```typescript
import { parseSrt } from "@remotion/captions";
import type { Caption } from "@remotion/captions";

// Parse .srt from public/ folder
const srtText = await fetch(staticFile("narration.srt")).then(r => r.text());
const { captions } = parseSrt({ input: srtText });
// captions is already Caption[] — ready for createTikTokStyleCaptions()
```

**Scene timing from SRT:** Group SRT entries by script paragraphs. Each paragraph becomes one scene in Remotion (a `<Sequence>`). Extract the first entry's `startMs` and last entry's `endMs` for each paragraph to determine scene boundaries:
```python
# Group SRT entries per scene, extract first start and last end
# para_starts_ms: first SRT start time per scene group (in ms)
# para_ends_ms: last SRT end time per scene group (in ms)
para_starts_ms = [0, 5150, 22112, ...]
para_ends_ms   = [5200, 22112, 39787, ...]
total_dur_ms = para_ends_ms[-1]

# Convert to frames for Remotion Sequence:
# from = int(para_starts_ms[i] * fps / 1000)
# durationInFrames = int((para_ends_ms[i] - para_starts_ms[i]) * fps / 1000)
```

### 6. Structure the Video

**Scene type per news item** — do not use identical layout for every item. See [news-video-patterns.md](references/news-video-patterns.md):

| Content | Scene type | Notes |
|---------|------------|-------|
| **3 Key Points (default)** | **Key Points Card** — headline + 3 bullets | Most common |
| 2-3 metrics / percentages | **Data Dashboard Card** — counter + ratio bars | Animation with `interpolate()` |
| Notable direct quote | **Quote Card** — quote block + attribution | Different layout |
| Before/after comparison | **Comparison Card** — dual progress bars | Parallel animations |
| Multi-year trend / prediction | **Timeline Card** — vertical milestone markers | Staggered reveal |
| One key number (融资, %, 参数量) | Number/Stat Card | Large centered counter |
| Opening | Title Card | Brand + date |
| Ending | Closing Card | CTA + brand |

For most news items, use the **Key Points Card** scene type: badge + headline + 3 animated bullet points (one per key point from the extraction). Each bullet fades/slides in sequentially using staggered `interpolate()` calls.

**Video structure (example: 5 items with 3 key points each, ~90s):**

| Scene | Content | Duration (frames @30fps) |
|-------|---------|-------------------------|
| Scene 0 | Title + cover overview | ~150-180 frames (5-6s) |
| Scenes 1-5 | 5 news items (3 KPs each) | 360-600 frames each (12-20s) |
| Scene 6 | Closing (CTA) | ~180-300 frames (6-10s) |

### 6.5 Generate Video Cover

Every video gets a cover image showing all news items in an attractive layout. Generate it after the video is structured and before building the components:

```bash
node scripts/generate-cover.mjs \
  --key-points .hyperframes/key-points.md 
  --design design.md 
  --output assets/cover.png
```

The script:
1. Reads `.hyperframes/key-points.md` — extracts article titles, IDs, and categories
2. Reads `design.md` — picks up the video's color palette
3. Generates a 1920×1080 self-contained HTML cover page
4. Screenshots it via playwright-cli → `assets/cover.png`

**Cover layout:**

| Element | Description |
|---------|-------------|
| Brand | **AI 资讯速递** — 52px, weight 800, white, letter-spacing 6px |
| Date | `2026.06.10 · N 条速览` — date auto-detected from articles or passed via `--date` |
| Article list | Numbered items (01/02/...), each with accent-color left bar + title + category badge |
| Footer | `aixiaoerke.com` — 15px, accent cyan |
| Background | `#0a0a1a` with subtle grid pattern + radial glow |
| Badge colors | `product`=cyan, `industry`=green, `policy`=amber, `research`=purple, `data`=rose |

**Screenshot requirements:**
- playwright-cli must be available (`npm install -g @playwright/cli@latest`)
- Or run with `--no-screenshot`, then open the HTML in a 1920×1080 browser and save as PNG

**Output:** `assets/cover.png` — 1920×1080 PNG, ready for social media alongside the video.

### 6.5.1 Render Cover Into Video (Scene 0)

After generating the cover PNG, **also create a cover React component** that shows all news items as the first scene of the video. This gives viewers an overview before the title card.

Place the cover component as the **first `<Sequence>`** in the composition at `from={0}`. The cover scene crossfades into the title scene using `<TransitionSeries>`.

**Intro audio (required):** A 1.5-second intro sound effect is bundled at `assets/start.wav` in the skill directory. Copy it to the project and prepend it to the narration audio:

```bash
# Copy bundled intro sound from skill assets
cp <skill-dir>/assets/start.wav public/start.wav

# Concatenate intro WAV + narration MP3
INTRO_DUR=$(ffprobe -v quiet -show_entries format=duration -of csv=p=0 assets/start.wav)
ffmpeg -i assets/start.wav -i assets/narration.mp3 \
  -filter_complex "[0:a][1:a]concat=n=2:v=0:a=1[out]" \
  -map "[out]" -ar 24000 -b:a 48k public/narration-combined.mp3
INTRO_FRAMES=$(printf "%.0f" "$(echo "$INTRO_DUR * 30" | bc)")
```

Replace the audio source — use `public/narration-combined.mp3` in the `<Audio>` component. Set the cover scene duration to `INTRO_FRAMES` frames, and shift all subsequent `<Sequence>` `from` values forward by `INTRO_FRAMES`. Regenerate the caption JSON with the same offset so narration and captions sync correctly:

```bash
node scripts/srt-to-captions.mjs assets/narration.srt public/captions.json --offset ${INTRO_DUR}
```

The cover scene is at `from={0}` and the narration audio starts at `from={INTRO_FRAMES}`.

### 7. Build Composition

#### 7.1 Scaffold Project

```bash
cd /path/to/project
npx create-video@latest --yes --blank --no-tailwind ai-news-video
cd ai-news-video

# Add required packages
npx remotion add @remotion/captions
npx remotion add @remotion/transitions
npx remotion add @remotion/media
npx remotion add @remotion/google-fonts

# Copy assets
cp assets/narration-combined.mp3 public/
cp assets/narration.srt public/
# or use raw narration: cp assets/narration.mp3 public/
```

#### 7.2 Directory Structure

```
ai-news-video/
├── public/
│   ├── narration-combined.mp3    # Full narration audio
│   ├── narration.srt              # Original SRT (for scene timing)
│   ├── captions.json              # Parsed captions in Caption[] format
│   └── cover.png                  # Cover image (optional, for Scene 0)
├── src/
│   ├── Root.tsx                   # <Composition> definition
│   ├── AiNewsVideo.tsx            # Main composition with Sequences
│   ├── theme.ts                   # Design tokens from design.md
│   ├── scenes/
│   │   ├── CoverScene.tsx         # News overview scene (Scene 0)
│   │   ├── TitleScene.tsx         # Opening title card
│   │   ├── KeyPointsScene.tsx     # 3 key points card (default)
│   │   ├── DataScene.tsx          # Data dashboard (metrics/bars)
│   │   ├── QuoteScene.tsx         # Quote card
│   │   ├── ComparisonScene.tsx    # Before/after comparison
│   │   ├── TimelineScene.tsx      # Timeline milestones
│   │   └── ClosingScene.tsx       # CTA closing card
│   └── overlays/
│       └── CaptionOverlay.tsx     # TikTok-style caption overlay
└── package.json
```

Copy `assets/` (narration mp3, srt) and `design.md` / `.hyperframes/` files into the Remotion project. Leave scripts and references in the skill directory.

#### 7.3 Design Tokens (theme.ts)

Read values from `design.md`. Create `src/theme.ts`:

```typescript
/** Design tokens — map from design.md palette. */
export const THEME = {
  background: "#0a0a1a",
  accent: "#00d4ff",
  accentPurple: "#7c3aed",
  summary: "#b0b0cc",
  textPrimary: "#e8e8f0",
  textSecondary: "#8899aa",
  fontFamily: "sans-serif",  // or load via @remotion/google-fonts
  badgeColors: {
    product: "#00d4ff",
    industry: "#22c55e",
    policy: "#f59e0b",
    research: "#a855f7",
    data: "#ec4899",
  },
  dimensions: {
    width: 1920,
    height: 1080,
    paddingX: 120,
    paddingY: 80,
    badgeFontSize: 16,
    headlineFontSize: 52,
    kpFontSize: 30,
  },
};
```

#### 7.4 Root Composition (Root.tsx)

```tsx
import { Composition, CalculateMetadataFunction } from "remotion";
import { AiNewsVideo } from "./AiNewsVideo";
import { getAudioDuration } from "./get-audio-duration"; // from mediabunny
import { staticFile } from "remotion";
import fs from "fs";

const FPS = 30;

const calculateMetadata: CalculateMetadataFunction<Record<string, unknown>> =
  async () => {
    // Load captions to compute total duration
    const captionsPath = "public/captions.json";
    const captionsJson = JSON.parse(
      fs.readFileSync(captionsPath, "utf-8"),
    );
    const lastCaption = captionsJson[captionsJson.length - 1];
    const durationMs = lastCaption.endMs;
    const durationInFrames = Math.ceil((durationMs / 1000) * FPS);

    return {
      durationInFrames,
      fps: FPS,
      width: 1920,
      height: 1080,
    };
  };

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AiNewsVideo"
      component={AiNewsVideo}
      durationInFrames={3000} // overridden by calculateMetadata
      fps={FPS}
      width={1920}
      height={1080}
      calculateMetadata={calculateMetadata}
    />
  );
};
```

#### 7.5 Main Composition (AiNewsVideo.tsx)

The main composition uses `<TransitionSeries>` for scene transitions. Each news item is a `<Sequence>` wrapped in a `<TransitionSeries.Sequence>` with transitions between them:

```tsx
import { AbsoluteFill, Sequence, useVideoConfig, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { CaptionOverlay } from "./overlays/CaptionOverlay";
import { useMemo } from "react";
import { parseSrt } from "@remotion/captions";
import type { Caption } from "@remotion/captions";

// Scene components
import { CoverScene } from "./scenes/CoverScene";
import { TitleScene } from "./scenes/TitleScene";
// ... import scene components for each news item

export const AiNewsVideo: React.FC = () => {
  const { fps } = useVideoConfig();

  // Scene timing (in frames) — computed from SRT groups
  // Each scene = one paragraph in script.txt
  const scenes = [
    { id: "cover",    component: CoverScene,    from: 0,   duration: 150 },
    { id: "title",    component: TitleScene,    from: 150, duration: 180 },
    { id: "news-1",   component: KeyPointsScene, from: 330, duration: 540 },
    { id: "news-2",   component: DataScene,     from: 870, duration: 480 },
    // ...
    { id: "closing",  component: ClosingScene,  from: 0,   duration: 240 }, // calculated
  ];

  // Fade transition between all scenes
  const TRANSITION_FRAMES = 10;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0a1a" }}>
      {/* Progress bar (optional) — absolute fill no interactions */}

      {/* Narration audio — delayed if cover scene has separate audio */}
      <Audio src={staticFile("narration-combined.mp3")} />

      {/* Caption overlay — renders on top of all scenes */}
      <CaptionOverlay />

      {/* Scene sequence with transitions */}
      <TransitionSeries>
        {scenes.map((scene, i) => (
          <>
            <TransitionSeries.Sequence
              key={scene.id}
              durationInFrames={scene.duration}
            >
              <scene.component />
            </TransitionSeries.Sequence>
            {i < scenes.length - 1 && (
              <TransitionSeries.Transition
                presentation={fade()}
                timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
              />
            )}
          </>
        ))}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
```

**Key Remotion rules (from remotion-best-practices):**
- Use `useCurrentFrame()` and `interpolate()` for all animations — CSS transitions/animations are FORBIDDEN
- Use `staticFile()` to reference files from `public/`
- `<Audio>` from `@remotion/media`, not native `<audio>`
- `<Sequence>` for delayed/overlaid content
- `<TransitionSeries>` for scene transitions (fade, slide, wipe)
- Place assets in `public/` folder
- Google Fonts via `@remotion/google-fonts` (bundled, no CDN)
- Define composition in `src/Root.tsx` with `durationInFrames`, `fps`, `width`, `height`

#### 7.6 Scene Components

Each scene is a React component that receives `useCurrentFrame()` and `useVideoConfig()` for animation.

**Animation pattern (interpolate-based, no GSAP):**

```tsx
import { useCurrentFrame, interpolate, Easing } from "remotion";

export const KeyPointsScene: React.FC<{
  badge?: string;
  headline: string;
  keyPoints: string[];
  accentColor?: string;
}> = ({ badge, headline, keyPoints, accentColor = "#00d4ff" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Badge pop-in (0-15 frames)
  const badgeScale = interpolate(frame, [0, 15], [0, 1], {
    easing: Easing.bezier(0.34, 1.56, 0.64, 1), // playful overshoot
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Headline slide-up (10-30 frames)
  const headlineY = interpolate(frame, [10, 30], [50, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1), // strong ease-out
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const headlineOpacity = interpolate(frame, [10, 30], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Key point 1 slide-in (staggered: 30-50 frames)
  const kp1X = interpolate(frame, [30, 50], [-35, 0], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const kp1Opacity = interpolate(frame, [30, 50], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Key point 2 slide-in (staggered: later — adjust based on SRT timing)
  const kp2X = interpolate(frame, [120, 140], [-35, 0], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const kp2Opacity = interpolate(frame, [120, 140], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  // Key point 3 slide-in (even later)
  const kp3X = interpolate(frame, [240, 260], [-35, 0], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const kp3Opacity = interpolate(frame, [240, 260], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center",
        padding: "80px 120px",
        backgroundColor: "#0a0a1a",
        overflow: "hidden",
      }}
    >
      {/* Badge */}
      <div style={{
        fontSize: 16, color: accentColor,
        padding: "6px 18px", borderRadius: 20,
        border: `1px solid ${accentColor}40`,
        background: `${accentColor}15`,
        marginBottom: 24,
        transform: `scale(${badgeScale})`,
      }}>
        {badge}
      </div>

      {/* Headline */}
      <h2 style={{
        fontSize: 52, fontWeight: 700, color: "#e8e8f0",
        textAlign: "center",
        marginBottom: 40,
        transform: `translateY(${headlineY}px)`,
        opacity: headlineOpacity,
      }}>
        {headline}
      </h2>

      {/* Key Points */}
      <div style={{ width: "100%", maxWidth: 1100, textAlign: "left" }}>
        {keyPoints.map((kp, i) => {
          const x = [kp1X, kp2X, kp3X][i];
          const op = [kp1Opacity, kp2Opacity, kp3Opacity][i];
          return (
            <div key={i} style={{
              display: "flex", alignItems: "flex-start", gap: 18,
              marginBottom: 18, width: "100%",
              transform: `translateX(${x}px)`,
              opacity: op,
            }}>
              <div style={{
                flexShrink: 0, width: 36, height: 36,
                display: "flex", alignItems: "center", justifyContent: "center",
                borderRadius: "50%",
                background: `${accentColor}20`,
                color: accentColor,
                fontSize: 18, fontWeight: 700,
              }}>
                {i + 1}
              </div>
              <div style={{
                fontSize: 30, color: "#e8e8f0",
                lineHeight: 1.4, flex: 1, textAlign: "left",
              }}>
                {kp}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

**Animation timing for key points — align with SRT boundaries:**
The 3 key point stagger times should match when the narrator reads each point. Convert SRT entry timestamps (in ms) to frame offsets within the scene:
```typescript
const sceneStartMs = scene.from * 1000 / fps;
const kp1Frame = Math.round((srtEntryForKp1.startMs - sceneStartMs) * fps / 1000);
// Use kp1Frame as the start of the interpolate range
```

#### 7.7 Scene Transitions (Mandatory)

No jump cuts. Use `<TransitionSeries>` with `fade()` between every scene.

```tsx
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";

<TransitionSeries>
  <TransitionSeries.Sequence durationInFrames={150}>
    <CoverScene />
  </TransitionSeries.Sequence>
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: 10 })}
  />
  <TransitionSeries.Sequence durationInFrames={180}>
    <TitleScene />
  </TransitionSeries.Sequence>
  ...
</TransitionSeries>
```

**Transition choices (from @remotion/transitions):**

| Effect | Import | Use case |
|--------|--------|----------|
| Crossfade | `fade()` | Default — smooth, professional |
| Slide | `slide({ direction: "from-right" })` | Lively scene changes |
| Wipe | `wipe()` | Clean editorial break |
| Flip | `flip()` | Bold transition |
| Clock wipe | `clockWipe()` | Dramatic effect |

**Duration calculation:** TransitionSeries overlaps sequences by transition_frames at each junction. Total render = sum(seq durations) - sum(trans durations). To exactly match audio length: sum(seq) = audio_frames + (num_seq - 1) × trans_frames. Distribute proportionally from SRT paragraph end timestamps. See the TransitionSeries entry in Known Issues for a worked example.
```typescript
const timing = linearTiming({ durationInFrames: 10 });
const transitionFrames = timing.getDurationInFrames({ fps: 30 }); // 10
```

#### 7.8 Karaoke Captions (TikTok-style, from @remotion/captions)

Use `createTikTokStyleCaptions()` from `@remotion/captions` to group captions into pages, then render word highlighting with `<Sequence>`:

**Visual rule:** captions must blend into the scene. Do **not** render a bottom box/bar behind subtitles — no `background`, `border`, `borderRadius`, `backdropFilter`, or panel-like `boxShadow` on the caption container. Preserve readability with text color, multi-layer `textShadow`, and active-word glow only.

**CaptionOverlay.tsx:**
```tsx
import { useMemo, useState, useEffect, useCallback } from "react";
import {
  AbsoluteFill, Sequence, staticFile, useCurrentFrame,
  useVideoConfig, useDelayRender,
} from "remotion";
import { parseSrt, createTikTokStyleCaptions } from "@remotion/captions";
import type { Caption, TikTokPage } from "@remotion/captions";

const SWITCH_CAPTIONS_EVERY_MS = 1200;
const HIGHLIGHT_COLOR = "#00d4ff";

const CaptionPage: React.FC<{ page: TikTokPage }> = ({ page }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const absoluteTimeMs = currentTimeMs;
  // useCurrentFrame() inside <Sequence> returns the local frame (0,1,2...).
  // Do NOT add page.startMs — the Sequence already starts at the correct offset.
  // Adding page.startMs double-adds the offset, breaking caption sync.

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 80,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontSize: 32,
          fontWeight: 600,
          textAlign: "center",
          lineHeight: 1.5,
          maxWidth: 1600,
          width: "90%",
          padding: "0 28px",
          textShadow:
            "0 2px 10px rgba(0,0,0,0.95), 0 0 24px rgba(0,212,255,0.16)",
          whiteSpace: "pre",
          color: "#8899aa",
        }}
      >
        {page.tokens.map((token) => {
          const isActive =
            token.fromMs <= absoluteTimeMs && token.toMs >= absoluteTimeMs;
          return (
            <span
              key={token.fromMs}
              style={{
                color: isActive ? HIGHLIGHT_COLOR : "#e8e8f0",
                fontWeight: isActive ? 700 : 400,
                transform: isActive ? "scale(1.08)" : "scale(1)",
                textShadow: isActive
                  ? "0 0 14px rgba(0,212,255,0.55), 0 2px 10px rgba(0,0,0,0.95)"
                  : undefined,
                display: "inline-block",
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const CaptionOverlay: React.FC = () => {
  const [captions, setCaptions] = useState<Caption[] | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender());
  const { fps } = useVideoConfig();

  const fetchCaptions = useCallback(async () => {
    try {
      const response = await fetch(staticFile("captions.json"));
      const data = await response.json();
      setCaptions(data);
      continueRender(handle);
    } catch (e) {
      console.error("Failed to load captions", e);
    }
  }, [continueRender, handle]);

  useEffect(() => {
    fetchCaptions();
  }, [fetchCaptions]);

  const { pages } = useMemo(() => {
    if (!captions) return { pages: [] as TikTokPage[] };
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: SWITCH_CAPTIONS_EVERY_MS,
    });
  }, [captions]);

  if (!captions || pages.length === 0) return null;

  return (
    <AbsoluteFill style={{ zIndex: 20, pointerEvents: "none" }}>
      {pages.map((page, i) => {
        const nextPage = pages[i + 1] ?? null;
        const startFrame = (page.startMs / 1000) * fps;
        const endFrame = nextPage
          ? (nextPage.startMs / 1000) * fps
          : (page.endMs / 1000) * fps;
        const durationInFrames = Math.max(endFrame - startFrame, 0);

        if (durationInFrames <= 0) return null;

        return (
          <Sequence
            key={i}
            from={startFrame}
            durationInFrames={durationInFrames}
            layout="none"
          >
            <CaptionPage page={page} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
```

**Caption rules (from remotion-best-practices/subtitles):**
- Captions must use the `Caption` type from `@remotion/captions`: `{ text, startMs, endMs, timestampMs, confidence }`
- Use `parseSrt()` to convert SRT → `Caption[]`
- Use `createTikTokStyleCaptions()` for word-level highlighting
- Captions are whitespace-sensitive — use `whiteSpace: "pre"`
- Put caption logic in a separate component file
- Caption containers must stay transparent and borderless; never add a dark bottom box/bar. Use text shadow and active-word glow so subtitles feel integrated with the background.

#### 7.9 Fonts

Use Google Fonts via `@remotion/google-fonts` — bundled, no CDN, type-safe:

```tsx
import { loadFont } from "@remotion/google-fonts/NotoSansSC";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "700"],
  subsets: ["chinese-simplified"],
});

// Use fontFamily in your scenes' style prop
<div style={{ fontFamily }}>
```

**Alternative:** `NotoSansSC` for Chinese text, or `Inter` / `Montserrat` for English headlines with Chinese fallback.

#### 7.10 Progress Bar (Optional)

Add a persistent progress bar at the top using `interpolate()`:

```tsx
// In AiNewsVideo.tsx:
const frame = useCurrentFrame();
const { durationInFrames } = useVideoConfig();
const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
  extrapolateLeft: "clamp", extrapolateRight: "clamp",
});

<div style={{
  position: "absolute", top: 0, left: 0, right: 0, height: 3,
  zIndex: 30, pointerEvents: "none",
}}>
  <div style={{
    height: "100%",
    background: "linear-gradient(90deg, #00d4ff, #7c3aed)",
    width: `${progress * 100}%`,
    transition: "width 0.05s linear",
  }} />
</div>
```

**Note:** The progress bar `width` transition is acceptable since it's a thin cosmetic element — all other animations MUST use `interpolate()`.

### 8. Validate & Render

```bash
npm run build        # TypeScript check + build
npx remotion still AiNewsVideo --frame=10 --output=/tmp/check.png
npx remotion render src/Root.tsx AiNewsVideo output.mp4

ffmpeg -y -i output.mp4 -ss 5 -vframes 1 -update true /tmp/frame.jpg
ls -la /tmp/frame.jpg  # should be > 30KB
```

**Checklist:**
- [ ] `design.md` exists and all colors match
- [ ] `key-points.md` exists with 3 points filled per article
- [ ] `.hyperframes/expanded-prompt.md` written with 3KP scene types
- [ ] Scene types vary (KP Card, Data, Comparison, Quote, Timeline, Stat Card)
- [ ] 3 key points animated sequentially, staggered by SRT timing
- [ ] Transitions between every scene using `<TransitionSeries>` — no jump cuts
- [ ] Karaoke captions via `createTikTokStyleCaptions()`, synced to SRT
- [ ] Captions use `Caption` type from `@remotion/captions`
- [ ] Captions have no bottom box/bar; transparent container blends into scene with text shadow/glow only
- [ ] All animations use `interpolate()` and `useCurrentFrame()` — no CSS transitions/animations
- [ ] Assets in `public/` folder, loaded with `staticFile()`
- [ ] Google Fonts via `@remotion/google-fonts` (not CDN)
- [ ] `src/Root.tsx` defines composition with correct metadata
- [ ] `<TransitionSeries>` with `fade()` transitions between all scenes
- [ ] Audio from `@remotion/media` `<Audio>` component
- [ ] Video cover generated (`assets/cover.png`)
- [ ] Cover scene inserted as first Sequence in composition
- [ ] Intro audio prepended (cover + narration combined)
- [ ] Caption JSON offset matches combined audio timing
- [ ] Text fits without overflow
- [ ] `npm run build` passes
- [ ] Single-frame still renders without errors

### 9. Known Issues & Fixes

| Issue | Symptom | Fix |
|-------|---------|-----|
| CSS transitions/animations | Won't render in server-side | Use `interpolate()` + `useCurrentFrame()` only |
| Google Fonts CDN | Fails in headless render | Use `@remotion/google-fonts` (bundled) |
| `audio` element missing | Silent video | Use `<Audio>` from `@remotion/media` |
| White background flash | White bg behind scenes | Set `backgroundColor: "#0a0a1a"` on every scene + root |
| Captions out of sync | Don't match audio | Captions JSON offset must match audio start delay |
| Font fallback | Tofu characters for Chinese | Load `NotoSansSC` via `@remotion/google-fonts` |
| Text overflow | Content beyond 1920×1080 | Reduce font sizes, use `break-word`, reduce padding |
| edge-tts network error | Timeout | Check internet / Microsoft API access |
| Flat narration | Sounds like neutral news reading | Ensure natural flow; use `zh-CN-YunyangNeural --rate=+5%` |
| Domain in TTS script | edge-tts spells site URL letter-by-letter | Closing script: `可访问AI小儿科`; captions/HTML: `aixiaoerke.com` |
| Key points not aligned with narration | Bullet animation lags | Align `interpolate()` frame ranges with SRT entry timestamps |
| Cover HTML text overflow | Long titles clipped | Use `text-overflow: ellipsis`; reduce base font |
| playwright-cli not found | Screenshot fails | `npm install -g @playwright/cli@latest` or open HTML in 1920×1080 browser |
| `npx remotion add` fails | Package add command error | Run in project root with existing Remotion project |
| `<TransitionSeries>` duration | Video shorter than audio, last ~6s plays on black | Total render = sum(seq) - sum(trans). Set sum(seq) = audio_frames + (num_seq - 1) × trans_frames, distribute proportionally from SRT |
| `getAudioDuration()` not found | Mediabunny import error | `npm install mediabunny` or use helper from remotion-best-practices |
| Caption word highlight desync | Karaoke highlight lags or jumps ahead of audio | `useCurrentFrame()` inside `<Sequence>` is local (0,1,2...). Use `currentTimeMs` only, NOT `page.startMs + currentTimeMs` — the Sequence already starts at the correct offset |


### Critical Bug: CaptionOverlay Time Double-Offset

> **Root cause:** Inside `CaptionPage`, `useCurrentFrame()` inside a `<Sequence from={startFrame}>` returns the **local** frame count (0, 1, 2…), not the global frame. The original code computed `absoluteTimeMs = page.startMs + (frame / fps) * 1000`, which double-adds `page.startMs`, making token highlighting incorrect and desynchronized from audio.

**Before (broken):**
```tsx
// ❌ useCurrentFrame() inside <Sequence from={startFrame}> returns local frame (0, 1, 2...)
// page.startMs is already accounted for by the Sequence offset
const absoluteTimeMs = page.startMs + currentTimeMs;
```

**After (fixed):**
```tsx
// ✅ Local frame directly converts to the correct absolute audio time
const absoluteTimeMs = currentTimeMs;
```

Additionally, `createTikTokStyleCaptions()` returns pages where `endMs` is `undefined`. The overlay relies on `nextPage.startMs` — always guard the last page:
```tsx
const endFrame = nextPage && nextPage.startMs != null
  ? (nextPage.startMs / 1000) * fps
  : (page.endMs / 1000) * fps;
```

Also use `>=` instead of `>` for the token active range to avoid missing the exact boundary:
```tsx
token.fromMs <= absoluteTimeMs && token.toMs >= absoluteTimeMs;
```

### Critical Bug: TransitionSeries Scene Total Shorter Than Audio

> **Root cause:** `TransitionSeries` overlaps sequences by `transitionDuration` frames at each junction. If you naively set scene durations equal to SRT paragraph frame lengths, the total video comes out **shorter** than the audio, causing the last ~6s of audio to play over a blank frame.

**Correct formula:**

```
totalFrames    = audioDurationMs / 1000 × fps           // e.g. 191.3s × 30 = 5739
transOverhead  = (num_sequences - 1) × trans_frames     // e.g. 11 × 10 = 110
sumSeqDurations = totalFrames + transOverhead            // e.g. 5849
```

Then distribute proportionally: each scene gets `SRT_paragraph_duration / total_audio_duration × sumSeqDurations`. The last scene takes the remainder for exact alignment.

**Example (12 scenes, 10f transition, 191.3s audio @ 30fps):**
```
// Scene durations computed from SRT paragraph end timestamps
const scenes = [
  { name: "Title",  srtEndMs: 5928,   duration: 178 },
  { name: "S1",     srtEndMs: 27416,  duration: 658 },
  { name: "S2",     srtEndMs: 49523,  duration: 676 },
  { name: "S3",     srtEndMs: 67440,  duration: 549 },
  { name: "S4",     srtEndMs: 85773,  duration: 561 },
  { name: "S5",     srtEndMs: 101416, duration: 478 },
  { name: "S6",     srtEndMs: 116178, duration: 452 },
  { name: "S7",     srtEndMs: 132654, duration: 504 },
  { name: "S8",     srtEndMs: 150500, duration: 545 },
  { name: "S9",     srtEndMs: 167428, duration: 518 },
  { name: "S10",    srtEndMs: 183178, duration: 482 },
  { name: "Closing", srtEndMs: 191297, duration: 248 },
];
// sum = 5849, effective = 5849 - 110 = 5739 ✅ matches 191.3s audio
```

Set the composition's `durationInFrames` to the sum of all sequence durations (NOT the effective total):
```tsx
// Root.tsx — must equal sum of all <TransitionSeries.Sequence durationInFrames={...}>
const totalDurationInFrames = 5849; // not 5739
```

### Content Refresh

1. Re-fetch: `node scripts/fetch-news.mjs --size 10 --output .hyperframes/latest-news.md`
2. Re-fetch detail for selected articles: `node scripts/fetch-detail.mjs --ids ID,ID --output .hyperframes/article-details.md`
3. Update key points: `node scripts/extract-key-points.mjs --input .hyperframes/article-details.md --output .hyperframes/key-points.md --script`
4. Fill in the 3 key points in `key-points.md` (read full content per article)
5. Rewrite `.hyperframes/script.txt` and update `.hyperframes/expanded-prompt.md`
6. TTS + SRT: `edge-tts --voice zh-CN-YunyangNeural --rate=+5% -f .hyperframes/script.txt --write-media assets/narration.mp3 --write-subtitles assets/narration.srt`
7. Parse SRT → JSON captions for Remotion
8. Update scene data in `src/scenes/*.tsx` and `public/captions.json` (keep `theme.ts` unchanged for style consistency)
9. Re-render: `npx remotion render src/Root.tsx AiNewsVideo ai-news-new.mp4`
10. Regenerate cover: `node scripts/generate-cover.mjs --key-points .hyperframes/key-points.md --design design.md --output assets/cover.png`

## References

| File | Purpose |
|------|---------|
| [scripts/fetch-news.mjs](scripts/fetch-news.mjs) | Fetch article list from API |
| [scripts/fetch-detail.mjs](scripts/fetch-detail.mjs) | Fetch full detail for selected articles by ID |
| [scripts/extract-key-points.mjs](scripts/extract-key-points.mjs) | Structure article content for 3-key-point extraction |
| [scripts/srt-to-captions.mjs](scripts/srt-to-captions.mjs) | Generate Remotion-compatible caption JSON from SRT |
| [scripts/generate-cover.mjs](scripts/generate-cover.mjs) | Generate video cover PNG and scene data |

| [design-template.md](references/design-template.md) | Copy to `design.md` — palette, typography, motion |
| [expanded-prompt-template.md](references/expanded-prompt-template.md) | Mandatory pre-build production plan |
| [news-video-patterns.md](references/news-video-patterns.md) | Scene types, timing, color approach |
| [workflow.md](references/workflow.md) | Extended workflow guide |
| [site-api.md](references/site-api.md) | News API reference |

| Remotion Reference | Purpose |
|--------------------|---------|
| [remotion-best-practices](./remotion-best-practices.md) | Full Remotion coding guide (included via skill) |
| [subtitles](./remotion-best-practices/rules/subtitles.md) | Caption types and SRT import |
| [transitions](./remotion-best-practices/rules/transitions.md) | Scene transitions with TransitionSeries |
| [timing](./remotion-best-practices/rules/timing.md) | Interpolate, easing, and spring timing |
| [audio](./remotion-best-practices/rules/audio.md) | Audio trimming, volume, delay |
| [voiceover](./remotion-best-practices/rules/voiceover.md) | TTS voiceover and dynamic duration |
| [google-fonts](./remotion-best-practices/rules/google-fonts.md) | Font loading in Remotion |
| [text-animations](./remotion-best-practices/rules/text-animations.md) | Typewriter and word highlight effects |
