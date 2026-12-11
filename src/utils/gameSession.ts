import type { AnswerRecord, GameConfig, GameState, Player, Question } from '../types';
import { CATEGORIES } from '../data/categories';
import { PLAYER_COLORS } from './playerColors';

export interface SavedSession {
  state: GameState;
  selection: { value: number | null } | null;
}

const STORAGE_KEY = 'trivia-time-session-v2';
const categoryIds = new Set<string>(CATEGORIES.map(category => category.id));
const questionBank = new Map<string, Question>();
for (const category of CATEGORIES) for (const question of category.questions) {
  if (!questionBank.has(question.id)) questionBank.set(question.id, question);
}
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isIntegerInRange = (value: unknown, minimum: number, maximum: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum;
const isSelection = (value: unknown): value is number | null => value === null || isIntegerInRange(value, 0, 3);
const legacyHarryPotterCategories = new Set(['harrypotter-hogwarts', 'harrypotter-magic']);
const isLegacyHarryPotterCategory = (value: unknown): value is string => typeof value === 'string' && legacyHarryPotterCategories.has(value);

/** Merge the former Harry Potter packs without changing unrelated preferences. */
export function migrateGameConfig(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.categories) || !value.categories.some(isLegacyHarryPotterCategory)) return value;
  const mapped = value.categories.map(category => isLegacyHarryPotterCategory(category) ? 'harrypotter' : category);
  // Only collapse aliases introduced by this migration; unrelated duplicate or
  // invalid category entries must still fail normal configuration validation.
  return { ...value, categories: mapped.filter((category, index) => category !== 'harrypotter' || mapped.indexOf(category) === index) };
}

function migrateQuestion(value: unknown): unknown {
  return isObject(value) && isLegacyHarryPotterCategory(value.category) ? { ...value, category: 'harrypotter' } : value;
}

function migrateSavedSession(value: unknown): unknown {
  if (!isObject(value) || !isObject(value.state)) return value;
  const state = value.state;
  return {
    ...value,
    state: {
      ...state,
      config: migrateGameConfig(state.config),
      playerQuestions: Array.isArray(state.playerQuestions)
        ? state.playerQuestions.map(questions => Array.isArray(questions) ? questions.map(migrateQuestion) : questions)
        : state.playerQuestions,
      answers: Array.isArray(state.answers)
        ? state.answers.map(answer => isObject(answer) ? { ...answer, question: migrateQuestion(answer.question) } : answer)
        : state.answers,
    },
  };
}

function isPlayer(value: unknown, index: number): value is Player {
  return isObject(value)
    && value.playerNumber === index + 1
    && typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 20
    && typeof value.color === 'string' && PLAYER_COLORS.includes(value.color)
    && isIntegerInRange(value.age, 4, 99);
}

export function isGameConfig(value: unknown): value is GameConfig {
  if (!isObject(value) || !Array.isArray(value.players) || value.players.length < 1 || value.players.length > 8 || !value.players.every(isPlayer)) return false;
  if (!Array.isArray(value.categories) || value.categories.length < 1 || value.categories.some(id => typeof id !== 'string' || !categoryIds.has(id))) return false;
  return new Set(value.categories).size === value.categories.length
    && typeof value.questionsPerPlayer === 'number' && [5, 10, 20, 30, 50].includes(value.questionsPerPlayer)
    && typeof value.scaleByAge === 'boolean'
    && typeof value.difficulty === 'string' && ['mixed', 'easy', 'medium', 'hard'].includes(value.difficulty);
}

/** Validate against the current bank while allowing the saved answer order. */
function isQuestion(value: unknown): value is Question {
  if (!isObject(value) || typeof value.id !== 'string') return false;
  const canonical = questionBank.get(value.id);
  if (!canonical || value.category !== canonical.category || value.question !== canonical.question || value.difficulty !== canonical.difficulty) return false;
  if (!Array.isArray(value.options) || value.options.length !== 4 || value.options.some(option => typeof option !== 'string') || !isIntegerInRange(value.answerIndex, 0, 3)) return false;
  if (new Set(value.options).size !== 4 || value.options[value.answerIndex] !== canonical.options[canonical.answerIndex]) return false;
  if (!value.options.every(option => canonical.options.includes(option))) return false;
  return value.explanation === canonical.explanation && value.topic === canonical.topic;
}

function isAnswerRecord(value: unknown): value is AnswerRecord {
  return isObject(value) && isQuestion(value.question) && isSelection(value.selectedAnswer) && isIntegerInRange(value.playerNumber, 1, 8);
}

function sameDealtQuestion(left: Question, right: Question): boolean {
  return left.id === right.id && left.answerIndex === right.answerIndex && left.options.every((option, index) => option === right.options[index]);
}

function isActiveState(value: unknown): value is GameState {
  if (!isObject(value) || !isGameConfig(value.config) || value.gameComplete !== false) return false;
  const config = value.config;
  const count = config.players.length;
  if (!isIntegerInRange(value.currentPlayerIndex, 0, count - 1) || !isIntegerInRange(value.currentQuestionIndex, 0, config.questionsPerPlayer - 1)) return false;
  if (!Array.isArray(value.playerQuestions) || value.playerQuestions.length !== count) return false;
  if (!value.playerQuestions.every(questions => Array.isArray(questions) && questions.length === config.questionsPerPlayer && questions.every(isQuestion))) return false;
  const playerQuestions = value.playerQuestions as Question[][];
  if (playerQuestions.flat().some(question => !config.categories.includes(question.category as GameConfig['categories'][number]) || (!config.scaleByAge && config.difficulty !== 'mixed' && question.difficulty !== config.difficulty))) return false;
  const answeredCount = value.currentQuestionIndex * count + value.currentPlayerIndex;
  if (!Array.isArray(value.answers) || value.answers.length !== answeredCount || !value.answers.every(isAnswerRecord)) return false;
  const expectedScores = config.players.map(() => 0);
  for (let index = 0; index < value.answers.length; index++) {
    const answer = value.answers[index];
    const playerIndex = index % count;
    const questionIndex = Math.floor(index / count);
    if (answer.playerNumber !== config.players[playerIndex].playerNumber || !sameDealtQuestion(answer.question, playerQuestions[playerIndex][questionIndex])) return false;
    if (answer.selectedAnswer === answer.question.answerIndex) expectedScores[playerIndex]++;
  }
  if (!Array.isArray(value.playerScores) || value.playerScores.length !== count) return false;
  return value.playerScores.every((score, index) => isObject(score)
    && score.playerNumber === config.players[index].playerNumber
    && score.name === config.players[index].name
    && score.color === config.players[index].color
    && score.totalQuestions === config.questionsPerPlayer
    && score.score === expectedScores[index]);
}

function isSavedSession(value: unknown): value is SavedSession {
  return isObject(value) && isActiveState(value.state)
    && (value.selection === null || (isObject(value.selection) && isSelection(value.selection.value)));
}

/** Apply one committed answer, keeping the existing state and score objects intact. */
export function advanceGame(state: GameState, selectedAnswer: number | null): GameState {
  if (!state.config || state.gameComplete || !isSelection(selectedAnswer)) return state;
  const question = state.playerQuestions[state.currentPlayerIndex]?.[state.currentQuestionIndex];
  const player = state.config.players[state.currentPlayerIndex];
  if (!question || !player || !state.playerScores[state.currentPlayerIndex]) return state;
  const playerScores = state.playerScores.map((score, index) => index === state.currentPlayerIndex
    ? { ...score, score: score.score + (selectedAnswer === question.answerIndex ? 1 : 0) }
    : score);
  const answers = [...state.answers, { question, selectedAnswer, playerNumber: player.playerNumber }];
  const nextPlayer = (state.currentPlayerIndex + 1) % state.config.players.length;
  const nextQuestion = state.currentQuestionIndex + (nextPlayer === 0 ? 1 : 0);
  const gameComplete = nextQuestion >= state.config.questionsPerPlayer;
  return {
    ...state,
    playerScores,
    answers,
    gameComplete,
    currentPlayerIndex: gameComplete ? state.currentPlayerIndex : nextPlayer,
    currentQuestionIndex: gameComplete ? state.currentQuestionIndex : nextQuestion,
  };
}

export function readSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = migrateSavedSession(JSON.parse(raw));
    if (isSavedSession(parsed)) return parsed;
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be blocked, full, or contain an incomplete older save.
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* Optional persistence. */ }
  }
  return null;
}

export function saveSession(session: SavedSession | null): boolean {
  try {
    if (session === null) {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    }
    if (!isSavedSession(session)) {
      localStorage.removeItem(STORAGE_KEY);
      return false;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    // A private browsing or quota restriction must never interrupt a game.
    return false;
  }
}
