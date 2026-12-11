---
name: architecture-explainer-video
description: "Trigger: a video that explains how a system works behind the scenes (architecture, pipeline, data flow, services talking to each other, animated diagram). Builds a step-by-step animated diagram in Remotion from a story.json: logo cards, a worker panel with its steps, packets travelling between services, and an outro."
license: MIT
metadata:
  version: "2.0"
---

# Architecture explainer video

You (Claude) run this whole workflow for the person. They should not need to know Remotion, Node, or this file. You check the machine, ask them only what you cannot work out yourself, show them a storyboard, render the video, and hand over the MP4.

**Skill directory.** In this file, `SKILL_DIR` means the folder this SKILL.md is in. Every path below is relative to `SKILL_DIR` or to the person's working directory. Never assume a home-folder layout.

Reply in the person's language. Write `story.json` text in the language they want the video in.

## When to use

- Use it for: "make a video explaining how X works", "an animated architecture diagram", "a video of our pipeline", or "rebuild this explainer video".
- Do not use it for a tutorial of a real app's UI (clicks, screens, chapters). That is a screen-recording walkthrough.
- Do not use it for a 30-second marketing promo. That is a motion promo.

## Step 0 · Preflight (silent unless something is missing)

Check these on your own, without asking:

- `node -v`: needs 18 or newer.
- `npm -v`.
- `ffmpeg -version`.
- Google Chrome or Chromium. It is only needed to take a real screenshot of an app screen.

If one is missing, tell the person what it is for and give them the install command for their OS (for example `brew install node ffmpeg` on macOS, or `winget install OpenJS.NodeJS Gyan.FFmpeg` on Windows). Do not install system software without their OK.

Remotion's license is free for individuals and companies of 3 people or fewer. Larger companies need a paid license. Mention this once if the video is for a company and you do not know its size.

## Step 1 · Understand the system before asking anything

Learn as much as you can on your own first:

- If you are inside a repo, read its README, docs, deploy scripts, infra files and main entry points.
- If the person gave you a diagram, document, URL or existing video, use it.
- If they gave you a reference video to copy, extract contact sheets with `ffmpeg -i ref.mp4 -vf "fps=1/3,scale=640:-1,tile=3x3" -fps_mode vfr sheet%d.jpg` and read them. Copy its titles, layout, timing and beats; do not reinterpret it. Remake mode is "make it the same", not "make something similar".

From that, draft the parts of the video:

- the actors, which become the nodes;
- the main job or worker and its ordered steps, which become the panel items;
- the 6–12 moments worth a scene;
- what travels between nodes in each moment, which becomes the edge labels.

## Step 2 · Ask only what is missing

Ask in a single short message. Skip any question you already have the answer to, and offer a sensible default for each.

1. **Audience and language.** Who watches it, and in what language? The default is the language you are chatting in.
2. **Length.** About 45–90 s is the default; that is 8 s per scene, roughly.
3. **Real or sample data.** The default is sample data, with a "Sample data" badge. If real names or figures appear, they must be true and safe to show.
4. **Logos.** Do they have a folder with official logos? If not, may you download the official icons from each vendor's brand or press page? If neither, you draw simple SVG glyphs.
5. **Opening screen (optional).** Should the video open on a real screen of their app (a signup form, for example) with a cursor clicking? If yes, ask for a URL or an HTML page you can render with sample values. Never use a mockup in its place.
6. **Closing figures (optional).** Ask for figures they can stand behind, such as "4 sites audited · 0 failures". If they have none, use a neutral closing line.
7. **Output.** Where should the MP4 go? The default is `./videos/<slug>/out/<slug>.mp4` plus a copy on the Desktop.

## Step 3 · Storyboard for approval

Show the person a table: # | title | subtitle | seconds | what lights up and travels | panel step. Below it, give the layout sketch: which node sits in which column.

Wait for their OK or their changes. Do not render before that.

## Step 4 · Scaffold the project

```bash
mkdir -p videos && cp -R "SKILL_DIR/assets/remotion" "videos/<slug>"
cd "videos/<slug>"
npm install
npm install-scripts approve esbuild 2>/dev/null; npm rebuild esbuild   # newer npm blocks esbuild's postinstall
```

Put the logos in `videos/<slug>/public/`, in this order of preference:

1. the SVGs already in `public/` (browser, globe, secret, IAM, storage);
2. the person's own logo folder;
3. official icons you download, only with their OK, saved under clear names (`ga4.png`, `gtm.svg`, …);
4. as a fallback, no logo at all: set `"glyph"` on the node instead of `"logo"`. The glyphs are form, cloud, lock, database, cpu, shield, chart, tag, ads, browser, globe, layers, doc, mail, check, gear, user, search, eye and key.

For an opening screenshot, render the page at 2× with sample values:

```bash
"<chrome binary>" --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=760,1500 --screenshot=public/screen.png <url or file://page.html>
```

Then crop the empty space with ffmpeg (`-vf crop=W:H:0:0`). Measure the pixel center of the button the cursor should click, in image pixels.

## Step 5 · Write `src/story.json`

Use `SKILL_DIR/examples/demo.story.json` as the template. The full schema is in `src/types.ts`. Key points:

**Canvas and nodes**
- The canvas is 1920×1080, and `x` and `y` are the center of a card.
- Cards are 228×140. The panel defaults to 460×520 and holds about 18 items.
- `dim: true` marks something wired but switched off: it is grey and dashed.

**Links and steps**
- `links` are the permanent thin grey lines. They appear once both of their nodes are on screen.
- A step has `title`, `subtitle`, `seconds`, `show` and `focus`.
- A step can also have `screen` (opening screenshot with scroll and click), `code` (payload card), and the anchors `checksAt`, `chipsAt` and `flowAt`.

**Beats** (`steps[].beats[]`, each with `at` in seconds from the start of the step)
- `edges` replace the previous beat's edges. A packet travels with its label. The tones are blue (default), green (reply/success), yellow (check or intercepted) and purple (an invite or message to a person).
- `show` makes nodes appear at that moment.
- `active` is the panel item running now; the items before it are ticked.
- `waiting` holds items paused on a third party, with a note. They stay paused in later steps.
- `tag` overrides one panel pill for that step only, for example "Chromium · crawling" in warn yellow.
- `reveal` shows the panel's tags and items, with a staggered entrance.
- `checks`, `chips` and `flow` accumulate within the step. `flow` is drawn with → between items.
- `litAll` lights every link. Use it in the closing step.

**Outro**
- The outro shows the last scene dimmed, with `kicker`, `title`, `chips` and `footer` on top.

**Layout that works** (columns by x)

| x | What goes there |
|---|---|
| 170 | entry point (browser or user) |
| 520 | front service, with its secrets above it at y ≈ 250 |
| 640 | storage, at y ≈ 960 |
| 1060 | the worker panel at y ≈ 620, with IAM or auth above it at y ≈ 240 |
| 1660 | external APIs, stacked at y ≈ 250, 480, 710 and 940 |

Keep the top 190 px for the title. Chips and flows go at y ≈ 945.

## Step 6 · Review stills before the full render

```bash
npx tsc --noEmit
npx remotion still src/index.ts Explainer out/s.png --frame=<N>   # N = seconds × 30
ffmpeg -i a.png -i b.png -i c.png -i d.png -filter_complex "[0][1]hstack[x];[2][3]hstack[y];[x][y]vstack,scale=1920:-1" out/mosaic.jpg
```

Look at one still per scene and check that:
- no line crosses a card;
- no label covers a card (if one does, move the node or shorten the label);
- the text fits inside the cards;
- the panel item that is running matches the scene;
- the badge text is right.

If there is a reference video, compare stills taken at the same second. Fix the problems, then show the person the mosaic.

## Step 7 · Render and deliver

```bash
npx remotion render src/index.ts Explainer out/<slug>.mp4 --codec h264 --crf 16 --concurrency 2
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact out/<slug>.mp4
```

Run one heavy render at a time. Never overwrite an earlier video the person has; use a new file name.

Report back:
- the MP4 path;
- the verified duration and resolution;
- the scene list;
- what is sample data;
- that you checked stills, not the whole video in motion.

## Hard rules

- Never invent figures, customers or results. Anything shown as real must come from the person or from their sources.
- Do not download logos or anything else without the person's OK. Third-party logos are trademarks: fine for explaining, not for implying endorsement.
- Never put secrets, tokens or real personal data in `story.json` or in screenshots. Use sample values.
- Keep the project in the person's working directory, not in a temporary folder.
