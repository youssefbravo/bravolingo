/* Sprechen (with Echt Deutsch) and Grammatik tabs. */
import { useState } from "react";
import { lektionen, LEVELS, unitsOf } from "../../content";
import type { Lektion, Level } from "../../content/types";
import { currentUnit } from "../../engine/course";
import { useProgress } from "../../state/store";
import { sttAvailable } from "../../audio/stt";
import { Audio, GrammarCardView, LineBadge } from "../common/Bits";
import { IconEar, IconMic } from "../common/Icons";
import { Tap } from "../common/Word";
import { EchtCardBox } from "../lesson/Exercises";

function UnitPicker({ value, onChange }: { value: Lektion; onChange: (l: Lektion) => void }) {
  return (
    <label className="unit-pick">
      <LineBadge line={value.line} color={value.color} small />
      <select value={value.id} onChange={(e) => onChange(lektionen.find((l) => l.id === e.target.value)!)} aria-label="Unit">
        {LEVELS.map((lv) => (
          <optgroup key={lv.id} label={lv.id}>
            {unitsOf(lv.id).map((l) => <option key={l.id} value={l.id}>{l.label}: {l.title}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function SprechenTab({ onDrill, onListen, onPractice }: { onDrill: (l: Lektion) => void; onListen: (l: Lektion) => void; onPractice: (l: Lektion) => void }) {
  const p = useProgress();
  const [lek, setLek] = useState(() => currentUnit(p));
  const [part, setPart] = useState<"say" | "echt">("say");
  return (
    <div className="tab-page">
      <h1>Sprechen</h1>
      <UnitPicker value={lek} onChange={setLek} />
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={part === "say"} className={part === "say" ? "on" : ""} onClick={() => setPart("say")}>Sentences</button>
        <button role="tab" aria-selected={part === "echt"} className={part === "echt" ? "on" : ""} onClick={() => setPart("echt")}>Echt Deutsch</button>
      </div>
      {part === "say" ? <Say lek={lek} onDrill={onDrill} onListen={onListen} /> : <EchtList lek={lek} onPractice={onPractice} />}
    </div>
  );
}

function Say({ lek, onDrill, onListen }: { lek: Lektion; onDrill: (l: Lektion) => void; onListen: (l: Lektion) => void }) {
  return (
    <>
      <button className="btn btn-primary btn-big with-icon" onClick={() => onDrill(lek)}><IconMic size={22} /> Say all {lek.sentences.length} sentences</button>
      <button className="btn btn-secondary btn-big with-icon" onClick={() => onListen(lek)}><IconEar size={22} /> Echo mode, hands-free</button>
      <section className="tip">
        <b>Speak it freely</b>
        <p>{lek.roleplay.scene}. {lek.roleplay.goal}. Talk for one minute out loud, to “{lek.roleplay.who}”, using the sentences below.</p>
      </section>
      <h2 className="section-title">Listen and repeat</h2>
      <p className="small muted">Tap any word to see what it means.</p>
      <ul className="phrase-list">
        {lek.sentences.map((s) => (
          <li key={s.de}>
            <Audio text={s.de} />
            <div><Tap text={s.de} /><small>{s.en}</small></div>
          </li>
        ))}
      </ul>
      <div className="tip">
        <b>How to speak on iPhone</b>
        <p>
          {sttAvailable()
            ? "Tap the big mic button, or use the mic on your keyboard."
            : "Tap the text box, switch to the German keyboard (globe key) and tap its mic to dictate."}
          {" "}Add the German keyboard in Settings → General → Keyboard → Keyboards → Add New Keyboard → Deutsch.
        </p>
      </div>
    </>
  );
}

function EchtList({ lek, onPractice }: { lek: Lektion; onPractice: (l: Lektion) => void }) {
  return (
    <>
      <p className="lead">The textbook says one thing, people on the street say another.</p>
      <button className="btn btn-primary btn-big" onClick={() => onPractice(lek)}>Practise situations</button>
      {lek.echt.map((c) => <EchtCardBox key={c.book} c={c} />)}
    </>
  );
}

export function GrammatikTab() {
  const p = useProgress();
  const unit = currentUnit(p);
  const [level, setLevel] = useState<Level>(unit.level);
  const [open, setOpen] = useState<string | null>(unit.id);
  return (
    <div className="tab-page">
      <h1>Grammatik</h1>
      <p className="lead">Every rule from A1 to B2, in course order.</p>
      <div className="seg" role="tablist" aria-label="Level">
        {LEVELS.map((l) => <button key={l.id} role="tab" aria-selected={l.id === level} className={l.id === level ? "on" : ""} onClick={() => setLevel(l.id)}>{l.id}</button>)}
      </div>
      {unitsOf(level).map((l) => (
        <section key={l.id} className={`fold ${open === l.id ? "open" : ""}`}>
          <button className="fold-head" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}>
            <LineBadge line={l.line} color={l.color} small />
            <span>{l.grammar.title}</span>
            <span className="chev">{open === l.id ? "–" : "+"}</span>
          </button>
          {open === l.id && (
            <>
              <GrammarCardView card={l.grammar} color={l.color} />
              <ul className="phrase-list examples">
                {l.gaps.map((g) => {
                  const full = g.text.replace("___", g.options[0]);
                  return (
                    <li key={g.text}>
                      <Audio text={full} slow={false} />
                      <div><Tap text={full} /><small>{g.en}</small><small className="why">{g.why}</small></div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
