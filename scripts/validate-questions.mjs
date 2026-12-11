import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const errors = [];
const ids = new Map();
const prompts = new Map();
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
let questionCount = 0;
const files = readdirSync('src/data').filter(file => file.endsWith('.json'));
for (const file of files) {
  const category = file.slice(0, -5);
  let questions;
  try { questions = JSON.parse(readFileSync(resolve('src/data', file), 'utf8')); }
  catch (error) { errors.push(`${file}: ${error.message}`); continue; }
  if (!Array.isArray(questions) || !questions.length) { errors.push(`${file}: expected a nonempty question array`); continue; }
  for (const question of questions) {
    questionCount++;
    const label = question.id || `${file} question ${questionCount}`;
    if (typeof question.id !== 'string' || !question.id.trim()) errors.push(`${label}: missing ID`);
    if (ids.has(question.id)) errors.push(`${label}: duplicate ID (also in ${ids.get(question.id)})`);
    ids.set(question.id, file);
    if (question.category !== category) errors.push(`${label}: category must be ${category}`);
    if (!['easy', 'medium', 'hard'].includes(question.difficulty)) errors.push(`${label}: invalid difficulty`);
    if (typeof question.question !== 'string' || !question.question.trim()) errors.push(`${label}: missing question`);
    else {
      const prompt = normalize(question.question);
      if (prompts.has(prompt)) errors.push(`${label}: duplicate prompt (also ${prompts.get(prompt)})`);
      prompts.set(prompt, label);
    }
    if (!Array.isArray(question.options) || question.options.length !== 4 || question.options.some(option => typeof option !== 'string' || !option.trim())) errors.push(`${label}: exactly four nonempty options required`);
    else if (new Set(question.options.map(normalize)).size !== 4) errors.push(`${label}: options must be distinct`);
    if (!Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3) errors.push(`${label}: answerIndex must be 0–3`);
    for (const field of ['explanation', 'topic']) if (question[field] !== undefined && (typeof question[field] !== 'string' || !question[field].trim())) errors.push(`${label}: ${field} must be nonempty text`);
  }
  if (!['easy', 'medium', 'hard'].every(level => questions.some(question => question.difficulty === level))) errors.push(`${file}: each difficulty needs at least one question`);
}
if (errors.length) {
  console.error(`Question validation failed (${errors.length} issues):\n${errors.join('\n')}`);
  process.exitCode = 1;
} else console.log(`Validated ${questionCount.toLocaleString()} questions across ${files.length} categories: unique IDs and prompts, four distinct choices, valid answers and difficulties.`);
