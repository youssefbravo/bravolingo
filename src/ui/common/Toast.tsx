import { useEffect, useState } from "react";

let show: (m: string) => void = () => {};
export const toast = (m: string) => show(m);

export function Toaster() {
  const [m, setM] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    show = (text) => setM({ text, n: Date.now() });
    return () => {
      show = () => {};
    };
  }, []);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => setM(null), 3200);
    return () => clearTimeout(t);
  }, [m]);
  return m ? <div className="toast" role="status" key={m.n}>{m.text}</div> : null;
}
