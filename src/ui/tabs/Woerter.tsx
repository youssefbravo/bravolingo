/* The word bank: rounds per level, themes, gender trainer, search. */
import { useMemo, useState } from "react";
import { levelSize, themesOf, TOTAL_WORDS, useBank, type BankLevel, type Word } from "../../content/bank";
import { currentUnit } from "../../engine/course";
import { label } from "../../engine/gender";
import { currentRound, roundCounts, ROUNDS, wordStats, type Round } from "../../engine/words";
import { foldUmlauts } from "../../engine/text";
import { useProgress } from "../../state/store";
import { De } from "../common/Bits";
import { IconCheck, IconEar, IconSearch } from "../common/Icons";
import { openWord } from "../common/Word";
import { Pips } from "./Kurs";

export interface WoerterProps {
  onRound: (words: Word[], round: Round, title: string) => void;
  onGender: (words: Word[]) => void;
  onListen: (words: Word[], title: string) => void;
}

const LEVEL_IDS: BankLevel[] = ["a1", "a2", "b1", "b2"];

export function Woerter({ onRound, onGender, onListen }: WoerterProps) {
  const p = useProgress();
  const { bank, error, retry } = useBank();
  const [level, setLevel] = useState<BankLevel>(() => currentUnit(p).level.slice(0, 2).toLowerCase() as BankLevel);
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState<string | null>(null);
  const stats = wordStats(p.words);
  const words = bank?.level[level] ?? [];
  const round = bank ? currentRound(words, p.words) : null;
  const counts = roundCounts(words, p.words);
  const size = levelSize(level);

  const found = useMemo(() => {
    const s = foldUmlauts(q.trim().toLowerCase());
    if (!bank || s.length < 2) return null;
    const score = (w: Word) => {
      const de = foldUmlauts(w.de.toLowerCase());
      const en = w.en.toLowerCase();
      if (de === s || en === s || en === `to ${s}`) return 0;
      if (de.startsWith(s)) return 1;
      if (new RegExp(`\\b${s.replace(/[^\p{L}\p{N} ]/gu, "")}`, "u").test(en)) return 2;
      return de.includes(s) ? 3 : 9;
    };
    return bank.words.map((w) => [score(w), w] as const).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0] || a[1].r - b[1].r).slice(0, 60).map(([, w]) => w);
  }, [q, bank]);

  return (
    <div className="tab-page woerter">
      <h1>Wörter</h1>
      <div className="big-stats">
        <div><b>{stats.met}</b><span>met</span></div>
        <div><b>{stats.strong}</b><span>strong</span></div>
        <div><b>{stats.known}</b><span>memorized</span></div>
        <div className="of"><b>{TOTAL_WORDS.toLocaleString("en")}</b><span>in total</span></div>
      </div>

      <label className="search">
        <IconSearch size={20} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search German or English" aria-label="Search words" autoCorrect="off" autoCapitalize="none" />
      </label>
      {error && <p className="hint err">Couldn't load the words. <button className="link" onClick={retry}>Try again</button></p>}
      {!bank && !error && <p className="hint">Loading words …</p>}

      {found ? (
        found.length ? <WordList words={found} /> : <p className="hint">No word found for “{q}”.</p>
      ) : (
        <>
          <div className="seg" role="tablist" aria-label="Level">
            {LEVEL_IDS.map((l) => (
              <button key={l} role="tab" aria-selected={l === level} className={l === level ? "on" : ""} onClick={() => { setLevel(l); setTheme(null); }}>{l.toUpperCase()}</button>
            ))}
          </div>

          <section className="round-cards">
            {ROUNDS.map((r) => {
              const open = round === r.n;
              const done = counts[r.n - 1] >= size;
              return (
                <button
                  key={r.n} className={`round-card ${open ? "open" : ""} ${done ? "done" : ""}`} disabled={!open}
                  onClick={() => onRound(words, r.n, `${level.toUpperCase()}, Runde ${r.n}`)}
                >
                  <span className="round-n">{done ? <IconCheck size={18} /> : r.n}</span>
                  <span className="round-text"><b>{r.name}</b><small>{r.desc}</small></span>
                  <span className="round-count">{counts[r.n - 1]}/{size}</span>
                  <span className="track"><i style={{ width: `${(counts[r.n - 1] / size) * 100}%` }} /></span>
                </button>
              );
            })}
            <p className="small muted">Round 2 of a level opens when every word has been met. From then on you can tap “I memorized this” to take a word out.</p>
          </section>

          <div className="two">
            <button className="btn btn-secondary" disabled={!bank} onClick={() => onGender(words)}>der / die / das</button>
            <button className="btn btn-secondary with-icon" disabled={!bank} onClick={() => onListen(words.filter((w) => p.words[w.id]).concat(words.filter((w) => !p.words[w.id])).slice(0, 40), `${level.toUpperCase()} words`)}><IconEar size={20} /> Hands-free</button>
          </div>

          <h2 className="section-title">Themes</h2>
          <ul className="themes">
            {themesOf(level).map((t) => {
              const tw = words.filter((w) => w.theme === t.id);
              const c = roundCounts(tw, p.words);
              const r = bank ? currentRound(tw, p.words) : null;
              const isOpen = theme === t.id;
              return (
                <li key={t.id} className={isOpen ? "open" : ""}>
                  <button className="theme-head" aria-expanded={isOpen} onClick={() => setTheme(isOpen ? null : t.id)}>
                    <b>{t.title}</b>
                    <Pips n={r === null && bank ? 3 : (r ?? 1) - 1} label={t.title} />
                    <small>{c[(r ?? 3) - 1]}/{t.n}</small>
                  </button>
                  {isOpen && bank && (
                    <div className="theme-body">
                      <div className="two">
                        <button className="btn btn-primary" disabled={!r} onClick={() => r && onRound(tw, r, `${t.title}, Runde ${r}`)}>{r ? `Runde ${r} üben` : "All rounds done"}</button>
                        <button className="btn btn-secondary with-icon" onClick={() => onListen(tw, t.title)}><IconEar size={20} /> Hands-free</button>
                      </div>
                      <WordList words={tw} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function WordList({ words }: { words: Word[] }) {
  const p = useProgress();
  return (
    <ul className="word-list">
      {words.map((w) => {
        const s = p.words[w.id];
        return (
          <li key={w.id}>
            <button onClick={() => openWord({ word: w })}>
              <De text={label(w)} /><small>{w.en}</small>
              {s?.[4] ? <span className="known"><IconCheck size={16} /></span> : <Pips n={s?.[0] ?? 0} label={w.de} />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
