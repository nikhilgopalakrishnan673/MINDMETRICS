/** Square thumbnails that open full size in a new tab. With `onRemove`, each also gets a ✕ button. */
export default function PhotoGrid({ photos, onRemove }) {
  return (
    <ul className="photo-grid">
      {photos.map((photo) => (
        <li key={photo.id}>
          <a href={photo.url} target="_blank" rel="noreferrer">
            <img src={photo.url} alt={photo.originalName || "Trade photo"} />
          </a>
          {onRemove && (
            <button
              type="button"
              className="photo-remove"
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
