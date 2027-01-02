import { smallCover, startLabel, toLocalInput } from "../format";
import { safeNext } from "../auth";

const now = new Date(2027, 0, 1, 20, 0);

test("startLabel names the day relative to now", () => {
  expect(startLabel(new Date(2027, 0, 1, 21, 0), now)).toMatch(/^Today /);
  expect(startLabel(new Date(2027, 0, 2, 0, 30), now)).toMatch(/^Tomorrow /);
  expect(startLabel(new Date(2027, 0, 1, 19, 0), now)).toMatch(/^Started /);
  expect(startLabel(new Date(2027, 0, 9, 19, 0), now)).toMatch(/9/);
});

test("toLocalInput keeps the local clock time", () => {
  expect(toLocalInput(new Date(2027, 5, 3, 9, 5))).toBe("2027-06-03T09:05");
});

test("safeNext only allows paths inside this site", () => {
  expect(safeNext("?next=/squads/1")).toBe("/squads/1");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", ""]) {
    expect(safeNext(`?next=${encodeURIComponent(bad)}`)).toBe("/squads");
  }
});

test("smallCover shrinks RAWG covers and leaves other values alone", () => {
  expect(smallCover("https://media.rawg.io/media/games/a/b.jpg")).toBe("https://media.rawg.io/media/resize/640/-/games/a/b.jpg");
  expect(smallCover("https://example.com/media/games/b.jpg")).toBe("https://example.com/media/games/b.jpg");
  expect(smallCover(null)).toBeUndefined();
});
