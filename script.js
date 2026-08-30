const CELL_SIZE = 24;

const DIRECTIONS = [
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
];

const DIFFICULTIES = {
  easy: { width: 9, height: 9, totalMines: 10 },
  medium: { width: 16, height: 16, totalMines: 40 },
  hard: { width: 30, height: 16, totalMines: 99 },
};

let currentDifficulty = 'easy';
let SIZE = 9;
let TOTAL_MINES = 10;

let grid = [];
let isGameStarted = false;
let isGameEnd = false;

let timerInterval = null;
let timerSeconds = 0;
let minesCounter = 0;

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const easyButton = document.getElementById('easy');
const mediumButton = document.getElementById('medium');
const hardButton = document.getElementById('hard');
const restartButton = document.getElementById('restart');
const restartFace = document.getElementById('restart-face');

const minesCounterElement = document.getElementById('mines');
const timerElement = document.getElementById('timer');

const mineImg = new Image();
mineImg.src = './images/mine.png';
let isMineImgLoaded = false;
mineImg.onload = () => {
  isMineImgLoaded = true;
};

const flagImg = new Image();
flagImg.src = './images/flag.png';
let isFlagImgLoaded = false;
flagImg.onload = () => {
  isFlagImgLoaded = true;
};

function init() {
  canvas.width = SIZE * CELL_SIZE;
  canvas.height = SIZE * CELL_SIZE;
  minesCounterElement.textContent = TOTAL_MINES;
  timerElement.textContent = formatTimer(0);
  grid = createGrid();
  drawGrid();
}

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, 0)}:${String(s).padStart(2, 0)}`;
}

function startTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  timerInterval = setInterval(() => {
    timerSeconds++;
    timerElement.textContent = formatTimer(timerSeconds);
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  timerSeconds = 0;
  timerElement.textContent = formatTimer(0);
}

function createCell(row, col) {
  return {
    row,
    col,
    isOpen: false,
    isFlagged: false,
    isMine: false,
    neighboursMine: 0,
  };
}

function createGrid() {
  const newGrid = [];

  for (let i = 0; i < SIZE; i++) {
    const row = [];
    for (let j = 0; j < SIZE; j++) {
      row.push(createCell(i, j));
    }
    newGrid.push(row);
  }

  return newGrid;
}

function getNeighbours(row, col) {
  const neighbours = [];

  for (const [dx, dy] of DIRECTIONS) {
    const newX = col + dx;
    const newY = row + dy;

    if (newX >= 0 && newX < SIZE && newY >= 0 && newY < SIZE) {
      neighbours.push([newY, newX]);
    }
  }

  return neighbours;
}

function calculateNeighbours() {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const cell = grid[row][col];

      if (cell.isMine) continue;

      let minesCount = 0;
      const neighbours = getNeighbours(row, col);

      for (const [nRow, nCol] of neighbours) {
        if (grid[nRow][nCol].isMine) minesCount++;
      }

      cell.neighboursMine = minesCount;
    }
  }
}

function updateMinesCounter() {
  let flaggedCount = 0;

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (grid[row][col].isFlagged) flaggedCount++;
    }
  }

  minesCounter = TOTAL_MINES - flaggedCount;
  minesCounterElement.textContent = minesCounter;
}

function isProtected(row, col, clickRow, clickCol) {
  return Math.abs(row - clickRow) <= 1 && Math.abs(col - clickCol) <= 1;
}

function fillGrid(row, col) {
  isGameStarted = true;
  let placedMines = 0;

  while (placedMines < TOTAL_MINES) {
    const newRow = Math.floor(Math.random() * SIZE);
    const newCol = Math.floor(Math.random() * SIZE);
    const cell = grid[newRow][newCol];

    if (!cell.isMine && !isProtected(newRow, newCol, row, col)) {
      cell.isMine = true;
      placedMines++;
    }
  }

  calculateNeighbours();
  openCell(row, col);
}

function checkWin() {
  let flaggedMines = 0;
  let wrongFlags = 0;
  let safeCellsOpen = 0;
  const totalSafeCells = SIZE * SIZE - TOTAL_MINES;

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const cell = grid[row][col];

      if (!cell.isMine && cell.isOpen) safeCellsOpen++;

      if (cell.isFlagged) {
        if (cell.isMine) {
          flaggedMines++;
        } else {
          wrongFlags++;
        }
      }
    }
  }

  return safeCellsOpen === totalSafeCells || (flaggedMines === TOTAL_MINES && wrongFlags === 0);
}

function showAllMines(clickedRow, clickedCol) {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const cell = grid[row][col];

      if (cell.isMine) {
        cell.isOpen = true;
        cell.isFlagged = false;
        if (row === clickedRow && col === clickedCol) {
          cell.isExploded = true;
        }
      }

      if (cell.isFlagged && !cell.isMine) {
        cell.isWrongFlag = true;
      }
    }
  }
  drawGrid();
}

function openCell(row, col) {
  if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return;
  if (isGameEnd) return;

  const cell = grid[row][col];

  if (cell.isOpen) return;
  if (cell.isFlagged) return;

  if (cell.isMine) {
    stopTimer();
    showAllMines(row, col);
    restartFace.src = './images/loose.png';
    isGameEnd = true;
    setTimeout(() => alert('Проигрыш!'), 100);
    return;
  }

  cell.isOpen = true;

  if (!isGameEnd && checkWin()) {
    isGameEnd = true;
    stopTimer();
    restartFace.src = './images/win.png';
    setTimeout(() => alert('Поздравляю! Ты выиграл!'), 100);
    return;
  }

  if (cell.neighboursMine === 0) {
    const neighbours = getNeighbours(row, col);
    for (const [nRow, nCol] of neighbours) {
      openCell(nRow, nCol);
    }
  }
}

function getNumberColor(count) {
  const colors = {
    1: 'blue',
    2: 'green',
    3: 'red',
    4: 'darkblue',
    5: 'darkred',
    6: 'teal',
    7: 'black',
    8: 'gray',
  };
  return colors[count] || 'black';
}

function drawGrid() {
  ctx.imageSmoothingEnabled = false;

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const x = col * CELL_SIZE;
      const y = row * CELL_SIZE;
      const cell = grid[row][col];

      if (cell.isOpen) {
        if (cell.isExploded) {
          ctx.fillStyle = '#ff0000';
        } else if (cell.isWrongFlag) {
          ctx.fillStyle = '#ffcccc';
        } else {
          ctx.fillStyle = '#d1d1d1';
        }
      } else {
        ctx.fillStyle = '#aad751';
      }
      ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
      ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);

      if (cell.isFlagged && isFlagImgLoaded) {
        ctx.drawImage(flagImg, x, y, CELL_SIZE, CELL_SIZE);
      }

      if (cell.isOpen) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (cell.isMine && isMineImgLoaded) {
          ctx.drawImage(mineImg, x - 1, y - 1, CELL_SIZE, CELL_SIZE);
        } else if (cell.neighboursMine > 0) {
          ctx.fillStyle = getNumberColor(cell.neighboursMine);
          ctx.font = 'bold 18px VT323';
          ctx.fillText(cell.neighboursMine, x + CELL_SIZE / 2, y + CELL_SIZE / 2);
        }
      }
    }
  }
}

function resetGame() {
  isGameEnd = false;
  isGameStarted = false;
  resetTimer();
  restartFace.src = './images/default.png';
  grid = createGrid();
  updateMinesCounter();
  drawGrid();
}

function applyDifficulty(difficulty) {
  const config = DIFFICULTIES[difficulty];
  SIZE = config.width;
  TOTAL_MINES = config.totalMines;

  canvas.width = SIZE * CELL_SIZE;
  canvas.height = SIZE * CELL_SIZE;

  document.querySelectorAll('.difficulties button').forEach((btn) => {
    btn.classList.remove('active');
  });

  const activeButton = document.getElementById(difficulty);
  if (activeButton) activeButton.classList.add('active');

  minesCounterElement.textContent = TOTAL_MINES;
  resetGame();
}

function getCellCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const y = Math.floor((event.clientY - rect.top) / CELL_SIZE);
  const x = Math.floor((event.clientX - rect.left) / CELL_SIZE);
  return { x, y };
}

function handleClick(event) {
  if (isGameEnd) return;

  const { x, y } = getCellCoords(event);
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;

  if (!isGameStarted) {
    startTimer();
    fillGrid(y, x);
    updateMinesCounter();
  } else {
    openCell(y, x);
  }

  drawGrid();
}

function handleContextMenu(event) {
  event.preventDefault();
  if (isGameEnd) return;

  const { x, y } = getCellCoords(event);
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;

  const cell = grid[y][x];
  if (cell.isOpen) return;

  cell.isFlagged = !cell.isFlagged;
  updateMinesCounter();

  if (checkWin()) {
    isGameEnd = true;
    stopTimer();
    setTimeout(() => alert('Поздравляю! Ты выиграл!'), 100);
  }

  drawGrid();
}

easyButton.addEventListener('click', () => {
  currentDifficulty = 'easy';
  applyDifficulty('easy');
});

mediumButton.addEventListener('click', () => {
  currentDifficulty = 'medium';
  applyDifficulty('medium');
});

hardButton.addEventListener('click', () => {
  currentDifficulty = 'hard';
  applyDifficulty('hard');
});

restartButton.addEventListener('click', resetGame);

canvas.addEventListener('click', handleClick);
canvas.addEventListener('contextmenu', handleContextMenu);

init();
