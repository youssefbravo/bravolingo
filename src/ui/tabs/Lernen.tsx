/* The path: each Lektion is a U-Bahn line, stations are circles, a small
   yellow train sits at the current station and rolls forward. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { later, lektionen, levels } from "../../content";
import type { Lektion } from "../../content/types";
import { STATIONS, stationId, type StationKind } from "../../engine/session";
import { setProgress, useProgress, type Progress } from "../../state/store";
import { LineBadge } from "../common/Bits";
import { IconCheck, IconLock } from "../common/Icons";

export interface StationRef {
  lektion: Lektion;
  kind: StationKind;
  id: string;
}

/** All playable stations in order. */
export function allStations(): StationRef[] {
  return lektionen.flatMap((l) => STATIONS.map((s) => ({ lektion: l, kind: s.kind, id: stationId(l.id, s.kind) })));
}

/** First station not done yet (where the train waits). */
export function currentStation(p: Progress): string | null {
  return allStations().find((s) => !p.done[s.id])?.id ?? null;
}

export function isOpen(p: Progress, id: string): boolean {
  if (p.settings.unlockAll || p.done[id]) return true;
  return currentStation(p) === id;
}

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

export function Lernen({ onStart }: { onStart: (s: StationRef) => void }) {
  const p = useProgress();
  const cur = currentStation(p);
  const mapRef = useRef<HTMLDivElement>(null);
  const [trainY, setTrainY] = useState<number | null>(null);
  const [sheet, setSheet] = useState<StationRef | null>(null);

  const yOf = (id: string | null) => {
    if (!id || !mapRef.current) return null;
    const el = mapRef.current.querySelector<HTMLElement>(`[data-station="${id}"]`);
    return el ? el.offsetTop + el.offsetHeight / 2 : null;
  };

  // Draw the train where it was last time, then roll it to the current station.
  useLayoutEffect(() => {
    const from = yOf(p.train ?? cur);
    setTrainY(from);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const to = yOf(cur);
    const t = setTimeout(() => {
      setTrainY(to);
      if (p.train !== cur) setProgress((q) => ({ ...q, train: cur }));
    }, 350);
    return () => clearTimeout(t);
  }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll the current station into view once.
  useEffect(() => {
    const el = cur ? mapRef.current?.querySelector<HTMLElement>(`[data-station="${cur}"]`) : null;
    el?.scrollIntoView?.({ block: "center" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="map" ref={mapRef}>
      {lektionen.map((l, li) => (
        <section key={l.id} className="line" style={{ ["--line" as string]: l.color }}>
          <header className="line-head">
            <LineBadge line={l.line} color={l.color} />
            <div>
              <h2>Lektion {li + 1} · {l.title}</h2>
              <p>{l.topic}</p>
            </div>
          </header>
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
        </section>
      ))}

      {later.map((f) => (
        <section key={f.id} className="line future">
          <header className="line-head">
            <LineBadge line={f.line} color="#9aa0a6" />
            <div>
              <h2>Lektion {f.id.slice(1)} · {f.title}</h2>
              <p>{f.grammar}</p>
            </div>
          </header>
          <ol className="stations">
            <li className="station locked">
              <span className="station-btn">
                <span className="dot"><IconLock size={13} /></span>
                <span className="station-name"><b>Coming soon</b><small>6 stations</small></span>
              </span>
            </li>
          </ol>
        </section>
      ))}

      <section className="line future levels">
        <header className="line-head"><h2>Weiter geht's</h2></header>
        <ol className="stations">
          {levels.map((lv) => (
            <li key={lv} className="station locked terminus">
              <span className="station-btn">
                <span className="dot" />
                <span className="station-name"><b>{lv}</b></span>
              </span>
            </li>
          ))}
        </ol>
      </section>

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
  );
}
