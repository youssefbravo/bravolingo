/* The course: one level at a time, each unit is a U-Bahn line with six
   stations. The unit you are in is open, and the train waits there. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LEVELS, unitsOf } from "../../content";
import type { Level } from "../../content/types";
import { currentRef, currentUnit, isOpen, unitDone, unitRounds, type StationRef } from "../../engine/course";
import { STATIONS, stationId } from "../../engine/session";
import { setProgress, useProgress } from "../../state/store";
import { LineBadge } from "../common/Bits";
import { IconCheck, IconLock } from "../common/Icons";

function Train() {
  return (
    <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">
      <rect x="1" y="1" width="32" height="16" rx="5" fill="#f7d117" stroke="#1a1a1a" strokeWidth="2" />
      <rect x="5" y="4.5" width="7" height="6" rx="1.5" fill="#1a1a1a" />
      <rect x="14" y="4.5" width="7" height="6" rx="1.5" fill="#1a1a1a" />
      <rect x="23" y="4.5" width="6" height="6" rx="1.5" fill="#1a1a1a" />
      <circle cx="9" cy="19" r="2.5" fill="#1a1a1a" />
      <circle cx="25" cy="19" r="2.5" fill="#1a1a1a" />
    </svg>
  );
}

/** Three pips: how many times the whole unit was done. */
export function Pips({ n, label }: { n: number; label: string }) {
  return <span className="pips" aria-label={`${label}: ${n} of 3 rounds`}>{[1, 2, 3].map((i) => <i key={i} className={i <= n ? "on" : ""} />)}</span>;
}

export function Kurs({ onStart }: { onStart: (s: StationRef) => void }) {
  const p = useProgress();
  const cur = currentRef(p)?.id ?? null;
  const unit = currentUnit(p);
  const [level, setLevel] = useState<Level>(unit.level);
  const [openId, setOpenId] = useState<string | null>(unit.id);
  const mapRef = useRef<HTMLDivElement>(null);
  const [trainY, setTrainY] = useState<number | null>(null);
  const [sheet, setSheet] = useState<StationRef | null>(null);

  const yOf = (id: string | null) => {
    if (!id || !mapRef.current) return null;
    const el = mapRef.current.querySelector<HTMLElement>(`[data-station="${id}"]`);
    return el ? el.offsetTop + el.offsetHeight / 2 : null;
  };

  // Draw the train where it was last time, then roll it to the current station.
  useLayoutEffect(() => setTrainY(yOf(p.train) ?? yOf(cur)), [level, openId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => {
      setTrainY(yOf(cur));
      if (p.train !== cur) setProgress((q) => ({ ...q, train: cur }));
    }, 350);
    return () => clearTimeout(t);
  }, [cur, level, openId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    mapRef.current?.querySelector<HTMLElement>(`[data-unit="${unit.id}"]`)?.scrollIntoView?.({ block: "start" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const units = unitsOf(level);
  return (
    <>
      <div className="level-bar" role="tablist" aria-label="Level">
        {LEVELS.map((l) => (
          <button key={l.id} role="tab" aria-selected={l.id === level} className={l.id === level ? "on" : ""} onClick={() => setLevel(l.id)}>{l.id}</button>
        ))}
      </div>
      <div className="map" ref={mapRef}>
        {units.map((l) => {
          const isUnitOpen = openId === l.id;
          return (
            <section key={l.id} data-unit={l.id} className={`line ${isUnitOpen ? "open" : ""}`} style={{ ["--line" as string]: l.color }}>
              <button className="line-head" aria-expanded={isUnitOpen} onClick={() => setOpenId(isUnitOpen ? null : l.id)}>
                <LineBadge line={l.line} color={l.color} />
                <span className="line-title">
                  <b>{l.title}</b>
                  <small>{l.grammar.title}</small>
                </span>
                <span className="line-side">
                  <Pips n={unitRounds(p, l)} label={l.title} />
                  <small>{unitDone(p, l)}/6</small>
                </span>
              </button>
              {isUnitOpen && (
                <ol className="stations">
                  {STATIONS.map((s) => {
                    const id = stationId(l.id, s.kind);
                    const done = p.done[id];
                    const open = isOpen(p, id);
                    const here = id === cur;
                    return (
                      <li key={id} data-station={id} className={`station ${done ? "done" : ""} ${here ? "here" : ""} ${open ? "" : "locked"} ${s.kind === "test" ? "terminus" : ""}`}>
                        <button
                          type="button" className="station-btn" disabled={!open}
                          onClick={() => setSheet({ lektion: l, kind: s.kind, id })}
                          aria-label={`${s.name}${done ? ", done" : open ? "" : ", locked"}`}
                        >
                          <span className="dot">{done ? <IconCheck size={16} /> : open ? null : <IconLock size={13} />}</span>
                          <span className="station-name">
                            <b>{s.name}</b>
                            <small>{s.desc}</small>
                          </span>
                          {done?.perfect && <span className="perfect" title="No mistakes">★</span>}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}

        {trainY !== null && (
          <div className="train" style={{ transform: `translateY(${trainY - 11}px)` }} aria-label="You are here">
            <Train />
          </div>
        )}

      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-label={STATIONS.find((s) => s.kind === sheet.kind)!.name} onClick={(e) => e.stopPropagation()}>
            <LineBadge line={sheet.lektion.line} color={sheet.lektion.color} small />
            <h3>{STATIONS.find((s) => s.kind === sheet.kind)!.name}</h3>
            <p>{STATIONS.find((s) => s.kind === sheet.kind)!.desc}</p>
            <p className="sheet-xp">
              {sheet.kind === "test" ? "+20 XP" : "+10 XP · +5 with no mistakes"}
              {p.done[sheet.id] && ` · best ${Math.round(p.done[sheet.id].best * 100)} %`}
            </p>
            <button
              className="btn btn-primary btn-big" autoFocus
              onClick={() => {
                const s = sheet;
                setSheet(null);
                onStart(s);
              }}
            >
              {p.done[sheet.id] ? "Nochmal" : "Start"}
            </button>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
