/* Small inline SVG icons (no icon library). */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true
});

export const IconX = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IconSpeaker = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 010 7M18.8 6a8.5 8.5 0 010 12" /></svg>
);
export const IconSlow = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M3 16c0-4 3.5-7 8-7s8 3 8 7H3z" fill="currentColor" stroke="none" />
    <path d="M19 13.5c1.2 0 2-.8 2-2s-.8-1.8-1.6-1.8M6 16l-1 3M16 16l1 3" />
  </svg>
);
export const IconMic = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
);
export const IconGear = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
  </svg>
);
export const IconHeart = ({ size, filled = true, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const IconStreak = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 2c1 4 5 5.5 5 11a5 5 0 01-10 0c0-2.5 1.3-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11.5 5 12 2z" fill="currentColor" />
  </svg>
);
export const IconBolt = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" /></svg>
);
export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const IconLock = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>
);
export const IconBack = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M15 5l-7 7 7 7" /></svg>
);
/* Tab icons */
export const IconDay = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3" y="5" width="18" height="13" rx="2.5" /><path d="M7 9.5h6M7 13.5h9M8 21h8" /></svg>
);
export const IconCards = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3" y="7" width="13" height="14" rx="2.5" /><path d="M8 3.5h10.5A2.5 2.5 0 0121 6v11" /><path d="M7 16l2.5-5 2.5 5M8 14.3h3" /></svg>
);
export const IconEar = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="14" width="4.5" height="6.5" rx="2" fill="currentColor" /><rect x="16.5" y="14" width="4.5" height="6.5" rx="2" fill="currentColor" /></svg>
);
export const IconPlay = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M7 4.5v15l12-7.5-12-7.5z" fill="currentColor" /></svg>
);
export const IconPause = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M8 5v14M16 5v14" strokeWidth="4" /></svg>
);
export const IconSkip = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M5 5v14l10-7L5 5z" fill="currentColor" /><path d="M19 5v14" /></svg>
);
export const IconSearch = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></svg>
);
export const IconTrack = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M6 8.5V12a3 3 0 003 3h6a3 3 0 013 3v-2.5" /></svg>
);
export const IconBubble = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 5h16v11H9l-5 4V5z" /><path d="M8 10h8M8 13h5" /></svg>
);
export const IconSpark = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" fill="currentColor" /></svg>
);
export const IconBook =({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z" /><path d="M4 19a2 2 0 012-2h13" /></svg>
);
