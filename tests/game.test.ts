import { describe, expect, it } from "vitest";
import { addHeart, currentStreak, finish, HEART_MS, heartsNow, localDay, loseHeart, nextHeartIn } from "../src/state/game";
import { fresh, migrate } from "../src/state/store";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe("streak (local dates)", () => {
  it("counts consecutive local days, not UTC", () => {
    let p = fresh();
    // 23:30 and next day 00:30 local are different days even if UTC says otherwise
    p = finish(p, { kind: "station", perfect: true, accuracy: 1 }, at(2026, 12, 1, 23)).p;
    p = finish(p, { kind: "station", perfect: true, accuracy: 1 }, at(2026, 12, 2, 0)).p;
    expect(p.streak.count).toBe(2);
    expect(localDay(at(2026, 12, 2, 0))).toBe("2026-12-02");
  });
  it("one station per day is enough; a second the same day doesn't add", () => {
    let p = fresh();
    p = finish(p, { kind: "station", perfect: false, accuracy: 1 }, at(2026, 12, 1)).p;
    p = finish(p, { kind: "station", perfect: false, accuracy: 1 }, at(2026, 12, 1, 18)).p;
    expect(p.streak.count).toBe(1);
  });
  it("breaks after a missed day", () => {
    let p = fresh();
    p = finish(p, { kind: "station", perfect: false, accuracy: 1 }, at(2026, 12, 1)).p;
    expect(currentStreak(p, at(2026, 12, 2))).toBe(1);
    expect(currentStreak(p, at(2026, 12, 3))).toBe(0);
    p = finish(p, { kind: "station", perfect: false, accuracy: 1 }, at(2026, 12, 3)).p;
    expect(p.streak.count).toBe(1);
  });
});

describe("XP", () => {
  it("10 per station, +5 perfect, 20 for a test", () => {
    expect(finish(fresh(), { kind: "station", perfect: false, accuracy: 0.8 }).xp).toBe(10);
    expect(finish(fresh(), { kind: "station", perfect: true, accuracy: 1 }).xp).toBe(15);
    expect(finish(fresh(), { kind: "test", perfect: true, accuracy: 1 }).xp).toBe(20);
  });
  it("daily total resets on a new day", () => {
    let p = finish(fresh(), { kind: "station", perfect: true, accuracy: 1 }, at(2026, 12, 1)).p;
    expect(p.daily).toEqual({ date: "2026-12-01", xp: 15 });
    p = finish(p, { kind: "station", perfect: false, accuracy: 1 }, at(2026, 12, 2)).p;
    expect(p.daily).toEqual({ date: "2026-12-02", xp: 10 });
  });
  it("marks the station done with best accuracy", () => {
    let p = finish(fresh(), { kind: "station", perfect: false, accuracy: 0.7, stationId: "L1-words" }).p;
    p = finish(p, { kind: "station", perfect: false, accuracy: 0.9, stationId: "L1-words" }).p;
    expect(p.done["L1-words"]).toEqual({ best: 0.9, perfect: false, times: 2 });
  });
});

describe("hearts", () => {
  const t0 = at(2026, 12, 1, 10);
  it("lose one per mistake, refill one per 30 min", () => {
    let p = fresh(t0);
    p = loseHeart(loseHeart(p, t0), t0);
    expect(heartsNow(p, t0)).toBe(3);
    expect(heartsNow(p, t0 + HEART_MS - 1)).toBe(3);
    expect(heartsNow(p, t0 + HEART_MS)).toBe(4);
    expect(heartsNow(p, t0 + 2 * HEART_MS)).toBe(5);
    expect(heartsNow(p, t0 + 10 * HEART_MS)).toBe(5);
    expect(nextHeartIn(p, t0 + 10 * 60000)).toBe(20 * 60000);
  });
  it("never below 0, never above 5", () => {
    let p = fresh(t0);
    for (let i = 0; i < 9; i++) p = loseHeart(p, t0);
    expect(heartsNow(p, t0)).toBe(0);
    p = fresh(t0);
    expect(addHeart(p, t0).hearts.n).toBe(5);
  });
  it("turned off: no loss", () => {
    const p = fresh(t0);
    p.settings.heartsOn = false;
    expect(loseHeart(p, t0).hearts.n).toBe(5);
  });
  it("Fehler üben gives +1 heart", () => {
    const p = loseHeart(fresh(t0), t0);
    expect(finish(p, { kind: "practice", perfect: true, accuracy: 1 }, t0).p.hearts.n).toBe(5);
  });
});

describe("backup", () => {
  it("round-trips and rejects junk", () => {
    const p = finish(fresh(), { kind: "test", perfect: true, accuracy: 1, stationId: "L1-test" }).p;
    expect(migrate(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(() => migrate({ foo: 1 })).toThrow();
    expect(() => migrate({ ...p, version: 99 })).toThrow();
  });
});
