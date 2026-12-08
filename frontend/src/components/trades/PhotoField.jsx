// The "Photos" part of the trade form: existing photos, newly picked ones, and a picker that also accepts drops.
import { IMAGE_TYPES, MAX_IMAGES_PER_TRADE, MAX_IMAGE_BYTES } from "../../rules/utils/validation.js";
import { useEffect, useMemo, useState } from "react";
import Field from "../common/Field.jsx";
import PhotoGrid from "./PhotoGrid.jsx";

export default function PhotoField({ saved, added, onAdd, onRemoveSaved, onRemoveAdded }) {
  const [error, setError] = useState("");

  // Temporary local links so picked files can be previewed before they are uploaded.
  const previews = useMemo(
    () => added.map((file) => ({ id: URL.createObjectURL(file), originalName: file.name, file })),
    [added],
  );
  const links = previews.map((p) => ({ ...p, url: p.id }));
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.id)), [previews]);

  const room = MAX_IMAGES_PER_TRADE - saved.length - added.length;

  const pick = (fileList) => {
    const files = [...fileList];
    const usable = files.filter((f) => IMAGE_TYPES.includes(f.type) && f.size <= MAX_IMAGE_BYTES);
    if (usable.length < files.length) setError("Only JPG, PNG, WebP or GIF images up to 5 MB can be added.");
    else if (usable.length > room) setError(`A trade can have up to ${MAX_IMAGES_PER_TRADE} photos.`);
    else setError("");
    onAdd(usable.slice(0, Math.max(0, room)));
  };

  return (
    <Field label="Photos (optional)" error={error} hint={`Chart screenshots, up to ${MAX_IMAGES_PER_TRADE} images of 5 MB each.`}>
      {(saved.length > 0 || links.length > 0) && (
        <PhotoGrid
          photos={[...saved, ...links]}
          onRemove={(photo) => (photo.file ? onRemoveAdded(photo.file) : onRemoveSaved(photo.id))}
        />
      )}
      {room > 0 && (
        <label
          className="cursor-pointer rounded-[10px] border border-dashed border-line p-4 text-center text-[0.8125rem] focus-within:border-accent"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files);
          }}
        >
          Drop images or <u>browse</u>
          <input
            type="file"
            className="sr-only"
            accept={IMAGE_TYPES.join(",")}
            multiple
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </Field>
  );
}
