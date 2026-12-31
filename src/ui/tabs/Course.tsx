/* The course: every unit has a picture, a plain title and what you will be
   able to do. The unit you are in is open, with its steps. */
import { useEffect, useRef, useState } from "react";
import { LEVELS, lektionen, unitsOf } from "../../content";
import { unitName } from "../../content/names";
import type { Level } from "../../content/types";
import { currentRef, currentUnit, isOpen, unitDone, unitRounds, type StationRef } from "../../engine/course";
import { stationsOf, stationId } from "../../engine/session";
import { useProgress } from "../../state/store";
import { IconCheck, IconLock } from "../common/Icons";

/** Three pips: how many times something was done. */
export function Pips({ n, label }: { n: number; label: string }) {
  return <span className="pips" aria-label={`${label}: ${n} of 3 rounds`}>{[1, 2, 3].map((i) => <i key={i} className={i <= n ? "on" : ""} />)}</span>;
}

/** The unit a step was last started from: closing the step comes back to it. */
let cameFrom: string | null = null;

export function Course({ onStart }: { onStart: (s: StationRef) => void }) {
  const p = useProgress();
  const cur = currentRef(p)?.id ?? null;
  const unit = currentUnit(p);
  const [first] = useState(() => lektionen.find((l) => l.id === cameFrom) ?? unit);
  const [level, setLevel] = useState<Level>(first.level);
  const [openId, setOpenId] = useState<string | null>(first.id);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cameFrom = null;
    if (unitsOf(first.level)[0].id !== first.id) root.current?.querySelector<HTMLElement>(`[data-unit="${first.id}"]`)?.scrollIntoView?.({ block: "start" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lv = LEVELS.find((l) => l.id === level)!;
  const units = unitsOf(level);
  return (
    <div className="course" ref={root}>
      <div className="level-bar" role="tablist" aria-label="Level">
        {LEVELS.map((l) => (
          <button key={l.id} role="tab" aria-selected={l.id === level} className={l.id === level ? "on" : ""} onClick={() => setLevel(l.id)}>{l.id}</button>
        ))}
      </div>
      <header className="course-head">
        <h1>{lv.name}</h1>
        <p className="lead">{units.length} topics. Do each one three times and it stays.</p>
      </header>
      <ul className="units">
        {units.map((l) => {
          const n = unitName(l);
          const isUnitOpen = openId === l.id;
          const done = unitDone(p, l);
          const rounds = unitRounds(p, l);
          return (
            <li key={l.id} data-unit={l.id} className={`unit ${isUnitOpen ? "open" : ""} ${l.id === unit.id ? "now" : ""}`} style={{ ["--line" as string]: l.color }}>
              <button className="unit-head" aria-expanded={isUnitOpen} onClick={() => setOpenId(isUnitOpen ? null : l.id)}>
                <span className="unit-pic" aria-hidden="true">{n.pic}</span>
                <span className="unit-text">
                  {l.id === unit.id && <span className="here">You are here</span>}
                  <b>{n.en}</b>
                  <small>You can {n.can}</small>
                </span>
                {rounds > 0 ? <Pips n={rounds} label={n.en} /> : done > 0 && <span className="unit-n">{done}/{stationsOf(l).length}</span>}
              </button>
              {isUnitOpen && (
                <>
                  <p className="unit-de"><span lang="de">{l.title}</span> · {l.label.replace("Lektion", "Lesson")}</p>
                  <ol className="steps">
                    {stationsOf(l).map((s, i) => {
                      const id = stationId(l.id, s.kind);
                      const d = p.done[id];
                      const open = isOpen(p, id);
                      return (
                        <li key={id} className={`${d ? "done" : ""} ${id === cur ? "cur" : ""}`}>
                          <button disabled={!open} onClick={() => { cameFrom = l.id; onStart({ lektion: l, kind: s.kind, id }); }} aria-label={`${s.name}${d ? ", done" : open ? "" : ", locked"}`}>
                            <span className="step-n">{d ? <IconCheck size={18} /> : open ? i + 1 : <IconLock size={15} />}</span>
                            <span className="step-text"><b>{s.name}</b><small>{s.desc}</small></span>
                            {id === cur ? <span className="step-go">Start</span> : d && <small className="step-best">{Math.round(d.best * 100)}%</small>}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
