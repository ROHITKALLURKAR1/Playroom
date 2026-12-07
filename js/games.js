export const CATEGORIES = [
  { id: "memory", name: "Memory", icon: "🧠", description: "Remember it. Match it." },
  { id: "pattern", name: "Patterns", icon: "🔷", description: "What comes next?" },
  { id: "visual", name: "Visual", icon: "👁️", description: "Look closely." },
  { id: "logic", name: "Logic", icon: "🧩", description: "Think it through." },
  { id: "math", name: "Math", icon: "🔢", description: "Numbers can be fun." },
  { id: "focus", name: "Focus", icon: "🎯", description: "Find what you need." }
];

export const GAMES = [
  { id: "memory-match", name: "Memory Match", category: "memory", categoryName: "Memory", skill: "Remembering", icon: "🃏", description: "Flip cards and find every pair.", tone: "memory", instructions: "Flip two cards at a time. Find all the matching pairs." },
  { id: "pattern-quest", name: "Pattern Quest", category: "pattern", categoryName: "Patterns", skill: "Pattern recognition", icon: "🔷", description: "Spot the rule and pick what comes next.", tone: "pattern", instructions: "Look at the pattern. What should come next?" },
  { id: "find-difference", name: "Find the Difference", category: "visual", categoryName: "Visual", skill: "Visual observation", icon: "🔎", description: "Compare two pictures and spot changes.", tone: "visual", instructions: "Look at both pictures. Tap each changed tile on the right." },
  { id: "logic-blocks", name: "Logic Blocks", category: "logic", categoryName: "Logic", skill: "Planning", icon: "🧩", description: "Build a path from start to finish.", tone: "logic", instructions: "Add arrow blocks to make a path from the fox to the flag." },
  { id: "number-ninja", name: "Number Ninja", category: "math", categoryName: "Math", skill: "Mental mathematics", icon: "🥷", description: "Solve quick number challenges.", tone: "math", instructions: "Choose the answer that makes the number challenge right." },
  { id: "focus-finder", name: "Focus Finder", category: "focus", categoryName: "Focus", skill: "Selective attention", icon: "🎯", description: "Find every object that fits the clue.", tone: "focus", instructions: "Read the clue, then tap every matching object." },
  { id: "maze-master", name: "Maze Master", category: "logic", categoryName: "Logic", skill: "Spatial reasoning", icon: "🧭", description: "Find a clear path through the maze.", tone: "maze", instructions: "Guide the fox through the maze to the flag." },
  { id: "sequence-builder", name: "Sequence Builder", category: "pattern", categoryName: "Patterns", skill: "Ordering", icon: "🪜", description: "Put the pieces in the right order.", tone: "sequence", instructions: "Move the pieces until they are in the right order." },
  { id: "word-builder", name: "Word Builder", category: "pattern", categoryName: "Patterns", skill: "Word recognition", icon: "🔤", description: "Unscramble letters to reveal a word.", tone: "pattern", instructions: "Look at the mixed-up letters and choose the word they spell." },
  { id: "odd-one-out", name: "Odd One Out", category: "focus", categoryName: "Focus", skill: "Visual attention", icon: "🕵️", description: "Find the objects that don't match.", tone: "focus", instructions: "Tap every object that is different from the others." }
];

const EMOJIS = ["🍎", "🍋", "🐸", "🌙", "⭐", "🐙", "🍓", "🚀", "🐳", "🦊", "🌼", "🎈", "🍉", "🐢", "🧁", "🦋"];
const DIRECTIONS = [
  { id: "up", icon: "⬆️", dr: -1, dc: 0, wall: 0, opposite: 2 },
  { id: "right", icon: "➡️", dr: 0, dc: 1, wall: 1, opposite: 3 },
  { id: "down", icon: "⬇️", dr: 1, dc: 0, wall: 2, opposite: 0 },
  { id: "left", icon: "⬅️", dr: 0, dc: -1, wall: 3, opposite: 1 }
];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function shuffle(items) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function createMaze(size, seed) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const cells = Array.from({ length: size * size }, () => ({ walls: [true, true, true, true], visited: false }));
  const stack = [0];
  cells[0].visited = true;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const row = Math.floor(current / size);
    const column = current % size;
    const neighbors = DIRECTIONS.map((direction) => ({
      direction,
      row: row + direction.dr,
      column: column + direction.dc
    })).filter((item) =>
      item.row >= 0 && item.row < size &&
      item.column >= 0 && item.column < size &&
      !cells[item.row * size + item.column].visited
    );

    if (!neighbors.length) {
      stack.pop();
      continue;
    }

    const next = neighbors[Math.floor(random() * neighbors.length)];
    const nextIndex = next.row * size + next.column;
    cells[current].walls[next.direction.wall] = false;
    cells[nextIndex].walls[next.direction.opposite] = false;
    cells[nextIndex].visited = true;
    stack.push(nextIndex);
  }

  return cells;
}

function solveMaze(cells, size) {
  const start = 0;
  const goal = size * size - 1;
  const queue = [start];
  const previous = new Map([[start, null]]);
  const previousDirection = new Map();
  for (let index = 0; index < queue.length; index += 1) {
    const cellIndex = queue[index];
    if (cellIndex === goal) break;
    const row = Math.floor(cellIndex / size);
    const column = cellIndex % size;
    for (const direction of DIRECTIONS) {
      const nextRow = row + direction.dr;
      const nextColumn = column + direction.dc;
      if (nextRow < 0 || nextRow >= size || nextColumn < 0 || nextColumn >= size || cells[cellIndex].walls[direction.wall]) continue;
      const nextIndex = nextRow * size + nextColumn;
      if (previous.has(nextIndex)) continue;
      previous.set(nextIndex, cellIndex);
      previousDirection.set(nextIndex, direction.id);
      queue.push(nextIndex);
    }
  }
  const path = [];
  let cursor = goal;
  while (cursor !== start && previous.has(cursor)) {
    path.unshift(previousDirection.get(cursor));
    cursor = previous.get(cursor);
  }
  return path;
}

function newPattern(level) {
  const sets = [
    [
      { sequence: ["🔵", "🟡", "🔵", "🟡"], answer: "🔵", options: ["🔵", "🟡", "🟢", "🔺"] },
      { sequence: ["🐸", "🐸", "⭐", "🐸", "🐸"], answer: "⭐", options: ["🐸", "⭐", "🌙", "🍎"] },
      { sequence: ["🔺", "🔵", "🔺", "🔵"], answer: "🔺", options: ["🔺", "🔵", "🟡", "🟩"] }
    ],
    [
      { sequence: ["🔺", "🟦", "⚪", "🔺", "🟦"], answer: "⚪", options: ["⚪", "🔺", "🟦", "⭐"] },
      { sequence: ["🍎", "🍋", "🍇", "🍎", "🍋"], answer: "🍇", options: ["🍇", "🍋", "🍎", "🍓"] },
      { sequence: ["⬆️", "➡️", "⬇️", "⬅️", "⬆️"], answer: "➡️", options: ["➡️", "⬇️", "⬅️", "⬆️"] }
    ],
    [
      { sequence: ["2", "4", "6", "8"], answer: "10", options: ["9", "10", "12", "14"] },
      { sequence: ["5", "10", "15"], answer: "20", options: ["18", "19", "20", "25"] },
      { sequence: ["3", "6", "12", "24"], answer: "48", options: ["36", "42", "48", "30"] }
    ],
    [
      { sequence: ["1", "3", "6", "10"], answer: "15", options: ["12", "14", "15", "16"] },
      { sequence: ["20", "17", "14", "11"], answer: "8", options: ["7", "8", "9", "10"] },
      { sequence: ["2", "5", "11", "23"], answer: "47", options: ["45", "46", "47", "48"] }
    ],
    [
      { sequence: ["small red circle", "large blue square", "small red circle", "large blue square"], answer: "small red circle", options: ["small red circle", "large blue square", "small blue circle", "large red square"] },
      { sequence: ["🔴", "🔵🔵", "🔴🔴🔴", "🔵🔵🔵🔵"], answer: "🔴🔴🔴🔴🔴", options: ["🔴🔴🔴🔴🔴", "🔵🔵🔵🔵🔵", "🔴🔴🔴", "🔵🔵🔵"] },
      { sequence: ["1", "2", "4", "7", "11"], answer: "16", options: ["14", "15", "16", "17"] }
    ]
  ];
  if (level <= 5) {
    const set = sets[level - 1];
    return set[Math.floor(Math.random() * set.length)];
  }

  const stage = Math.min(4, Math.floor((level - 1) / 20));
  const sequenceLength = 4 + stage;
  const sequence = [];
  let answer;
  if (stage === 0) {
    const start = 2 + Math.floor(Math.random() * 8);
    const step = 2 + Math.floor(Math.random() * 5);
    for (let index = 0; index < sequenceLength; index += 1) sequence.push(start + step * index);
    answer = start + step * sequenceLength;
  } else if (stage === 1) {
    const start = 1 + Math.floor(Math.random() * 8);
    const firstStep = 1 + Math.floor(Math.random() * 4);
    const secondStep = firstStep + 2;
    let value = start;
    for (let index = 0; index < sequenceLength; index += 1) {
      sequence.push(value);
      value += index % 2 ? secondStep : firstStep;
    }
    answer = value;
  } else if (stage === 2) {
    const start = 2 + Math.floor(Math.random() * 3);
    const factor = 2 + Math.floor(Math.random() * 2);
    let value = start;
    for (let index = 0; index < sequenceLength; index += 1) {
      sequence.push(value);
      value *= factor;
    }
    answer = value;
  } else if (stage === 3) {
    const offset = Math.floor(Math.random() * 4);
    for (let index = 1; index <= sequenceLength; index += 1) sequence.push(index * index + offset);
    answer = (sequenceLength + 1) ** 2 + offset;
  } else {
    sequence.push(1, 2);
    while (sequence.length < sequenceLength) sequence.push(sequence[sequence.length - 1] + sequence[sequence.length - 2]);
    answer = sequence[sequence.length - 1] + sequence[sequence.length - 2];
  }

  const gaps = [1, 2, 3, 5, 7].map((gap) => Math.max(0, answer + gap));
  const options = shuffle([...new Set([answer, ...gaps, Math.max(0, answer - 1)])].slice(0, 4).map(String));
  return { sequence: sequence.map(String), answer: String(answer), options };
}

function newNumberQuestion(level) {
  const choose = (items) => items[Math.floor(Math.random() * items.length)];
  let a;
  let b;
  let answer;
  let prompt;
  if (level > 5) {
    const stage = Math.min(4, Math.floor((level - 6) / 19));
    if (stage === 0) {
      const limit = 15 + Math.floor((level - 6) / 2);
      a = 1 + Math.floor(Math.random() * limit);
      b = 1 + Math.floor(Math.random() * limit);
      if (Math.random() < 0.5) {
        answer = a + b;
        prompt = `${a} + ${b} = ?`;
      } else {
        if (b > a) [a, b] = [b, a];
        answer = a - b;
        prompt = `${a} − ${b} = ?`;
      }
    } else if (stage === 1) {
      const limit = 8 + Math.floor((level - 25) / 5);
      a = 2 + Math.floor(Math.random() * limit);
      b = 2 + Math.floor(Math.random() * limit);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
    } else if (stage === 2) {
      b = 2 + Math.floor(Math.random() * 11);
      answer = 2 + Math.floor(Math.random() * 18);
      a = b * answer;
      prompt = `${a} ÷ ${b} = ?`;
    } else if (stage === 3) {
      a = 3 + Math.floor(Math.random() * 10);
      b = 2 + Math.floor(Math.random() * 9);
      const extra = 5 + Math.floor(Math.random() * 20);
      answer = a * b + extra;
      prompt = `${a} × ${b} + ${extra} = ?`;
    } else {
      a = 5 + Math.floor(Math.random() * 12);
      b = 3 + Math.floor(Math.random() * 10);
      const subtract = 1 + Math.floor(Math.random() * Math.min(20, a * b - 1));
      answer = a * b - subtract;
      prompt = `${a} × ${b} − ${subtract} = ?`;
    }
  } else if (level === 1) {
    a = 1 + Math.floor(Math.random() * 5);
    b = 1 + Math.floor(Math.random() * (10 - a));
    answer = a + b;
    prompt = `${a} + ${b} = ?`;
  } else if (level === 2) {
    if (Math.random() < 0.5) {
      a = 6 + Math.floor(Math.random() * 15);
      b = 1 + Math.floor(Math.random() * Math.min(a, 10));
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
    } else {
      a = 4 + Math.floor(Math.random() * 16);
      b = 2 + Math.floor(Math.random() * 15);
      answer = Math.max(a, b);
      prompt = `Which number is greater: ${a} or ${b}?`;
    }
  } else if (level === 3) {
    if (Math.random() < 0.5) {
      a = 2 + Math.floor(Math.random() * 9);
      b = 2 + Math.floor(Math.random() * 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
    } else {
      a = 3 + Math.floor(Math.random() * 12);
      b = 2 + Math.floor(Math.random() * 12);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
    }
  } else if (level === 4) {
    if (Math.random() < 0.5) {
      b = 2 + Math.floor(Math.random() * 9);
      answer = 2 + Math.floor(Math.random() * 9);
      a = b * answer;
      prompt = `${a} ÷ ${b} = ?`;
    } else {
      a = 12 + Math.floor(Math.random() * 25);
      b = 5 + Math.floor(Math.random() * 20);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
    }
  } else {
    const operation = choose(["×", "+", "−"]);
    a = operation === "×" ? 6 + Math.floor(Math.random() * 7) : 25 + Math.floor(Math.random() * 50);
    b = operation === "×" ? 3 + Math.floor(Math.random() * 8) : 8 + Math.floor(Math.random() * 35);
    answer = operation === "×" ? a * b : operation === "+" ? a + b : a - b;
    prompt = `${a} ${operation} ${b} = ?`;
  }

  const options = new Set([answer]);
  const offset = Math.max(5, Math.floor(level / 10));
  while (options.size < 4) options.add(Math.max(0, answer + choose([-5, -3, -2, -1, 1, 2, 3, 5]) * offset));
  return { prompt, answer: String(answer), options: shuffle([...options].map(String)) };
}

function newFocusRound(level) {
  const targets = [
    { icon: "⭐", name: "stars" }, { icon: "🐸", name: "frogs" },
    { icon: "🍎", name: "apples" }, { icon: "🎈", name: "balloons" },
    { icon: "🐢", name: "turtles" }, { icon: "🌙", name: "moons" }
  ];
  const target = targets[Math.floor(Math.random() * targets.length)];
  const count = Math.min(12, 3 + Math.floor((level - 1) / 9));
  const distractors = shuffle(EMOJIS.filter((emoji) => emoji !== target.icon));
  const items = Array.from({ length: Math.min(60, 10 + Math.floor((level - 1) / 2)) }, () =>
    distractors[Math.floor(Math.random() * distractors.length)]);
  const positions = shuffle(items.map((_, index) => index)).slice(0, count);
  positions.forEach((index) => { items[index] = target.icon; });
  return { target, items, targets: positions };
}

function newWordQuestion(level) {
  const wordsByLength = {
    3: ["cat", "dog", "sun", "fox", "sky", "bee"],
    4: ["book", "tree", "star", "moon", "fish", "bird", "frog", "cake"],
    5: ["apple", "grape", "chair", "smile", "train", "plant", "cloud", "tiger"],
    6: ["planet", "friend", "garden", "puzzle", "orange", "rabbit", "candle", "camera"],
    7: ["rainbow", "journey", "blanket", "thunder", "picture", "natural"],
    8: ["dinosaur", "sunshine", "elephant", "birthday", "mountain", "computer"],
    9: ["butterfly", "chocolate", "adventure", "beautiful", "blueberry"],
    10: ["playground", "watermelon", "strawberry", "sunflower", "everything"]
  };
  const length = Math.min(10, 3 + Math.floor((level - 1) / 14));
  const words = wordsByLength[length];
  const answer = words[Math.floor(Math.random() * words.length)];
  const scrambled = shuffle(answer.split(""));
  if (scrambled.join("") === answer) scrambled.push(scrambled.shift());
  const options = shuffle([answer, ...shuffle(words.filter((word) => word !== answer)).slice(0, 3)]);
  return { scrambled: scrambled.join(""), answer, options };
}

function newOddRound(level) {
  const icons = shuffle(EMOJIS);
  const common = icons[0];
  const odd = icons[1];
  const items = Array.from({ length: Math.min(60, 12 + Math.floor((level - 1) / 2)) }, () => common);
  const count = Math.min(4, 1 + Math.floor((level - 1) / 25));
  const targets = shuffle(items.map((_, index) => index)).slice(0, count);
  targets.forEach((index) => { items[index] = odd; });
  return { items, targets };
}

function newSequencePuzzle(level, index) {
  if (level > 5) {
    const count = Math.min(10, 5 + Math.floor((level - 6) / 12));
    const icons = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
    const items = Array.from({ length: count }, (_, order) => ({
      id: `${index}-${order}`,
      icon: icons[order],
      label: `Number ${order + 1}`,
      order
    }));
    return { items: shuffle(items), solution: items.map((item) => item.id) };
  }

  const options = [
    [
      [["🐣", "Hatch", 1], ["🥚", "Egg", 0], ["🐥", "Grow", 2], ["🐔", "Hen", 3]],
      [["🌅", "Morning", 0], ["🌞", "Afternoon", 1], ["🌇", "Evening", 2], ["🌙", "Night", 3]],
      [["🌱", "Sprout", 0], ["🌿", "Seedling", 1], ["🌼", "Flower", 2], ["🌻", "Sunflower", 3]]
    ],
    [
      [["2️⃣", "2", 1], ["4️⃣", "4", 3], ["1️⃣", "1", 0], ["3️⃣", "3", 2], ["5️⃣", "5", 4]],
      [["🥚", "Egg", 0], ["🐛", "Caterpillar", 1], ["🪹", "Cocoon", 2], ["🦋", "Butterfly", 3], ["🌼", "Visit a flower", 4]],
      [["🌱", "Tiny", 0], ["🌳", "Tall", 2], ["🌿", "Growing", 1], ["🌲", "Big", 3], ["🌴", "Giant", 4]]
    ]
  ];
  const pool = options[level < 3 ? 0 : 1];
  const source = pool[index % pool.length];
  const items = source.map(([icon, label, order], itemIndex) => ({ id: `${index}-${itemIndex}`, icon, label, order }));
  return { items: shuffle(items), solution: items.slice().sort((a, b) => a.order - b.order).map((item) => item.id) };
}

export function createGame(id, level) {
  level = Math.max(1, Math.min(100, Math.floor(Number(level) || 1)));
  const game = {
    id, level, startedAt: Date.now(), finished: false, feedback: "", wrong: false,
    attempts: 0, correct: 0, mistakes: 0, moves: 0, locked: false
  };

  if (id === "memory-match") {
    const pairCount = level <= 5 ? [2, 3, 4, 6, 8][level - 1] : Math.min(16, 8 + Math.ceil((level - 5) / 10));
    game.cards = shuffle(EMOJIS.slice(0, pairCount).flatMap((emoji, pair) => [
      { emoji, pair, open: false, matched: false },
      { emoji, pair, open: false, matched: false }
    ]));
    game.matches = 0;
  } else if (id === "pattern-quest" || id === "number-ninja" || id === "word-builder") {
    game.round = 1;
    game.rounds = 10;
    game.question = id === "pattern-quest" ? newPattern(level) : id === "number-ninja" ? newNumberQuestion(level) : newWordQuestion(level);
    game.answered = false;
    game.selected = "";
    game.feedback = "";
  } else if (id === "find-difference") {
    const size = 8 + Math.floor((level - 1) / 3);
    const diffCount = Math.min(13, 1 + Math.floor(level / 8));
    game.columns = Math.min(8, 4 + Math.floor((level - 1) / 20));
    game.left = shuffle(EMOJIS).slice(0, size);
    game.right = game.left.slice();
    game.differences = shuffle(game.left.map((_, index) => index)).slice(0, diffCount);
    game.differences.forEach((index) => {
      const choices = EMOJIS.filter((emoji) => emoji !== game.left[index]);
      game.right[index] = choices[Math.floor(Math.random() * choices.length)];
    });
    game.found = [];
    game.missed = [];
  } else if (id === "logic-blocks" || id === "maze-master") {
    game.size = id === "logic-blocks" ? Math.min(10, 4 + Math.floor((level - 1) / 15)) : Math.min(11, 5 + Math.floor((level - 1) / 15));
    game.maze = createMaze(game.size, id === "logic-blocks" ? 947 + level * 31 : 173 + level * 97);
    game.solution = solveMaze(game.maze, game.size);
    game.position = 0;
    if (id === "logic-blocks") game.program = [];
    else game.path = [];
  } else if (id === "focus-finder") {
    const round = newFocusRound(level);
    game.target = round.target;
    game.items = round.items;
    game.targets = round.targets;
    game.found = [];
    game.missed = [];
  } else if (id === "odd-one-out") {
    const round = newOddRound(level);
    game.items = round.items;
    game.targets = round.targets;
    game.found = [];
    game.missed = [];
  } else if (id === "sequence-builder") {
    game.round = 1;
    game.rounds = Math.min(10, 3 + Math.floor((level - 1) / 12));
    const puzzle = newSequencePuzzle(level, 0);
    game.order = puzzle.items;
    game.solution = puzzle.solution;
    game.feedback = "";
    game.wrong = false;
  }

  return game;
}

function mazeMarkup(game) {
  const cells = game.maze.map((cell, index) => {
    const row = Math.floor(index / game.size);
    const column = index % game.size;
    const classes = ["maze-cell", cell.walls[0] && "wall-n", cell.walls[1] && "wall-e", cell.walls[2] && "wall-s", cell.walls[3] && "wall-w"];
    if (index === 0) classes.push("is-start");
    if (index === game.size * game.size - 1) classes.push("is-goal");
    if (game.position === index) classes.push("has-player");
    const icon = game.position === index ? "🦊" : index === game.size * game.size - 1 ? "🏁" : "";
    return `<div class="${classes.filter(Boolean).join(" ")}" aria-label="Row ${row + 1}, column ${column + 1}">${icon}</div>`;
  }).join("");
  return `<div class="map-board" role="img" aria-label="Maze, ${game.size} by ${game.size}" style="grid-template-columns:repeat(${game.size},minmax(0,1fr))">${cells}</div>`;
}

function renderPatternQuestion(game) {
  const sequence = game.question.sequence.map((item) =>
    `<span class="pattern-token ${item.length > 3 ? "text-token" : ""}">${escapeHTML(item)}</span>`
  ).join("");
  const options = shuffle(game.question.options);
  return `
    <div class="game-center">
      <p class="game-instruction">What comes next?</p>
      <div class="pattern-sequence" aria-label="Pattern">${sequence}<span class="pattern-token">?</span></div>
      <div class="choice-grid">${options.map((option) => choiceButton(game, option)).join("")}</div>
      ${roundFooter(game)}
    </div>`;
}

function renderWordQuestion(game) {
  const options = shuffle(game.question.options);
  return `
    <div class="game-center">
      <p class="game-instruction">Unscramble the letters · Challenge ${game.round} of ${game.rounds}</p>
      <div class="pattern-sequence word-scramble" aria-label="Mixed-up letters">${escapeHTML(game.question.scrambled.split("").join(" · "))}</div>
      <div class="choice-grid">${options.map((option) => choiceButton(game, option)).join("")}</div>
      ${roundFooter(game)}
    </div>`;
}

function choiceButton(game, value) {
  const selected = game.selected === value;
  const correct = game.answered && value === game.question.answer;
  const incorrect = game.answered && selected && !correct;
  const className = correct ? "is-correct" : incorrect ? "is-wrong" : "";
  return `<button class="choice-button ${className}" data-action="answer" data-value="${escapeHTML(value)}" ${game.answered ? "disabled" : ""}>${escapeHTML(value)}</button>`;
}

function roundFooter(game) {
  return `<div>
    <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>
    ${game.answered ? `<button class="btn btn-small" data-action="next-round">${game.round === game.rounds ? "See results" : "Next one"} <span aria-hidden="true">→</span></button>` : ""}
  </div>`;
}

export function renderGameContent(game) {
  switch (game.id) {
    case "memory-match":
      return `
        <p class="game-instruction">Flip two cards. Try to remember where each picture is hiding.</p>
        <div class="memory-grid">${game.cards.map((card, index) => `
          <button class="memory-card ${card.open ? "is-open" : ""} ${card.matched ? "is-matched" : ""}" data-action="flip" data-index="${index}" aria-label="${card.open || card.matched ? card.emoji : "Hidden card"}" ${card.open || card.matched || game.locked ? "disabled" : ""}>${card.open || card.matched ? card.emoji : "?"}</button>
        `).join("")}</div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>`;
    case "pattern-quest":
      return renderPatternQuestion(game);
    case "word-builder":
      return renderWordQuestion(game);
    case "find-difference":
      return `
        <p class="game-instruction">Tap the changed tiles in the picture on the right.</p>
        <div class="difference-scenes">
          <div class="scene-box"><h3>Picture A</h3><div class="scene-grid" style="grid-template-columns:repeat(${game.columns},minmax(0,1fr))">${game.left.map((emoji) => `<div class="scene-tile">${emoji}</div>`).join("")}</div></div>
          <div class="scene-box"><h3>Picture B</h3><div class="scene-grid" style="grid-template-columns:repeat(${game.columns},minmax(0,1fr))">${game.right.map((emoji, index) => `
            <button class="scene-tile ${game.found.includes(index) ? "is-found" : ""} ${game.missed.includes(index) ? "is-missed" : ""}" data-action="spot" data-index="${index}" aria-label="Picture B tile ${index + 1}" ${game.found.includes(index) || game.missed.includes(index) ? "disabled" : ""}>${emoji}${game.found.includes(index) ? '<span class="found-mark" aria-hidden="true">✓</span>' : ""}</button>
          `).join("")}</div></div>
        </div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback || `${game.found.length} of ${game.differences.length} found`)}</p>`;
    case "logic-blocks":
      return `
        <p class="game-instruction">Build a route, then try your blocks. You can edit and try again.</p>
        ${mazeMarkup(game)}
        <div class="program-area">
          <p class="program-label">Your blocks</p>
          <div class="program-list" aria-label="Your move sequence">${game.program.map((direction) => `<span class="program-block">${DIRECTIONS.find((item) => item.id === direction).icon}</span>`).join("") || '<span class="muted">Add a move to begin</span>'}</div>
          <div class="program-controls">${DIRECTIONS.map((direction) => `<button class="icon-button" data-action="add-block" data-value="${direction.id}" aria-label="Add ${direction.id}">${direction.icon}</button>`).join("")}</div>
          <div class="button-row" style="justify-content:center">
            <button class="btn btn-small" data-action="run-program" ${game.program.length ? "" : "disabled"}>Try blocks</button>
            <button class="btn btn-secondary btn-small" data-action="undo-block" ${game.program.length ? "" : "disabled"}>Undo last</button>
            <button class="btn btn-quiet btn-small" data-action="clear-blocks" ${game.program.length ? "" : "disabled"}>Clear</button>
          </div>
        </div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>`;
    case "number-ninja":
      return `
        <div class="game-center">
          <p class="game-instruction">Challenge ${game.round} of ${game.rounds}</p>
          <div class="pattern-sequence">${escapeHTML(game.question.prompt)}</div>
          <div class="choice-grid">${shuffle(game.question.options).map((option) => choiceButton(game, option)).join("")}</div>
          ${roundFooter(game)}
        </div>`;
    case "focus-finder":
      return `
        <p class="game-instruction">Tap all the <strong>${escapeHTML(game.target.name)}</strong> ${game.target.icon} <span class="muted">(${game.found.length} of ${game.targets.length})</span></p>
        <div class="focus-grid">${game.items.map((item, index) => `
          <button class="focus-item ${game.found.includes(index) ? "is-found" : ""}" data-action="focus-item" data-index="${index}" aria-label="${item === game.target.icon ? game.target.name : "Another object"}" ${game.found.includes(index) || game.missed.includes(index) ? "disabled" : ""}>${item}</button>
        `).join("")}</div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>`;
    case "odd-one-out":
      return `
        <p class="game-instruction">Tap every object that doesn't match the others. <span class="muted">(${game.found.length} of ${game.targets.length})</span></p>
        <div class="focus-grid">${game.items.map((item, index) => `
          <button class="focus-item ${game.found.includes(index) ? "is-found" : ""}" data-action="odd-item" data-index="${index}" aria-label="Object ${index + 1}" ${game.found.includes(index) || game.missed.includes(index) ? "disabled" : ""}>${item}</button>
        `).join("")}</div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback || `${game.found.length} of ${game.targets.length} found`)}</p>`;
    case "maze-master":
      return `
        <p class="game-instruction">Use the arrow keys or the big buttons to find the flag.</p>
        ${mazeMarkup(game)}
        <div class="maze-controls" aria-label="Maze movement controls">
          <button class="icon-button up" data-action="move" data-value="up" aria-label="Move up">⬆️</button>
          <button class="icon-button left" data-action="move" data-value="left" aria-label="Move left">⬅️</button>
          <button class="icon-button down" data-action="move" data-value="down" aria-label="Move down">⬇️</button>
          <button class="icon-button right" data-action="move" data-value="right" aria-label="Move right">➡️</button>
        </div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>`;
    case "sequence-builder":
      return `
        <p class="game-instruction">Order ${game.round} of ${game.rounds}: put these in the right order.</p>
        <div class="sequence-list">${game.order.map((item, index) => `
          <div class="sequence-item">
            <div class="sequence-item-label"><span aria-hidden="true">${item.icon}</span><span>${escapeHTML(item.label)}</span></div>
            <span class="muted">${index + 1}</span>
            <div class="sequence-actions">
              <button class="icon-button" data-action="move-item" data-index="${index}" data-value="-1" aria-label="Move ${escapeHTML(item.label)} up" ${index === 0 ? "disabled" : ""}>↑</button>
              <button class="icon-button" data-action="move-item" data-index="${index}" data-value="1" aria-label="Move ${escapeHTML(item.label)} down" ${index === game.order.length - 1 ? "disabled" : ""}>↓</button>
            </div>
          </div>
        `).join("")}</div>
        <p class="feedback ${game.wrong ? "is-wrong" : ""}" aria-live="polite">${escapeHTML(game.feedback)}</p>
        <div class="button-row" style="justify-content:center"><button class="btn btn-small" data-action="check-order">Check order</button></div>`;
    default:
      return `<p class="game-instruction">This game is not available.</p>`;
  }
}

function markFinished(game) {
  game.finished = true;
  game.feedback = "Nice work!";
  game.wrong = false;
}

function nextRound(game) {
  if (game.round >= game.rounds) {
    markFinished(game);
    return;
  }
  game.round += 1;
  game.answered = false;
  game.selected = "";
  game.wrong = false;
  game.feedback = "";
  if (game.id === "pattern-quest") game.question = newPattern(game.level);
  if (game.id === "number-ninja") game.question = newNumberQuestion(game.level);
  if (game.id === "word-builder") game.question = newWordQuestion(game.level);
}

function makeAnswer(game, value) {
  if (game.answered) return;
  game.attempts += 1;
  game.selected = value;
  game.answered = true;
  if (value === game.question.answer) {
    game.correct += 1;
    game.feedback = "That's right!";
    game.wrong = false;
  } else {
    game.mistakes += 1;
    game.feedback = `Not quite. The answer is ${game.question.answer}.`;
    game.wrong = true;
  }
}

export function handleGameAction(game, action, value, index) {
  if (game.finished) return { changed: false };
  switch (action) {
    case "flip": {
      const card = game.cards[index];
      if (!card || card.open || card.matched || game.locked) return { changed: false };
      card.open = true;
      const openCards = game.cards.filter((item) => item.open && !item.matched);
      game.feedback = "";
      game.wrong = false;
      if (openCards.length === 2) {
        game.moves += 1;
        game.attempts = game.moves;
        if (openCards[0].pair === openCards[1].pair) {
          openCards.forEach((item) => { item.matched = true; });
          game.matches += 1;
          game.correct += 1;
          game.feedback = "A match! Nice remembering.";
          if (game.matches === game.cards.length / 2) markFinished(game);
          return { changed: true, sound: "correct" };
        }
        game.mistakes += 1;
        game.feedback = "Not a pair. Keep looking!";
        game.wrong = true;
        game.locked = true;
        return { changed: true, delay: 700, sound: "wrong" };
      }
      return { changed: true, sound: "tap" };
    }
    case "answer":
      makeAnswer(game, value);
      return { changed: true, sound: value === game.question.answer ? "correct" : "wrong" };
    case "next-round":
      nextRound(game);
      return { changed: true, sound: game.finished ? "complete" : "tap" };
    case "spot":
      if (game.found.includes(index) || game.missed.includes(index)) return { changed: false };
      game.attempts += 1;
      if (game.differences.includes(index)) {
        game.found.push(index);
        game.correct += 1;
        game.feedback = "You spotted one!";
        game.wrong = false;
        if (game.found.length === game.differences.length) markFinished(game);
        return { changed: true, sound: game.finished ? "complete" : "correct" };
      }
      game.missed.push(index);
      game.mistakes += 1;
      game.feedback = "Not that one. Look closely!";
      game.wrong = true;
      return { changed: true, sound: "wrong" };
    case "add-block":
      if (game.program.length >= game.solution.length + 8) return { changed: false };
      game.program.push(value);
      game.feedback = "";
      game.wrong = false;
      return { changed: true, sound: "tap" };
    case "undo-block":
      game.program.pop();
      game.feedback = "";
      game.wrong = false;
      return { changed: true, sound: "tap" };
    case "clear-blocks":
      game.program = [];
      game.feedback = "";
      game.wrong = false;
      return { changed: true, sound: "tap" };
    case "run-program": {
      game.attempts += 1;
      game.position = 0;
      let blocked = false;
      for (const directionId of game.program) {
        const direction = DIRECTIONS.find((item) => item.id === directionId);
        const current = game.position;
        const row = Math.floor(current / game.size);
        const column = current % game.size;
        const nextRow = row + direction.dr;
        const nextColumn = column + direction.dc;
        if (nextRow < 0 || nextRow >= game.size || nextColumn < 0 || nextColumn >= game.size || game.maze[current].walls[direction.wall]) {
          blocked = true;
          break;
        }
        game.position = nextRow * game.size + nextColumn;
      }
      if (game.position === game.size * game.size - 1) {
        game.correct += 1;
        markFinished(game);
        return { changed: true, sound: "complete" };
      }
      game.mistakes += 1;
      game.feedback = blocked ? "That path ran into a wall. Change a block and try again." : "Not at the flag yet. Add or change a block and try again.";
      game.wrong = true;
      return { changed: true, sound: "wrong" };
    }
    case "focus-item":
    case "odd-item": {
      if (game.found.includes(index) || game.missed.includes(index)) return { changed: false };
      game.attempts += 1;
      if (game.targets.includes(index)) {
        game.found.push(index);
        game.correct += 1;
        game.feedback = game.id === "odd-one-out" ? "That's the odd one out!" : "Good find!";
        game.wrong = false;
        if (game.found.length === game.targets.length) markFinished(game);
        return { changed: true, sound: game.finished ? "complete" : "correct" };
      }
      game.missed.push(index);
      game.mistakes += 1;
      game.feedback = game.id === "odd-one-out" ? "That one matches the others. Keep looking!" : "Keep your eyes on the clue!";
      game.wrong = true;
      return { changed: true, sound: "wrong" };
    }
    case "move": {
      const direction = DIRECTIONS.find((item) => item.id === value);
      if (!direction) return { changed: false };
      const row = Math.floor(game.position / game.size);
      const column = game.position % game.size;
      const nextRow = row + direction.dr;
      const nextColumn = column + direction.dc;
      if (nextRow < 0 || nextRow >= game.size || nextColumn < 0 || nextColumn >= game.size || game.maze[game.position].walls[direction.wall]) {
        game.feedback = "A wall is in the way. Try another direction.";
        game.wrong = true;
        game.mistakes += 1;
        return { changed: true, sound: "wrong" };
      }
      game.position = nextRow * game.size + nextColumn;
      game.moves += 1;
      game.attempts = game.moves;
      game.path.push(value);
      game.feedback = "";
      game.wrong = false;
      if (game.position === game.size * game.size - 1) {
        game.correct = 1;
        markFinished(game);
        return { changed: true, sound: "complete" };
      }
      return { changed: true, sound: "tap" };
    }
    case "move-item": {
      const nextIndex = index + Number(value);
      if (nextIndex < 0 || nextIndex >= game.order.length) return { changed: false };
      [game.order[index], game.order[nextIndex]] = [game.order[nextIndex], game.order[index]];
      game.moves += 1;
      game.feedback = "";
      game.wrong = false;
      return { changed: true, sound: "tap" };
    }
    case "check-order": {
      game.attempts += 1;
      const ordered = game.order.every((item, itemIndex) => item.id === game.solution[itemIndex]);
      if (ordered) {
        game.correct += 1;
        game.feedback = "Perfect order!";
        game.wrong = false;
        if (game.round === game.rounds) {
          markFinished(game);
        } else {
          game.round += 1;
          const puzzle = newSequencePuzzle(game.level, game.round - 1);
          game.order = puzzle.items;
          game.solution = puzzle.solution;
        }
        return { changed: true, sound: game.finished ? "complete" : "correct" };
      }
      game.mistakes += 1;
      game.feedback = "Not quite. Try moving a piece.";
      game.wrong = true;
      return { changed: true, sound: "wrong" };
    }
    default:
      return { changed: false };
  }
}

export function gameAccuracy(game) {
  if (game.id === "memory-match") return game.moves ? (game.matches / game.moves) * 100 : 100;
  if (game.id === "maze-master") {
    const tries = game.moves + game.mistakes;
    return tries ? Math.min(100, (game.solution.length / tries) * 100) : 100;
  }
  return game.attempts ? (game.correct / game.attempts) * 100 : 100;
}

export function getGameStats(game) {
  if (game.id === "memory-match") return `${game.moves} moves · ${game.matches}/${game.cards.length / 2} matches`;
  if (game.id === "find-difference") return `${game.found.length}/${game.differences.length} found · ${game.mistakes} misses`;
  if (game.id === "logic-blocks") return `${game.program.length} blocks · ${game.attempts} tries`;
  if (game.id === "maze-master") return `${game.moves} moves · shortest path ${game.solution.length}`;
  if (game.id === "focus-finder") return `${game.found.length}/${game.targets.length} found · ${game.mistakes} misses`;
  if (game.id === "odd-one-out") return `${game.found.length}/${game.targets.length} odd ones · ${game.mistakes} misses`;
  if (game.id === "sequence-builder") return `${game.correct}/${game.rounds} orders · ${game.attempts} checks`;
  if (game.rounds) return `Question ${game.round} of ${game.rounds} · ${game.correct} right`;
  return "";
}
