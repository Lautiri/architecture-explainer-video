# architecture-explainer-video

A [Claude Code](https://claude.com/claude-code) skill that turns "explain how our system works" into an animated architecture video (MP4, 1920×1080).

It draws your services as logo cards and a worker panel that ticks through its steps. Packets travel between the services with labels like `POST /signup` or `keyEvents.create`. The video opens on an optional real app screen with a cursor and ends on a short outro. Everything is driven by one `story.json` and rendered with [Remotion](https://www.remotion.dev/).

You don't need to know Remotion. Claude does the work:

1. Claude checks that Node, ffmpeg and Chrome are installed.
2. It reads your repo or docs.
3. It asks you only what is missing: audience, length, logos, figures.
4. It shows you a storyboard.
5. Once you approve it, it renders the video.

## Install

Personal (all your projects):

```bash
git clone https://github.com/Lautiri/architecture-explainer-video ~/.claude/skills/architecture-explainer-video
```

One project only (shared with your team through the repo):

```bash
git clone https://github.com/Lautiri/architecture-explainer-video .claude/skills/architecture-explainer-video
```

## Use

In Claude Code, ask for it in plain words, for example:

- "Make a 60-second video explaining how our signup pipeline works."
- "Animated diagram of this repo's architecture, in Spanish."
- "Rebuild this explainer video: ./old/explainer.mp4"

## Requirements

- Node 18+, npm, ffmpeg.
- Google Chrome. It is only needed for an opening screenshot of your app.
- Remotion license: free for individuals and companies of 3 people or fewer; larger companies need a [company license](https://www.remotion.dev/license).

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow Claude follows |
| `assets/remotion/` | The Remotion project: engine (`src/Explainer.tsx`), schema (`src/types.ts`), generic SVG icons (`public/`) |
| `examples/demo.story.json` | A complete sample story (a fictional order pipeline) |

## Logos

Only generic icons are included. Vendor logos (Google, AWS, Stripe…) are trademarks and are not redistributed. Claude uses your logo folder, or downloads the official icons with your OK. If you have neither, it falls back to built-in glyphs.

## License

MIT for the code in this repository.
