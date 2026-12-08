/** A list of small tags (for example confluences), or a dash when there are none. */
export default function Tags({ items }) {
  if (!items?.length) {
    return <span className="hint">—</span>;
  }
  return (
    <div className="tag-list">
      {items.map((item) => (
        <span key={item} className="tag">{item}</span>
      ))}
    </div>
  );
}
