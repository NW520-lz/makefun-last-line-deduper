import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Last-Line Deduper: fastest Node 22 dedup
// make.fun bounty: u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133
// $2, 1 place. Ends 2026-12-30 09:00 UTC (17:00 CST).
// Rules (kit RULES.txt): read /input/<id>.in, write /output/<id>.out (same
// <id>); one run per test, no arguments, stdin empty, exit 0; 1 CPU, 2.3 s
// wall cap per test (1.5 s for the single-line hidden test); input is UTF-8,
// 1-2,000,000 lines, each ending with one LF, last line too, under 64 MiB
// (largest hidden test 5.9 MB / 910,000 lines). Lines compare byte-exactly:
// blanks, capitals, accents and hash collisions all count as different.
// Output keeps one copy per distinct line, at its LAST occurrence, in the
// order of those last occurrences, ending with a single LF.
// Scoring: pass every hidden test, then least CPU time over repeated runs,
// net of the null-entry control; only the 8 fastest by wall-clock become
// contenders, and a later entry beats an earlier one only if faster at 95%
// confidence. A run may not start another program (no child_process/cluster).
//
// Method: read the file as one UTF-8 string, split on LF only, walk the
// lines from the end keeping each line in a Set. A Set (not a plain object)
// is required: lines such as "constructor" and "__proto__" and lines that
// read as whole numbers must not be reordered or merged the way a plain
// object would. Buffer.toString keeps a leading byte-order mark (unlike
// TextDecoder), split('\n') never splits on U+2028/U+2029/U+0085, and NUL
// and every non-ASCII byte survive the string round-trip unchanged, so the
// comparison stays byte-exact.
// Two byte-walking variants were built and benchmarked locally and were
// slower on this machine (see README.md): a backward Buffer walk with a
// hash table and full byte compares (830-990 ms on a 7.4 MB / 800k-line
// file) and a single-pass backward hash walk (736-874 ms), against 471-494
// ms for this version on the same file. V8's native string hashing and
// split do the same work faster here.
const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inputDir)[0];
const text = readFileSync(join(inputDir, name), 'utf8');
const lines = text.split('\n');
// The input ends with one LF, so the split leaves a trailing empty piece.
if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
const seen = new Set<string>();
const kept: string[] = [];
for (let i = lines.length - 1; i >= 0; i--) {
  const line = lines[i];
  if (!seen.has(line)) {
    seen.add(line);
    kept.push(line);
  }
}
kept.reverse();
writeFileSync(join(outputDir, name.slice(0, -2) + 'out'), kept.join('\n') + '\n');
