// Fails when a string passed to t("...") has no French translation, or when fr.js has
// stale entries nobody uses any more. Keeps EN/FR in sync as the UI evolves.
//   npm run i18n:check
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { FR_API } from "../src/i18n/fr.api.js";
import { FR_UI } from "../src/i18n/fr.js";

const FR = { ...FR_UI, ...FR_API };

const SRC = fileURLToPath(new URL("../src", import.meta.url));

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(SRC).filter((f) => {
  const normalized = f.replace(/\\/g, "/");
  return (
    [".js", ".jsx"].includes(extname(f)) &&
    !normalized.endsWith("i18n/fr.js") &&
    !normalized.endsWith("i18n/fr.api.js")
  );
});
// Ignore comments so documentation examples are not mistaken for UI strings
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const source = files.map((f) => stripComments(readFileSync(f, "utf8"))).join("\n");

// t("..."), translate("...") and multi-line t(\n "..." ) calls with plain string literals
const callRe = /\b(?:t|translate)\(\s*"((?:[^"\\]|\\.)*)"/g;
const used = new Set();
for (const m of source.matchAll(callRe)) used.add(JSON.parse(`"${m[1]}"`));

const missing = [...used].filter((k) => !(k in FR));
// Entries reached through variables (t(step.title)) cannot be seen by the regex, so only
// report entries whose English text never appears anywhere in the source.
const stale = Object.keys(FR_UI).filter((k) => !source.includes(JSON.stringify(k).slice(1, -1)));

// Static messages raised by the backend, e.g. ConflictError("Ride not found.", ...)
const BACKEND = fileURLToPath(new URL("../../backend/app", import.meta.url));
const backendMessages = new Set();
for (const f of walk(BACKEND).filter((p) => p.endsWith(".py"))) {
  for (const m of readFileSync(f, "utf8").matchAll(
    /\b(?:Bad|Unauthorized|Forbidden|NotFound|Conflict)\w*Error\(\s*"([^"]+)"\s*[,)]/g
  )) {
    backendMessages.add(m[1]);
  }
}
const missingApi = [...backendMessages].filter((k) => !(k in FR));
if (missingApi.length) {
  console.error(
    `\nBackend messages without a French entry (add them to fr.api.js) (${missingApi.length}):`
  );
  missingApi.forEach((k) => console.error(`  - ${JSON.stringify(k)}`));
}

if (missing.length) {
  console.error(`\nMissing French translations (${missing.length}):`);
  missing.forEach((k) => console.error(`  - ${JSON.stringify(k)}`));
}
if (stale.length) {
  console.error(`\nUnused entries in src/i18n/fr.js (${stale.length}):`);
  stale.forEach((k) => console.error(`  - ${JSON.stringify(k)}`));
}
if (missing.length || stale.length || missingApi.length) process.exit(1);
console.log(
  `i18n OK: ${used.size} UI keys, ${backendMessages.size} backend messages, ${Object.keys(FR).length} French entries.`
);
