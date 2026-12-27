/* "I don't get it": Bravo explains the thing on the screen in other words. */
import { useEffect, useRef, useState } from "react";
import { explain } from "../../ai/coach";
import { useKeys } from "../../ai/keys";
import { Bear } from "../common/Bits";
import { IconX } from "../common/Icons";
import { Mixed } from "../lesson/Mixed";

export function AskButton({ about, label }: { about: string; label: string }) {
  const { claude } = useKeys();
  const [open, setOpen] = useState(false);
  if (!claude) return null;
  return (
    <>
      <button className="btn btn-ghost" onClick={() => setOpen(true)}>{label}</button>
      {open && <AskSheet about={about} onClose={() => setOpen(false)} />}
    </>
  );
}

function AskSheet({ about, onClose }: { about: string; onClose: () => void }) {
  const [chat, setChat] = useState<{ q: string; a: string }[]>([]);
  const [now, setNow] = useState<{ q: string; a: string } | null>(null);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const ctl = useRef<AbortController | null>(null);

  async function ask(q: string) {
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setErr("");
    setNow({ q, a: "" });
    try {
      const a = await explain(about, chat, q, (t) => !c.signal.aborted && setNow({ q, a: t }), c.signal);
      if (c.signal.aborted) return;
      setChat((x) => [...x, { q, a }]);
      setNow(null);
    } catch (e) {
      if (c.signal.aborted) return;
      setNow(null);
      setErr((e as Error).message);
    }
  }
  useEffect(() => {
    void ask("I don't understand this. Explain it to me in other words.");
    return () => ctl.current?.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const all = now ? [...chat, now] : chat;
  return (
    <div className="sheet-backdrop ask-back" onClick={onClose}>
      <div className="sheet ask" role="dialog" aria-label="Ask Bravo" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn sheet-x" onClick={onClose} aria-label="Close"><IconX size={20} /></button>
        <div className="ask-head"><Bear size={44} /><h3>Ask Bravo</h3></div>
        <div className="ask-log" aria-live="polite">
          {all.map((c, i) => (
            <div key={i}>
              {i > 0 && <p className="ask-q">{c.q}</p>}
              <p className="ask-a">{c.a ? <Mixed text={c.a} /> : <span className="dots" aria-label="Thinking"><i /><i /><i /></span>}</p>
            </div>
          ))}
          {err && <p className="hint err">{err}</p>}
        </div>
        <form className="talk-form" onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || now) return;
          void ask(text.trim());
          setText("");
        }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask something else" aria-label="Your question" />
          <button className="btn btn-primary" disabled={!text.trim() || !!now}>Ask</button>
        </form>
      </div>
    </div>
  );
}
