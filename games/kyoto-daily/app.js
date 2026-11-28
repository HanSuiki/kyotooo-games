import {
  PLACES,
  japanDate,
  newGame,
  choices,
  points,
  score,
  guess,
  hint,
  validGame,
} from "./game.js";

const $ = (selector) => document.querySelector(selector);
const app = $("#app");
const dialog = $("#info-dialog");
const icons = {
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  sparkle:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z"/></svg>',
  heart:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21 3.4 12.4C-2 6.9 6.3-.9 12 5.3 17.7-.9 26 6.9 20.6 12.4Z"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  expand:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>',
};
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const place = (id) => PLACES.find((p) => p.id === id);
let today = japanDate();
let selected = null;
let game = load("daily");
let storageWarning = false;
let toastTimer;
let credits;

function storageKey(mode) {
  return `kyotooo-photo-v1-${mode}-${today}`;
}
function load(mode) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(mode)) || "null");
    if (validGame(stored, mode, today)) return stored;
  } catch {
    /* A blocked browser store or old save starts a playable fresh game. */
  }
  return newGame(mode, today);
}
function save() {
  try {
    localStorage.setItem(storageKey(game.mode), JSON.stringify(game));
  } catch {
    if (!storageWarning) {
      storageWarning = true;
      toast("浏览器无法保存进度，刷新后会重新开始。");
    }
  }
}
function dateLabel() {
  const [year, month, day] = today.split("-");
  return `${year}.${month}.${day}`;
}
function isDone() {
  return game.index >= game.ids.length;
}
function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  toastTimer = setTimeout(() => {
    $("#toast").hidden = true;
  }, 3500);
}
function showDialog(content, wide = false) {
  $("#dialog-content").innerHTML = content;
  dialog.classList.toggle("wide-dialog", wide);
  if (!dialog.open) dialog.showModal();
}
function help() {
  showDialog(
    `<span class="eyebrow">HOW TO PLAY</span><h2 id="dialog-title">一张照片，一点京都。</h2><p>看实景照片，从四个地点中选出答案。每天的题目按日本时间更新，所有人会看到相同的三题。</p><ol class="rules"><li><b>每题 3 次机会</b><span>选错一次，扣 20 分；用完机会会揭晓答案。</span></li><li><b>卡住了就看看提示</b><span>每题最多 3 条，每条扣 10 分。</span></li><li><b>猜对最高得 100 分</b><span>猜对至少得 10 分，跳过或未猜中得 0 分。</span></li></ol><p class="small-note">试玩题库共 5 个地点，轮换时会重复。成绩仅保存在当前浏览器，不与论坛账号同步。练习模式不影响今日成绩。</p><button class="primary-button" data-close>知道了，开始散步</button>`,
  );
}
function header() {
  return `<section class="intro"><div><div class="eyebrow"><span class="tiny-sun" aria-hidden="true">✳</span> KYOTOOO DAILY</div><h1>京都一景<span class="title-dot">。</span></h1><p class="intro-subtitle">每天三张照片，看看你有多熟悉这座城。</p></div><div class="intro-right"><span class="date">${dateLabel()} <span>JST</span></span><div class="mode-switch" role="group" aria-label="游戏模式"><button data-mode="daily" class="${game.mode === "daily" ? "active" : ""}" aria-pressed="${game.mode === "daily"}">每日挑战</button><button data-mode="practice" class="${game.mode === "practice" ? "active" : ""}" aria-pressed="${game.mode === "practice"}">随心练习</button></div></div></section>`;
}
function render(focus = false) {
  selected = null;
  app.innerHTML = header() + (isDone() ? renderSummary() : renderRound());
  app
    .querySelectorAll("[data-mode]")
    .forEach((button) =>
      button.addEventListener("click", () => switchMode(button.dataset.mode)),
    );
  if (isDone()) {
    $("#share-button").addEventListener("click", share);
    $("#again-button").addEventListener("click", () => {
      game = newGame("practice", today);
      save();
      render(true);
    });
    $("#daily-button")?.addEventListener("click", () => switchMode("daily"));
  } else bindRound();
  if (focus) app.focus({ preventScroll: true });
  const next = game.ids[game.index + 1];
  if (next) {
    const image = new Image();
    image.src = place(next).image;
  }
}
function renderRound() {
  const current = place(game.ids[game.index]);
  const round = game.rounds[game.index];
  const done = round.status !== "playing";
  const number = game.index + 1;
  const dots = game.rounds
    .map(
      (r, i) =>
        `<span class="progress-dot ${i === game.index ? "current" : ""} ${i < game.index ? (r.status === "correct" ? "won" : "lost") : ""}" aria-label="第 ${i + 1} 题${i < game.index ? "已完成" : i === game.index ? "当前" : "待答"}">${i < game.index && r.status === "correct" ? icons.check : i + 1}</span>`,
    )
    .join("");
  return `<section class="game-status"><div class="round-tracker"><span>${game.mode === "daily" ? "今日漫游" : "练习漫游"}</span><div class="progress-dots">${dots}</div><span class="round-count">${number} / ${game.ids.length}</span></div><span class="total-score">已获得 <b>${score(game)}</b><span>分</span></span></section>
  <div class="game-layout">
    <section class="photo-section" aria-label="地点照片"><div class="photo-frame ${done ? "revealed" : ""}"><img id="scene-photo" src="${current.image}" alt="第 ${number} 题：请观察照片中的京都景物，猜出拍摄地点" fetchpriority="high"><div class="photo-error" hidden><p>照片暂时没加载出来</p><button class="secondary-button" id="reload-photo">重新加载</button></div><span class="photo-chip">${done ? "目的地已揭晓" : "这里是京都的哪里？"}</span><button class="expand-button" id="expand-photo" aria-label="放大查看照片">${icons.expand}</button>${done ? `<div class="photo-reveal"><span>${icons.pin} ${current.area}</span><h2>${current.name}</h2><p>${current.japanese}</p></div>` : '<div class="photo-bottom"><span>きょうの京都</span><span>停一停，看看细节。</span></div>'}</div><div class="photo-caption"><span>${icons.pin} ${done ? current.area : "京都 · 某处"}</span><button class="text-button" id="photo-credit">摄影署名</button></div></section>
    <section class="answer-panel" aria-label="答题区域">${done ? renderReveal(current, round) : renderChoices(round)}<div class="hint-area">${
      round.hints > 0
        ? `<div class="hint-list">${current.hints
            .slice(0, round.hints)
            .map((text, i) => `<p><span>提示 ${i + 1}</span>${text}</p>`)
            .join("")}</div>`
        : ""
    }${!done ? `<button id="hint-button" class="hint-button" ${round.hints >= 3 ? "disabled" : ""}>${icons.sparkle}<span>${round.hints >= 3 ? "所有提示都在这里了" : round.hints ? "再给我一点提示" : "给我一点提示"}</span>${round.hints < 3 ? "<small>−10 分</small>" : ""}</button>` : ""}</div></section>
  </div><div class="under-game"><span class="little-line"></span><span>${game.mode === "daily" ? "不用赶时间，风景值得多看一会儿。" : "练习成绩单独记录，放心再逛一圈。"}</span><span class="little-line"></span></div>`;
}
function renderChoices(round) {
  const remaining = 3 - round.attempts.length;
  return `<div class="answer-heading"><span class="eyebrow">WHERE IN KYOTO?</span><div class="chances" role="img" aria-label="还剩 ${remaining} 次机会">${Array.from({ length: 3 }, (_, i) => `<span class="${i >= remaining ? "used" : ""}">${icons.heart}</span>`).join("")}</div></div><h2 class="question-title">认出这里了吗？</h2><p class="answer-subtitle">选一个你心里的答案。</p><div class="choices" role="group" aria-label="选择地点">${choices(
    game,
  )
    .map((id, i) => {
      const wrong = round.attempts.includes(id);
      return `<button class="choice ${wrong ? "wrong" : ""}" data-choice="${id}" aria-pressed="false" ${wrong ? "disabled" : ""}><span class="choice-letter">${"ABCD"[i]}</span><span>${place(id).name}</span><span class="choice-indicator" aria-hidden="true">${wrong ? "×" : ""}</span></button>`;
    })
    .join(
      "",
    )}</div><p class="answer-feedback ${round.attempts.length ? "has-error" : ""}" id="feedback" role="status" tabindex="-1">${round.attempts.length ? `还没猜中，再看看照片。还剩 ${remaining} 次机会。` : "每题 100 分 · 猜错一次扣 20 分"}</p><button class="primary-button" id="submit-answer" disabled>确认这个地点</button><button class="skip-button" id="skip-button">暂时没认出来，看看答案</button>`;
}
function renderReveal(current, round) {
  const success = round.status === "correct";
  return `<div tabindex="-1" role="status" class="reveal-heading ${success ? "success" : "neutral"}"><span class="result-icon">${success ? icons.check : icons.pin}</span><span>${success ? "没错，就是这里！" : "把这处风景，留给下次相遇。"}</span>${success ? `<b>+${points(round)} 分</b>` : ""}</div><h2 class="reveal-title">${current.name}</h2><p class="reveal-japanese">${current.japanese}</p><p class="place-note">${current.note}</p><div class="round-receipt"><span>${success ? `${round.attempts.length} 次作答` : round.status === "skipped" ? "本题已跳过" : "本题未猜中"}</span><span>${round.hints} 条提示</span><b>${points(round)} / 100 分</b></div><button class="primary-button" id="next-button">${game.index === game.ids.length - 1 ? "看看我的漫游成绩" : "继续逛，下一个地点"}</button>`;
}
function renderSummary() {
  const total = score(game);
  const max = game.ids.length * 100;
  const correct = game.rounds.filter((r) => r.status === "correct").length;
  const title =
    total / max >= 0.85
      ? "京都熟面孔"
      : total / max >= 0.5
        ? "京都散步家"
        : "京都发现者";
  return `<section class="summary"><div class="summary-main"><div class="eyebrow">${game.mode === "daily" ? "DAILY WALK COMPLETED" : "A LITTLE WALK IN KYOTO"}</div><h2>今天的京都，<br>又熟悉了一点。</h2><p>你的漫游称号</p><span class="walker-title">${title}</span><div class="score-display"><b>${total}</b><span>/ ${max} 分</span></div><p class="summary-caption">认出了 ${correct} / ${game.ids.length} 个地点。${correct === game.ids.length ? "每一处风景，你都记得。" : "没猜中的地方，下次去走走吧。"}</p><div class="summary-actions"><button class="primary-button" id="share-button">复制无剧透成绩</button><button class="secondary-button" id="again-button">再逛一轮 · 练习模式</button></div>${game.mode === "practice" ? '<button class="text-button daily-return" id="daily-button">回到每日挑战</button>' : '<p class="reset-note">明天再见新组合 · 日本时间 00:00 更新</p>'}</div><div class="walk-record"><div class="record-heading"><h3>这次的足迹</h3><span>${game.mode === "daily" ? dateLabel() : "随心练习"}</span></div>${game.ids
    .map((id, i) => {
      const p = place(id);
      const r = game.rounds[i];
      return `<div class="record-item"><img src="${p.image}" alt="${p.name}" loading="lazy"><div><h4>${p.name}</h4><p>${p.area}</p><span class="record-status ${r.status === "correct" ? "correct" : ""}">${r.status === "correct" ? `第 ${r.attempts.length} 次猜中` : r.status === "skipped" ? "留待下次相遇" : "这次还没认出"}</span></div><b>${points(r)}<small>分</small></b></div>`;
    })
    .join(
      "",
    )}<p class="record-footer">每次路过，都是重新认识京都。</p></div></section>`;
}
function bindRound() {
  const photo = $("#scene-photo");
  const photoError = () => {
    $(".photo-error").hidden = false;
  };
  photo.addEventListener("error", photoError);
  if (photo.complete && !photo.naturalWidth) photoError();
  $("#reload-photo").addEventListener("click", () => {
    $(".photo-error").hidden = true;
    photo.src = `${place(game.ids[game.index]).image}?retry=${Date.now()}`;
  });
  $("#expand-photo").addEventListener("click", () => {
    const current = place(game.ids[game.index]);
    showDialog(
      `<h2 id="dialog-title" class="sr-only">放大查看地点照片</h2><img class="large-photo" src="${current.image}" alt="本题京都地点照片，放大视图">`,
      true,
    );
  });
  $("#photo-credit").addEventListener("click", () =>
    showCredits(game.ids[game.index]),
  );
  app.querySelectorAll("[data-choice]").forEach((button) =>
    button.addEventListener("click", () => {
      selected = button.dataset.choice;
      app.querySelectorAll("[data-choice]").forEach((option) => {
        const chosen = option === button;
        option.classList.toggle("selected", chosen);
        option.setAttribute("aria-pressed", String(chosen));
        if (!option.disabled)
          option.querySelector(".choice-indicator").innerHTML = chosen
            ? icons.check
            : "";
      });
      $("#submit-answer").disabled = false;
    }),
  );
  $("#submit-answer")?.addEventListener("click", () => {
    if (!selected || !guess(game, selected)) return;
    save();
    const round = game.rounds[game.index];
    render();
    if (round.status === "playing")
      $("#feedback").focus({ preventScroll: true });
    else {
      $(".reveal-heading").focus({ preventScroll: true });
      $(".reveal-heading").scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  });
  $("#hint-button")?.addEventListener("click", () => {
    if (hint(game)) {
      save();
      render();
      toast(`已解锁提示 ${game.rounds[game.index].hints}`);
    }
  });
  $("#skip-button")?.addEventListener("click", () => {
    game.rounds[game.index].status = "skipped";
    save();
    render();
  });
  $("#next-button")?.addEventListener("click", () => {
    game.index++;
    save();
    render(true);
    if (window.innerWidth < 760) app.scrollIntoView({ behavior: "smooth" });
  });
}
function switchMode(mode) {
  if (mode === game.mode) return;
  save();
  game = load(mode);
  render(true);
}
async function share() {
  const symbols = game.rounds
    .map((r) =>
      r.status === "correct"
        ? r.attempts.length === 1 && !r.hints
          ? "🟩"
          : "🟨"
        : "⬜",
    )
    .join("");
  const text = `京都一景 · ${game.mode === "daily" ? today : "随心练习"}\n${symbols}\n${score(game)} / ${game.ids.length * 100} 分\n一张照片，认出京都。\n${location.origin}${location.pathname}`;
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(text);
    toast("成绩已复制，没有透露答案。");
  } catch {
    showDialog(
      `<h2 id="dialog-title">分享你的漫游成绩</h2><p>长按或选中文字，即可复制分享。</p><textarea class="share-text" readonly aria-label="无剧透成绩">${escape(text)}</textarea><button class="primary-button" data-close>完成</button>`,
    );
    $(".share-text").select();
  }
}
async function showCredits(id) {
  try {
    if (!credits) {
      const response = await fetch("assets/credits.json");
      if (!response.ok) throw new Error("Credits not available");
      const json = await response.json();
      credits = Array.isArray(json) ? json : json.photos;
    }
    const photos = id ? credits.filter((photo) => photo.id === id) : credits;
    showDialog(
      `<span class="eyebrow">PHOTO CREDITS</span><h2 id="dialog-title">谢谢记录京都的人。</h2><p>本 Demo 使用真实地点照片，原始作品的权利归相应作者所有。来源页面可能包含地点答案。</p><div class="credits-list">${photos.map((photo) => `<div><b>${escape(photo.title)}</b><span>${escape(photo.author)} · <a href="${escape(photo.licenseUrl)}" target="_blank" rel="noopener">${escape(photo.license)}</a></span><a href="${escape(photo.sourceUrl)}" target="_blank" rel="noopener">查看原始作品</a></div>`).join("")}</div><p class="small-note">展示时使用等比缩放与居中裁切，照片文件按各自许可证提供。</p>`,
    );
  } catch {
    toast("暂时无法加载署名信息，请稍后再试。");
  }
}
$("#help-button").addEventListener("click", help);
$("#credits-button").addEventListener("click", () => showCredits());
dialog
  .querySelector(".dialog-close")
  .addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) dialog.close();
  if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
});
function checkDate() {
  const date = japanDate();
  if (date === today) return;
  today = date;
  if (game.mode === "daily") {
    game = load("daily");
    render();
    toast("新的一天，京都又有三处风景等你。");
  } else render();
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkDate();
});
setInterval(checkDate, 60000);
render();
save();
