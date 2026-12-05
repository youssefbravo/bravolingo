/* Sprechen, Echt and Grammatik tabs. */
import { useState } from "react";
import { lektionen } from "../../content";
import type { Lektion } from "../../content/types";
import { say } from "../../audio/tts";
import { sttAvailable } from "../../audio/stt";
import { Audio, GrammarCardView, LineBadge } from "../common/Bits";
import { IconMic, IconSpeaker } from "../common/Icons";

function LektionPicker({ value, onChange }: { value: Lektion; onChange: (l: Lektion) => void }) {
  return (
    <div className="chips" role="tablist">
      {lektionen.map((l) => (
        <button
          key={l.id} role="tab" aria-selected={l === value}
          className={`chip ${l === value ? "on" : ""}`} style={{ ["--line" as string]: l.color }}
          onClick={() => onChange(l)}
        >
          <LineBadge line={l.line} color={l.color} small /> {l.title}
        </button>
      ))}
    </div>
  );
}

export function SprechenTab({ onDrill }: { onDrill: (l: Lektion) => void }) {
  const [lek, setLek] = useState(lektionen[lektionen.length - 1]);
  return (
    <div className="tab-page">
      <h1>Sprechen</h1>
      <p className="lead">Say every sentence of a Lektion. Each word turns green or red; 75 % of the words passes.</p>
      <LektionPicker value={lek} onChange={setLek} />
      <button className="btn btn-primary btn-big with-icon" onClick={() => onDrill(lek)}>
        <IconMic size={22} /> Start speaking drill · {lek.sentences.length} sentences
      </button>
      <div className="tip">
        <b>How to speak on iPhone</b>
        <p>
          {sttAvailable()
            ? "Tap the big mic button, or use the mic on your keyboard."
            : "Tap the text box, switch to the German keyboard (globe key) and tap its mic to dictate."}
          {" "}Add the German keyboard in Settings → General → Keyboard → Keyboards → Add New Keyboard → Deutsch.
        </p>
      </div>
      <h2 className="section-title">Listen and repeat</h2>
      <ul className="phrase-list">
        {lek.sentences.map((s) => (
          <li key={s.de}>
            <Audio text={s.de} />
            <div>
              <span lang="de">{s.de}</span>
              <small>{s.en}</small>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EchtTab({ onPractice }: { onPractice: () => void }) {
  return (
    <div className="tab-page">
      <h1>Echt Deutsch</h1>
      <p className="lead">The textbook says one thing, people on the street say another.</p>
      <button className="btn btn-primary btn-big" onClick={onPractice}>Practise situations</button>
      {lektionen.map((l) => (
        <section key={l.id}>
          <h2 className="section-title"><LineBadge line={l.line} color={l.color} small /> {l.title}</h2>
          {l.echt.map((c) => (
            <article key={c.book} className="echt-card compact">
              <div className="echt-row book">
                <span className="echt-label">Im Buch</span>
                <span className="echt-phrase" lang="de">{c.book}</span>
                <Audio text={c.book} slow={false} />
              </div>
              <div className="echt-row real">
                <span className="echt-label">Echt</span>
                <div className="echt-list">
                  {c.real.map((r) => (
                    <div key={r} className="echt-item">
                      <span className="echt-phrase" lang="de">{r}</span>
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
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}

export function GrammatikTab() {
  const [open, setOpen] = useState<string | null>(lektionen[lektionen.length - 1].id);
  return (
    <div className="tab-page">
      <h1>Grammatik</h1>
      <p className="lead">Every grammar card, in course order.</p>
      {lektionen.map((l, i) => (
        <section key={l.id} className={`fold ${open === l.id ? "open" : ""}`}>
          <button className="fold-head" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}>
            <LineBadge line={l.line} color={l.color} small />
            <span>Lektion {i + 1} · {l.grammar.title}</span>
            <span className="chev">{open === l.id ? "–" : "+"}</span>
          </button>
          {open === l.id && <GrammarCardView card={l.grammar} color={l.color} />}
        </section>
      ))}
    </div>
  );
}
