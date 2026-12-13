import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Usage: node scripts/verify-snapshot.js [file] [--allow-stale]
// Exits non-zero unless the snapshot has movies, cinemas with locations and upcoming sessions.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const allowStale = args.includes("--allow-stale");
const file = path.resolve(args.find((arg) => !arg.startsWith("--")) || path.join(root, "public/data/snapshot.json"));

export function verifySnapshot(snapshot, { now = Date.now(), allowStale = false } = {}) {
  const problems = [];
  if (snapshot?.schemaVersion !== 1) problems.push("unsupported schemaVersion");
  if (!Array.isArray(snapshot?.movies) || !snapshot.movies.length) problems.push("no movies");
  if (!snapshot?.locations?.cities?.length) problems.push("no cities");
  const generatedAt = Date.parse(snapshot?.generatedAt);
  if (!Number.isFinite(generatedAt)) problems.push("missing generatedAt");
  else if (!allowStale && now - generatedAt > 36 * 3600_000) problems.push("snapshot is older than 36 hours");

  let upcoming = 0;
  for (const movie of snapshot?.movies || []) {
    for (const day of movie.dates || []) {
      for (const cinema of day.cinemas || []) {
        for (const showtime of cinema.showtimes || []) {
          if (Date.parse(showtime.startsAt) >= now) upcoming += 1;
        }
      }
    }
  }
  if (!upcoming) problems.push("no upcoming showtimes");
  return { ok: !problems.length, problems, upcoming };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = verifySnapshot(JSON.parse(await readFile(file, "utf8")), { allowStale });
    if (!result.ok) {
      console.error(`Snapshot rejected: ${result.problems.join(", ")}`);
      process.exit(1);
    }
    console.log(`Snapshot OK with ${result.upcoming} upcoming sessions.`);
  } catch (error) {
    console.error(`Snapshot rejected: ${error.message}`);
    process.exit(1);
  }
}
