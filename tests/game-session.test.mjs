import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypeScript } from './load-typescript.mjs';

const { advanceGame, readSavedSession, saveSession, isGameConfig, migrateGameConfig } = loadTypeScript('src/utils/gameSession.ts');
const { generatePlayerQuestions } = loadTypeScript('src/hooks/useGameLogic.ts');
const { CATEGORIES } = loadTypeScript('src/data/categories.ts');
const { PLAYER_COLORS } = loadTypeScript('src/utils/playerColors.ts');
const KEY = 'trivia-time-session-v2';

function initialState(playerCount = 2) {
  const players = Array.from({ length: playerCount }, (_, index) => ({ playerNumber: index + 1, name: `Player ${index + 1}`, age: 10, color: PLAYER_COLORS[index] }));
  const config = { players, categories: ['animals'], questionsPerPlayer: 5, scaleByAge: false, difficulty: 'mixed' };
  return {
    config, currentPlayerIndex: 0, currentQuestionIndex: 0, gameComplete: false, answers: [],
    playerQuestions: generatePlayerQuestions(config),
    playerScores: players.map(player => ({ playerNumber: player.playerNumber, name: player.name, color: player.color, score: 0, totalQuestions: 5 })),
  };
}
const currentQuestion = state => state.playerQuestions[state.currentPlayerIndex][state.currentQuestionIndex];
function mockStorage() {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  return values;
}
function deepFreeze(value) {
  Object.freeze(value);
  Object.values(value).filter(item => item && typeof item === 'object' && !Object.isFrozen(item)).forEach(deepFreeze);
  return value;
}

test('saved preferences accept supported configurations and shared favorite colors', () => {
  const config = initialState().config;
  assert.equal(isGameConfig(config), true);
  config.players[1].color = config.players[0].color;
  assert.equal(isGameConfig(config), true);
  for (const invalid of [null, [], {}, { ...config, players: Array(9).fill(config.players[0]) }, { ...config, categories: ['animals', 'animals'] }, { ...config, scaleByAge: 'yes' }]) assert.equal(isGameConfig(invalid), false);
});

test('legacy Harry Potter preferences merge into one category without losing settings', () => {
  const legacy = deepFreeze({ ...initialState().config, categories: ['animals', 'harrypotter-hogwarts', 'harrypotter', 'harrypotter-magic'], difficulty: 'hard', scaleByAge: true });
  const before = JSON.stringify(legacy);
  const migrated = migrateGameConfig(legacy);
  assert.deepEqual(migrated, { ...legacy, categories: ['animals', 'harrypotter'] });
  assert.equal(isGameConfig(migrated), true);
  assert.equal(JSON.stringify(legacy), before);
  assert.deepEqual(migrateGameConfig({ ...legacy, categories: ['harrypotter-magic'] }).categories, ['harrypotter']);
  for (const malformed of [null, [], {}, { ...legacy, players: [] }, { ...legacy, categories: ['harrypotter-magic', 'removed-category'] }, { ...legacy, categories: ['animals', 'animals', 'harrypotter-hogwarts'] }]) assert.equal(isGameConfig(migrateGameConfig(malformed)), false);
});

function legacyHarryPotterSession() {
  const questions = CATEGORIES.flatMap(category => category.questions);
  const hogwarts = questions.filter(question => question.id.startsWith('harrypotter-hogwarts_new_')).slice(0, 5);
  const magic = questions.filter(question => question.id.startsWith('harrypotter-magic_new_')).slice(0, 5);
  assert.equal(hogwarts.length, 5);
  assert.equal(magic.length, 5);
  let state = initialState();
  state = {
    ...state,
    config: { ...state.config, categories: ['harrypotter'] },
    playerQuestions: [hogwarts, magic].map(pack => pack.map(question => ({ ...question, options: [...question.options].reverse(), answerIndex: 3 - question.answerIndex }))),
  };
  state = advanceGame(state, currentQuestion(state).answerIndex);
  state = advanceGame(state, null);
  const expected = { state, selection: { value: currentQuestion(state).answerIndex } };
  const legacy = structuredClone(expected);
  legacy.state.config.categories = ['harrypotter-hogwarts', 'harrypotter-magic', 'harrypotter'];
  const oldCategory = question => question.id.startsWith('harrypotter-hogwarts') ? 'harrypotter-hogwarts' : 'harrypotter-magic';
  for (const question of legacy.state.playerQuestions.flat()) question.category = oldCategory(question);
  for (const answer of legacy.state.answers) answer.question.category = oldCategory(answer.question);
  return { expected, legacy };
}

test('legacy Harry Potter games resume with shuffled choices, scores, history and pending selection intact', () => {
  const storage = mockStorage();
  const { expected, legacy } = legacyHarryPotterSession();
  for (const selection of [null, expected.selection, { value: null }]) {
    storage.set(KEY, JSON.stringify({ ...legacy, selection }));
    const restored = readSavedSession();
    assert.deepEqual(restored, { ...expected, selection });
    assert.equal(saveSession(restored), true);
    assert.deepEqual(JSON.parse(storage.get(KEY)), { ...expected, selection });
  }
});

test('legacy category migration still rejects tampered questions and inconsistent scores', () => {
  const storage = mockStorage();
  const { legacy } = legacyHarryPotterSession();
  for (const mutate of [
    session => { session.state.playerScores[0].score++; },
    session => { session.state.answers[0].question.id = 'obsolete-question'; },
    session => { session.state.playerQuestions[0][0].options[0] = 'Changed choice'; },
    session => { session.state.config.categories.push('unknown-category'); },
    session => { session.state.playerQuestions[0] = null; },
  ]) {
    const invalid = structuredClone(legacy);
    mutate(invalid);
    storage.set(KEY, JSON.stringify(invalid));
    assert.equal(readSavedSession(), null);
    assert.equal(storage.has(KEY), false);
  }
});

test('a correct answer scores once and advances to the next player without mutation', () => {
  const state = deepFreeze(initialState());
  const before = JSON.stringify(state);
  const next = advanceGame(state, currentQuestion(state).answerIndex);
  assert.equal(next.currentPlayerIndex, 1);
  assert.equal(next.currentQuestionIndex, 0);
  assert.deepEqual(next.playerScores.map(score => score.score), [1, 0]);
  assert.equal(next.answers.length, 1);
  assert.equal(next.answers[0].playerNumber, 1);
  assert.equal(JSON.stringify(state), before);
});

test('wrong answers and skips award no points, then the round advances', () => {
  let state = initialState();
  state = advanceGame(state, (currentQuestion(state).answerIndex + 1) % 4);
  state = advanceGame(state, null);
  assert.equal(state.currentPlayerIndex, 0);
  assert.equal(state.currentQuestionIndex, 1);
  assert.deepEqual(state.playerScores.map(score => score.score), [0, 0]);
  assert.equal(state.answers[1].selectedAnswer, null);
});

test('the final round finishes every player and preserves a tied final score', () => {
  let state = initialState();
  for (let answer = 0; answer < 10; answer++) {
    assert.equal(state.gameComplete, false);
    state = advanceGame(state, currentQuestion(state).answerIndex);
  }
  assert.equal(state.gameComplete, true);
  assert.deepEqual(state.playerScores.map(score => score.score), [5, 5]);
  assert.equal(state.answers.length, 10);
  assert.equal(advanceGame(state, 0), state);
});

test('solo games advance directly to the next question and reject invalid choices', () => {
  const state = initialState(1);
  for (const invalid of [-1, 4, 1.5, NaN, undefined, '0']) assert.equal(advanceGame(state, invalid), state);
  const next = advanceGame(state, null);
  assert.equal(next.currentPlayerIndex, 0);
  assert.equal(next.currentQuestionIndex, 1);
});

test('active sessions round-trip including feedback for an answered or skipped question', () => {
  mockStorage();
  let state = initialState();
  state = advanceGame(state, currentQuestion(state).answerIndex);
  for (const selection of [null, { value: 0 }, { value: null }]) {
    const session = { state, selection };
    assert.equal(saveSession(session), true);
    assert.deepEqual(readSavedSession(), session);
  }
});

test('malformed, stale, inconsistent and completed saves are discarded', () => {
  const storage = mockStorage();
  const base = { state: initialState(), selection: null };
  const mutations = [
    session => { session.state.config.players = []; },
    session => { session.state.config.players[0].age = -1; },
    session => { session.state.config.categories = ['removed-category']; },
    session => { session.state.config.questionsPerPlayer = 7; },
    session => { session.state.config.difficulty = 'expert'; },
    session => { session.state.currentPlayerIndex = 2; },
    session => { session.state.currentQuestionIndex = 5; },
    session => { session.state.playerQuestions[0].pop(); },
    session => { session.state.playerQuestions[0][0].id = 'obsolete-question'; },
    session => { session.state.playerQuestions[0][0].options[0] = 'Tampered choice'; },
    session => { session.state.playerQuestions[0][0].answerIndex = 4; },
    session => { session.state.playerQuestions[0][0].answerIndex = (session.state.playerQuestions[0][0].answerIndex + 1) % 4; },
    session => { session.state.playerQuestions[0][0].question = 'A changed question'; },
    session => { session.state.playerScores[0].score = 1; },
    session => { session.state.currentPlayerIndex = 1; },
    session => { session.state.answers = [{ question: session.state.playerQuestions[0][0], playerNumber: 1, selectedAnswer: null }]; },
    session => { session.state.gameComplete = true; },
    session => { session.selection = { value: 8 }; },
    session => { delete session.selection; },
  ];
  for (const mutate of mutations) {
    const session = structuredClone(base);
    mutate(session);
    storage.set(KEY, JSON.stringify(session));
    assert.equal(readSavedSession(), null, mutate.toString());
    assert.equal(storage.has(KEY), false);
  }
  for (const raw of ['{not-json', 'null', '[]', '{}']) {
    storage.set(KEY, raw);
    assert.equal(readSavedSession(), null);
    assert.equal(storage.has(KEY), false);
  }
});

test('history must match the player, question order and calculated score', () => {
  const storage = mockStorage();
  const state = advanceGame(initialState(), null);
  const session = { state, selection: null };
  saveSession(session);
  assert.ok(readSavedSession());
  for (const mutate of [
    item => { item.state.answers[0].playerNumber = 2; },
    item => { item.state.answers[0].question = item.state.playerQuestions[1][0]; },
    item => { item.state.answers[0].selectedAnswer = item.state.answers[0].question.answerIndex; },
    item => { item.state.playerScores[1].name = 'Wrong player'; },
  ]) {
    const invalid = structuredClone(session);
    mutate(invalid);
    storage.set(KEY, JSON.stringify(invalid));
    assert.equal(readSavedSession(), null);
  }
});

test('clearing or finishing a session removes its save and unavailable storage is harmless', () => {
  const storage = mockStorage();
  const state = initialState();
  assert.equal(saveSession({ state, selection: null }), true);
  assert.ok(storage.has(KEY));
  assert.equal(saveSession(null), true);
  assert.equal(storage.has(KEY), false);
  saveSession({ state, selection: null });
  assert.equal(saveSession({ state: { ...state, gameComplete: true }, selection: null }), false);
  assert.equal(storage.has(KEY), false);
  globalThis.localStorage = { getItem() { throw new Error('Blocked'); }, setItem() { throw new Error('Full'); }, removeItem() { throw new Error('Blocked'); } };
  assert.equal(readSavedSession(), null);
  assert.equal(saveSession({ state, selection: null }), false);
  assert.equal(saveSession(null), false);
  delete globalThis.localStorage;
  assert.equal(readSavedSession(), null);
});
