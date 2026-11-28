export const PLACES = [
  {
    id: "kinkakuji",
    name: "金阁寺",
    japanese: "金閣寺",
    image: "assets/scene-01.jpg",
    area: "北区 · 鹿苑寺",
    hints: [
      "往京都的西北方向想一想。",
      "水面里，藏着一座建筑的倒影。",
      "名字里的颜色，就是眼前最显眼的颜色。",
    ],
    note: "金色的楼阁、水面的倒影，以及围绕池水展开的庭园。换个季节再来，又是一张不同的京都。",
  },
  {
    id: "inari",
    name: "伏见稻荷大社",
    japanese: "伏見稲荷大社",
    image: "assets/scene-02.jpg",
    area: "伏见区 · 稻荷山",
    hints: [
      "这次要往京都的南边走。",
      "朱红色的门，一座接着一座。",
      "除了鸟居，这里也常常能见到狐狸像。",
    ],
    note: "走进一座鸟居，又走进下一座。朱红色沿着山路延伸，阳光从缝隙里落下来。",
  },
  {
    id: "kiyomizu",
    name: "清水寺",
    japanese: "清水寺",
    image: "assets/scene-03.jpg",
    area: "东山区 · 音羽山",
    hints: [
      "在京都东边的山坡上。",
      "附近有适合慢慢走的二年坂、三年坂。",
      "你可能听说过这里的「舞台」。",
    ],
    note: "沿着东山的坡道向上，屋檐、树林与城市在眼前层层展开。京都的高低起伏，在这里格外清楚。",
  },
  {
    id: "bamboo",
    name: "岚山竹林",
    japanese: "嵐山 竹林の小径",
    image: "assets/scene-04.jpg",
    area: "右京区 · 嵯峨岚山",
    hints: [
      "往京都的西边去。",
      "附近还可以散步到渡月桥。",
      "抬头看，几乎都是竹子的绿色。",
    ],
    note: "竹子把小路包围起来。抬头是绿色的光，脚下是通往岚山下一处风景的路。",
  },
  {
    id: "ginkakuji",
    name: "银阁寺",
    japanese: "銀閣寺",
    image: "assets/scene-05.jpg",
    area: "左京区 · 慈照寺",
    hints: [
      "在京都东北边，离京大不算远。",
      "哲学之道就在附近。",
      "名字里有「银」，却不是一座银光闪闪的楼。",
    ],
    note: "木色的楼阁安静地融进庭园。虽然名字带着「银」，眼前留下的却是另一种朴素的京都。",
  },
];

export function japanDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function hash(text) {
  let result = 2166136261;
  for (const char of text)
    result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}
export function shuffled(items, seed) {
  const result = [...items];
  let value = hash(String(seed));
  for (let i = result.length - 1; i > 0; i--) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    const j = value % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function newGame(mode, date, seed = Date.now().toString()) {
  const gameSeed = mode === "daily" ? `kyoto-v1-${date}` : seed;
  const ids = shuffled(
    PLACES.map((p) => p.id),
    gameSeed,
  ).slice(0, mode === "daily" ? 3 : 5);
  return {
    version: 1,
    mode,
    date,
    seed: gameSeed,
    ids,
    index: 0,
    rounds: ids.map(() => ({ attempts: [], hints: 0, status: "playing" })),
  };
}
export function choices(game, index = game.index) {
  const id = game.ids[index];
  const otherIds = shuffled(
    PLACES.filter((p) => p.id !== id).map((p) => p.id),
    `${game.seed}-${id}-others`,
  ).slice(0, 3);
  return shuffled([id, ...otherIds], `${game.seed}-${id}-options`);
}
export function points(round) {
  return round.status === "correct"
    ? Math.max(10, 100 - (round.attempts.length - 1) * 20 - round.hints * 10)
    : 0;
}
export function score(game) {
  return game.rounds.reduce((sum, round) => sum + points(round), 0);
}
export function guess(game, id) {
  const round = game.rounds[game.index];
  if (
    !round ||
    round.status !== "playing" ||
    !choices(game).includes(id) ||
    round.attempts.includes(id)
  )
    return false;
  round.attempts.push(id);
  if (id === game.ids[game.index]) round.status = "correct";
  else if (round.attempts.length >= 3) round.status = "missed";
  return true;
}
export function hint(game) {
  const round = game.rounds[game.index];
  if (!round || round.status !== "playing" || round.hints >= 3) return false;
  round.hints++;
  return true;
}
export function validGame(game, mode, date) {
  try {
    if (
      !game ||
      game.version !== 1 ||
      game.mode !== mode ||
      game.date !== date ||
      typeof game.seed !== "string"
    )
      return false;
    if (
      !Array.isArray(game.ids) ||
      game.ids.length !== (mode === "daily" ? 3 : 5) ||
      new Set(game.ids).size !== game.ids.length ||
      game.ids.some((id) => !PLACES.some((p) => p.id === id))
    )
      return false;
    if (
      mode === "daily" &&
      JSON.stringify(game.ids) !== JSON.stringify(newGame(mode, date).ids)
    )
      return false;
    if (
      !Number.isInteger(game.index) ||
      game.index < 0 ||
      game.index > game.ids.length ||
      !Array.isArray(game.rounds) ||
      game.rounds.length !== game.ids.length
    )
      return false;
    return game.rounds.every((round, i) => {
      if (
        !round ||
        !Array.isArray(round.attempts) ||
        round.attempts.length > 3 ||
        new Set(round.attempts).size !== round.attempts.length ||
        !Number.isInteger(round.hints) ||
        round.hints < 0 ||
        round.hints > 3
      )
        return false;
      if (round.attempts.some((id) => !choices(game, i).includes(id)))
        return false;
      const correct = round.attempts.at(-1) === game.ids[i];
      if (round.attempts.slice(0, -1).includes(game.ids[i])) return false;
      if (!["playing", "correct", "missed", "skipped"].includes(round.status))
        return false;
      if (correct !== (round.status === "correct")) return false;
      if (round.status === "missed" && round.attempts.length !== 3)
        return false;
      if (round.status === "playing" && round.attempts.length >= 3)
        return false;
      if (i < game.index && round.status === "playing") return false;
      if (
        i > game.index &&
        (round.status !== "playing" || round.attempts.length || round.hints)
      )
        return false;
      return true;
    });
  } catch {
    return false;
  }
}
