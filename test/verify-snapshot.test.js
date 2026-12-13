import test from "node:test";
import assert from "node:assert/strict";
import { verifySnapshot } from "../scripts/verify-snapshot.js";

const base = (generatedAt, startsAt) => ({
  schemaVersion: 1,
  generatedAt,
  locations: { cities: [{ id: "1" }] },
  movies: [{ dates: [{ cinemas: [{ showtimes: [{ startsAt }] }] }] }],
});
const now = Date.parse("2026-12-13T12:00:00Z");

test("accepts a fresh snapshot with upcoming sessions", () => {
  assert.equal(verifySnapshot(base("2026-12-13T03:30:00Z", "2026-12-13T21:00:00+02:00"), { now }).ok, true);
});
test("rejects stale snapshots unless allowed (fallback data)", () => {
  const stale = base("2026-12-10T03:30:00Z", "2026-12-13T21:00:00+02:00");
  assert.equal(verifySnapshot(stale, { now }).ok, false);
  assert.equal(verifySnapshot(stale, { now, allowStale: true }).ok, true);
});
test("rejects snapshots with no upcoming sessions or no movies", () => {
  assert.match(verifySnapshot(base("2026-12-13T03:30:00Z", "2026-12-12T10:00:00+02:00"), { now }).problems.join(), /upcoming/);
  assert.equal(verifySnapshot({ schemaVersion: 1 }, { now }).ok, false);
});
