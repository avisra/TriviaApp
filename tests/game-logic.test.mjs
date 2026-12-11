import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { loadTypeScript } from './load-typescript.mjs';

const { generatePlayerQuestions, getAvailableQuestionCount } = loadTypeScript('src/hooks/useGameLogic.ts');
const { CATEGORIES } = loadTypeScript('src/data/categories.ts');
const player = (number, age = 10) => ({ playerNumber: number, name: `Player ${number}`, color: '#123456', age });
const config = (overrides = {}) => ({ players: [player(1)], questionsPerPlayer: 10, categories: ['animals'], difficulty: 'mixed', scaleByAge: false, ...overrides });
const makePool = (count, category = 'animals', difficulty = 'easy') => Array.from({ length: count }, (_, index) => ({
  id: `${category}_${difficulty}_${index}`, category, difficulty, question: `Question ${category} ${difficulty} ${index}?`,
  options: ['Correct', 'Wrong one', 'Wrong two', 'Wrong three'], answerIndex: 0,
}));
const playOrder = result => result[0].flatMap((_, round) => result.map(questions => questions[round]));

test('every real category supports eight players with fifty complete questions', () => {
  for (const category of CATEGORIES) {
    for (const difficulty of ['mixed', 'easy', 'medium', 'hard']) {
      const result = generatePlayerQuestions(config({ players: Array.from({ length: 8 }, (_, index) => player(index + 1)), questionsPerPlayer: 50, categories: [category.id], difficulty }));
      assert.equal(result.length, 8);
      for (const questions of result) {
        assert.equal(questions.length, 50, `${category.id}/${difficulty}`);
        assert.ok(questions.every(question => question.category === category.id));
        if (difficulty !== 'mixed') assert.ok(questions.every(question => question.difficulty === difficulty));
        const eligible = new Set(category.questions.filter(question => difficulty === 'mixed' || question.difficulty === difficulty).map(question => question.id)).size;
        if (eligible >= 50) assert.equal(new Set(questions.map(question => question.id)).size, 50, `${category.id}/${difficulty} repeats for a player`);
      }
    }
  }
});

test('the category registry exposes every question pack exactly once', () => {
  const files = readdirSync('src/data').filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)).sort();
  assert.deepEqual(CATEGORIES.map(category => category.id).sort(), files);
});

test('mixed mode fills quotas when one difficulty is depleted', () => {
  const pool = [...makePool(75), ...makePool(2, 'animals', 'hard')];
  const result = generatePlayerQuestions(config({ players: [player(1), player(2)], questionsPerPlayer: 30 }), pool);
  assert.ok(result.every(questions => questions.length === 30));
  assert.equal(new Set(result.flat().map(question => question.id)).size, 60);
});

test('no question repeats globally before the eligible bank is exhausted', () => {
  const pool = makePool(23);
  const result = generatePlayerQuestions(config({ players: [player(1), player(2), player(3)], questionsPerPlayer: 20 }), pool);
  const ordered = playOrder(result);
  assert.equal(new Set(ordered.slice(0, 23).map(question => question.id)).size, 23);
  for (const questions of result) assert.equal(new Set(questions.map(question => question.id)).size, 20);
});

test('a tiny fixed-difficulty pool safely reuses all available questions', () => {
  const result = generatePlayerQuestions(config({ difficulty: 'hard', players: [player(1), player(2)], questionsPerPlayer: 50 }), [...makePool(3, 'animals', 'hard'), ...makePool(20)]);
  for (const questions of result) {
    assert.equal(questions.length, 50);
    assert.ok(questions.every(question => question.difficulty === 'hard'));
    for (let index = 0; index < 48; index += 3) assert.equal(new Set(questions.slice(index, index + 3).map(question => question.id)).size, 3);
  }
});

test('category allocation stays balanced even when one pack is much larger', () => {
  const pool = [...makePool(100), ...makePool(25, 'pokemon')];
  const result = generatePlayerQuestions(config({ categories: ['animals', 'pokemon'], questionsPerPlayer: 50 }), pool)[0];
  assert.equal(result.filter(question => question.category === 'animals').length, 25);
  assert.equal(result.filter(question => question.category === 'pokemon').length, 25);
});

test('age scaling overrides fixed difficulty and gives younger players more easy questions', () => {
  const pool = ['easy', 'medium', 'hard'].flatMap(difficulty => makePool(100, 'animals', difficulty));
  const result = generatePlayerQuestions(config({ players: [player(1, 6), player(2, 40)], questionsPerPlayer: 20, difficulty: 'hard', scaleByAge: true }), pool);
  assert.equal(result[0].filter(question => question.difficulty === 'easy').length, 14);
  assert.equal(result[1].filter(question => question.difficulty === 'easy').length, 2);
  assert.equal(result[1].filter(question => question.difficulty === 'hard').length, 10);
});

test('answer shuffling preserves correctness and does not mutate source questions', () => {
  const pool = makePool(60);
  const snapshot = JSON.stringify(pool);
  const result = generatePlayerQuestions(config({ questionsPerPlayer: 50 }), pool)[0];
  assert.ok(result.every(question => question.options[question.answerIndex] === 'Correct'));
  assert.equal(JSON.stringify(pool), snapshot);
  assert.ok(new Set(result.map(question => question.answerIndex)).size > 1);
});

test('legacy position-dependent answer options retain their order', () => {
  const question = { ...makePool(1)[0], options: ['First', 'Second', 'Third', 'All of the above'], answerIndex: 3 };
  const result = generatePlayerQuestions(config({ questionsPerPlayer: 5 }), [question]);
  assert.ok(result[0].every(item => item.answerIndex === 3 && JSON.stringify(item.options) === JSON.stringify(question.options)));
});

test('duplicate category selections and IDs do not introduce duplicate questions', () => {
  const pool = makePool(20);
  const result = generatePlayerQuestions(config({ categories: ['animals', 'animals'], questionsPerPlayer: 20 }), [...pool, ...pool])[0];
  assert.equal(new Set(result.map(question => question.id)).size, 20);
});

test('unselected categories never leak into a game and empty pools fail clearly', () => {
  const result = generatePlayerQuestions(config(), [...makePool(20), ...makePool(20, 'pokemon')]);
  assert.ok(result[0].every(question => question.category === 'animals'));
  assert.throws(() => generatePlayerQuestions(config({ categories: [] }), makePool(5)), /No questions match/);
  assert.throws(() => generatePlayerQuestions(config({ difficulty: 'hard' }), makePool(5)), /No questions match/);
});

test('setup counts the actual eligible bank, including age-mode overrides', () => {
  const animals = CATEGORIES.find(category => category.id === 'animals');
  assert.equal(getAvailableQuestionCount(config({ difficulty: 'hard' })), new Set(animals.questions.filter(question => question.difficulty === 'hard').map(question => question.id)).size);
  assert.equal(getAvailableQuestionCount(config({ difficulty: 'hard', scaleByAge: true })), new Set(animals.questions.map(question => question.id)).size);
});
