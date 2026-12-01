/** Square thumbnails. Each opens full size in a new tab; with onRemove, each also gets a ✕ button. */
export default function PhotoGrid({ photos, onRemove }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {photos.map((photo) => (
        <li key={photo.id} className="relative">
          <a href={photo.url} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-[9px] border border-line bg-surface-2">
            <img src={photo.url} alt={photo.originalName || "Trade photo"} className="size-full object-cover" />
          </a>
          {onRemove && (
            <button
              type="button"
              className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full border border-line bg-surface text-xs text-muted hover:text-loss"
              aria-label={`Remove ${photo.originalName || "photo"}`}
              title="Remove"
              onClick={() => onRemove(photo)}
            >
              ✕
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
