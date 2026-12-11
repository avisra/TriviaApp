export type Category =
  | 'animals'
  | 'pokemon'
  | 'prehistoric'
  | 'comics'
  | 'disney'
  | 'mario'
  | 'starwars'
  | 'harrypotter'
  | 'minecraft'
  | 'dragonballz'
  | 'bible'
  | 'greekmythology';

export interface Question {
  id: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
  topic?: string;
}

export type Difficulty = 'mixed' | 'easy' | 'medium' | 'hard';

export interface AnswerRecord {
  question: Question;
  selectedAnswer: number | null;
  playerNumber: number;
}

export interface Player {
  playerNumber: number;
  name: string;
  color: string;
  age: number;
}

export interface GameConfig {
  players: Player[];
  questionsPerPlayer: 5 | 10 | 20 | 30 | 50;
  categories: Category[];
  scaleByAge: boolean;
  difficulty: Difficulty;
}

export interface PlayerScore {
  playerNumber: number;
  name: string;
  color: string;
  score: number;
  totalQuestions: number;
}

export interface GameState {
  config: GameConfig | null;
  currentPlayerIndex: number;
  currentQuestionIndex: number;
  playerScores: PlayerScore[];
  playerQuestions: Question[][];
  gameComplete: boolean;
  answers: AnswerRecord[];
}

export type Screen = 'welcome' | 'customization' | 'setup' | 'game' | 'results';
