// Works out what kind of image a file really is by looking at its first bytes.
// The file name and the type sent by the browser can be faked, so they are not trusted.
// SVG is not accepted on purpose, because an SVG file can contain scripts.

/** True when the buffer has exactly these bytes, starting at `offset`. */
function hasBytes(buffer, bytes, offset = 0) {
  return bytes.every((byte, index) => buffer[offset + index] === byte);
}

/** The byte values of a piece of text. */
function textBytes(text) {
  return [...text].map((character) => character.charCodeAt(0));
}

/** Returns the image's mime type, or null when it isn't a JPG, PNG, GIF or WebP. */
export function detectImageType(buffer) {
  const isJpeg = hasBytes(buffer, [0xff, 0xd8, 0xff]);
  if (isJpeg) return "image/jpeg";

  const isPng = hasBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (isPng) return "image/png";

  const isGif = hasBytes(buffer, textBytes("GIF87a")) || hasBytes(buffer, textBytes("GIF89a"));
  if (isGif) return "image/gif";

  const isWebp = hasBytes(buffer, textBytes("RIFF")) && hasBytes(buffer, textBytes("WEBP"), 8);
  if (isWebp) return "image/webp";

  return null;
}
