// Last Words at 1 Percent
//
// A one-line entry for the make.fun "Last Words at 1 Percent" bounty.
// The program does exactly one job: it validates the entry line and drops
// it into the output directory the harness provides, so the grader can
// read it back from entry.txt.
//
// FINAL — the "theatre" angle: every smartphone user knows 1% lasts a
// suspiciously long time, so the phone is not begging for a charger and
// not promising to be good next time — it is a diva milking its death
// scene. The setup names the true detail (twenty minutes on 1%), the
// turn reframes it as theatre, and the punchline spends the very last
// electron on the bow instead of on survival. It is the phone's own
// voice, it is specific to a dying battery, and it needs no explanation.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry itself. One line. This exact wording is the submission —
// do not rephrase it, shorten it, or split it.
const ENTRY =
  "I've been on 1% for twenty minutes — that wasn't battery, that was theatre. Curtain call, darling. Applaud quietly; I'm saving my last electron for the bow.";

// The gate allows 1 to 200 characters, and the bounty asks for under
// 200, so the cap here is 199 — anything longer is rejected outright.
const MAX_ENTRY_CHARS = 199;

// The file the harness reads. Its name is fixed by the bounty contract.
const OUTPUT_FILENAME = "entry.txt";

// Anything that makes the entry invalid aborts the run with a message on
// stderr and a non-zero exit, instead of writing a bad file and hoping
// nobody notices.
function abort(reason) {
  console.error(`entry rejected: ${reason}`);
  process.exit(1);
}

// The harness hands us the output directory through the environment and
// defaults to /output. The directory is created FIRST, and every write
// goes only to that directory — never to a relative path anywhere, not
// even as a fallback: the grader runs with a read-only cwd, so any
// relative write throws and the entry is rejected.
function outputDirectory() {
  const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(dir, { recursive: true });
  return dir;
}

// A farewell delivered as a paragraph is not a one-liner. The entry must
// be a single line with no line breaks smuggled inside it.
function requireSingleLine(text) {
  if (text.includes("\n")) {
    abort("rule single-line violated: entry contains a line-feed (\\n)");
  }
  if (text.includes("\r")) {
    abort("rule single-line violated: entry contains a carriage return (\\r)");
  }
}

// Length is part of the format: too long and the line stops being a
// one-liner, too short (or empty) and there are no last words at all.
function requireSensibleLength(text) {
  if (text.length === 0) {
    abort("rule non-empty violated: entry is empty");
  }
  if (text.length > MAX_ENTRY_CHARS) {
    abort(
      `rule max-length violated: entry is ${text.length} chars, over the ${MAX_ENTRY_CHARS}-char limit`
    );
  }
  if (text !== text.trim()) {
    abort("rule no-padding violated: entry has leading or trailing whitespace");
  }
}

// Every guard in one place, so the order they run in is obvious.
function validate(text) {
  requireSingleLine(text);
  requireSensibleLength(text);
  requireNoLinks(text);
  requireByteLengthSane(text);
}

// A one-liner that carries a link is not a farewell, it is a redirect.
// The entry must stand on its own words, so any URL (or www. prefix)
// is rejected outright instead of being written and graded as spam.
function requireNoLinks(text) {
  if (/\bhttps?:\/\/\S+|\bwww\.\S+/.test(text)) {
    abort("rule no-links violated: entry must not contain a URL");
  }
}

// Character count is not the whole story: the em-dash is three bytes in
// UTF-8, so a 156-char line is already ~158 bytes on disk. The byte
// length must stay sane too — a line whose byte size balloons far past
// its character count has picked up invisible or multi-byte junk.
function requireByteLengthSane(text) {
  const bytes = Buffer.byteLength(text, "utf8");
  const maxBytes = MAX_ENTRY_CHARS * 3;
  if (bytes > maxBytes) {
    abort(
      `rule byte-length violated: entry is ${bytes} UTF-8 bytes, over the ${maxBytes}-byte sanity cap`
    );
  }
}

// Write the file, then read it back and compare byte for byte. A write
// that silently lands wrong is worse than a crash, so the round-trip
// check is part of the program, not an afterthought.
function publish(text, dir) {
  const target = join(dir, OUTPUT_FILENAME);
  writeFileSync(target, text, "utf8");
  const roundTripped = readFileSync(target, "utf8");
  if (roundTripped !== text) {
    abort("rule round-trip violated: entry.txt did not round-trip byte for byte");
  }
  // The entry is a single line with no padding: a trailing newline would
  // make the file two lines to a strict reader, so the written file is
  // checked for one explicitly instead of trusting the write.
  if (roundTripped.endsWith("\n") || roundTripped.endsWith("\r")) {
    abort("rule no-trailing-newline violated: entry.txt ends with a newline");
  }
  if (!existsSync(target)) {
    abort("entry.txt is missing after writing");
  }
  return target;
}

function main() {
  validate(ENTRY);
  const target = publish(ENTRY, outputDirectory());
  console.log(`wrote ${ENTRY.length}-char entry to ${target}`);
}

main();
