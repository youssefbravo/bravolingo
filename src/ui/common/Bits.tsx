/* Shared little components: mascot, article-colored German, audio buttons,
   progress ring, line badge, grammar card. */
import { Fragment, type ReactNode } from "react";
import { say } from "../../audio/tts";
import { genderOf } from "../../engine/articles";
import type { GrammarCard } from "../../content/types";
import { IconSlow, IconSpeaker } from "./Icons";

export function Bear({ size = 64, mood = "happy" }: { size?: number; mood?: "happy" | "sad" | "wow" }) {
  const mouth =
    mood === "sad" ? "M-30 92 Q0 70 30 92" : mood === "wow" ? "" : "M-30 78 Q0 104 30 78";
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="bear">
      <g transform="translate(256 290)">
        <circle cx="-118" cy="-118" r="58" fill="#7a4a26" />
        <circle cx="118" cy="-118" r="58" fill="#7a4a26" />
        <circle cx="-118" cy="-118" r="28" fill="#c98d5a" />
        <circle cx="118" cy="-118" r="28" fill="#c98d5a" />
        <circle r="160" fill="#8b5a2b" />
        <ellipse cy="58" rx="86" ry="66" fill="#e8c49a" />
        <circle cx="-56" cy="-30" r="18" fill="#1a1a1a" />
        <circle cx="56" cy="-30" r="18" fill="#1a1a1a" />
        <circle cx="-50" cy="-36" r="6" fill="#fff" />
        <circle cx="62" cy="-36" r="6" fill="#fff" />
        <ellipse cy="28" rx="30" ry="21" fill="#1a1a1a" />
        {mood === "wow" ? (
          <ellipse cy="86" rx="16" ry="20" fill="#1a1a1a" />
        ) : (
          <path d={mouth} stroke="#1a1a1a" strokeWidth="10" fill="none" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

/** German text; a leading lowercase article gets its color. */
export function De({ text, en, className = "" }: { text: string; en?: string; className?: string }) {
  const g = genderOf(text, en);
  if (!g) return <span className={className} lang="de">{text}</span>;
  const sp = text.indexOf(" ");
  return (
    <span className={`${className} art art-${g}`} lang="de">
      <b>{text.slice(0, sp)}</b>
      {text.slice(sp)}
    </span>
  );
}

export function Audio({ text, big = false, slow = true }: { text: string; big?: boolean; slow?: boolean }) {
  return (
    <span className={`audio ${big ? "audio-big" : ""}`}>
      <button type="button" className="audio-btn" onClick={() => say(text)} aria-label="Play">
        <IconSpeaker size={big ? 34 : 20} />
      </button>
      {slow && (
        <button type="button" className="audio-btn audio-slow" onClick={() => say(text, true)} aria-label="Play slowly">
          <IconSlow size={big ? 26 : 18} />
        </button>
      )}
    </span>
  );
}

export function Ring({ value, size = 40, stroke = 5, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ok)" strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-label">{children}</span>
    </span>
  );
}

export function LineBadge({ line, color, small = false }: { line: string; color: string; small?: boolean }) {
  return (
    <span className={`line-badge ${small ? "small" : ""}`} style={{ background: color }}>
      {line}
    </span>
  );
}

const W = ["wer", "wie", "woher", "wo", "was", "wann", "warum", "wohin"];
/** Which slot holds the verb: marked bold (verb-last clauses), first in yes/no
    questions and orders, else second. */
function verbSlot(row: string[]): number {
  if (row.some((c) => c.includes("**"))) return -1;
  const yesNo = /[?!]$/.test(row[row.length - 1].trim()) && !W.includes(row[0].toLowerCase());
  return yesNo ? 0 : 1;
}

/** **bold** and line breaks in card texts. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {l.split(/\*\*(.+?)\*\*/).map((t, j) => (j % 2 ? <b key={j}>{t}</b> : t.replace(/\*/g, "")))}
        </Fragment>
      ))}
    </>
  );
}

/** Table cell: color article phrases, leave the rest. */
function Cell({ text }: { text: string }) {
  return !text.includes("**") && genderOf(text) ? <De text={text} /> : <Rich text={text} />;
}

export function GrammarCardView({ card, color }: { card: GrammarCard; color?: string }) {
  return (
    <div className="gcard" style={color ? { ["--line" as string]: color } : undefined}>
      <h2 className="gcard-title">{card.title}</h2>
      {card.parts.map((part, i) => (
        <section key={i} className="gpart">
          <h3>{part.h}</h3>
          {part.p && <p><Rich text={part.p} /></p>}
          {part.table && (
            <div className="gtable-wrap">
              <table className="gtable">
                {!part.noHeader && (
                  <thead>
                    <tr>{part.table[0].map((c, j) => <th key={j}>{c}</th>)}</tr>
                  </thead>
                )}
                <tbody>
                  {(part.noHeader ? part.table : part.table.slice(1)).map((row, r) => (
                    <tr key={r}>{row.map((c, j) => <td key={j}><Cell text={c} /></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {part.order && (
            <div className="gorder">
              {!part.order.flat().some((c) => c.includes("**")) && <div className="gorder-row gorder-head"><span>1</span><span>2</span><span>3</span></div>}
              {part.order.map((row, r) => {
                const verb = verbSlot(row);
                return (
                  <div key={r} className="gorder-row">
                    {row.map((c, j) => <span key={j} className={j === verb ? "slot-verb" : ""}><Rich text={c} /></span>)}
                  </div>
                );
              })}
              {part.order.some((r) => verbSlot(r) >= 0) && <p className="gorder-legend"><span className="slot-verb">verb</span></p>}
            </div>
          )}
          {part.note && <p className="gnote"><Rich text={part.note} /></p>}
        </section>
      ))}
    </div>
  );
}
