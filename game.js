// CodeQuest: Math Edition — Core Engine

const CELL = 64; // grid cell size in pixels

// ===== CANVAS RENDERER =====
const Renderer = (() => {
  let canvas, ctx;
  let puzzle = null;
  let playerPos = { col: 1, row: 1 };
  let playerDir = 0; // degrees: 0=right,90=down,180=left,270=up
  let visitedTargets = new Set();
  let trailPoints = [];

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
    if (puzzle) render();
  }

  function getOrigin() {
    const totalW = puzzle.gridCols * CELL;
    const totalH = puzzle.gridRows * CELL;
    return {
      x: (canvas.width - totalW) / 2,
      y: (canvas.height - totalH) / 2,
    };
  }

  function cellToPixel(col, row) {
    const o = getOrigin();
    return { x: o.x + (col - 1) * CELL + CELL / 2, y: o.y + (row - 1) * CELL + CELL / 2 };
  }

  function loadPuzzle(p) {
    puzzle = p;
    playerPos = { ...p.playerStart };
    playerDir = p.playerDir || 0;
    visitedTargets = new Set();
    trailPoints = [{ ...playerPos }];
    render();
  }

  function render() {
    if (!ctx || !puzzle) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawGrid();
    drawTrail();
    drawTargets();
    drawObstacles();
    drawPlayer();
  }

  function drawBackground() {
    const themes = {
      space: ['#0a0e2a', '#0d1533', '#1a2a6c'],
      forest: ['#1a3a0a', '#2d5a1b', '#3d7a2a'],
      island: ['#1a5a8a', '#2a7ac0', '#5ab8e8'],
      city: ['#2a2a3a', '#3a3a4a', '#4a4a5a'],
      cave: ['#0a0a15', '#151520', '#20202e'],
      lab: ['#0a2030', '#102840', '#204060'],
    };
    const theme = puzzle.theme || 'space';
    const colors = themes[theme] || themes.space;
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.5, colors[1]);
    grad.addColorStop(1, colors[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw theme decorations
    if (theme === 'space') drawStars();
    if (theme === 'forest') drawTrees();
    if (theme === 'island') drawWaves();
    if (theme === 'cave') drawStalactites();
  }

  function drawStars() {
    ctx.fillStyle = 'white';
    for (let i = 0; i < 60; i++) {
      const x = ((i * 137.5) % canvas.width);
      const y = ((i * 89.3) % canvas.height);
      const r = (i % 3 === 0) ? 2 : 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTrees() {
    ctx.font = '36px serif';
    for (let i = 0; i < 8; i++) {
      const x = (i * 113 + 20) % canvas.width;
      const y = canvas.height - 30 - (i % 3) * 20;
      ctx.fillText('🌲', x, y);
    }
  }

  function drawWaves() {
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const y = canvas.height - 20 - i * 25;
      ctx.moveTo(0, y);
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.quadraticCurveTo(x + 20, y - 10, x + 40, y);
      }
      ctx.stroke();
    }
  }

  function drawStalactites() {
    ctx.fillStyle = 'rgba(100,80,60,0.4)';
    for (let i = 0; i < 12; i++) {
      const x = i * (canvas.width / 12) + 10;
      const h = 20 + (i % 4) * 15;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 8, h);
      ctx.lineTo(x + 8, h);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGrid() {
    const o = getOrigin();
    // Grid background panel
    const w = puzzle.gridCols * CELL;
    const h = puzzle.gridRows * CELL;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(o.x - 4, o.y - 4, w + 8, h + 8, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let col = 0; col <= puzzle.gridCols; col++) {
      ctx.beginPath();
      ctx.moveTo(o.x + col * CELL, o.y);
      ctx.lineTo(o.x + col * CELL, o.y + h);
      ctx.stroke();
    }
    for (let row = 0; row <= puzzle.gridRows; row++) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + row * CELL);
      ctx.lineTo(o.x + w, o.y + row * CELL);
      ctx.stroke();
    }
  }

  function drawTrail() {
    if (trailPoints.length < 2) return;
    ctx.strokeStyle = 'rgba(245,197,24,0.4)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    trailPoints.forEach((pt, i) => {
      const px = cellToPixel(pt.col, pt.row);
      if (i === 0) ctx.moveTo(px.x, px.y);
      else ctx.lineTo(px.x, px.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawTargets() {
    const themeIcons = {
      space: { star: '⭐', planet: '🪐' },
      forest: { star: '🍎', planet: '🌸' },
      island: { star: '🥥', planet: '🏝️' },
      city: { star: '🏛️', planet: '🏗️' },
      cave: { star: '💎', planet: '💡' },
      lab: { star: '⚙️', planet: '🔬' },
    };
    const icons = themeIcons[puzzle.theme] || themeIcons.space;

    puzzle.targets.forEach((t, i) => {
      if (visitedTargets.has(i)) return;
      const px = cellToPixel(t.col, t.row);
      // Glow effect
      ctx.shadowColor = '#f5c518';
      ctx.shadowBlur = 16;
      ctx.font = `${CELL * 0.65}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icons[t.type] || '⭐', px.x, px.y);
      ctx.shadowBlur = 0;
    });
  }

  function drawObstacles() {
    if (!puzzle.obstacles) return;
    const obstacleIcons = {
      space: { asteroid: '☄️', wall: '🧱' },
      forest: { asteroid: '🪨', wall: '🌳' },
      island: { asteroid: '🪨', wall: '🌴' },
      city: { asteroid: '🚧', wall: '🏗️' },
      cave: { asteroid: '🪨', wall: '🧱' },
      lab: { asteroid: '⚠️', wall: '🔒' },
    };
    const icons = obstacleIcons[puzzle.theme] || obstacleIcons.space;
    puzzle.obstacles.forEach(ob => {
      const px = cellToPixel(ob.col, ob.row);
      ctx.font = `${CELL * 0.65}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icons[ob.type] || '🧱', px.x, px.y);
    });
  }

  function drawPlayer() {
    const px = cellToPixel(playerPos.col, playerPos.row);
    ctx.save();
    ctx.translate(px.x, px.y);

    // Direction rotation
    const rotMap = { 0: 0, 90: Math.PI / 2, 180: Math.PI, 270: -Math.PI / 2 };
    ctx.rotate(rotMap[playerDir] || 0);

    // Player glow
    ctx.shadowColor = '#5ba3d9';
    ctx.shadowBlur = 20;

    const themePlayer = {
      space: '🚀', forest: '🦊', island: '🧭', city: '🚗', cave: '⛏️', lab: '🤖',
    };
    const icon = themePlayer[puzzle.theme] || '🚀';
    ctx.font = `${CELL * 0.7}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 0);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function setPlayerPos(col, row, dir) {
    playerPos = { col, row };
    if (dir !== undefined) playerDir = dir;
    trailPoints.push({ col, row });
    render();
  }

  function markTargetVisited(idx) {
    visitedTargets.add(idx);
    render();
  }

  function getPlayerPos() { return { ...playerPos }; }
  function getPlayerDir() { return playerDir; }

  function wobblePlayer() {
    const px = cellToPixel(playerPos.col, playerPos.row);
    let frame = 0;
    const angles = [0, -10, 10, -7, 7, -4, 4, 0];
    const interval = setInterval(() => {
      render();
      const a = (angles[frame] || 0) * Math.PI / 180;
      const p = cellToPixel(playerPos.col, playerPos.row);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.font = `${CELL * 0.7}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const themePlayer = { space: '🚀', forest: '🦊', island: '🧭', city: '🚗', cave: '⛏️', lab: '🤖' };
      ctx.fillText(themePlayer[puzzle.theme] || '🚀', 0, 0);
      ctx.restore();
      frame++;
      if (frame >= angles.length) clearInterval(interval);
    }, 60);
  }

  return { init, loadPuzzle, render, setPlayerPos, markTargetVisited, getPlayerPos, getPlayerDir, wobblePlayer, resize };
})();

// ===== PROGRAM EXECUTOR =====
const Executor = (() => {
  let running = false;
  let animQueue = [];
  let stepIdx = 0;

  async function run(program, puzzle, onStep, onComplete) {
    if (running) return;
    running = true;
    stepIdx = 0;
    animQueue = flattenProgram(program);

    for (let i = 0; i < animQueue.length; i++) {
      if (!running) break;
      const cmd = animQueue[i];
      await executeCmd(cmd, puzzle, onStep, i);
    }

    running = false;
    if (onComplete) onComplete();
  }

  function flattenProgram(program) {
    const result = [];
    program.forEach((cmd, idx) => {
      if (cmd.type === 'repeat') {
        const n = cmd.n || 1;
        for (let i = 0; i < n; i++) {
          if (cmd.body) {
            result.push(...flattenProgram(cmd.body));
          }
        }
        result.push({ type: '_repeat_marker', n, idx });
      } else {
        result.push({ ...cmd, _srcIdx: idx });
      }
    });
    return result;
  }

  async function executeCmd(cmd, puzzle, onStep, i) {
    return new Promise(resolve => {
      if (cmd.type === 'move') {
        const n = cmd.n || 1;
        let steps = 0;
        const interval = setInterval(() => {
          if (steps >= n) { clearInterval(interval); resolve(); return; }
          const pos = Renderer.getPlayerPos();
          const dir = Renderer.getPlayerDir();
          let { col, row } = pos;
          if (dir === 0) col++;
          else if (dir === 90) row++;
          else if (dir === 180) col--;
          else if (dir === 270) row--;

          // Clamp to grid
          col = Math.max(1, Math.min(col, puzzle.gridCols));
          row = Math.max(1, Math.min(row, puzzle.gridRows));

          Renderer.setPlayerPos(col, row);
          SoundFX.step();

          // Check targets
          puzzle.targets.forEach((t, ti) => {
            if (t.col === col && t.row === row) {
              Renderer.markTargetVisited(ti);
            }
          });

          if (onStep) onStep(col, row, dir);
          steps++;
        }, 180);
      } else if (cmd.type === 'turn') {
        const n = cmd.n || 90;
        const dir = Renderer.getPlayerDir();
        const newDir = ((dir + n) % 360 + 360) % 360;
        Renderer.setPlayerPos(Renderer.getPlayerPos().col, Renderer.getPlayerPos().row, newDir);
        setTimeout(resolve, 200);
      } else if (cmd.type === 'variable') {
        // variable sets don't animate, just resolve
        resolve();
      } else {
        resolve();
      }
    });
  }

  function stop() {
    running = false;
  }

  function isRunning() { return running; }

  return { run, stop, isRunning };
})();

// ===== PROGRESS / SAVE =====
const Progress = (() => {
  const KEY = 'codequest_progress';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || defaultState();
    } catch { return defaultState(); }
  }

  function defaultState() {
    return {
      unlockedWorld: 1,
      totalStars: 0,
      worlds: {},
    };
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function recordPuzzle(worldId, puzzleId, stars) {
    const state = load();
    if (!state.worlds[worldId]) state.worlds[worldId] = {};
    const prev = state.worlds[worldId][puzzleId] || 0;
    if (stars > prev) {
      state.totalStars += (stars - prev);
      state.worlds[worldId][puzzleId] = stars;
    }
    // Check if world complete → unlock next
    const world = WORLDS.find(w => w.id === worldId);
    if (world) {
      const allDone = world.puzzles.every(p => (state.worlds[worldId]?.[p.id] || 0) >= 1);
      if (allDone && state.unlockedWorld <= worldId) {
        state.unlockedWorld = worldId + 1;
      }
    }
    save(state);
    return state;
  }

  function getPuzzleStars(worldId, puzzleId) {
    const state = load();
    return (state.worlds[worldId]?.[puzzleId]) || 0;
  }

  function getWorldStars(worldId) {
    const state = load();
    const world = WORLDS.find(w => w.id === worldId);
    if (!world) return 0;
    return world.puzzles.reduce((sum, p) => sum + (state.worlds[worldId]?.[p.id] || 0), 0);
  }

  function getTotalStars() { return load().totalStars; }
  function getUnlockedWorld() { return load().unlockedWorld; }

  return { load, save, recordPuzzle, getPuzzleStars, getWorldStars, getTotalStars, getUnlockedWorld };
})();

// ===== MAIN GAME CONTROLLER =====
const Game = (() => {
  let currentWorld = null;
  let currentPuzzleIdx = 0;
  let hintsUsed = 0;
  let state = null;

  function init() {
    ZipUI.init();
    StarUI.init();
    Confetti.init();
    SoundFX.init();

    const canvas = document.getElementById('game-canvas');
    Renderer.init(canvas);

    const palette = document.getElementById('blocks-palette');
    const slot = document.getElementById('program-slot');
    BlocksUI.init(palette, slot, () => {});

    CelebUI.init(onCelebNext);

    document.getElementById('btn-run').addEventListener('click', runProgram);
    document.getElementById('btn-reset').addEventListener('click', resetPuzzle);
    document.getElementById('btn-hint').addEventListener('click', showHint);
    document.getElementById('btn-back').addEventListener('click', goBack);

    document.addEventListener('click', () => SoundFX.resume(), { once: true });

    showScreen('title-screen');
    document.getElementById('btn-start').addEventListener('click', () => showScreen('world-select'));
    buildWorldSelect();
    state = Progress.load();
    StarUI.setTotalStars(state.totalStars);
  }

  function buildWorldSelect() {
    const grid = document.getElementById('worlds-grid');
    grid.innerHTML = '';
    const unlocked = Progress.getUnlockedWorld();

    WORLDS.forEach(w => {
      const card = document.createElement('div');
      card.className = `world-card w${w.id}`;
      const isLocked = w.id > unlocked;
      if (isLocked) card.classList.add('locked');

      const worldStars = Progress.getWorldStars(w.id);
      const maxStars = w.puzzles.length * 3;

      card.innerHTML = `
        <div class="world-emoji">${w.emoji}</div>
        <div class="world-name">World ${w.id}: ${w.name}</div>
        <div class="world-topic">${w.topic}</div>
        <div class="world-stars">${'⭐'.repeat(Math.min(worldStars,5))}${worldStars > 0 ? ` ${worldStars}/${maxStars}` : ''}</div>
        ${isLocked ? '<div class="lock-icon">🔒</div>' : ''}
      `;

      if (!isLocked) {
        card.addEventListener('click', () => startWorld(w.id));
      }
      grid.appendChild(card);
    });
  }

  function startWorld(worldId) {
    currentWorld = WORLDS.find(w => w.id === worldId);
    if (!currentWorld) return;
    currentPuzzleIdx = 0;
    showScreen('game-screen');
    loadPuzzle(0);
  }

  function loadPuzzle(idx) {
    if (!currentWorld || idx >= currentWorld.puzzles.length) return;
    currentPuzzleIdx = idx;
    hintsUsed = 0;
    const puzzle = currentWorld.puzzles[idx];

    // Update top bar
    document.getElementById('puzzle-title').textContent =
      `World ${currentWorld.id} · Puzzle ${idx + 1}/5: ${puzzle.title}`;

    // Progress dots
    const dots = document.getElementById('progress-dots');
    dots.innerHTML = '';
    for (let i = 0; i < currentWorld.puzzles.length; i++) {
      const dot = document.createElement('div');
      dot.className = 'progress-dot' + (i < idx ? ' done' : i === idx ? ' current' : '');
      dots.appendChild(dot);
    }

    // Existing stars
    const prevStars = Progress.getPuzzleStars(currentWorld.id, puzzle.id);
    StarUI.setPuzzleStars(prevStars, puzzle.maxStars || 3);
    StarUI.setTotalStars(Progress.getTotalStars());

    // Load blocks palette
    BlocksUI.buildPalette(puzzle.availableBlocks || ['move']);
    BlocksUI.clearProgram();

    // Load scene
    Renderer.loadPuzzle(puzzle);

    // Zip says hello
    setTimeout(() => ZipUI.say(puzzle.zipIntro), 400);
  }

  function runProgram() {
    if (Executor.isRunning()) return;
    SoundFX.resume();

    const program = BlocksUI.getProgram();
    if (!program.length) {
      ZipUI.say("You need to add some blocks first! Drag them from the panel above! 🤖");
      return;
    }

    const puzzle = currentWorld.puzzles[currentPuzzleIdx];
    // Reset scene first
    Renderer.loadPuzzle(puzzle);

    document.getElementById('btn-run').disabled = true;

    Executor.run(program, puzzle,
      (col, row, dir) => {
        // During step
      },
      () => {
        // Execution complete — evaluate result
        document.getElementById('btn-run').disabled = false;
        evaluateResult(puzzle);
      }
    );
  }

  function evaluateResult(puzzle) {
    const pos = Renderer.getPlayerPos();
    const targets = puzzle.targets;

    // Check if all targets are visited (based on final pos for single-target, or step tracking)
    let success = false;
    if (targets.length === 1) {
      success = pos.col === targets[0].col && pos.row === targets[0].row;
    } else {
      // Multi-target: check all visited
      // We determine by computing expected step count vs total steps moved
      const expectedSteps = puzzle.solutionSteps;
      const program = BlocksUI.getProgram();
      const steps = countSteps(program);
      success = steps === expectedSteps;
    }

    if (success) {
      onSuccess(puzzle);
    } else {
      onFailure(puzzle, pos);
    }
  }

  function countSteps(program) {
    let total = 0;
    program.forEach(cmd => {
      if (cmd.type === 'move') total += (cmd.n || 1);
      else if (cmd.type === 'repeat') {
        const n = cmd.n || 1;
        if (cmd.body) total += n * countSteps(cmd.body);
      }
    });
    return total;
  }

  function onSuccess(puzzle) {
    // Stars: 3 = no hints, 2 = 1 hint, 1 = 2+ hints
    const stars = hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
    const state = Progress.recordPuzzle(currentWorld.id, puzzle.id, stars);
    StarUI.setPuzzleStars(stars, puzzle.maxStars || 3);
    StarUI.setTotalStars(state.totalStars);
    ZipUI.hide();

    const isLast = currentPuzzleIdx >= currentWorld.puzzles.length - 1;
    CelebUI.show(stars, puzzle.successMsg, isLast);
  }

  function onFailure(puzzle, pos) {
    Renderer.wobblePlayer();
    SoundFX.error();

    const target = puzzle.targets[0];
    const stepsMoved = Math.abs(pos.col - (puzzle.playerStart.col || 1)) + Math.abs(pos.row - (puzzle.playerStart.row || 1));
    const targetDist = Math.abs(target.col - (puzzle.playerStart.col || 1)) + Math.abs(target.row - (puzzle.playerStart.row || 1));

    let msg;
    if (stepsMoved > targetDist) {
      msg = puzzle.failMsgOver || `Oops! You went ${stepsMoved - targetDist} step(s) too far!`;
    } else {
      msg = puzzle.failMsgUnder || `Almost! You need ${targetDist - stepsMoved} more step(s)!`;
    }
    ZipUI.say("🤔 " + msg, 5000);
  }

  function onCelebNext() {
    buildWorldSelect(); // refresh stars on world select
    if (currentPuzzleIdx < currentWorld.puzzles.length - 1) {
      loadPuzzle(currentPuzzleIdx + 1);
    } else {
      // World complete
      showScreen('world-select');
      buildWorldSelect();
    }
  }

  function resetPuzzle() {
    if (Executor.isRunning()) Executor.stop();
    document.getElementById('btn-run').disabled = false;
    loadPuzzle(currentPuzzleIdx);
  }

  function showHint() {
    hintsUsed++;
    const puzzle = currentWorld.puzzles[currentPuzzleIdx];
    ZipUI.say("💡 Hint: " + puzzle.zipHint, 8000);
  }

  function goBack() {
    if (Executor.isRunning()) Executor.stop();
    showScreen('world-select');
    buildWorldSelect();
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => {
      s.classList.toggle('hidden', s.id !== id);
    });
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => Game.init());
