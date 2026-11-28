import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  PLACES,
  japanDate,
  newGame,
  choices,
  guess,
  hint,
  points,
  score,
  validGame,
} from "../games/kyoto-daily/game.js";

const day = "2026-11-28";

test("the daily challenge changes at midnight in Japan", () => {
  assert.equal(japanDate(new Date("2026-11-28T14:59:59Z")), day);
  assert.equal(japanDate(new Date("2026-11-28T15:00:00Z")), "2026-11-29");
});

test("the same date produces the same three places and four unique options", () => {
  const first = newGame("daily", day);
  const second = newGame("daily", day, "a different practice seed");
  assert.deepEqual(first, second);
  assert.equal(new Set(first.ids).size, 3);
  for (let i = 0; i < 3; i++) {
    const options = choices(first, i);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.includes(first.ids[i]));
    assert.deepEqual(options, choices(second, i));
  }
});

test("wrong guesses and hints reduce the score; repeated guesses do not consume a chance", () => {
  const game = newGame("daily", day);
  const correct = game.ids[0];
  const wrong = choices(game).find((id) => id !== correct);
  assert.equal(guess(game, wrong), true);
  assert.equal(guess(game, wrong), false);
  assert.equal(game.rounds[0].attempts.length, 1);
  assert.equal(hint(game), true);
  assert.equal(guess(game, correct), true);
  assert.equal(points(game.rounds[0]), 70);
  assert.equal(score(game), 70);
  assert.equal(guess(game, correct), false);
  assert.equal(hint(game), false);
});

test("three wrong guesses end the round and lock further input", () => {
  const game = newGame("daily", day);
  for (const wrong of choices(game).filter((id) => id !== game.ids[0]))
    guess(game, wrong);
  assert.equal(game.rounds[0].status, "missed");
  assert.equal(points(game.rounds[0]), 0);
  assert.equal(guess(game, game.ids[0]), false);
  assert.equal(hint(game), false);
});

test("hints stop at three and a correct final attempt still earns points", () => {
  const game = newGame("daily", day);
  for (let i = 0; i < 3; i++) assert.equal(hint(game), true);
  assert.equal(hint(game), false);
  for (const wrong of choices(game)
    .filter((id) => id !== game.ids[0])
    .slice(0, 2))
    guess(game, wrong);
  guess(game, game.ids[0]);
  assert.equal(points(game.rounds[0]), 30);
});

test("saved progress round-trips; yesterday, malformed or inconsistent saves are rejected", () => {
  const game = newGame("daily", day);
  guess(game, game.ids[0]);
  game.index++;
  game.rounds[1].status = "skipped";
  game.index++;
  guess(game, game.ids[2]);
  game.index++;
  const stored = JSON.parse(JSON.stringify(game));
  assert.equal(validGame(stored, "daily", day), true);
  assert.equal(score(stored), 200);
  assert.equal(validGame(stored, "daily", "2026-11-29"), false);
  for (const invalid of [
    null,
    {},
    { ...stored, index: 99 },
    { ...stored, rounds: [{}] },
    { ...stored, ids: ["unknown"] },
  ]) {
    assert.equal(validGame(invalid, "daily", day), false);
  }
  const unfinished = newGame("daily", day);
  unfinished.index = 3;
  assert.equal(validGame(unfinished, "daily", day), false);
});

test("practice includes all five places and does not change the daily game", () => {
  const daily = newGame("daily", day);
  const snapshot = JSON.stringify(daily);
  const practice = newGame("practice", day, "practice-session");
  assert.equal(practice.ids.length, PLACES.length);
  assert.equal(new Set(practice.ids).size, PLACES.length);
  guess(practice, practice.ids[0]);
  assert.equal(JSON.stringify(daily), snapshot);
  assert.equal(validGame(practice, "practice", day), true);
});

test("every place has a bundled JPEG and matching author, source and license credit", async () => {
  const base = new URL("../games/kyoto-daily/", import.meta.url);
  const credits = JSON.parse(
    await readFile(new URL("assets/credits.json", base), "utf8"),
  );
  assert.equal(credits.length, PLACES.length);
  for (const place of PLACES) {
    const credit = credits.find((photo) => photo.id === place.id);
    assert.ok(credit?.author && credit?.license && credit?.modifications);
    assert.equal(new URL(credit.sourceUrl).protocol, "https:");
    assert.equal(new URL(credit.licenseUrl).protocol, "https:");
    assert.equal(place.image, `assets/${credit.filename}`);
    const image = await readFile(new URL(place.image, base));
    assert.equal(image.readUInt16BE(0), 0xffd8);
  }
});
