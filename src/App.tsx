import { useEffect, useRef, useState } from 'react';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { PlayerCustomizationScreen } from './screens/PlayerCustomizationScreen';
import { SetupScreen } from './screens/SetupScreen';
import { GameScreen } from './screens/GameScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { generatePlayerQuestions } from './hooks/useGameLogic';
import { advanceGame, isGameConfig, migrateGameConfig, readSavedSession, saveSession } from './utils/gameSession';
import { PLAYER_COLORS } from './utils/playerColors';
import type { GameConfig, GameState, Screen } from './types';
import './App.css';

const defaultConfig: GameConfig = {
  players: [{ playerNumber: 1, name: 'Player 1', age: 10, color: PLAYER_COLORS[0] }],
  questionsPerPlayer: 10, categories: ['animals'], scaleByAge: false, difficulty: 'mixed',
};
function readPreferences(): GameConfig {
  try {
    const value = migrateGameConfig(JSON.parse(localStorage.getItem('trivia-time-preferences-v2') || 'null'));
    return isGameConfig(value) ? value : defaultConfig;
  } catch { return defaultConfig; }
}
function App() {
  const [config,setConfig] = useState<GameConfig>(readPreferences);
  const [saved] = useState(readSavedSession);
  const [game,setGame] = useState<GameState | null>(saved?.state ?? null);
  const [selection,setSelection] = useState<{ value: number | null } | null>(saved?.selection ?? null);
  const [screen,setScreen] = useState<Screen>('welcome');
  const [error,setError] = useState('');
  const [saveAvailable,setSaveAvailable] = useState(true);
  const continueLock = useRef(false);
  useEffect(() => {
    try { if (isGameConfig(config)) localStorage.setItem('trivia-time-preferences-v2',JSON.stringify(config)); } catch { /* Preferences are optional when storage is unavailable. */ }
  }, [config]);
  useEffect(() => {
    setSaveAvailable(saveSession(game && !game.gameComplete ? { state: game, selection } : null));
  }, [game, selection]);
  useEffect(() => {
    window.scrollTo(0,0);
    if (screen !== 'game') {
      const title = document.querySelector<HTMLElement>('main h1');
      if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    }
  }, [screen]);
  const start = (nextConfig: GameConfig) => {
    try {
      if (!isGameConfig(nextConfig)) throw new Error('Check player names and ages, and select at least one category.');
      const playerQuestions = generatePlayerQuestions(nextConfig);
      setConfig(nextConfig);
      setGame({
        config: nextConfig, currentPlayerIndex: 0, currentQuestionIndex: 0, gameComplete: false, answers: [],
        playerQuestions, playerScores: nextConfig.players.map(p => ({ playerNumber: p.playerNumber, name: p.name, color: p.color, score: 0, totalQuestions: nextConfig.questionsPerPlayer })),
      });
      setSelection(null); continueLock.current = false; setError(''); setScreen('game');
    } catch (e) { setError(e instanceof Error ? e.message : 'Please choose another category and try again.'); setScreen('setup'); }
  };
  const continueGame = () => {
    if (!game || !selection || continueLock.current) return;
    continueLock.current = true;
    const next = advanceGame(game,selection.value);
    setGame(next); setSelection(null);
    if (next.gameComplete) setScreen('results');
    window.scrollTo(0,0);
  };
  const select = (value: number | null) => {
    if (selection) return;
    continueLock.current = false;
    setSelection({ value });
  };
  const updateConfig = (next: GameConfig) => { setConfig(next); setError(''); };
  return <div className="app">
    <header className="app-header"><div className="brand"><span className="brand-icon" aria-hidden="true">✦</span>trivia time<span style={{ color: '#9e8bd2' }}>.</span></div><span className="header-note">Little discoveries. Big smiles.</span></header>
    {screen === 'welcome' && <WelcomeScreen initialCount={config.players.length} onSelectPlayers={count => {
      setConfig({ ...config, players: Array.from({ length: count }, (_,i) => config.players[i] ?? { playerNumber: i + 1, name: 'Player ' + (i + 1), color: PLAYER_COLORS[i], age: 10 }) });
      setScreen('customization');
    }} onQuickPlay={() => start({ ...config, players: [{ ...config.players[0], name: config.players[0].name.trim() || 'Player 1', age: Number.isInteger(config.players[0].age) && config.players[0].age >= 4 && config.players[0].age <= 99 ? config.players[0].age : 10 }], questionsPerPlayer: 5, categories: ['animals','disney','mario'], scaleByAge: false, difficulty: 'mixed' })} onResume={game && !game.gameComplete ? () => { continueLock.current = false; setScreen('game'); } : undefined} />}
    {screen === 'customization' && <PlayerCustomizationScreen players={config.players} onChange={players => updateConfig({ ...config, players })} onComplete={players => { updateConfig({ ...config, players }); setScreen('setup'); }} onBack={() => setScreen('welcome')} />}
    {screen === 'setup' && <SetupScreen config={config} onChange={updateConfig} onStartGame={start} onBack={() => setScreen('customization')} error={error} />}
    {screen === 'game' && game?.config && <GameScreen key={game.currentQuestionIndex + '-' + game.currentPlayerIndex} currentPlayer={game.currentPlayerIndex} currentQuestion={game.playerQuestions[game.currentPlayerIndex][game.currentQuestionIndex]} questionNumber={game.currentQuestionIndex + 1} totalQuestions={game.config.questionsPerPlayer} playerScores={game.playerScores} selection={selection} onSelect={select} onContinue={continueGame} onQuit={() => setScreen('welcome')} saveAvailable={saveAvailable} />}
    {screen === 'results' && game?.config && <ResultsScreen playerScores={game.playerScores} answers={game.answers} onPlayAgain={() => start(game.config!)} onChangeSetup={() => { setConfig(game.config!); setScreen('setup'); }} onHome={() => setScreen('welcome')} />}
  </div>;
}
export default App;
