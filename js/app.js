import { getLevel, MAX_LEVEL, scoreGame } from "./difficulty.js";
import { CATEGORIES, GAMES, createGame, gameAccuracy, getGameStats, handleGameAction, renderGameContent } from "./games.js";
import { getStorageWarning, loadState, saveState } from "./storage.js";
import { playSound } from "./sound.js";

const app = document.querySelector("#app");
const AVATARS = ["🦊", "🐼", "🐸", "🦄", "🐯", "🐙", "🐢", "🐧"];
const NAV_ITEMS = [
  { route: "home", label: "Home", icon: "⌂" },
  { route: "games", label: "Games", icon: "🎮" },
  { route: "progress", label: "Progress", icon: "⭐" },
  { route: "daily", label: "Daily", icon: "☀️" },
  { route: "parent", label: "Grown-ups", icon: "☼" }
];
const PAGE_META = {
  home: {
    title: "Playroom | Free Online Brain Games for Kids",
    description: "Play free online brain games for kids ages 5–12. Explore memory, puzzles, math, patterns and focus challenges—no sign-up needed."
  },
  games: {
    title: "Free Online Brain Games for Kids | Playroom",
    description: "Choose from 10 free brain games for kids: memory, patterns, math, logic, visual puzzles, focus and word games."
  },
  progress: {
    title: "Game Progress and Scores | Playroom",
    description: "Review your recent Playroom game scores, practice activity and progress on this device."
  },
  daily: {
    title: "Daily Pattern Challenge | Playroom",
    description: "Try a short daily pattern-recognition challenge with colors, shapes and number sequences."
  },
  parent: {
    title: "Playroom Activity Overview | Playroom",
    description: "View a simple overview of Playroom game activity and skills practiced on this device."
  },
  profile: {
    title: "Player Profile | Playroom",
    description: "Set a player name, age and avatar for your Playroom games."
  }
};

const state = loadState();
let route = "home";
let gameFilter = "all";
let currentGame = null;
let lastResult = null;
let profileDraftAvatar = state.profile.avatar;
let timerId = 0;
let toastId = 0;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safeSeconds / 60)).padStart(2, "0")}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "Today" : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function gameById(id) {
  return GAMES.find((game) => game.id === id);
}

function updatePageMetadata() {
  let metadata = PAGE_META[route] || PAGE_META.home;
  if (route === "game" && currentGame) {
    const game = gameById(currentGame.id);
    if (game) {
      metadata = {
        title: `${game.name} | Free Online Game | Playroom`,
        description: `Play ${game.name}: ${game.description} Free in your browser, with no sign-up needed.`
      };
    }
  } else if (route === "result" && lastResult) {
    const game = gameById(lastResult.game);
    if (game) {
      metadata = {
        title: `${game.name} Results | Playroom`,
        description: `See your ${game.name} score and accuracy, then choose another free Playroom game.`
      };
    }
  }

  document.title = metadata.title;
  document.querySelector('meta[name="description"]').content = metadata.description;
  document.querySelector('meta[property="og:title"]').content = metadata.title;
  document.querySelector('meta[property="og:description"]').content = metadata.description;
  document.querySelector('meta[name="twitter:title"]').content = metadata.title;
  document.querySelector('meta[name="twitter:description"]').content = metadata.description;
}

function resultFor(gameId) {
  return state.results.find((result) => result.game === gameId);
}

function bestScore(gameId) {
  return state.results
    .filter((result) => result.game === gameId)
    .reduce((best, result) => Math.max(best, Number(result.score) || 0), 0);
}

function notify(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  window.clearTimeout(toastId);
  toastId = window.setTimeout(() => toast.remove(), 4200);
}

function persist() {
  const saved = saveState(state);
  if (!saved) notify("Progress could not be saved. Check your browser storage settings.");
  return saved;
}

function dailyComplete() {
  return state.daily.date === localDateKey() && state.daily.completed;
}

function navMarkup() {
  return NAV_ITEMS.map((item) => `
    <button class="nav-link" data-route="${item.route}" aria-current="${route === item.route ? "page" : "false"}">
      <span class="nav-icon" aria-hidden="true">${item.icon}</span>${item.label}
    </button>
  `).join("");
}

function headerMarkup() {
  return `
    <header class="site-header">
      <div class="header-inner">
        <button class="brand" data-route="home" aria-label="Playroom home">
          <span class="brand-mark" aria-hidden="true">✦</span><span>playroom</span>
        </button>
        <nav class="primary-nav" aria-label="Main navigation">${navMarkup()}</nav>
        <div class="header-actions">
          <button class="sound-button" data-action="toggle-sound" aria-pressed="${state.settings.sound}" aria-label="Sound ${state.settings.sound ? "on" : "off"}">
            ${state.settings.sound ? "🔊 Sound" : "🔇 Sound"}
          </button>
          <button class="profile-button" data-route="profile" aria-label="Edit player profile">
            <span class="profile-avatar" aria-hidden="true">${escapeHTML(state.profile.avatar)}</span>
            <span>${escapeHTML(state.profile.name || "Player")}</span>
          </button>
        </div>
      </div>
    </header>`;
}

function dailyCardMarkup() {
  const completed = dailyComplete();
  const dailyResult = completed ? state.results.find((result) => result.game === "pattern-quest" && result.date === localDateKey()) : null;
  return `
    <div class="daily-card">
      <div><p class="eyebrow">Today's little challenge</p>
        <h3>${completed ? "Challenge complete!" : "A pattern a day"}</h3>
        <p>${completed ? `You solved today's patterns${dailyResult ? ` and scored ${dailyResult.score} points` : ""}. Come back tomorrow for a new one.` : "Solve 10 patterns and see what you notice."}</p>
      </div>
      <div class="button-row"><span class="daily-mark" aria-hidden="true">${completed ? "🌟" : "🔷"}</span>
        <button class="btn btn-small ${completed ? "btn-secondary" : ""}" data-play="pattern-quest">${completed ? "Play again" : "Play today’s challenge"}</button>
      </div>
    </div>`;
}

function gameCardMarkup(game) {
  const nextLevel = getLevel(game.id, state.results, state.profile.age);
  const best = bestScore(game.id);
  return `
    <button class="game-card tone-${game.tone}" data-play="${game.id}" aria-label="Play ${game.name}. ${game.description}">
      <div class="game-card-top"><span class="game-icon" aria-hidden="true">${game.icon}</span><span class="game-level">Level ${nextLevel}</span></div>
      <h3>${game.name}</h3><p>${game.description}</p>
      <div class="game-card-foot"><span class="game-skill">${game.skill}${best ? ` · Best ${best}` : ""}</span><span class="game-arrow" aria-hidden="true">→</span></div>
    </button>`;
}

function homePage() {
  const recent = state.results.slice(0, 3);
  const categories = CATEGORIES.map((category) => `
    <button class="category-card" data-filter-category="${category.id}">
      <span aria-hidden="true">${category.icon}</span><strong>${category.name}</strong><small>${category.description}</small>
    </button>
  `).join("");
  return `
    <div class="page-wrap">
      <section class="home-hero" aria-labelledby="welcome-title">
        <div>
          <span class="hero-note">A little play, a lot to explore</span>
          <h1 id="welcome-title">Play. Think.<br>Discover.</h1>
          <p>Short, fun challenges for memory, focus, patterns, logic and problem solving.</p>
          <div class="button-row"><button class="btn" data-route="games">Start playing <span aria-hidden="true">→</span></button><button class="btn btn-secondary" data-route="progress">My progress</button></div>
          <div class="hero-facts"><span>✦ 10 games to explore</span><span>☀ Made for ages 5–12</span></div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="hero-spark spark-one">✦</span><span class="hero-spark spark-two">✳</span>
          <svg class="fox-illustration" viewBox="0 0 280 250" role="presentation">
            <path class="fox-book" d="M54 181 Q99 164 140 184 Q181 164 226 181 L219 222 Q179 209 140 229 Q101 209 61 222 Z"/>
            <path class="fox-page" d="M65 187 Q102 174 137 192 L137 218 Q103 201 64 214 Z"/>
            <path class="fox-page" d="M143 192 Q178 174 215 187 L216 214 Q177 201 143 218 Z"/>
            <path class="fox-head" d="M78 93 L62 39 L111 65 Q140 53 169 65 L218 39 L202 98 Q216 116 211 140 Q201 179 140 183 Q79 179 69 140 Q64 116 78 93 Z"/>
            <path class="fox-ear" d="M72 55 L101 72 L84 105 Z"/>
            <path class="fox-ear" d="M208 55 L179 72 L196 105 Z"/>
            <path class="fox-cheek" d="M80 119 Q101 105 121 124 Q127 140 140 146 Q153 140 159 124 Q180 105 200 119 Q194 158 140 168 Q86 158 80 119 Z"/>
            <path class="fox-eye" d="M104 111 Q111 106 118 111 M162 111 Q169 106 176 111"/>
            <path class="fox-smile" d="M127 139 Q133 146 140 139 Q147 146 153 139"/>
            <circle class="fox-nose" cx="140" cy="134" r="4"/>
            <path class="fox-page-line" d="M83 198 Q106 193 126 202 M157 202 Q178 193 199 198"/>
          </svg>
          <span class="hero-sticker">Let’s play!</span>
        </div>
      </section>

      <section class="section" aria-label="Game categories"><div class="category-grid">${categories}</div></section>
      <section class="section" aria-label="Daily challenge">${dailyCardMarkup()}</section>

      <section class="section">
        <div class="section-heading"><div><p class="eyebrow">Pick a little challenge</p><h2>Ready when you are</h2></div>
          <button class="btn btn-secondary btn-small" data-route="games">See all games</button>
        </div>
        <div class="game-grid">${GAMES.slice(0, 4).map(gameCardMarkup).join("")}</div>
      </section>

      <section class="section">
        <div class="section-heading"><div><p class="eyebrow">Your playroom</p><h2>A little progress, at a time</h2></div><button class="btn btn-quiet btn-small" data-route="progress">See progress →</button></div>
        ${recent.length ? `<div class="panel results-list">${recent.map(resultRowMarkup).join("")}</div>` : `
          <div class="panel empty-state"><div class="empty-icon" aria-hidden="true">🌱</div><h3>Your story starts here</h3><p>Play a game and your recent scores will show up here.</p><button class="btn btn-small" data-route="games">Choose a game</button></div>`}
      </section>
      <footer class="site-footer">Playroom is made for curious minds. Play at your own pace.</footer>
    </div>`;
}

function gamesPage() {
  const filters = [{ id: "all", name: "All games", icon: "✨" }, ...CATEGORIES];
  const filtered = gameFilter === "all" ? GAMES : GAMES.filter((game) => game.category === gameFilter);
  return `
    <div class="page-wrap">
      <div class="page-intro"><p class="eyebrow">Choose your next game</p><h1>Games to play</h1><p>Each one is a short way to practice a skill. Pick whatever looks fun.</p></div>
      <div class="category-pills" aria-label="Filter games">${filters.map((filter) => `
        <button class="category-pill" data-filter="${filter.id}" aria-pressed="${gameFilter === filter.id}">${filter.icon} ${filter.name}</button>
      `).join("")}</div>
      <section class="section"><div class="game-grid">${filtered.map(gameCardMarkup).join("")}</div></section>
      <footer class="site-footer">No sign-up needed. Your scores stay on this device.</footer>
    </div>`;
}

function resultRowMarkup(result) {
  const game = gameById(result.game);
  if (!game) return "";
  return `<div class="result-row">
    <div class="result-name"><span class="game-icon tone-${game.tone}" aria-hidden="true">${game.icon}</span><span><strong>${game.name}</strong><small>${formatDate(result.date)} · Level ${result.level}</small></span></div>
    <span class="result-score">${result.score} pts</span>
  </div>`;
}

function streakLength(results) {
  const days = [...new Set(results.map((result) => result.date))].sort().reverse();
  if (!days.length) return 0;
  const today = new Date();
  const todayKey = localDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (days[0] !== todayKey && days[0] !== localDateKey(yesterday)) return 0;
  let count = 0;
  let expected = new Date(`${days[0]}T12:00:00`);
  for (const day of days) {
    if (day !== localDateKey(expected)) break;
    count += 1;
    expected.setDate(expected.getDate() - 1);
  }
  return count;
}

function summaryStats() {
  const total = state.results.length;
  const average = total ? Math.round(state.results.reduce((sum, item) => sum + item.timeSeconds, 0) / total) : 0;
  return { total, average, streak: streakLength(state.results), badges: Math.floor(total / 3) };
}

function skillProgressMarkup() {
  return CATEGORIES.map((category) => {
    const categoryGames = GAMES.filter((game) => game.category === category.id).map((game) => game.id);
    const played = state.results.filter((result) => categoryGames.includes(result.game));
    const average = played.length ? Math.round(played.reduce((sum, item) => sum + item.accuracy, 0) / played.length) : 0;
    return `<div class="panel skill-card">
      <div class="skill-head"><span>${category.icon} ${category.name}</span><span>${played.length ? `${average}% practice accuracy` : "Not played yet"}</span></div>
      <div class="progress-track" role="progressbar" aria-label="${category.name} practice activity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${average}"><div class="progress-fill" style="width:${average}%"></div></div>
      <div class="progress-caption">${played.length ? `${played.length} ${played.length === 1 ? "game" : "games"} played` : "Try a game to begin"}</div>
    </div>`;
  }).join("");
}

function progressPage() {
  const stats = summaryStats();
  const recent = state.results.slice(0, 8);
  return `
    <div class="page-wrap">
      <div class="page-intro"><p class="eyebrow">Your playroom</p><h1>Your progress</h1><p>Little by little, one game at a time.</p></div>
      <div class="stat-grid">
        <div class="panel stat-card"><span>Games played</span><strong>${stats.total}</strong></div>
        <div class="panel stat-card"><span>Average session</span><strong>${stats.total ? formatTime(stats.average) : "—"}</strong></div>
        <div class="panel stat-card"><span>Play streak</span><strong>${stats.streak ? `${stats.streak} ${stats.streak === 1 ? "day" : "days"}` : "—"}</strong></div>
        <div class="panel stat-card"><span>Little badges</span><strong>⭐ ${stats.badges}</strong></div>
      </div>
      <section class="section"><div class="section-heading"><div><p class="eyebrow">Skills in your games</p><h2>What you've been practicing</h2></div></div>
        <div class="progress-grid">${skillProgressMarkup()}</div>
      </section>
      <section class="section"><div class="section-heading"><div><p class="eyebrow">Keep exploring</p><h2>Recent games</h2></div></div>
        ${recent.length ? `<div class="panel results-list">${recent.map(resultRowMarkup).join("")}</div>` : `
          <div class="panel empty-state"><div class="empty-icon" aria-hidden="true">🪴</div><h3>No games played yet</h3><p>Pick a game and start your first challenge!</p><button class="btn btn-small" data-route="games">Find a game</button></div>`}
      </section>
    </div>`;
}

function parentPage() {
  const stats = summaryStats();
  const time = stats.total ? formatTime(stats.average) : "—";
  const counts = new Map();
  state.results.forEach((result) => counts.set(result.game, (counts.get(result.game) || 0) + 1));
  const favoriteId = [...counts.entries()].sort((left, right) => right[1] - left[1])[0];
  const favorite = favoriteId ? gameById(favoriteId[0]) : null;
  const recent = state.results.slice(0, 10);
  return `
    <div class="page-wrap">
      <div class="page-intro"><p class="eyebrow">For grown-ups</p><h1>Practice at a glance</h1><p>A calm overview of games played on this device.</p></div>
      <div class="parent-note">These are records of game activity, not a measure of a child's development. Games offer a playful way to practice different skills.</div>
      <section class="section"><div class="stat-grid">
        <div class="panel stat-card"><span>Games played</span><strong>${stats.total}</strong></div>
        <div class="panel stat-card"><span>Average session</span><strong>${time}</strong></div>
        <div class="panel stat-card"><span>Favorite game</span><strong>${favorite ? `${favorite.icon} ${favorite.name}` : "—"}</strong></div>
        <div class="panel stat-card"><span>Sessions this week</span><strong>${state.results.filter((result) => {
          const date = new Date(`${result.date}T12:00:00`);
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return date >= new Date(weekAgo.toDateString());
        }).length}</strong></div>
      </div></section>
      <section class="section"><div class="section-heading"><div><p class="eyebrow">Skills practiced</p><h2>Activity by game category</h2></div></div>
        <div class="progress-grid">${skillProgressMarkup()}</div>
      </section>
      <section class="section"><div class="section-heading"><div><p class="eyebrow">Recent play</p><h2>Recent scores</h2></div></div>
        ${recent.length ? `<div class="panel results-list">${recent.map(resultRowMarkup).join("")}</div>` : `<div class="panel empty-state"><div class="empty-icon" aria-hidden="true">🧩</div><h3>No activity yet</h3><p>Recent games and scores will appear here after a challenge.</p></div>`}
      </section>
    </div>`;
}

function dailyPage() {
  const completed = dailyComplete();
  const dailyResult = completed ? state.results.find((result) => result.game === "pattern-quest" && result.date === localDateKey()) : null;
  return `
    <div class="page-wrap">
      <div class="page-intro"><p class="eyebrow">A small daily challenge</p><h1>Today's patterns</h1><p>Ten quick puzzles. Take your time and look for the rule.</p></div>
      <section class="daily-card"><div><p class="eyebrow">${completed ? "All done for today" : "Today's challenge"}</p>
        <h3>${completed ? "You spotted the patterns!" : "Can you solve 10 patterns?"}</h3>
        <p>${completed ? `Today's score: ${dailyResult ? `${dailyResult.score} points` : "complete"}. You can play again whenever you like.` : "Try colors, shapes and number sequences."}</p>
      </div><span class="daily-mark" aria-hidden="true">${completed ? "🌟" : "🔷"}</span></section>
      <div class="section button-row"><button class="btn" data-play="pattern-quest">${completed ? "Play again" : "Play today's challenge"} <span aria-hidden="true">→</span></button></div>
    </div>`;
}

function profilePage() {
  const avatarButtons = AVATARS.map((avatar) => `
    <button type="button" class="avatar-choice" data-avatar="${avatar}" aria-label="Choose ${avatar}" aria-pressed="${profileDraftAvatar === avatar}">${avatar}</button>
  `).join("");
  return `
    <div class="page-wrap">
      <div class="page-intro"><p class="eyebrow">Your little corner</p><h1>Player profile</h1><p>Only a name, age and avatar. No account needed.</p></div>
      <form class="panel profile-form" id="profile-form">
        <label class="form-field">Player name <input name="name" maxlength="18" value="${escapeHTML(state.profile.name)}" autocomplete="off" required></label>
        <label class="form-field">Age <select name="age">${Array.from({ length: 8 }, (_, index) => index + 5).map((age) => `<option value="${age}" ${Number(state.profile.age) === age ? "selected" : ""}>${age} years old</option>`).join("")}</select></label>
        <fieldset class="form-field" style="border:0;padding:0;margin:0"><legend>Pick an avatar</legend><div class="avatar-options">${avatarButtons}</div></fieldset>
        <div class="button-row"><button class="btn" type="submit">Save player</button><button class="btn btn-secondary" type="button" data-route="home">Cancel</button></div>
      </form>
      <p class="muted" style="margin-top:14px;font-size:.88rem">Your profile and scores stay in this browser on this device.</p>
    </div>`;
}

function gameShell() {
  if (!currentGame) return homePage();
  const metadata = gameById(currentGame.id);
  const time = formatTime((Date.now() - currentGame.startedAt) / 1000);
  const stats = getGameStats(currentGame);
  return `
    <div class="game-page">
      <div class="game-topbar">
        <button class="btn btn-secondary btn-small" data-action="leave-game"><span aria-hidden="true">←</span> Games</button>
        <div class="game-title-block"><span class="game-icon tone-${metadata.tone}" aria-hidden="true">${metadata.icon}</span><div><h1>${metadata.name}</h1><p>Level ${currentGame.level} of ${MAX_LEVEL} · ${metadata.skill}</p></div></div>
        <span class="game-stat">⭐ ${currentGame.level}</span>
      </div>
      <div class="game-stats"><span class="game-stat">⏱ <span data-time>${time}</span></span>${stats ? `<span class="game-stat">${escapeHTML(stats)}</span>` : ""}</div>
      <section class="panel game-board" aria-label="${metadata.name} game area">${renderGameContent(currentGame)}</section>
      <div class="game-footer"><span class="muted" style="font-size:.84rem">Take your time. You can try again anytime.</span><button class="btn btn-quiet btn-small" data-action="restart-game">Restart</button></div>
    </div>`;
}

function resultPage() {
  if (!lastResult) return progressPage();
  const metadata = gameById(lastResult.game);
  const best = bestScore(lastResult.game);
  const praise = lastResult.accuracy >= 90 ? "Great noticing!" : lastResult.accuracy >= 65 ? "Nice work!" : "Good try! Every round is practice.";
  return `
    <div class="page-wrap">
      <section class="panel game-results">
        <div class="result-celebration" aria-hidden="true">${lastResult.accuracy >= 80 ? "🌟" : "🎈"}</div>
        <p class="eyebrow">${metadata.name} · Level ${lastResult.level}</p><h1>${praise}</h1>
        <p>You finished the challenge. Want to give it another go?</p>
        <div class="score-big">${lastResult.score}<span style="font-size:1rem;letter-spacing:0"> points</span></div>
        <div class="result-stats">
          <div class="result-stat"><strong>${lastResult.accuracy}%</strong><span>Accuracy</span></div>
          <div class="result-stat"><strong>${formatTime(lastResult.timeSeconds)}</strong><span>Time</span></div>
          <div class="result-stat"><strong>${best}</strong><span>Best score</span></div>
        </div>
        <div class="button-row"><button class="btn" data-play="${lastResult.game}" data-level="${lastResult.level}">Play again</button><button class="btn btn-secondary" data-route="games">Choose another game</button><button class="btn btn-quiet" data-route="progress">My progress</button></div>
      </section>
    </div>`;
}

function pageMarkup() {
  if (route === "games") return gamesPage();
  if (route === "progress") return progressPage();
  if (route === "daily") return dailyPage();
  if (route === "parent") return parentPage();
  if (route === "profile") return profilePage();
  if (route === "game") return gameShell();
  if (route === "result") return resultPage();
  return homePage();
}

function render() {
  window.clearInterval(timerId);
  updatePageMetadata();
  const warning = getStorageWarning();
  app.innerHTML = `
    <div class="app-shell">
      ${headerMarkup()}
      ${warning ? `<div class="page-wrap notice" role="status">${escapeHTML(warning)}</div>` : ""}
      <main id="main-content" tabindex="-1">${pageMarkup()}</main>
    </div>`;
  if (route === "game" && currentGame && !currentGame.finished) {
    timerId = window.setInterval(() => {
      const timeElement = document.querySelector("[data-time]");
      if (timeElement && currentGame) timeElement.textContent = formatTime((Date.now() - currentGame.startedAt) / 1000);
    }, 1000);
  }
}

function leaveCurrentGame() {
  if (route === "game" && currentGame && !currentGame.finished) {
    const leave = window.confirm("Leave this game? This round won't be saved.");
    if (!leave) return false;
  }
  currentGame = null;
  return true;
}

function goTo(nextRoute) {
  if (route === "game" && nextRoute !== "game" && !leaveCurrentGame()) return;
  if (nextRoute === "profile") profileDraftAvatar = state.profile.avatar;
  route = nextRoute;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function startGame(id, selectedLevel) {
  if (!gameById(id)) return;
  if (route === "game" && !leaveCurrentGame()) return;
  const level = Math.max(1, Math.min(MAX_LEVEL, Number(selectedLevel) || getLevel(id, state.results, state.profile.age)));
  currentGame = createGame(id, level);
  lastResult = null;
  route = "game";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function completeGame() {
  if (!currentGame || currentGame.finished === false) return;
  const accuracy = Math.round(gameAccuracy(currentGame));
  const timeSeconds = Math.max(1, Math.round((Date.now() - currentGame.startedAt) / 1000));
  const record = {
    game: currentGame.id,
    level: currentGame.level,
    score: scoreGame(currentGame.level, accuracy),
    accuracy,
    timeSeconds,
    attempts: currentGame.attempts,
    completed: true,
    date: localDateKey()
  };
  state.results.unshift(record);
  state.results = state.results.slice(0, 300);
  if (record.game === "pattern-quest") {
    if (state.daily.date !== record.date) state.daily = { date: record.date, completed: true, score: record.score };
    else {
      state.daily.completed = true;
      state.daily.score = Math.max(Number(state.daily.score) || 0, record.score);
    }
  }
  persist();
  lastResult = record;
  route = "result";
  playSound("complete", state.settings.sound);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function performGameAction(action, value = "", index = -1) {
  if (!currentGame) return;
  const game = currentGame;
  const outcome = handleGameAction(game, action, value, index);
  if (!outcome.changed) return;
  if (outcome.sound) playSound(outcome.sound, state.settings.sound);
  if (game.finished) {
    completeGame();
    return;
  }
  render();
  if (outcome.delay) {
    window.setTimeout(() => {
      if (currentGame !== game || route !== "game") return;
      game.cards.forEach((card) => { if (!card.matched) card.open = false; });
      game.locked = false;
      render();
    }, outcome.delay);
  }
}

app.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.dataset.route) {
    goTo(target.dataset.route);
    return;
  }
  if (target.dataset.play) {
    startGame(target.dataset.play, target.dataset.level);
    return;
  }
  if (target.dataset.filter) {
    gameFilter = target.dataset.filter;
    route = "games";
    render();
    return;
  }
  if (target.dataset.filterCategory) {
    gameFilter = target.dataset.filterCategory;
    route = "games";
    render();
    return;
  }
  if (target.dataset.avatar) {
    profileDraftAvatar = target.dataset.avatar;
    app.querySelectorAll(".avatar-choice").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.avatar === profileDraftAvatar));
    });
    return;
  }
  if (target.dataset.action === "toggle-sound") {
    state.settings.sound = !state.settings.sound;
    persist();
    if (state.settings.sound) playSound("tap", true);
    render();
    return;
  }

  const action = target.dataset.action;
  if (!action) return;
  if (action === "leave-game") {
    if (leaveCurrentGame()) {
      route = "games";
      render();
    }
    return;
  }
  if (action === "restart-game") {
    if (currentGame) startGame(currentGame.id, currentGame.level);
    return;
  }
  performGameAction(action, target.dataset.value || "", Number(target.dataset.index));
});

app.addEventListener("submit", (event) => {
  if (event.target.id !== "profile-form") return;
  event.preventDefault();
  const formData = new FormData(event.target);
  const name = String(formData.get("name") || "").trim().slice(0, 18);
  const age = Math.max(5, Math.min(12, Number(formData.get("age")) || 8));
  if (!name) {
    notify("Add a player name to save this profile.");
    return;
  }
  state.profile = { name, age, avatar: profileDraftAvatar };
  persist();
  route = "home";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.addEventListener("keydown", (event) => {
  if (route !== "game" || !currentGame || currentGame.id !== "maze-master") return;
  const direction = { ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", ArrowLeft: "left" }[event.key];
  if (!direction) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  event.preventDefault();
  performGameAction("move", direction);
});

render();
