import React from "react";

// Stroke glyphs on a 24x24 grid. Built in code so nothing is downloaded.
const PATHS: Record<string, string[]> = {
  form: ["M5 3h14v18H5z", "M8 7h8", "M8 11h8", "M8 15h5"],
  cloud: ["M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z"],
  lock: ["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 0 1 7 0v3", "M12 15v2"],
  database: ["M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z", "M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6", "M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"],
  cpu: ["M7 7h10v10H7z", "M10 10h4v4h-4z", "M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"],
  shield: ["M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z", "M9 12l2 2 4-4"],
  chart: ["M4 20h16", "M7 16v-5", "M12 16V7", "M17 16v-8"],
  tag: ["M3 12V4h8l10 10-8 8z", "M7.5 8.5h.01"],
  ads: ["M4 19l6-14 3 7", "M14 19l3-7 3 7", "M6.5 14h6"],
  browser: ["M3 5h18v14H3z", "M3 9h18", "M6 7h.01M8.5 7h.01"],
  globe: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"],
  layers: ["M12 3l9 5-9 5-9-5z", "M3 13l9 5 9-5", "M3 17.5l9 5 9-5"],
  doc: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6M9 16h6"],
  mail: ["M3 6h18v12H3z", "M3 7l9 6 9-6"],
  check: ["M5 12l4 4 10-10"],
  gear: ["M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21c1-4 4.5-6 8-6s7 2 8 6"],
  search: ["M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z", "M15.5 15.5L21 21"],
  eye: ["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  key: ["M8 14a4 4 0 1 1 3.5-6l9.5 0v3h-2v2h-3v-2h-4.5A4 4 0 0 1 8 14z"],
};

export const ICONS = Object.keys(PATHS);

export const Icon: React.FC<{ name?: string; size?: number; color?: string }> = ({ name = "gear", size = 30, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    {(PATHS[name] ?? PATHS.gear).map((d, i) => (
      <path key={i} d={d} />
    ))}
  </svg>
);
