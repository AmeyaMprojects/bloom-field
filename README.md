# Bloom Field

A generative meadow packed with glowing flowers that sway in the wind, built with p5.js.

**Live:** https://ameyamprojects.github.io/bloom-field-site-claude/

## How to use it

- Drag through the flowers to stir up a gust.
- Grab the sun and drag it across the sky to change the time of day and the theme:
  - rising on the left: dawn, candy pastel flowers
  - overhead: noon, tropical flowers
  - low on the right: sunset (the default)
  - below the horizon: night, with stars, a moon and ocean-blue flowers. A half-sun stays on the horizon so you can drag it back up.
- Keys 1–4 jump the sun to dawn, noon, sunset and night; the arrow keys nudge it.
- The URL hash keeps the theme, for example `#ocean`.

## Running locally

No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8765
```

p5.js 1.11.1 loads from cdnjs, with a local copy in `lib/` as a fallback for offline use.
