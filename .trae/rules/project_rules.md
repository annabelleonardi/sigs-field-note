# Project Rules: 清深拾光 · SIGS Field-Note (Campus Sound & Scene Alchemist)

## 1. Visual Design System (Warm Editorial Camera × Tactile Campus Journal)
- **Aesthetic Mandate:** Warm, tactile, human-centered mobile-first web app inspired by *Poetic Camera*, *Teenage Engineering Field*, and *Muji / Kinfolk* editorial design. NO empty black oscilloscope boxes, NO neon purple AI gradients, NO crude LLM-drawn cartoon canvas buildings.
- **Responsive Native Shell (decided 2026-12-08: native layout per device class — no phone-frame simulation):**
  - Desktop (`>= 1024px`): Full native editorial exhibition — top header nav (`max-w-[1440px] mx-auto`), generous multi-column layouts (`lg:` grid splits), warm paper surface `#FAF8F4`. Keep editorial typography scale (serif titles `text-4xl/5xl`) and at most two content tabs (Capture / Memory Palace).
  - Tablet (`640px–1023px`): Same editorial shell with single-column content; nav collapses to bottom tab bar.
  - Mobile (`< 640px`): Full-bleed `w-full h-dvh overflow-hidden bg-[#FAF8F4]` with bottom tab bar (`pb-[max(env(safe-area-inset-bottom),6px)]`), mobile-first capture flow unchanged.
  - All device classes share the same warm paper aesthetic, exact color tokens, and serif/mono editorial typography below.
- **Exact Color Tokens:**
  - App Canvas: `#FAF8F4` (archival cotton paper)
  - Card Surface: `#FFFFFF` with `1px solid #E5E0D6`
  - Primary Ink: `#1C1B18`
  - Secondary Muted Ink: `#6E6A61`
  - Primary Accent: `#E05A2B` (Shenzhen sunset vermilion)
  - Tsinghua Heritage Badge Accent: `#660874` (small location/major tags only)
- **Typography:** `Noto Serif SC` + `Georgia` for editorial titles; `Inter` + `Noto Sans SC` + `JetBrains Mono` (`tabular-nums`) for telemetry metadata.

## 2. Preset Photography & Same-Origin Canvas Safety
- **NO Procedural Canvas Buildings:** Do NOT draw fake houses/trees on `<canvas>` for the 4 SIGS presets. Instead, load local images from `/presets/dasha-river.jpg`, `/presets/info-building.jpg`, `/presets/lychee-grove.jpg`, and `/presets/dorm-rooftop.jpg`—AND include a clean, automatic high-resolution **atmospheric photographic gradient + subtle optical bokeh/film-grain offscreen generator** as an instant fallback if those local `.jpg` files haven't been dropped into `public/presets/` yet, so `canvas.toDataURL()` NEVER fails with a broken image or CORS taint!

## 3. Studio-Grade Web Audio DSP Rules (`src/utils/synesthesia.ts`)
- **Zero Harsh Oscillators:** Every synth voice MUST pass through a warm low-pass `BiquadFilterNode` (`frequency: 600Hz–1600Hz`, `Q: 0.7`), a stereo feedback delay/reverb bus, and a master `DynamicsCompressorNode` (`threshold: -18dB`, `ratio: 4`).
- **Smooth Envelopes:** Always use `linearRampToValueAtTime` (`>= 0.08s` attack) and `exponentialRampToValueAtTime` (`>= 0.6s` release) so notes never click or pop.
- **Sample-specific envelope exception:** Recorded one-shots may use a short anti-click fade and a duration-aware tail fade to preserve their native attack and decay. The synthesized-note minimums still apply to oscillator voices. The shared low-pass, stereo delay and master compressor requirements apply to both.
- **Autoplay Unlock:** Resume `AudioContext` immediately on the user's click on `[✨ 炼成声景明信片 / Alchemize Memory]` or any touch gesture.

## 4. Major-Specific Physics & Audio Signatures
Selecting a Major MUST change both the interactive particle physics on the photo and the harmonic timbre:
- `AI & 数据 (AIID/CS)`: Glowing geometric vector-lattice nodes + crystalline FM bell harmonics.
- `海洋与双碳 (Marine/Green)`: Concentric water-caustic ripples + deep warm sub-pad & droplet chimes.
- `设计与艺术 (Design)`: Painterly light ribbons + warm electric-piano (triangle+sine chorus) chords.
- `材料与制造 (Materials)`: Crystalline prism shards + resonant marimba/woodblock overtones.
- `国际交流生 (Global)`: Drifting golden lantern/petal motes + Indonesian Pelog-inspired pentatonic plucked harmonics.

## 5. Persistence & Same-Origin PNG Export
- Save all user-created cards and pinned map echoes in `localStorage` (`sigs_fieldnote_archive_v1`) so refreshing the page preserves user creations.
- Render the downloadable `1080×1440` Postcard PNG via a dedicated offscreen HTML5 `<canvas>` compositor using strictly same-origin pixel data.