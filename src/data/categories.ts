import type { Category, Question } from '../types';
import animals from './animals.json';
import pokemon from './pokemon.json';
import prehistoric from './prehistoric.json';
import comics from './comics.json';
import disney from './disney.json';
import mario from './mario.json';
import starwars from './starwars.json';
import harrypotter from './harrypotter.json';
import minecraft from './minecraft.json';
import dragonballz from './dragonballz.json';
import bible from './bible.json';
import greekmythology from './greekmythology.json';

export interface CategoryInfo {
  id: Category;
  name: string;
  icon: string;
  description: string;
  group: 'Nature & discovery' | 'Games & adventures' | 'Stories & legends';
  questions: Question[];
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'animals', name: 'Animals', icon: '🐾', description: 'Wildlife, habitats, and amazing adaptations.', group: 'Nature & discovery', questions: animals as Question[] },
  { id: 'prehistoric', name: 'Prehistoric', icon: '🦖', description: 'Dinosaurs, fossils, and life long ago.', group: 'Nature & discovery', questions: prehistoric as Question[] },
  { id: 'pokemon', name: 'Pokémon', icon: '⚡', description: 'Pokémon, their types, and the world of Trainers.', group: 'Games & adventures', questions: pokemon as Question[] },
  { id: 'mario', name: 'Mario', icon: '🍄', description: 'Power-ups, pals, and the Mushroom Kingdom.', group: 'Games & adventures', questions: mario as Question[] },
  { id: 'minecraft', name: 'Minecraft', icon: '🧱', description: 'Mobs, crafting, and block-building adventures.', group: 'Games & adventures', questions: minecraft as Question[] },
  { id: 'comics', name: 'Comics', icon: '🦸', description: 'Superheroes, villains, and their worlds.', group: 'Stories & legends', questions: comics as Question[] },
  { id: 'disney', name: 'Disney', icon: '🏰', description: 'Animated favorites, characters, and stories.', group: 'Stories & legends', questions: disney as Question[] },
  { id: 'starwars', name: 'Star Wars', icon: '🌌', description: 'Jedi, droids, and a galaxy far, far away.', group: 'Stories & legends', questions: starwars as Question[] },
  { id: 'dragonballz', name: 'Dragon Ball Z', icon: '🐉', description: 'Saiyans, transformations, and legendary battles.', group: 'Stories & legends', questions: dragonballz as Question[] },
  { id: 'bible', name: 'Bible', icon: '📖', description: 'People, places, and stories from the Bible.', group: 'Stories & legends', questions: bible as Question[] },
  { id: 'greekmythology', name: 'Greek Mythology', icon: '🔱', description: 'Ancient gods and heroes, plus Percy Jackson adventures.', group: 'Stories & legends', questions: greekmythology as Question[] },
  { id: 'harrypotter', name: 'Harry Potter', icon: '⚡', description: 'Characters, Hogwarts, spells, creatures, and magical adventures.', group: 'Stories & legends', questions: harrypotter as Question[] },
];

export function getCategory(id: string): CategoryInfo | undefined {
  return CATEGORIES.find(category => category.id === id);
}

export const totalQuestionCount = CATEGORIES.reduce((total, category) => total + category.questions.length, 0);
