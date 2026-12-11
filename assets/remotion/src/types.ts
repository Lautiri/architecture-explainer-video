// Story schema for the architecture explainer. All coordinates are in the 1920x1080 canvas.

export type NodeDef = {
  id: string;
  label: string;
  sub?: string;
  x: number; // center
  y: number; // center
  logo?: string; // file in public/
  glyph?: string; // fallback stroke icon (see Icon.tsx)
  dim?: boolean; // planned but off (e.g. an LLM that is not called)
  kind?: "node" | "panel";
  // panel only
  w?: number;
  h?: number;
  header?: string;
  tags?: { text: string; logo?: string }[];
  items?: string[];
};

export type LinkDef = { a: string; b: string; dashed?: boolean };

export type Tone = "blue" | "green" | "yellow" | "purple";

export type EdgeDef = { from: string; to: string; label?: string; tone?: Tone };

export type BeatDef = {
  at: number; // seconds from the start of the step
  show?: string[]; // nodes that appear at this beat (and stay)
  edges?: EdgeDef[]; // replace the edges of the previous beat
  active?: number; // panel item now running; earlier items are done
  waiting?: { i: number; note: string }[]; // items paused on a third party (stay paused)
  tag?: { i: number; text: string; tone?: "warn" | "normal" }; // override a panel tag
  reveal?: boolean; // panel shows its tags and items from here on
  checks?: string[]; // appended to the step's checklist
  chips?: string[]; // appended to the step's chip row
  flow?: string[]; // appended to the step's flow (rendered with arrows)
  litAll?: boolean; // every link lights up (closing step)
};

export type Anchor = { x: number; y: number };

export type StepDef = {
  title: string;
  subtitle?: string;
  seconds: number;
  show?: string[]; // nodes that appear in this step (and stay)
  focus?: string[]; // nodes highlighted for the whole step
  screen?: { src: string; width: number; height: number; click: Anchor; url: string };
  code?: Anchor & { w: number; text: string };
  checksAt?: Anchor;
  chipsAt?: Anchor;
  flowAt?: Anchor;
  beats?: BeatDef[];
};

export type Story = {
  meta: { badge?: string; accent?: string; fps?: number };
  panel: string; // id of the panel node
  nodes: NodeDef[];
  links: LinkDef[];
  steps: StepDef[];
  outro: { kicker?: string; title: string; chips?: string[]; footer?: string; seconds: number };
};
