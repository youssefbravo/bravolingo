/* Words everywhere: tap any German word to see what it means, plus the full
   word view used by the cards, the sheet and the word list. */
import { Fragment, useEffect, useState, useSyncExternalStore } from "react";
import { say } from "../../audio/tts";
import { hasClip } from "../../audio/voice";
import { getBank, loadBank, lookup, type Bank, type Hit, type Word } from "../../content/bank";
import { article, genderTip, label, verbForms } from "../../engine/gender";
import { canMark, dayNumber } from "../../engine/words";
import { forget, memorize } from "../../state/game";
import { setProgress, useProgress } from "../../state/store";
import { Audio, De } from "./Bits";
import { IconCheck, IconSpeaker, IconX } from "./Icons";
import { toast } from "./Toast";

/* ---------- which word is open ---------- */

type Open = { token: string; sentence: string } | { word: Word } | null;
let open: Open = null;
const subs = new Set<() => void>();
export function openWord(o: Open) {
  open = o;
  subs.forEach((f) => f());
}
const useOpen = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => open, () => open);

/** A tapped word: its own recording, else the recorded dictionary form. */
function sayToken(token: string, sentence: string) {
  const t = token.replace(/[^\p{L}-]/gu, "");
  const bank = getBank();
  const w = !hasClip(t) && bank ? lookup(bank, token, sentence).words[0] : undefined;
  say(w && hasClip(label(w)) ? label(w) : t);
}

/** German text where every word can be tapped. */
export function Tap({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`tap ${className}`} lang="de">
      {text.split(/(\s+)/).map((t, i) =>
        /\p{L}/u.test(t) ? (
          <button
            key={i} type="button" className="tapw"
            onClick={(e) => {
              e.stopPropagation();
              sayToken(t, text);
              openWord({ token: t, sentence: text });
            }}
          >
            {t}
          </button>
        ) : (
          <Fragment key={i}>{t}</Fragment>
        )
      )}
    </span>
  );
}

/* ---------- full word ---------- */

export function StatusLine({ w }: { w: Word }) {
  const s = useProgress().words[w.id];
  if (!s) return <span className="status">New word · {w.level.toUpperCase()}</span>;
  if (s[4]) return <span className="status good">Memorized{s[4] === 1 ? " · one check still to come" : ""}</span>;
  const d = s[2] - dayNumber();
  return <span className="status">Round {s[0]} of 3 done · back {d <= 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}</span>;
}

export function WordView({ w, big = false }: { w: Word; big?: boolean }) {
  const art = article(w);
  const tip = genderTip(w);
  const vf = verbForms(w);
  return (
    <div className={`word-view ${art ? `g-${art}` : ""} ${big ? "big" : ""}`}>
      <div className="word-head">
        <De className="word-de" text={label(w)} />
        <Audio text={label(w)} />
      </div>
      <p className="word-en">{w.en}</p>
      <dl className="word-facts">
        {w.pos === "n" && w.pl && w.g !== "p" && (
          <div><dt>Plural</dt><dd lang="de">die {w.pl} <Mini text={`die ${w.pl}`} /></dd></div>
        )}
        {w.pos === "n" && !w.pl && w.g !== "p" && <div><dt>Plural</dt><dd>none</dd></div>}
        {vf && <div><dt>Forms</dt><dd lang="de">{vf} <Mini text={vf.replace(/ · /g, ", ")} /></dd></div>}
        {w.sep && <div><dt>Splits</dt><dd><b>{w.sep}</b> goes to the end of the sentence</dd></div>}
      </dl>
      {tip && <p className="word-tip">{tip}</p>}
      {w.ex.map(([de, en]) => (
        <div key={de} className="word-ex">
          <Audio text={de} slow={big} />
          <div><Tap text={de} /><small>{en}</small></div>
        </div>
      ))}
    </div>
  );
}

function Mini({ text }: { text: string }) {
  return <button type="button" className="mini-play" aria-label="Play" onClick={() => say(text)}><IconSpeaker size={15} /></button>;
}

/* ---------- the sheet ---------- */

export function WordSheet() {
  const o = useOpen();
  const p = useProgress();
  const [bank, setBank] = useState<Bank | null>(getBank());
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState(0);
  useEffect(() => {
    setPick(0);
    setFailed(false);
    if (o && !bank) loadBank().then(setBank, () => setFailed(true));
  }, [o]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return null;
  const hit: Hit = "word" in o ? { words: [o.word] } : bank ? lookup(bank, o.token, o.sentence) : { words: [] };
  const w = hit.words[pick] ?? hit.words[0];
  const s = w && p.words[w.id];
  const close = () => openWord(null);
  return (
    <div className="sheet-backdrop word-sheet-back" onClick={close}>
      <div className="sheet word-sheet" role="dialog" aria-label="Word" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn sheet-x" onClick={close} aria-label="Close"><IconX size={20} /></button>
        {hit.words.length > 1 && (
          <div className="alts">
            {hit.words.map((x, i) => (
              <button key={x.id} className={`alt ${x === w ? "on" : ""}`} onClick={() => setPick(i)}>{label(x)}</button>
            ))}
          </div>
        )}
        {w ? (
          <>
            <WordView w={w} />
            <StatusLine w={w} />
            {canMark(s) && (
              <button className="btn btn-secondary btn-big with-icon" onClick={() => {
                setProgress((q) => memorize(q, w.id));
                toast(`${label(w)}: out of the rounds. One check in 30 days.`);
                close();
              }}><IconCheck size={20} /> I memorized this</button>
            )}
            {s && s[4] > 0 && (
              <button className="btn btn-secondary btn-big" onClick={() => setProgress((q) => forget(q, w.id))}>Practise it again</button>
            )}
          </>
        ) : hit.parts ? (
          <>
            <h3 lang="de">{"token" in o ? o.token.replace(/[^\p{L}-]/gu, "") : ""}</h3>
            <p>A glued word. The last part carries the meaning and the article:</p>
            {hit.parts.map((x) => (
              <button key={x.id} className="part" onClick={() => openWord({ word: x })}>
                <De text={label(x)} /> <span>{x.en}</span>
              </button>
            ))}
          </>
        ) : (
          <>
            <h3 lang="de">{"token" in o ? o.token.replace(/[^\p{L}-]/gu, "") : ""}</h3>
            <p>{failed ? "Couldn't load the word bank. Check your connection and try again." : bank ? "Not in the word bank, probably a name." : "Loading words …"}</p>
          </>
        )}
      </div>
    </div>
  );
}
