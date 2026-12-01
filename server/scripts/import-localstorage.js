// Imports data exported from the old browser-only version.
//
// 1. In the browser you used the old version in, open the app at the same address, press F12, and paste into the Console:
//
//      const keys = ["tj-trades-v1", "tj-custom", "tj-profile"];
//      const data = Object.fromEntries(keys.map((k) => [k, JSON.parse(localStorage.getItem(k))]));
//      const a = document.createElement("a");
//      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
//      a.download = "journal-export.json";
//      a.click();
//
// 2. Register your account in the new app, then run:
//
//      npm run import -w server -- <path-to-journal-export.json> --email you@example.com
//
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../src/db.js";
import { importData } from "../src/services/importData.js";

const args = process.argv.slice(2);
const emailAt = args.indexOf("--email");
const email = emailAt >= 0 ? args[emailAt + 1]?.trim().toLowerCase() : null;
const file = args.find((a, i) => !a.startsWith("--") && i !== emailAt + 1);

try {
  if (!file || !email) throw new Error("Usage: npm run import -w server -- <export.json> --email you@example.com");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No account for ${email}. Register in the app first.`);

  // npm runs this inside server/, so resolve the path from where the command was typed.
  const json = JSON.parse((await readFile(path.resolve(process.env.INIT_CWD ?? "", file), "utf8")).replace(/^﻿/, ""));
  const result = await importData(user.id, json);
  for (const warning of result.warnings) console.warn(warning);
  console.log(`Imported ${result.imported} trades (${result.alreadyThere} already there) and ${result.options} custom options.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
