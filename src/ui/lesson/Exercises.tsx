/* One component per exercise kind. Each gets the current answer `value`,
   reports changes with setValue, and is read-only once `result` is set. */
import { useEffect, useMemo, useRef, useState } from "react";
import { talkLines } from "../../engine/text";
import { say, sayAsync, stopSpeech } from "../../audio/tts";
import { listen, sttAvailable } from "../../audio/stt";
import type { EchtCard } from "../../content/types";
import type { Result } from "../../engine/check";
import type {
  ArticleEx, ChoiceEx, ClozeEx, DictationEx, EchtCardEx, EchtPickEx, Exercise, GapEx, ListenNumberEx, ListenPickEx,
  AnswerEx, MatchEx, OrderEx, QuestionEx, SpeakEx, StoryEx, TalkEx, TilesEx, TypeEx, WordCardEx
} from "../../engine/exercises";
import { getBank } from "../../content/bank";
import { label } from "../../engine/gender";
import { rng, shuffle } from "../../engine/text";
import { Audio, De } from "../common/Bits";
import { IconMic, IconSpeaker } from "../common/Icons";
import { Tap, WordView } from "../common/Word";

export interface ExProps<E extends Exercise> {
  ex: E;
  value: string;
  setValue: (v: string) => void;
  result: Result | null;
  /** for self-finishing exercises (match) */
  onAuto: (value: string) => void;
  /** match: a wrong tap */
  onWrongTap: () => void;
}

export const TITLES: Record<Exercise["kind"], string> = {
  match: "Tap the pairs",
  choice: "Choose the meaning",
  listenPick: "What do you hear?",
  listenNumber: "Type the number you hear",
  tiles: "Build the sentence",
  type: "Write this in German",
  gap: "Fill the gap",
  order: "Put the words in order",
  speak: "Say this sentence",
  echtCard: "What Germans really say",
  echtPick: "Which fits best?",
  wordCard: "New word",
  story: "Listen first",
  question: "Did you get it?",
  answer: "Answer about yourself",
  talk: "Now everything together",
  article: "der, die or das?",
  dictation: "Write what you hear",
  cloze: "Finish the word"
};

export function titleFor(ex: Exercise): string {
  if (ex.kind === "tiles") return ex.listen ? "Build what you hear" : ex.to === "de" ? "Translate into German" : "Translate into English";
  if (ex.kind === "story" && !ex.listen) return "Read this";
  if (ex.kind === "choice" && ex.dir === "en-de") return "Choose the German word";
  return TITLES[ex.kind];
}

export function ExerciseView(props: ExProps<Exercise>) {
  const { ex } = props;
  switch (ex.kind) {
    case "match": return <Match {...(props as ExProps<MatchEx>)} />;
    case "choice": return <Choice {...(props as ExProps<ChoiceEx>)} />;
    case "listenPick": return <ListenPick {...(props as ExProps<ListenPickEx>)} />;
    case "listenNumber": return <ListenNumber {...(props as ExProps<ListenNumberEx>)} />;
    case "tiles": return <Tiles {...(props as ExProps<TilesEx>)} />;
    case "type": return <TypeDe {...(props as ExProps<TypeEx>)} />;
    case "gap": return <Gap {...(props as ExProps<GapEx>)} />;
    case "order": return <Order {...(props as ExProps<OrderEx>)} />;
    case "speak": return <Speak {...(props as ExProps<SpeakEx>)} />;
    case "echtCard": return <EchtCardView {...(props as ExProps<EchtCardEx>)} />;
    case "story": return <StoryView {...(props as ExProps<StoryEx>)} />;
    case "question": return <Question {...(props as ExProps<QuestionEx>)} />;
    case "answer": return <Answer {...(props as ExProps<AnswerEx>)} />;
    case "talk": return <TalkCard {...(props as ExProps<TalkEx>)} />;
    case "wordCard": return <WordCard {...(props as ExProps<WordCardEx>)} />;
    case "article": return <ArticlePick {...(props as ExProps<ArticleEx>)} />;
    case "dictation": return <Dictation {...(props as ExProps<DictationEx>)} />;
    case "cloze": return <Cloze {...(props as ExProps<ClozeEx>)} />;
    case "echtPick": return <EchtPick {...(props as ExProps<EchtPickEx>)} />;
  }
}

/* ---------- options (shared by choice, listen, gap, echt pick) ---------- */

function Options({
  options, value, setValue, result, answer, german, speakOnTap = false, cols = 1
}: {
  options: string[]; value: string; setValue: (v: string) => void; result: Result | null;
  answer: string; german: boolean; speakOnTap?: boolean; cols?: 1 | 2;
}) {
  return (
    <div className={`options cols-${cols}`} role="radiogroup">
      {options.map((o, i) => {
        let cls = "option";
        if (value === o) cls += " selected";
        if (result) {
          if (o === answer) cls += " is-right";
          else if (value === o) cls += " is-wrong";
        }
        return (
          <button
            key={o} type="button" className={cls} role="radio" aria-checked={value === o}
            disabled={!!result}
            onClick={() => {
              setValue(o);
              if (speakOnTap && german) say(o);
            }}
          >
            <span className="option-num">{i + 1}</span>
            {german ? <De text={o} /> : <span>{o}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- match ---------- */

function Match({ ex, onAuto, onWrongTap }: ExProps<MatchEx>) {
  const seed = useMemo(() => hash(ex.key), [ex.key]);
  const left = useMemo(() => shuffle(ex.pairs.map((p) => p[0]), rng(seed)), [ex, seed]);
  const right = useMemo(() => shuffle(ex.pairs.map((p) => p[1]), rng(seed + 1)), [ex, seed]);
  const [sel, setSel] = useState<{ de?: string; en?: string }>({});
  const [done, setDone] = useState<string[]>([]);
  const [bad, setBad] = useState<string[]>([]);

  function tap(side: "de" | "en", v: string) {
    if (done.includes(v)) return;
    if (side === "de") say(v);
    const next = { ...sel, [side]: v };
    if (next.de && next.en) {
      const ok = ex.pairs.some(([d, e]) => d === next.de && e === next.en);
      if (ok) {
        const nd = [...done, next.de, next.en];
        setDone(nd);
        // Wrong taps already cost a heart each; a finished board is never repeated.
        if (nd.length === ex.pairs.length * 2) setTimeout(() => onAuto("ok"), 250);
      } else {
        onWrongTap();
        setBad([next.de, next.en]);
        setTimeout(() => setBad([]), 500);
      }
      setSel({});
    } else setSel(next);
  }

  const btn = (side: "de" | "en", v: string) => (
    <button
      key={v} type="button" disabled={done.includes(v)}
      className={`option match-item ${sel[side] === v ? "selected" : ""} ${done.includes(v) ? "matched" : ""} ${bad.includes(v) ? "is-wrong shake" : ""}`}
      onClick={() => tap(side, v)}
    >
      {side === "de" ? <De text={v} en={ex.pairs.find((p) => p[0] === v)?.[1]} /> : v}
    </button>
  );

  return (
    <div className="match">
      <div className="match-col">{left.map((v) => btn("de", v))}</div>
      <div className="match-col">{right.map((v) => btn("en", v))}</div>
    </div>
  );
}

/* ---------- choice ---------- */

function Choice({ ex, value, setValue, result }: ExProps<ChoiceEx>) {
  const de = ex.dir === "de-en";
  useEffect(() => {
    if (de) say(ex.prompt);
  }, [ex, de]);
  return (
    <>
      <div className="prompt">
        {de ? (
          <>
            <Audio text={ex.prompt} slow={false} />
            <De className="prompt-word" text={ex.prompt} en={ex.answer} />
          </>
        ) : (
          <span className="prompt-word">{ex.prompt}</span>
        )}
      </div>
      <Options options={ex.options} value={value} setValue={setValue} result={result} answer={ex.answer} german={!de} speakOnTap />
    </>
  );
}

/* ---------- listen → pick ---------- */

function ListenPick({ ex, value, setValue, result }: ExProps<ListenPickEx>) {
  useEffect(() => { say(ex.audio); }, [ex]);
  return (
    <>
      <div className="prompt center"><Audio text={ex.audio} big /></div>
      <Options options={ex.options} value={value} setValue={setValue} result={result} answer={ex.answer} german cols={2} />
    </>
  );
}

/* ---------- listen → number ---------- */

function ListenNumber({ ex, value, setValue, result }: ExProps<ListenNumberEx>) {
  useEffect(() => { say(String(ex.n)); }, [ex]);
  return (
    <>
      <div className="prompt center"><Audio text={String(ex.n)} big /></div>
      <input
        className={`text-input number-input ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}
        inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="0–20"
        aria-label="Number" value={value} disabled={!!result}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 3))}
      />
    </>
  );
}

/* ---------- tiles (shared by tiles + order) ---------- */

function TileBoard({ tiles, value, setValue, locked, german }: { tiles: string[]; value: string; setValue: (v: string) => void; locked: boolean; german: boolean }) {
  // picked = indexes into tiles, in order
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => {
    if (!value) setPicked([]);
  }, [value]);
  const update = (p: number[]) => {
    setPicked(p);
    setValue(p.map((i) => tiles[i]).join(" "));
  };
  return (
    <div className="tileboard">
      <div className="tile-answer" aria-label="Your answer">
        {picked.map((i) => (
          <button key={i} type="button" className="tile" disabled={locked} onClick={() => update(picked.filter((x) => x !== i))} lang={german ? "de" : "en"}>
            {tiles[i]}
          </button>
        ))}
      </div>
      <div className="tile-bank">
        {tiles.map((t, i) => (
          <button
            key={i} type="button" className={`tile ${picked.includes(i) ? "used" : ""}`}
            disabled={locked || picked.includes(i)}
            onClick={() => {
              if (german) say(t);
              update([...picked, i]);
            }}
            lang={german ? "de" : "en"}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function Tiles({ ex, value, setValue, result }: ExProps<TilesEx>) {
  useEffect(() => {
    if (ex.audio && (ex.listen || ex.to === "en")) say(ex.audio);
  }, [ex]);
  return (
    <>
      <div className="prompt">
        {ex.listen ? (
          <div className="center wide"><Audio text={ex.audio!} big /></div>
        ) : (
          <>
            {ex.audio && <Audio text={ex.audio} slow={false} />}
            {ex.to === "en" ? <Tap className="prompt-sentence" text={ex.prompt} /> : <span className="prompt-sentence">{ex.prompt}</span>}
          </>
        )}
      </div>
      <TileBoard tiles={ex.tiles} value={value} setValue={setValue} locked={!!result} german={ex.to === "de"} />
    </>
  );
}

function Order({ ex, value, setValue, result }: ExProps<OrderEx>) {
  return (
    <>
      <div className="prompt column">
        <span className="prompt-sentence">{ex.en}</span>
        <span className="hint">Tip: {ex.hint}</span>
      </div>
      <TileBoard tiles={ex.tiles} value={value} setValue={setValue} locked={!!result} german />
    </>
  );
}

/* ---------- type German ---------- */

export function UmlautKeys({ onKey, disabled }: { onKey: (k: string) => void; disabled?: boolean }) {
  return (
    <div className="umlauts">
      {["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"].map((k) => (
        <button key={k} type="button" className="umlaut" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => onKey(k)}>
          {k}
        </button>
      ))}
    </div>
  );
}

function GermanInput({ value, setValue, result, placeholder }: { value: string; setValue: (v: string) => void; result: Result | null; placeholder: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const insert = (k: string) => {
    const el = ref.current;
    if (!el) return setValue(value + k);
    const s = el.selectionStart ?? value.length;
    const e = el.selectionEnd ?? value.length;
    const next = value.slice(0, s) + k + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + k.length, s + k.length);
    });
  };
  return (
    <>
      <textarea
        ref={ref} rows={2} lang="de"
        className={`text-input ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}
        autoCapitalize="sentences" autoCorrect="off" autoComplete="off" spellCheck={false}
        placeholder={placeholder} aria-label="Your answer in German" value={value} disabled={!!result}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
      <UmlautKeys onKey={insert} disabled={!!result} />
    </>
  );
}

function TypeDe({ ex, value, setValue, result }: ExProps<TypeEx>) {
  return (
    <>
      <div className="prompt column"><span className="prompt-sentence">{ex.prompt}</span>{ex.hint && <span className="hint">{ex.hint}</span>}</div>
      <GermanInput value={value} setValue={setValue} result={result} placeholder="Write it in German" />
    </>
  );
}

/* ---------- gap ---------- */

function Gap({ ex, value, setValue, result }: ExProps<GapEx>) {
  const [a, b] = ex.text.split("___");
  return (
    <>
      <div className="prompt column">
        <p className="gap-sentence" lang="de">
          {a}
          <span className={`gap-slot ${value ? "filled" : ""} ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>{value || "     "}</span>
          {b}
        </p>
        <span className="hint">{ex.en}</span>
      </div>
      <Options options={ex.options} value={value} setValue={setValue} result={result} answer={ex.answer} german cols={1} />
    </>
  );
}

/* ---------- speak ---------- */

/** Microphone, with a box to type or dictate into. */
function SpeakInput({ value, setValue, off }: { value: string; setValue: (v: string) => void; off: boolean }) {
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState("");
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  function mic() {
    if (listening) return stop.current();
    setErr("");
    setListening(true);
    stop.current = listen({
      onText: (t) => setValue(t),
      onEnd: () => setListening(false),
      onError: (m) => setErr(m)
    });
  }

  return (
    <>
      {sttAvailable() && (
        <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={mic} disabled={off} aria-label={listening ? "Stop" : "Speak"}>
          <IconMic size={32} />
          <span>{listening ? "Listening … tap to stop" : "Tap and speak"}</span>
        </button>
      )}
      {err && <p className="hint err">{err}</p>}
      <textarea
        className="text-input" rows={2} lang="de" autoCorrect="off" spellCheck={false}
        placeholder="…or type / dictate here" aria-label="What you said" value={value} disabled={off}
        onChange={(e) => setValue(e.target.value)}
      />
    </>
  );
}

function Speak({ ex, value, setValue, result }: ExProps<SpeakEx>) {
  return (
    <>
      <div className="prompt column">
        <div className="speak-target">
          <Audio text={ex.de} />
          <span className="prompt-sentence" lang="de">
            {result?.marks
              ? result.marks.map((m, i) => (
                  <span key={i} className={m.ok ? "word-ok" : "word-bad"}>{m.word} </span>
                ))
              : <Tap text={ex.de} />}
          </span>
        </div>
        <span className="hint">{ex.en}</span>
      </div>
      <SpeakInput value={value} setValue={setValue} off={!!result} />
      <p className="hint">Tap the mic on your iPhone keyboard (German keyboard) and speak.</p>
    </>
  );
}

/* ---------- conversations and texts ---------- */

/** Reads line after line and says which one is on. */
function usePlayAll(lines: string[]) {
  const [at, setAt] = useState(-1);
  const run = useRef(0);
  useEffect(() => () => { run.current = -1; stopSpeech(); }, []);

  async function from(first: number, last: number) {
    const me = ++run.current;
    for (let i = first; i <= last; i++) {
      setAt(i);
      await sayAsync(lines[i]);
      if (run.current !== me) return;
      if (i < last) await new Promise((r) => setTimeout(r, 350));
      if (run.current !== me) return;
    }
    setAt(-1);
  }
  const play = () => {
    if (at < 0) return void from(0, lines.length - 1);
    run.current++;
    stopSpeech();
    setAt(-1);
  };
  return { at, play, one: (i: number) => void from(i, i) };
}

/** A conversation is heard before it is seen; a text is read. */
function StoryView({ ex }: ExProps<StoryEx>) {
  const [show, setShow] = useState(!ex.listen);
  const [en, setEn] = useState(false);
  const { at, play, one } = usePlayAll(ex.story.lines.map((l) => l.de));
  const who = [...new Set(ex.story.lines.map((l) => l.who))];

  return (
    <div className="story">
      <h3 lang="de">{ex.story.title}</h3>
      <p className="lead">{ex.story.intro}</p>
      <div className="story-tools">
        <button type="button" className="btn btn-primary" onClick={play}><IconSpeaker size={20} /> {at >= 0 ? "Stop" : "Play all"}</button>
        {show && <button type="button" className="btn btn-ghost" aria-pressed={en} onClick={() => setEn(!en)}>{en ? "Hide English" : "Show English"}</button>}
      </div>
      {show ? (
        <ol className={ex.listen ? "story-lines talk" : "story-lines"}>
          {ex.story.lines.map((l, i) => (
            <li key={i} className={`${i === at ? "on" : ""} ${who.indexOf(l.who) % 2 ? "b" : "a"}`}>
              {l.who && <b>{l.who}</b>}
              <span lang="de"><Tap text={l.de} /></span>
              {en && <small>{l.en}</small>}
              <button type="button" className="audio-inline" aria-label={`Play: ${l.de}`} onClick={() => one(i)}>▶</button>
            </li>
          ))}
        </ol>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={() => setShow(true)}>Listen twice, then show the text</button>
      )}
    </div>
  );
}

function Question({ ex, value, setValue, result }: ExProps<QuestionEx>) {
  return (
    <>
      <div className="prompt column"><span className="prompt-sentence">{ex.q}</span></div>
      <Options options={ex.options} value={value} setValue={setValue} result={result} answer={ex.answer} german={false} />
    </>
  );
}

/* ---------- your own words ---------- */

/** The question is heard, not shown: like in a real conversation. */
function Answer({ ex, value, setValue, result }: ExProps<AnswerEx>) {
  const [show, setShow] = useState(false);
  useEffect(() => { void sayAsync(ex.q); }, [ex]);
  return (
    <>
      <div className="prompt column center">
        <Audio text={ex.q} big />
        {show || result ? (
          <><span className="prompt-sentence" lang="de"><Tap text={ex.q} /></span><span className="hint">{ex.en}</span></>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setShow(true)}>Show the question</button>
        )}
      </div>
      <SpeakInput value={value} setValue={setValue} off={!!result} />
    </>
  );
}

function TalkCard({ ex }: ExProps<TalkEx>) {
  const [ticked, setTicked] = useState<number[]>([]);
  const [show, setShow] = useState(false);
  const lines = talkLines(ex.model);
  const { at, play } = usePlayAll(lines);
  return (
    <div className="story">
      <p className="lead">{ex.task}</p>
      <p className="hint">Speak out loud, without reading. Tick what you have said.</p>
      <ul className="talk-points">
        {ex.points.map((x, i) => (
          <li key={i}><label><input type="checkbox" checked={ticked.includes(i)} onChange={() => setTicked((o) => o.includes(i) ? o.filter((j) => j !== i) : [...o, i])} /> {x}</label></li>
        ))}
      </ul>
      {show ? (
        <div className="talk-model">
          <button type="button" className="btn btn-ghost" onClick={play}><IconSpeaker size={20} /> {at >= 0 ? "Stop" : "Listen"}</button>
          <p lang="de">{lines.map((x, i) => <span key={i} className={i === at ? "on" : ""}><Tap text={x} /> </span>)}</p>
          <small>{ex.modelEn}</small>
        </div>
      ) : <button type="button" className="btn btn-ghost" onClick={() => setShow(true)}>Show how Bravo would say it</button>}
    </div>
  );
}

/* ---------- word bank ---------- */

function WordCard({ ex }: ExProps<WordCardEx>) {
  const w = getBank()?.byId.get(ex.word);
  useEffect(() => {
    if (w) say(label(w));
  }, [w]);
  return w ? <WordView w={w} big /> : <button type="button" className="hint">Word not found</button>;
}

const ARTICLES = ["der", "die", "das"] as const;

function ArticlePick({ ex, value, result, onAuto, setValue }: ExProps<ArticleEx>) {
  return (
    <>
      <div className="prompt column center article-prompt">
        <span className={`prompt-word ${result ? `art art-${ex.answer}` : ""}`} lang="de">
          {result ? <b>{ex.answer}</b> : <span className="art-blank">?</span>} {ex.noun}
        </span>
        <span className="hint">{ex.en}</span>
      </div>
      <div className="article-row" role="radiogroup">
        {ARTICLES.map((a) => (
          <button
            key={a} type="button" role="radio" aria-checked={value === a} disabled={!!result}
            className={`article-btn a-${a} ${result ? (a === ex.answer ? "is-right" : value === a ? "is-wrong" : "off") : ""}`}
            onClick={() => {
              setValue(a);
              say(`${ex.answer} ${ex.noun}`);
              onAuto(a);
            }}
          >
            {a}
          </button>
        ))}
      </div>
    </>
  );
}

function Dictation({ ex, value, setValue, result }: ExProps<DictationEx>) {
  useEffect(() => { say(ex.answer); }, [ex]);
  return (
    <>
      <div className="prompt center"><Audio text={ex.answer} big /></div>
      <GermanInput value={value} setValue={setValue} result={result} placeholder="What do you hear?" />
    </>
  );
}

function Cloze({ ex, value, setValue, result }: ExProps<ClozeEx>) {
  const [a, b] = ex.text.split("___");
  const shown = value ? (value.toLowerCase().startsWith(ex.first.toLowerCase()) ? value : ex.first + value) : ex.first + "…";
  return (
    <>
      <div className="prompt column">
        <p className="gap-sentence" lang="de">
          {a}<span className={`gap-slot ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>{result && !result.ok ? ex.answer : shown}</span>{b}
        </p>
        <span className="hint">{ex.en}</span>
      </div>
      <GermanInput value={value} setValue={setValue} result={result} placeholder={`${ex.first}…`} />
    </>
  );
}

/* ---------- echt ---------- */

function EchtCardView({ ex }: ExProps<EchtCardEx>) {
  return <EchtCardBox c={ex.card} />;
}

export function EchtCardBox({ c }: { c: EchtCard }) {
  return (
    <div className="echt-card">
      <div className="echt-row book">
        <span className="echt-label">In class</span>
        <Tap className="echt-phrase" text={c.book} />
        <Audio text={c.book} slow={false} />
      </div>
      <div className="echt-row real">
        <span className="echt-label">For real</span>
        <div className="echt-list">
          {c.real.map((r) => (
            <div key={r} className="echt-item">
              <Tap className="echt-phrase" text={r} />
              <Audio text={r} slow={false} />
            </div>
          ))}
        </div>
      </div>
      <p className="echt-note">{c.note}</p>
      {c.regions && (
        <div className="echt-regions">
          {c.regions.map(([region, phrase]) => (
            <div key={region} className="echt-region">
              <span className="region-name">{region}</span>
              <span lang="de">{phrase}</span>
              <button type="button" className="audio-btn" aria-label="Play" onClick={() => say(phrase.replace(/\(.*?\)/g, ""))}>
                <IconSpeaker size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EchtPick({ ex, value, setValue, result }: ExProps<EchtPickEx>) {
  return (
    <>
      <div className="prompt column"><p className="situation">{ex.situation}</p></div>
      <Options options={ex.options} value={value} setValue={setValue} result={result} answer={ex.answer} german />
    </>
  );
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
