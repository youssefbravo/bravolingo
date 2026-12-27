/* Talk: pick a topic and have a conversation. Below, two ways to warm up. */
import { useState } from "react";
import { FREE_TOPICS, type Topic } from "../../ai/coach";
import { useKeys } from "../../ai/keys";
import { lektionen } from "../../content";
import { partnerName, unitName } from "../../content/names";
import type { Lektion } from "../../content/types";
import { currentUnit } from "../../engine/course";
import { useProgress } from "../../state/store";
import { Bear } from "../common/Bits";
import { IconEar, IconMic } from "../common/Icons";
import { EchtCardBox } from "../lesson/Exercises";

export const unitTopic = (l: Lektion): Topic => {
  const n = unitName(l);
  return { id: l.id, pic: n.pic, title: n.en, who: partnerName(l.id, l.roleplay.who), scene: l.roleplay.scene.replace(/\.$/, "").replace(/the learner/g, "you"), goal: l.roleplay.goal };
};

export interface TalkTabProps {
  onTalk: (t: Topic) => void;
  onDrill: (l: Lektion) => void;
  onListen: (l: Lektion) => void;
  onPractice: (l: Lektion) => void;
  onSetup: () => void;
}

export function TalkTab({ onTalk, onDrill, onListen, onPractice, onSetup }: TalkTabProps) {
  const p = useProgress();
  const { claude } = useKeys();
  const unit = currentUnit(p);
  const [all, setAll] = useState(false);
  const [street, setStreet] = useState(false);
  const today = unitTopic(unit);
  const at = lektionen.indexOf(unit);
  const earlier = lektionen.slice(0, at).reverse().map(unitTopic);
  const topics = [...FREE_TOPICS, ...(all ? earlier : earlier.slice(0, 4))];

  return (
    <div className="tab-page">
      <h1>Talk</h1>
      <section className="hero">
        <span className="hero-pic" aria-hidden="true">{today.pic}</span>
        <h2>Today we talk about: {today.title}</h2>
        <p>{today.scene}. You talk to {today.who}.</p>
        <p><b>Your job:</b> {today.goal}.</p>
        {claude
          ? <button className="btn btn-dark btn-big" onClick={() => onTalk(today)}>Start talking</button>
          : <button className="btn btn-dark btn-big" onClick={onSetup}>Set up your talk partner</button>}
      </section>
      {!claude && (
        <section className="setup-note">
          <Bear size={56} />
          <p>Your talk partner is an AI that speaks German with you, corrects you, and tells you at the end if you were okay. It needs your own key once. Until then you can warm up below.</p>
        </section>
      )}

      <h2 className="section-title">Pick another topic</h2>
      <ul className="topics">
        {topics.map((t) => {
          const best = p.talks[t.id];
          return (
            <li key={t.id}>
              <button onClick={() => (claude ? onTalk(t) : onSetup())}>
                <span className="topic-pic" aria-hidden="true">{t.pic}</span>
                <span className="topic-text"><b>{t.title}</b><small>{t.goal}</small></span>
                {best && <span className={`verdict v-${best.verdict}`}>{VERDICT[best.verdict]}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {earlier.length > 4 && !all && <button className="btn btn-secondary" onClick={() => setAll(true)}>Show all {earlier.length} course topics</button>}

      <h2 className="section-title">Warm up first</h2>
      <div className="two">
        <button className="btn btn-secondary with-icon" onClick={() => onDrill(unit)}><IconMic size={20} /> Say sentences</button>
        <button className="btn btn-secondary with-icon" onClick={() => onListen(unit)}><IconEar size={20} /> Repeat after me</button>
      </div>
      <button className="btn btn-secondary" aria-expanded={street} onClick={() => setStreet(!street)}>What Germans really say</button>
      {street && (
        <>
          {unit.echt.map((c) => <EchtCardBox key={c.book} c={c} />)}
          <button className="btn btn-primary btn-big" onClick={() => onPractice(unit)}>Practise these</button>
        </>
      )}
    </div>
  );
}

export const VERDICT = { great: "Great", good: "Good", again: "Try again" } as const;
