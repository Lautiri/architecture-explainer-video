import React from "react";
import { Composition } from "remotion";
import { Explainer, totalSeconds } from "./Explainer";
import story from "./story.json";
import type { Story } from "./types";

const s = story as Story;
const fps = s.meta.fps ?? 30;

export const Root: React.FC = () => (
  <Composition
    id="Explainer"
    component={Explainer}
    durationInFrames={Math.round(totalSeconds(s) * fps)}
    fps={fps}
    width={1920}
    height={1080}
    defaultProps={{ story: s }}
  />
);
