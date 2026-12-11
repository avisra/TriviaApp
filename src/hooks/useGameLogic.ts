import type { Question, GameConfig } from '../types';
import { getCategory } from '../data/categories';

type QuestionDifficulty = Question['difficulty'];
const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard'];

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function ageDistribution(age: number): number[] {
  if (age <= 6) return [0.70, 0.25, 0.05];
  if (age <= 8) return [0.50, 0.35, 0.15];
  if (age <= 10) return [0.40, 0.40, 0.20];
  if (age <= 12) return [0.25, 0.50, 0.25];
  if (age <= 15) return [0.10, 0.50, 0.40];
  return [0.10, 0.40, 0.50];
}

/** Round by largest remainder so even a five-question game has an exact quota. */
function difficultyPlan(count: number, distribution: number[]): QuestionDifficulty[] {
  const raw = distribution.map(weight => count * weight);
  const quotas = raw.map(Math.floor);
  const remainderOrder = raw.map((value, index) => ({ index, remainder: value - quotas[index] }))
    .sort((a, b) => b.remainder - a.remainder);
  const missing = count - quotas.reduce((sum, quota) => sum + quota, 0);
  for (let index = 0; index < missing; index++) quotas[remainderOrder[index].index]++;
  return shuffle(quotas.flatMap((quota, index) => Array<QuestionDifficulty>(quota).fill(DIFFICULTIES[index])));
}

function selectedPool(config: Pick<GameConfig, 'categories' | 'scaleByAge' | 'difficulty'>, source?: readonly Question[]): Question[] {
  const categories = new Set(config.categories);
  const questions = source ?? [...categories].flatMap(id => getCategory(id)?.questions ?? []);
  const seen = new Set<string>();
  return questions.filter(question => {
    if (!categories.has(question.category as GameConfig['categories'][number]) || seen.has(question.id)) return false;
    if (!config.scaleByAge && config.difficulty && config.difficulty !== 'mixed' && question.difficulty !== config.difficulty) return false;
    seen.add(question.id);
    return true;
  });
}

export function getAvailableQuestionCount(config: Pick<GameConfig, 'categories' | 'scaleByAge' | 'difficulty'>): number {
  return selectedPool(config).length;
}

/** Keep position-dependent legacy options intact; all other answer orders vary. */
function shuffledAnswers(question: Question): Question {
  if (question.options.some(option => /\b(?:above|below)\b|\b(?:both|either)\s+[a-d]\b|\b[a-d]\s+(?:and|or)\s+[a-d]\b/i.test(option))) {
    return { ...question, options: [...question.options] };
  }
  const order = shuffle(question.options.map((_, index) => index));
  return { ...question, options: order.map(index => question.options[index]), answerIndex: order.indexOf(question.answerIndex) };
}

/**
 * Deal in play order so every player gets a fair share of fresh questions.
 * Fresh questions take priority over a mixed mode's preferred difficulty. Once
 * the eligible bank is exhausted, prefer questions this player has not seen.
 * A fixed difficulty always stays at that level, even when reuse is necessary.
 * The optional source is useful for validating small or user-provided banks.
 */
export function generatePlayerQuestions(config: GameConfig, source?: readonly Question[]): Question[][] {
  const pool = shuffle(selectedPool(config, source));
  if (pool.length === 0) throw new Error('No questions match these categories and difficulty. Choose another difficulty or category.');
  const result = config.players.map((): Question[] => []);
  const playerSeen = config.players.map(() => new Set<string>());
  const playerCategories = config.players.map(() => new Map<string, number>());
  const useCounts = new Map<string, number>();
  const plans = config.players.map(player => {
    if (config.scaleByAge) return difficultyPlan(config.questionsPerPlayer, ageDistribution(player.age));
    if (config.difficulty && config.difficulty !== 'mixed') return Array<QuestionDifficulty>(config.questionsPerPlayer).fill(config.difficulty);
    return difficultyPlan(config.questionsPerPlayer, [0.4, 0.4, 0.2]);
  });

  for (let round = 0; round < config.questionsPerPlayer; round++) {
    for (let playerIndex = 0; playerIndex < config.players.length; playerIndex++) {
      const seen = playerSeen[playerIndex];
      if (seen.size === pool.length) seen.clear();
      const unused = pool.filter(question => !useCounts.has(question.id));
      let candidates = unused.length ? unused : pool.filter(question => !seen.has(question.id));
      // Within the freshness constraint, avoid overusing any individual question.
      const minimumUses = Math.min(...candidates.map(question => useCounts.get(question.id) ?? 0));
      candidates = candidates.filter(question => (useCounts.get(question.id) ?? 0) === minimumUses);
      const preferred = candidates.filter(question => question.difficulty === plans[playerIndex][round]);
      if (preferred.length) candidates = preferred;
      const categoryCounts = playerCategories[playerIndex];
      const minimumCategoryUses = Math.min(...candidates.map(question => categoryCounts.get(question.category) ?? 0));
      candidates = candidates.filter(question => (categoryCounts.get(question.category) ?? 0) === minimumCategoryUses);
      const question = candidates[Math.floor(Math.random() * candidates.length)];
      result[playerIndex].push(shuffledAnswers(question));
      seen.add(question.id);
      useCounts.set(question.id, (useCounts.get(question.id) ?? 0) + 1);
      categoryCounts.set(question.category, (categoryCounts.get(question.category) ?? 0) + 1);
    }
  }
  return result;
}
