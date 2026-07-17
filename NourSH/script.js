import { draw, start_camera } from "./draw.js";

const canvas_w = 640;
const canvas_h = 480;
const fruit_size = 40;
const spawn_wait = 25;
const speed_min = 9;
const speed_max = 10;
const max_lives = 100000000000000000000000;
const trail_len = 18;

const fruit_list = [
  { emoji: "🍉", label: "watermelon" },
  { emoji: "🍊", label: "orange" },
  { emoji: "🍎", label: "apple" },
  { emoji: "🍋", label: "lemon" },
  { emoji: "🍇", label: "grape" },
  { emoji: "🍓", label: "strawberry" },
  { emoji: "🍍", label: "pineapple" },
  { emoji: "💣", label: "bomb" },
];

const canvas = document.getElementById("output-canvas");
const ctx = canvas.getContext("2d");
const video_el = document.getElementById("input-video");

let fruits, trail, popups, score, lives, game_over, last_drop;
let finger_x = null;
let finger_y = null;
let raf_running = false;
let raf_id = null;
let camera_started = false;

//1
function new_game() {
  fruits = [];
  trail = [];
  popups = [];
  score = 0;
  lives = max_lives;
  game_over = false;
  last_drop = performance.now();
}
//2
function drop_fruit() {
  const pick = fruit_list[Math.floor(Math.random() * fruit_list.length)]; //choose a random fruit from the list (apple, banana, bomb, etc.)
  fruits.push({
    //add a new fruit object into the fruits array
    x: Math.random() * (canvas_w - fruit_size * 2) + fruit_size,
    y: -fruit_size,
    speedX: (Math.random() - 0.5) * 2.5,
    speedY: speed_min + Math.random() * (speed_max - speed_min),
    emoji: pick.emoji,
    label: pick.label,
  });
}

//3
function move_fruits() {
  fruits = fruits.filter((f) => {
    f.x += f.speedX;
    f.y += f.speedY;
    if (f.y > canvas_h + fruit_size) {
      if (f.label !== "bomb") lives--;
      return false;
    }
    return true;
  });
}

//4
function check_slices() {
  if (finger_x === null) return;

  fruits = fruits.filter((f) => {
    const distance = Math.hypot(finger_x - f.x, finger_y - f.y);

    if (distance < fruit_size) {
      if (f.label === "bomb") {
        game_over = true;
      } else {
        score++;
        popups.push({ x: f.x, y: f.y, born: performance.now() });
      }
      return false; // remove the sliced item
    }

    return true;
  });
}

//7
function game_loop() {
  if (!raf_running) return;
  const now = performance.now();

  if (now - last_drop > spawn_wait) {
    drop_fruit();
    last_drop = now;
  }

  move_fruits();
  check_slices();

  if (finger_x !== null) {
    trail.push({ x: finger_x, y: finger_y });
    if (trail.length > trail_len) trail.shift();
  } else {
    // keep trail from growing with null entries
    if (trail.length > 0) trail.shift();
  }

  const result = draw(now, {
    ctx,
    video_el,
    canvas_w,
    canvas_h,
    fruit_size,
    max_lives,
    fruits,
    trail,
    popups,
    score,
    lives,
    finger_x,
    finger_y,
  });

  popups = result.updatedPopups;

  if (lives <= 0 || game_over) {
    raf_running = false;
    show_game_over();
    return;
  }

  requestAnimationFrame(game_loop);
}

//8
function show_game_over() {
  document.getElementById("final-score-text").textContent =
    `Final Score: ${score}`;
  document.getElementById("gameover-overlay").classList.remove("hidden");
}

//9
function start_game() {
  if (raf_running) return;
  raf_running = true;

  document.getElementById("start-overlay").classList.add("hidden");

  new_game();

  start_camera(video_el, canvas_w, canvas_h, (x, y) => {
    finger_x = x;
    finger_y = y;
  });

  requestAnimationFrame(game_loop);
}

//10
function restart_game() {
  document.getElementById("gameover-overlay").classList.add("hidden");

  new_game();
  raf_running = true;
  requestAnimationFrame(game_loop);
}

window.start_game = start_game;
window.restart_game = restart_game;
