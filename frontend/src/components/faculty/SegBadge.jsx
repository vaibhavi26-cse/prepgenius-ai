export const segKey = (s) => (s === "Needs help" ? "Needs" : s === "Not started" ? "Not" : s);

export default function SegBadge({ segment }) {
  return <span className={`fp-badge fp-badge--${segKey(segment)}`}>{segment}</span>;
}
