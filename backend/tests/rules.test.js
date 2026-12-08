// The backend and the frontend each have their own copy of the trading rules
// (constants, validation, statistics, dates). This test fails when the two copies differ,
// so a rule can't be changed on one side only.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const testsFolder = path.dirname(fileURLToPath(import.meta.url));
const backendRules = path.join(testsFolder, "../src/rules");
const frontendRules = path.join(testsFolder, "../../frontend/src/rules");

/** Every file inside a folder, as paths relative to that folder. */
function listFiles(folder) {
  const names = readdirSync(folder, { recursive: true });
  const files = names.filter((name) => statSync(path.join(folder, name)).isFile());
  return files.sort();
}

/** File text with Windows line endings removed, so they don't count as a difference. */
function readText(folder, file) {
  const text = readFileSync(path.join(folder, file), "utf8");
  return text.replaceAll("\r\n", "\n");
}

describe("shared trading rules", () => {
  it("has the same files in the backend and the frontend", () => {
    expect(listFiles(frontendRules)).toEqual(listFiles(backendRules));
  });

  it("has the same content in both copies", () => {
    for (const file of listFiles(backendRules)) {
      const message = `${file} differs between backend and frontend`;
      expect(readText(frontendRules, file), message).toBe(readText(backendRules, file));
    }
  });
});
