// The "Photos" part of the trade form: saved photos, newly picked ones, and a box to pick or drop files.
import { useEffect, useMemo, useState } from "react";
import { IMAGE_TYPES, MAX_IMAGES_PER_TRADE, MAX_IMAGE_BYTES } from "../../rules/utils/validation.js";
import Field from "../common/Field.jsx";
import PhotoGrid from "./PhotoGrid.jsx";

export default function PhotoField({ saved, added, onAdd, onRemoveSaved, onRemoveAdded }) {
  const [error, setError] = useState("");

  // Temporary links so picked files can be shown before they are uploaded.
  const previews = useMemo(
    () =>
      added.map((file) => {
        const url = URL.createObjectURL(file);
        return { id: url, url, originalName: file.name, file };
      }),
    [added],
  );
  // Free the temporary links when they are no longer shown.
  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)), [previews]);

  const room = MAX_IMAGES_PER_TRADE - saved.length - added.length;
  const photos = [...saved, ...previews];

  function pick(fileList) {
    const files = [...fileList];
    const usable = files.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_BYTES);

    if (usable.length < files.length) {
      setError("Only JPG, PNG, WebP or GIF images up to 5 MB can be added.");
    } else if (usable.length > room) {
      setError(`A trade can have up to ${MAX_IMAGES_PER_TRADE} photos.`);
    } else {
      setError("");
    }
    onAdd(usable.slice(0, Math.max(0, room)));
  }

  function remove(photo) {
    if (photo.file) onRemoveAdded(photo.file);
    else onRemoveSaved(photo.id);
  }

  return (
    <Field label="Photos (optional)" error={error} hint={`Chart screenshots, up to ${MAX_IMAGES_PER_TRADE} images of 5 MB each.`}>
      {photos.length > 0 && <PhotoGrid photos={photos} onRemove={remove} />}
      {room > 0 && (
        <label
          className="drop-zone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            pick(event.dataTransfer.files);
          }}
        >
          Drop images or <u>browse</u>
          <input
            type="file"
            className="visually-hidden"
            accept={IMAGE_TYPES.join(",")}
            multiple
            onChange={(event) => {
              pick(event.target.files);
              event.target.value = ""; // lets the same file be picked again
            }}
          />
        </label>
      )}
    </Field>
  );
}
