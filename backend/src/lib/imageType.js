// Identifies an image from its first bytes. The file name and the browser's declared type can't be trusted.
// SVG is deliberately not accepted because it can carry scripts.
const startsWith = (buffer, bytes, offset = 0) => bytes.every((byte, i) => buffer[offset + i] === byte);
const ascii = (text) => [...text].map((c) => c.charCodeAt(0));

export function detectImage(buffer) {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return { mimeType: "image/jpeg", extension: "jpg" };
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mimeType: "image/png", extension: "png" };
  if (startsWith(buffer, ascii("GIF87a")) || startsWith(buffer, ascii("GIF89a"))) return { mimeType: "image/gif", extension: "gif" };
  if (startsWith(buffer, ascii("RIFF")) && startsWith(buffer, ascii("WEBP"), 8)) return { mimeType: "image/webp", extension: "webp" };
  return null;
}
