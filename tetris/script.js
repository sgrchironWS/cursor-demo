/** 테트리스 보드 가로 칸 수 */
const COLS = 10;

/** 테트리스 보드 세로 칸 수 */
const ROWS = 20;

/** 자동 낙하 간격 (밀리초) */
const DROP_INTERVAL_MS = 800;

/** 줄 삭제 수별 점수 */
const LINE_SCORES = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

/** 테트로미노 블록 정의 (모양: 1=채움, 0=빈칸) */
const PIECES = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
};

/** 블록 종류 목록 */
const PIECE_TYPES = Object.keys(PIECES);

/** DOM 요소 참조 */
const boardElement = document.getElementById("board");
const scoreElement = document.getElementById("score");
const startButton = document.getElementById("start-btn");
const restartButton = document.getElementById("restart-btn");
const statusMessage = document.getElementById("status-message");

/** 현재 점수 */
let score = 0;

/** 고정된(쌓인) 블록만 담는 보드 */
let lockedBoard = createEmptyBoard();

/** 현재 떨어지는 블록 */
let currentPiece = null;

/** 자동 낙하 타이머 ID */
let dropTimerId = null;

/** 게임 진행 중 여부 */
let isPlaying = false;

/** 게임 오버 여부 */
let isGameOver = false;

/** 키보드 이벤트 등록 여부 */
let keyboardEventsBound = false;

/**
 * 게임이 조작 가능한 상태인지 확인한다.
 * @returns {boolean} 조작 가능하면 true
 */
function canControlPiece() {
  return isPlaying && !isGameOver && currentPiece !== null;
}

/**
 * 빈 보드 데이터를 생성한다.
 * @returns {(string|null)[][]} 빈 칸은 null
 */
function createEmptyBoard() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null)
  );
}

/**
 * 새 테트로미노 블록을 생성한다.
 * @param {string} [type] - 블록 종류 (I, O, T, S, Z, J, L). 생략 시 무작위
 * @returns {{ type: string, shape: number[][], row: number, col: number }} 블록 객체
 */
function createPiece(type) {
  const pieceType =
    type ?? PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  const { shape } = PIECES[pieceType];
  const shapeWidth = shape[0].length;

  return {
    type: pieceType,
    shape: shape.map((row) => [...row]),
    row: 0,
    col: Math.floor((COLS - shapeWidth) / 2),
  };
}

/**
 * 이동 후 위치가 유효한지 충돌 판정한다.
 * @param {{ type: string, shape: number[][], row: number, col: number }} piece - 현재 블록
 * @param {number} dx - 가로 이동량
 * @param {number} dy - 세로 이동량
 * @param {(string|null)[][]} matrix - 고정된 블록 보드
 * @returns {boolean} 이동 가능하면 true
 */
function canMove(piece, dx, dy, matrix) {
  const nextRow = piece.row + dy;
  const nextCol = piece.col + dx;

  for (let rowOffset = 0; rowOffset < piece.shape.length; rowOffset += 1) {
    for (let colOffset = 0; colOffset < piece.shape[rowOffset].length; colOffset += 1) {
      if (!piece.shape[rowOffset][colOffset]) {
        continue;
      }

      const boardRow = nextRow + rowOffset;
      const boardCol = nextCol + colOffset;

      if (boardRow < 0 || boardCol < 0 || boardCol >= COLS || boardRow >= ROWS) {
        return false;
      }

      if (matrix[boardRow][boardCol]) {
        return false;
      }
    }
  }

  return true;
}

/**
 * 블록 모양을 시계 방향으로 90도 회전한다.
 * @param {number[][]} shape - 회전할 모양
 * @returns {number[][]} 회전된 모양
 */
function rotateShape(shape) {
  const rows = shape.length;
  const cols = shape[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      rotated[col][rows - 1 - row] = shape[row][col];
    }
  }

  return rotated;
}

/**
 * 충돌 판정을 통과할 때만 블록을 이동한다.
 * @param {number} dx - 가로 이동량
 * @param {number} dy - 세로 이동량
 * @returns {boolean} 이동 성공 시 true
 */
function movePieceIfValid(dx, dy) {
  if (!canControlPiece()) {
    return false;
  }

  if (!canMove(currentPiece, dx, dy, lockedBoard)) {
    return false;
  }

  currentPiece.row += dy;
  currentPiece.col += dx;
  return true;
}

/**
 * 충돌 판정을 통과할 때만 블록을 회전한다.
 * @returns {boolean} 회전 성공 시 true
 */
function tryRotate() {
  if (!canControlPiece()) {
    return false;
  }

  const previousShape = currentPiece.shape.map((row) => [...row]);
  currentPiece.shape = rotateShape(currentPiece.shape);

  if (!canMove(currentPiece, 0, 0, lockedBoard)) {
    currentPiece.shape = previousShape;
    return false;
  }

  refreshDisplay();
  return true;
}

/**
 * 키보드 입력에 대응하는 이동을 시도한다.
 * @param {number} dx - 가로 이동량
 * @param {number} dy - 세로 이동량
 * @returns {boolean} 이동 성공 시 true
 */
function tryMove(dx, dy) {
  const moved = movePieceIfValid(dx, dy);

  if (moved) {
    refreshDisplay();
  }

  return moved;
}

/**
 * 블록을 바닥이나 고정 블록까지 즉시 내린 뒤 고정한다.
 */
function hardDrop() {
  if (!canControlPiece()) {
    return;
  }

  while (movePieceIfValid(0, 1)) {
    // 충돌할 때까지 한 칸씩 낙하
  }

  lockCurrentPieceAndContinue();
  refreshDisplay();
}

/**
 * 삭제 줄 수에 해당하는 점수를 반환한다.
 * @param {number} linesCleared - 삭제된 줄 수
 * @returns {number} 획득 점수
 */
function getLineScorePoints(linesCleared) {
  return LINE_SCORES[linesCleared] ?? linesCleared * 100;
}

/**
 * 가득 찬 줄을 삭제하고 위 줄을 내린다.
 * @param {(string|null)[][]} matrix - 고정 보드
 * @returns {number} 삭제된 줄 수
 */
function clearFullLines(matrix) {
  let linesCleared = 0;

  for (let row = matrix.length - 1; row >= 0; row -= 1) {
    const isFull = matrix[row].every((cell) => cell !== null);

    if (!isFull) {
      continue;
    }

    matrix.splice(row, 1);
    matrix.unshift(Array.from({ length: COLS }, () => null));
    linesCleared += 1;
    row += 1;
  }

  return linesCleared;
}

/**
 * 삭제된 줄 수에 따라 점수를 더한다.
 * @param {number} linesCleared - 삭제된 줄 수
 */
function applyLineScore(linesCleared) {
  if (linesCleared <= 0) {
    return;
  }

  updateScore(score + getLineScorePoints(linesCleared));
}

/**
 * 현재 블록을 고정하고 줄 삭제·점수 반영·다음 블록 생성을 처리한다.
 */
function lockCurrentPieceAndContinue() {
  if (!currentPiece) {
    return;
  }

  lockPiece(currentPiece, lockedBoard);

  const linesCleared = clearFullLines(lockedBoard);
  applyLineScore(linesCleared);

  if (linesCleared > 0) {
    setStatusMessage(`${linesCleared}줄 삭제! +${getLineScorePoints(linesCleared)}점`);
  }

  spawnNextPiece();
}

/**
 * 현재 블록을 고정 보드에 합친다.
 * @param {{ type: string, shape: number[][], row: number, col: number }} piece - 고정할 블록
 * @param {(string|null)[][]} matrix - 고정 대상 보드
 */
function lockPiece(piece, matrix) {
  piece.shape.forEach((shapeRow, rowOffset) => {
    shapeRow.forEach((cell, colOffset) => {
      if (!cell) {
        return;
      }

      const boardRow = piece.row + rowOffset;
      const boardCol = piece.col + colOffset;

      if (
        boardRow >= 0 &&
        boardRow < ROWS &&
        boardCol >= 0 &&
        boardCol < COLS
      ) {
        matrix[boardRow][boardCol] = piece.type;
      }
    });
  });
}

/**
 * 보드 데이터 위에 현재 블록을 겹쳐 그린 결과를 반환한다.
 * @param {(string|null)[][]} boardData - 기본 보드 데이터
 * @param {{ type: string, shape: number[][], row: number, col: number }} piece - 현재 블록
 * @returns {(string|null)[][]} 블록이 합쳐진 보드 스냅샷
 */
function drawPiece(boardData, piece) {
  const display = boardData.map((row) => [...row]);

  piece.shape.forEach((shapeRow, rowOffset) => {
    shapeRow.forEach((cell, colOffset) => {
      if (!cell) {
        return;
      }

      const boardRow = piece.row + rowOffset;
      const boardCol = piece.col + colOffset;

      if (
        boardRow >= 0 &&
        boardRow < ROWS &&
        boardCol >= 0 &&
        boardCol < COLS
      ) {
        display[boardRow][boardCol] = piece.type;
      }
    });
  });

  return display;
}

/**
 * 보드 상태를 화면(CSS Grid)에 그린다.
 * @param {(string|null)[][]} boardData - 칸별 블록 종류 (null이면 빈 칸)
 */
function renderBoard(boardData) {
  boardElement.innerHTML = "";

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);

      const pieceType = boardData[row][col];
      if (pieceType) {
        cell.classList.add("filled", `piece-${pieceType.toLowerCase()}`);
      }

      boardElement.appendChild(cell);
    }
  }
}

/**
 * 고정 보드와 현재 블록을 합쳐 화면을 갱신한다.
 */
function refreshDisplay() {
  const display = currentPiece
    ? drawPiece(lockedBoard, currentPiece)
    : lockedBoard.map((row) => [...row]);

  renderBoard(display);
}

/**
 * 점수 표시를 갱신한다.
 * @param {number} value - 표시할 점수
 */
function updateScore(value) {
  score = value;
  scoreElement.textContent = String(score);
}

/**
 * 상태 메시지를 갱신한다.
 * @param {string} message - 사용자에게 보여줄 안내 문구
 */
function setStatusMessage(message) {
  statusMessage.textContent = message;
}

/**
 * 자동 낙하 타이머를 시작한다.
 */
function startGameLoop() {
  stopGameLoop();
  isPlaying = true;
  dropTimerId = setInterval(tick, DROP_INTERVAL_MS);
}

/**
 * 자동 낙하 타이머를 중지한다.
 */
function stopGameLoop() {
  if (dropTimerId !== null) {
    clearInterval(dropTimerId);
    dropTimerId = null;
  }
  isPlaying = false;
}

/**
 * 새 블록을 생성하고 스폰 가능 여부를 확인한다.
 * @returns {boolean} 스폰 성공 시 true
 */
function spawnNextPiece() {
  currentPiece = createPiece();

  if (!canMove(currentPiece, 0, 0, lockedBoard)) {
    currentPiece = null;
    isGameOver = true;
    stopGameLoop();
    setStatusMessage("게임 오버! 재시작 버튼을 눌러 다시 시작하세요.");
    return false;
  }

  return true;
}

/**
 * 한 틱마다 블록을 아래로 내리거나, 충돌 시 고정 후 새 블록을 생성한다.
 */
function tick() {
  if (!canControlPiece()) {
    return;
  }

  if (!movePieceIfValid(0, 1)) {
    lockCurrentPieceAndContinue();
  }

  refreshDisplay();
}

/**
 * 키보드 입력을 처리한다.
 * @param {KeyboardEvent} event - 키보드 이벤트
 */
function handleKeyDown(event) {
  if (!canControlPiece()) {
    return;
  }

  switch (event.code) {
    case "ArrowLeft":
      event.preventDefault();
      tryMove(-1, 0);
      break;
    case "ArrowRight":
      event.preventDefault();
      tryMove(1, 0);
      break;
    case "ArrowDown":
      event.preventDefault();
      tryMove(0, 1);
      break;
    case "ArrowUp":
      event.preventDefault();
      tryRotate();
      break;
    case "Space":
      event.preventDefault();
      hardDrop();
      break;
    default:
      break;
  }
}

/**
 * 키보드 이벤트를 한 번만 등록한다.
 */
function bindKeyboardEvents() {
  if (keyboardEventsBound) {
    return;
  }

  document.addEventListener("keydown", handleKeyDown);
  keyboardEventsBound = true;
}

/**
 * 게임 상태를 초기값으로 되돌린다.
 */
function resetGame() {
  stopGameLoop();
  isGameOver = false;
  lockedBoard = createEmptyBoard();
  currentPiece = createPiece();
  updateScore(0);
  refreshDisplay();
}

/**
 * 게임을 초기화하고 낙하를 시작한다.
 * @param {string} message - 시작 안내 메시지
 */
function startPlaying(message) {
  resetGame();
  startGameLoop();
  setStatusMessage(message);
}

/**
 * 시작 버튼 클릭 처리
 */
function handleStart() {
  startPlaying(
    `${currentPiece.type} 블록이 낙하를 시작했습니다. 방향키와 Space로 조작하세요.`
  );
}

/**
 * 재시작 버튼 클릭 처리
 */
function handleRestart() {
  startPlaying(`새 ${currentPiece.type} 블록으로 다시 시작했습니다.`);
}

/**
 * 페이지 로드 시 UI를 초기화하고 이벤트를 연결한다.
 */
function init() {
  currentPiece = createPiece();
  refreshDisplay();
  updateScore(score);
  setStatusMessage(
    `${currentPiece.type} 블록이 준비되었습니다. 시작 버튼을 눌러 플레이하세요.`
  );

  startButton.addEventListener("click", handleStart);
  restartButton.addEventListener("click", handleRestart);
  bindKeyboardEvents();
}

init();
