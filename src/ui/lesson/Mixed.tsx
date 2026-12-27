/** *German* inside an English explanation. */
export function Mixed({ text }: { text: string }) {
  return <>{text.split(/\*+(.+?)\*+/).map((t, i) => (i % 2 ? <b key={i} lang="de" className="inline-de">{t}</b> : t))}</>;
}
/** **focus** in an example: the part this step is about. */
export function Focus({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/).map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}</>;
}
