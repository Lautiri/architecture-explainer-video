import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Icon } from "./Icon";
import type { BeatDef, EdgeDef, NodeDef, StepDef, Story, Tone } from "./types";

const FPS = 30;
const BG = "#0e1117";
const CARD = "#161a22";
const PANEL = "#12161d";
const LINE = "#262c38";
const LINK = "#2b3240";
const TEXT = "#e9edf5";
const MUTED = "#7d8594";
const FONT = "'Inter', 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'JetBrains Mono', 'SF Mono', Menlo, monospace";
const TONES: Record<Tone, string> = { blue: "#4f8cff", green: "#3ddc84", yellow: "#f5c542", purple: "#a78bfa" };

const NODE_W = 228;
const NODE_H = 140;
const ITEM_H = 21.5;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const totalSeconds = (s: Story) => s.steps.reduce((a, st) => a + st.seconds, 0) + s.outro.seconds;

const sizeOf = (n: NodeDef) => (n.kind === "panel" ? { w: n.w ?? 460, h: n.h ?? 520 } : { w: n.w ?? NODE_W, h: n.h ?? NODE_H });

const exitPoint = (a: NodeDef, b: NodeDef, pad = 6) => {
  const { w, h } = sizeOf(a);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const tx = dx === 0 ? Infinity : (w / 2 + pad) / Math.abs(dx);
  const ty = dy === 0 ? Infinity : (h / 2 + pad) / Math.abs(dy);
  const t = Math.min(tx, ty, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
};

// ---------- timeline ----------

type Moment = { s: number; f: number }; // step index + frame inside the step
const before = (a: Moment, b: Moment) => a.s < b.s || (a.s === b.s && a.f <= b.f);
const beatFrame = (b: BeatDef) => Math.round(b.at * FPS);

const firstShown = (story: Story) => {
  const seen: Record<string, Moment> = {};
  const mark = (id: string, m: Moment) => {
    if (!seen[id] || before(m, seen[id])) seen[id] = m;
  };
  story.steps.forEach((st, s) => {
    (st.show ?? []).forEach((id) => mark(id, { s, f: 0 }));
    (st.beats ?? []).forEach((b) => (b.show ?? []).forEach((id) => mark(id, { s, f: beatFrame(b) })));
  });
  return seen;
};

type PanelState = { active: number; waiting: Record<number, string>; tags: Record<number, { text: string; tone?: string }>; revealed: boolean; litAll: boolean };

const panelState = (story: Story, now: Moment): PanelState => {
  const st: PanelState = { active: -1, waiting: {}, tags: {}, revealed: false, litAll: false };
  story.steps.forEach((step, s) => {
    (step.beats ?? []).forEach((b) => {
      if (!before({ s, f: beatFrame(b) }, now)) return;
      if (b.active !== undefined) st.active = b.active;
      (b.waiting ?? []).forEach((w) => (st.waiting[w.i] = w.note));
      if (b.reveal) st.revealed = true;
      if (b.litAll) st.litAll = true;
    });
  });
  // Tags only hold inside the step that set them.
  (story.steps[now.s]?.beats ?? []).forEach((b) => {
    if (b.tag && beatFrame(b) <= now.f) st.tags[b.tag.i] = { text: b.tag.text, tone: b.tag.tone };
  });
  return st;
};

const currentBeat = (step: StepDef, f: number) => {
  let cur: { beat: BeatDef; start: number } | null = null;
  (step.beats ?? []).forEach((b) => {
    if (beatFrame(b) <= f && (b.edges || b.litAll)) cur = { beat: b, start: beatFrame(b) };
  });
  return cur as { beat: BeatDef; start: number } | null;
};

const accumulated = (step: StepDef, f: number, key: "checks" | "chips" | "flow") => {
  const out: { text: string; start: number }[] = [];
  (step.beats ?? []).forEach((b) => {
    if (beatFrame(b) <= f) (b[key] ?? []).forEach((t, i) => out.push({ text: t, start: beatFrame(b) + i * 8 }));
  });
  return out;
};

// ---------- pieces ----------

const Background: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ background: "radial-gradient(1200px 700px at 50% 40%, #182030 0%, transparent 70%)" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, #0006 100%)" }} />
  </AbsoluteFill>
);

const Header: React.FC<{ index: number; step: StepDef; badge?: string; f: number }> = ({ index, step, badge, f }) => {
  const p = interpolate(f, [0, 10], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 36, fontFamily: FONT, opacity: p, transform: `translateY(${(1 - p) * 8}px)` }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: TEXT, letterSpacing: -0.6 }}>
          {index + 1} · {step.title}
        </div>
        {step.subtitle ? <div style={{ fontSize: 21, color: MUTED, marginTop: 8 }}>{step.subtitle}</div> : null}
      </div>
      {badge ? (
        <div style={{ position: "absolute", right: 60, top: 44, fontFamily: FONT, fontSize: 16, color: "#e0b53a", border: "1.5px solid #e0b53a", borderRadius: 999, padding: "4px 14px" }}>{badge}</div>
      ) : null}
    </>
  );
};

const Tile: React.FC<{ n: NodeDef; size: number }> = ({ n, size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.22, background: "#f4f6fa", display: "flex", alignItems: "center", justifyContent: "center", filter: n.dim ? "grayscale(1)" : undefined, flexShrink: 0 }}>
    {n.logo ? <Img src={staticFile(n.logo)} style={{ width: size * 0.66, height: size * 0.66, objectFit: "contain" }} /> : <Icon name={n.glyph} size={size * 0.6} color="#4285F4" />}
  </div>
);

const NodeCard: React.FC<{ n: NodeDef; appear: number; focus: boolean; accent: string }> = ({ n, appear, focus, accent }) => {
  const { w, h } = sizeOf(n);
  return (
    <div
      style={{
        position: "absolute",
        left: n.x - w / 2,
        top: n.y - h / 2,
        width: w,
        height: h,
        boxSizing: "border-box",
        borderRadius: 16,
        background: CARD,
        border: `1.5px ${n.dim ? "dashed" : "solid"} ${focus ? accent : LINE}`,
        boxShadow: focus ? `0 0 0 1px ${accent}66, 0 0 34px ${accent}55` : "0 8px 24px #0007",
        opacity: appear * (n.dim ? 0.5 : 1),
        transform: `scale(${0.9 + 0.1 * appear})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        fontFamily: FONT,
      }}
    >
      <Tile n={n} size={56} />
      <div style={{ fontSize: 19, fontWeight: 650, color: TEXT, whiteSpace: "nowrap" }}>{n.label}</div>
      {n.sub ? <div style={{ fontSize: 13, color: MUTED, fontFamily: MONO, marginTop: -4, whiteSpace: "nowrap" }}>{n.sub}</div> : null}
    </div>
  );
};

const Panel: React.FC<{ n: NodeDef; appear: number; st: PanelState; accent: string; f: number; revealStart: number }> = ({ n, appear, st, accent, f, revealStart }) => {
  const { w, h } = sizeOf(n);
  return (
    <div
      style={{
        position: "absolute",
        left: n.x - w / 2,
        top: n.y - h / 2,
        width: w,
        height: h,
        boxSizing: "border-box",
        borderRadius: 16,
        background: PANEL,
        border: `1.5px solid ${accent}aa`,
        boxShadow: `0 0 30px ${accent}30`,
        opacity: appear,
        transform: `scale(${0.94 + 0.06 * appear})`,
        padding: "14px 18px",
        fontFamily: FONT,
        color: TEXT,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Tile n={n} size={36} />
        <div>
          <div style={{ fontSize: 11.5, letterSpacing: 1.2, color: MUTED, textTransform: "uppercase" }}>{n.header}</div>
          <div style={{ fontSize: 19, fontFamily: MONO, fontWeight: 700 }}>{n.label}</div>
        </div>
      </div>
      {st.revealed ? (
        <>
          <div style={{ display: "flex", gap: 8, margin: "10px 0 8px", opacity: interpolate(f, [revealStart, revealStart + 10], [0, 1], clamp) }}>
            {(n.tags ?? []).map((t, i) => {
              const o = st.tags[i];
              const warn = o?.tone === "warn";
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: warn ? "#f5c542" : "#aab3c3", border: `1px solid ${warn ? "#f5c542" : LINE}`, borderRadius: 6, padding: "2px 8px" }}>
                  {t.logo ? <Img src={staticFile(t.logo)} style={{ width: 13, height: 13 }} /> : null}
                  {o?.text ?? t.text}
                </div>
              );
            })}
          </div>
          {(n.items ?? []).map((it, i) => {
            const shown = interpolate(f, [revealStart + 4 + i * 2, revealStart + 10 + i * 2], [0, 1], clamp);
            const waiting = st.waiting[i];
            const on = st.active === i;
            const done = !on && waiting === undefined && i < st.active;
            const color = on ? TEXT : done || waiting !== undefined ? "#c9d1dc" : "#5d6573";
            return (
              <div key={i} style={{ height: ITEM_H, display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontSize: 14.5, color, background: on ? `${accent}26` : "transparent", borderRadius: 5, padding: "0 6px", opacity: shown }}>
                <span style={{ width: 14, textAlign: "center", color: on ? accent : done ? "#3ddc84" : waiting !== undefined ? "#a78bfa" : "#5d6573", fontSize: on ? 11 : 13 }}>
                  {on ? "●" : done ? "✓" : waiting !== undefined ? "॥" : "·"}
                </span>
                {it}
                {waiting !== undefined ? <span style={{ fontSize: 11.5, color: "#8b7cf6", marginLeft: 4 }}>{waiting}</span> : null}
              </div>
            );
          })}
        </>
      ) : null}
    </div>
  );
};

const Edge: React.FC<{ e: EdgeDef; byId: Record<string, NodeDef>; start: number; f: number; part: "line" | "label" }> = ({ e, byId, start, f, part }) => {
  const a = byId[e.from];
  const b = byId[e.to];
  if (!a || !b) return null;
  const color = TONES[e.tone ?? "blue"];
  const p0 = exitPoint(a, b);
  const p1 = exitPoint(b, a);
  const draw = interpolate(f, [start, start + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const travel = interpolate(f, [start + 4, start + 30], [0, 0.82], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const at = (t: number) => ({ x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t });
  const dot = at(travel);
  if (draw <= 0) return null;
  if (part === "label") {
    if (!e.label) return null;
    const o = interpolate(f, [start + 6, start + 14], [0, 1], clamp);
    return (
      <div style={{ position: "absolute", left: dot.x, top: dot.y - 34, transform: "translateX(-50%)", opacity: o, fontFamily: MONO, fontSize: 14.5, color: TEXT, background: "#0b0e13f0", border: `1px solid ${LINE}`, borderRadius: 6, padding: "3px 9px", whiteSpace: "nowrap" }}>
        {e.label}
      </div>
    );
  }
  const end = at(draw);
  const pulse = 1 + 0.25 * Math.sin((f - start) / 4);
  return (
    <g>
      <line x1={p0.x} y1={p0.y} x2={end.x} y2={end.y} stroke={color} strokeWidth={2.6} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      <circle cx={dot.x} cy={dot.y} r={7 * pulse} fill={color} style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
    </g>
  );
};

const Pill: React.FC<{ text: string; o: number; tone?: "check" | "plain" }> = ({ text, o, tone = "plain" }) => (
  <div
    style={{
      fontFamily: FONT,
      fontSize: 15.5,
      color: tone === "check" ? "#d4f2de" : "#d5dbe6",
      background: tone === "check" ? "#11241a" : "#161a22",
      border: `1px solid ${tone === "check" ? "#2f6f45" : "#3a4252"}`,
      borderRadius: 6,
      padding: "5px 11px",
      opacity: o,
      transform: `translateY(${(1 - o) * 8}px)`,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

// ---------- scenes ----------

const Graph: React.FC<{ story: Story; index: number; f: number; seen: Record<string, Moment> }> = ({ story, index, f, seen }) => {
  const accent = story.meta.accent ?? "#4f8cff";
  const step = story.steps[index];
  const byId = Object.fromEntries(story.nodes.map((n) => [n.id, n]));
  const now = { s: index, f };
  const visible = (id: string) => seen[id] !== undefined && before(seen[id], now);
  const appearOf = (id: string) => {
    const m = seen[id];
    if (!m || m.s !== index) return 1;
    return Math.min(1, spring({ frame: f - m.f, fps: FPS, config: { damping: 18, mass: 0.7 } }));
  };
  const st = panelState(story, now);
  const cur = currentBeat(step, f);
  const edges = cur?.beat.edges ?? [];
  const focus = new Set([...(step.focus ?? []), ...edges.flatMap((e) => [e.from, e.to])]);
  const revealBeat = story.steps.flatMap((s2, si) => (s2.beats ?? []).filter((b) => b.reveal).map((b) => ({ s: si, f: beatFrame(b) })))[0];
  const revealStart = revealBeat && revealBeat.s === index ? revealBeat.f : -100;
  const checks = accumulated(step, f, "checks");
  const chips = accumulated(step, f, "chips");
  const flow = accumulated(step, f, "flow");
  const codeO = step.code ? interpolate(f, [4, 14], [0, 1], clamp) : 0;

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {story.links
          .filter((l) => visible(l.a) && visible(l.b))
          .map((l, i) => {
            const a = byId[l.a];
            const b = byId[l.b];
            const p0 = exitPoint(a, b, 0);
            const p1 = exitPoint(b, a, 0);
            const lit = st.litAll && !l.dashed;
            const o = Math.min(appearOf(l.a), appearOf(l.b));
            return (
              <line key={i} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={lit ? accent : l.dashed ? "#4a5263" : LINK} strokeWidth={lit ? 2.6 : 1.6} strokeDasharray={l.dashed ? "6 7" : undefined} opacity={o} style={lit ? { filter: `drop-shadow(0 0 5px ${accent})` } : undefined} />
            );
          })}
        {cur ? edges.map((e, i) => <Edge key={`${cur.start}-${i}`} e={e} byId={byId} start={cur.start + i * 6} f={f} part="line" />) : null}
      </svg>
      {story.nodes
        .filter((n) => visible(n.id))
        .map((n) =>
          n.kind === "panel" ? (
            <Panel key={n.id} n={n} appear={appearOf(n.id)} st={st} accent={accent} f={f} revealStart={revealStart} />
          ) : (
            <NodeCard key={n.id} n={n} appear={appearOf(n.id)} focus={focus.has(n.id)} accent={accent} />
          ),
        )}
      {cur ? edges.map((e, i) => <Edge key={`l${cur.start}-${i}`} e={e} byId={byId} start={cur.start + i * 6} f={f} part="label" />) : null}
      {step.code ? (
        <div style={{ position: "absolute", left: step.code.x, top: step.code.y, width: step.code.w, opacity: codeO, fontFamily: MONO, fontSize: 13.5, lineHeight: 1.45, color: "#c9d1d9", background: "#0b0e13", border: `1px solid ${LINE}`, borderRadius: 8, padding: "10px 12px", whiteSpace: "pre" }}>
          {step.code.text}
        </div>
      ) : null}
      {step.checksAt ? (
        <div style={{ position: "absolute", left: step.checksAt.x, top: step.checksAt.y, display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}>
          {checks.map((c, i) => (
            <Pill key={i} text={`✓ ${c.text}`} tone="check" o={interpolate(f, [c.start, c.start + 8], [0, 1], clamp)} />
          ))}
        </div>
      ) : null}
      {step.chipsAt ? (
        <div style={{ position: "absolute", left: step.chipsAt.x, top: step.chipsAt.y, display: "flex", gap: 10 }}>
          {chips.map((c, i) => (
            <Pill key={i} text={`✓ ${c.text}`} tone="check" o={interpolate(f, [c.start, c.start + 8], [0, 1], clamp)} />
          ))}
        </div>
      ) : null}
      {step.flowAt ? (
        <div style={{ position: "absolute", left: step.flowAt.x, top: step.flowAt.y, display: "flex", gap: 10, alignItems: "center" }}>
          {flow.map((c, i) => {
            const o = interpolate(f, [c.start, c.start + 8], [0, 1], clamp);
            return (
              <React.Fragment key={i}>
                {i > 0 ? <span style={{ color: MUTED, fontFamily: FONT, fontSize: 18, opacity: o }}>→</span> : null}
                <Pill text={c.text} o={o} />
              </React.Fragment>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const Screen: React.FC<{ step: StepDef; f: number; dur: number }> = ({ step, f, dur }) => {
  const sc = step.screen!;
  const W = 760;
  const H = 904;
  const left = 960 - W / 2;
  const top = 150;
  const bar = 36;
  const scale = W / sc.width;
  const maxScroll = Math.max(0, sc.height * scale - (H - bar));
  const scroll = interpolate(f, [dur * 0.12, dur * 0.6], [0, maxScroll], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const btn = { x: left + sc.click.x * scale, y: top + bar + sc.click.y * scale - scroll };
  const move = interpolate(f, [dur * 0.55, dur * 0.8], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const start = { x: left + W + 40, y: top + 420 };
  const cx = start.x + (btn.x - start.x) * move;
  const cy = start.y + (btn.y - start.y) * move;
  const click = interpolate(f, [dur * 0.82, dur * 0.86, dur * 0.92], [0, 1, 0], clamp);
  const appear = interpolate(f, [0, 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: appear }}>
      <div style={{ position: "absolute", left, top, width: W, height: H, borderRadius: 12, overflow: "hidden", background: "#0d1117", border: `1px solid ${LINE}`, boxShadow: "0 30px 80px #000a" }}>
        <div style={{ height: bar, background: "#1b1f27", display: "flex", alignItems: "center", gap: 8, padding: "0 14px" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 11, height: 11, borderRadius: 11, background: c }} />
          ))}
          <div style={{ marginLeft: 14, flex: 1, height: 22, borderRadius: 6, background: "#0f1218", color: MUTED, fontFamily: FONT, fontSize: 12.5, display: "flex", alignItems: "center", padding: "0 10px" }}>🔒 {sc.url}</div>
        </div>
        <div style={{ position: "relative", height: H - bar, overflow: "hidden" }}>
          <Img src={staticFile(sc.src)} style={{ position: "absolute", left: 0, top: -scroll, width: W }} />
          <div style={{ position: "absolute", left: btn.x - left - 154, top: btn.y - top - bar - 16, width: 308, height: 32, borderRadius: 6, background: "#000", opacity: click * 0.25 }} />
        </div>
      </div>
      <svg width={30} height={30} viewBox="0 0 24 24" style={{ position: "absolute", left: cx - 4, top: cy - 2, transform: `scale(${1 - click * 0.15})` }}>
        <path d="M4 2l15 11-6.5 1.2L16 21l-2.6 1.2-3.5-6.9L4 19z" fill="#fff" stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};

const StepScene: React.FC<{ story: Story; index: number; seen: Record<string, Moment> }> = ({ story, index, seen }) => {
  const f = useCurrentFrame();
  const step = story.steps[index];
  const dur = Math.round(step.seconds * FPS);
  return (
    <AbsoluteFill>
      {step.screen ? <Screen step={step} f={f} dur={dur} /> : <Graph story={story} index={index} f={f} seen={seen} />}
      <Header index={index} step={step} badge={story.meta.badge} f={f} />
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ story: Story; seen: Record<string, Moment> }> = ({ story, seen }) => {
  const f = useCurrentFrame();
  const last = story.steps.length - 1;
  const lastF = Math.round(story.steps[last].seconds * FPS);
  const dim = interpolate(f, [0, 14], [1, 0.18], clamp);
  const p = (d: number) => interpolate(f, [8 + d, 22 + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: dim }}>
        <Graph story={story} index={last} f={lastF} seen={seen} />
        <Header index={last} step={story.steps[last]} badge={story.meta.badge} f={30} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT, color: TEXT }}>
        {story.outro.kicker ? <div style={{ fontSize: 24, color: "#aab3c3", opacity: p(0) }}>{story.outro.kicker}</div> : null}
        <div style={{ fontSize: 66, fontWeight: 750, marginTop: 10, letterSpacing: -1, opacity: p(4), transform: `translateY(${(1 - p(4)) * 14}px)` }}>{story.outro.title}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
          {(story.outro.chips ?? []).map((c, i) => (
            <Pill key={i} text={`✓ ${c}`} tone="check" o={p(10 + i * 3)} />
          ))}
        </div>
        {story.outro.footer ? <div style={{ fontSize: 18, color: MUTED, marginTop: 22, opacity: p(24) }}>{story.outro.footer}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Explainer: React.FC<{ story: Story }> = ({ story }) => {
  const { fps } = useVideoConfig();
  const seen = firstShown(story);
  let at = 0;
  const seq: React.ReactNode[] = [];
  story.steps.forEach((st, i) => {
    const d = Math.round(st.seconds * fps);
    seq.push(
      <Sequence key={`s${i}`} from={at} durationInFrames={d}>
        <StepScene story={story} index={i} seen={seen} />
      </Sequence>,
    );
    at += d;
  });
  seq.push(
    <Sequence key="outro" from={at} durationInFrames={Math.round(story.outro.seconds * fps)}>
      <Outro story={story} seen={seen} />
    </Sequence>,
  );
  return (
    <AbsoluteFill>
      <Background />
      {seq}
    </AbsoluteFill>
  );
};
