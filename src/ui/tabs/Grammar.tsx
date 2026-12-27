/* Grammar: each topic is a guided lesson. Here you start it, look up its
   rules, or open the full table. */
import { useState } from "react";
import { LEVELS, unitsOf } from "../../content";
import { guides, spoken } from "../../content/lessons";
import { unitName } from "../../content/names";
import type { Lektion, Level } from "../../content/types";
import { currentUnit } from "../../engine/course";
import { stationId } from "../../engine/session";
import { useProgress } from "../../state/store";
import { Audio, GrammarCardView } from "../common/Bits";
import { IconCheck } from "../common/Icons";
import { Tap } from "../common/Word";
import { Focus } from "../lesson/Mixed";
import { AskButton } from "../talk/Ask";

export function Grammar({ onLearn }: { onLearn: (l: Lektion) => void }) {
  const p = useProgress();
  const unit = currentUnit(p);
  const [level, setLevel] = useState<Level>(unit.level);
  const [open, setOpen] = useState<string | null>(unit.id);
  return (
    <div className="tab-page">
      <h1>Grammar</h1>
      <p className="lead">Bravo explains each rule in plain English, one small step at a time.</p>
      <div className="seg" role="tablist" aria-label="Level">
        {LEVELS.map((l) => <button key={l.id} role="tab" aria-selected={l.id === level} className={l.id === level ? "on" : ""} onClick={() => setLevel(l.id)}>{l.id}</button>)}
      </div>
      <ul className="gtopics">
        {unitsOf(level).map((l) => {
          const g = guides[l.id];
          const isOpen = open === l.id;
          const done = !!p.done[stationId(l.id, "grammar")];
          return (
            <li key={l.id} className={isOpen ? "open" : ""}>
              <button className="gtopic-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)}>
                <span className="topic-pic" aria-hidden="true">{unitName(l).pic}</span>
                <span className="topic-text"><b>{g.title}</b><small>{g.steps.map((s) => s.h).join(" · ")}</small></span>
                {done && <span className="known"><IconCheck size={18} /></span>}
              </button>
              {isOpen && (
                <div className="gtopic-body">
                  <button className="btn btn-primary btn-big" onClick={() => onLearn(l)}>{done ? "Explain it again" : "Explain it to me"}</button>
                  <h3>Rules to memorize</h3>
                  <ol className="rule-list">{g.rules.map((r) => <li key={r}><Focus text={r} /></li>)}</ol>
                  <p className="hook"><span aria-hidden="true">💡</span><span>{g.trick}</span></p>
                  <ul className="phrase-list">
                    {g.steps.map((s) => s.ex[0]).filter(Boolean).map(([de, en]) => (
                      <li key={de}><Audio text={spoken(de)} slow={false} /><div><b lang="de"><Focus text={de} /></b><small>{en}</small></div></li>
                    ))}
                  </ul>
                  <AskButton label="Ask Bravo about this" about={`Grammar topic "${g.title}". Rules: ${g.rules.join("; ").replace(/\*/g, "")}`} />
                  <details>
                    <summary>Full table and more examples</summary>
                    <GrammarCardView card={l.grammar} />
                    <ul className="phrase-list">
                      {l.gaps.map((x) => {
                        const full = x.text.replace("___", x.options[0]);
                        return <li key={x.text}><Audio text={full} slow={false} /><div><Tap text={full} /><small>{x.en}</small><small className="why">{x.why}</small></div></li>;
                      })}
                    </ul>
                  </details>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
