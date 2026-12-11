import { CATEGORIES } from '../data/categories';
import { getAvailableQuestionCount } from '../hooks/useGameLogic';
import type { Category, GameConfig } from '../types';
import './SetupScreen.css';

interface Props { config: GameConfig; onChange: (config: GameConfig) => void; onStartGame: (config: GameConfig) => void; onBack: () => void; error?: string; }
export function SetupScreen({ config, onChange, onStartGame, onBack, error }: Props) {
  const update = (change: Partial<GameConfig>) => onChange({ ...config, ...change });
  const toggle = (id: Category) => update({ categories: config.categories.includes(id) ? config.categories.filter(c => c !== id) : [...config.categories, id] });
  const available = getAvailableQuestionCount(config);
  const total = config.players.length * config.questionsPerPlayer;
  const canStart = config.categories.length > 0 && available > 0;
  const openOptions = () => {
    const heading = document.getElementById('settings-heading');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  };
  return <main className="screen setup-screen">
    <button className="back-button" onClick={onBack}>← Edit players</button>
    <div className="eyebrow">Step 2 of 2 · Make it yours</div>
    <h1>Pick your favorites.</h1>
    <p className="subheading">Choose one category or mix a few.</p>
    <div className="setup-layout">
      <section className="category-picker" aria-labelledby="categories-heading">
        <div className="category-toolbar">
          <h2 id="categories-heading">Categories <span className="selection-count" aria-live="polite">{config.categories.length} selected</span></h2>
          <div className="button-row"><button className="text-button" onClick={() => update({ categories: CATEGORIES.map(c => c.id) })}>Select all</button><button className="text-button" onClick={() => update({ categories: [] })}>Clear</button></div>
        </div>
        <div className="category-grid">{CATEGORIES.map(c => <button key={c.id} className={config.categories.includes(c.id) ? 'category-option selected' : 'category-option'} aria-pressed={config.categories.includes(c.id)} onClick={() => toggle(c.id)}>
          <span className="category-emoji" aria-hidden="true">{c.icon}</span>
          <span className="category-check" aria-hidden="true">{config.categories.includes(c.id) ? '✓' : '+'}</span>
          <span className="category-copy"><strong>{c.name}</strong>{c.id === 'greekmythology' && <span>Includes Percy Jackson</span>}<small>{c.questions.length} questions</small></span>
        </button>)}</div>
      </section>
      <aside className="game-settings panel" aria-labelledby="settings-heading">
        <div className="settings-header"><div><div className="eyebrow">Your game, your way</div><h2 id="settings-heading" tabIndex={-1}>Game options</h2></div><span className="pill">{config.players.length} {config.players.length === 1 ? 'player' : 'players'}</span></div>
        <div className="setup-players">{config.players.map(p => <span key={p.playerNumber} className="setup-player"><span className="player-dot" style={{ background: p.color }} />{p.name}</span>)}</div>
        <div className="settings-controls">
          <fieldset><legend>Questions per player</legend><div className="questions-grid">{([5,10,20,30,50] as const).map(n => <button key={n} className={n === config.questionsPerPlayer ? 'question-button selected' : 'question-button'} aria-pressed={n === config.questionsPerPlayer} onClick={() => update({ questionsPerPlayer: n })}>{n}</button>)}</div><p className="setting-hint">{total} total · about {Math.max(1, Math.round(total / 3))} minutes</p></fieldset>
          <fieldset><legend>Challenge level</legend><div className="difficulty-options">{(['mixed','easy','medium','hard'] as const).map(d => <button key={d} disabled={config.scaleByAge} className={d === config.difficulty && !config.scaleByAge ? 'level-button selected' : 'level-button'} aria-pressed={d === config.difficulty && !config.scaleByAge} onClick={() => update({ difficulty: d })}>{d === 'mixed' ? 'Mixed' : d[0].toUpperCase() + d.slice(1)}</button>)}</div><p className="setting-hint">{config.scaleByAge ? 'Personalized for each player.' : config.difficulty === 'mixed' ? 'A little of everything.' : 'Every question at your chosen level.'}</p></fieldset>
        </div>
        <label className="age-toggle"><input type="checkbox" checked={config.scaleByAge} onChange={e => update({ scaleByAge: e.target.checked })} /><span><strong>Adjust difficulty by age</strong><small>Younger players get more easy questions.</small></span></label>
        <div className="game-summary" aria-live="polite"><strong>{available.toLocaleString()} questions to explore</strong><p>{config.categories.length === 0 ? 'Select at least one category to start.' : available < total ? 'Some questions will repeat. Add categories or choose a shorter game for more variety.' : 'Shuffled answers. No timer. Play at your pace.'}</p></div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="primary-button start-button desktop-start" disabled={!canStart} onClick={() => onStartGame(config)}>Let's play <span aria-hidden="true">→</span></button>
      </aside>
    </div>
    <div className="setup-bottom-bar"><div className="setup-bottom-inner">
      <div className="setup-bottom-summary"><strong>{canStart ? config.questionsPerPlayer + ' questions each' : 'Choose a category'}</strong><button className="text-button" onClick={openOptions}>Game options ↑</button></div>
      <button className="primary-button" disabled={!canStart} onClick={() => onStartGame(config)}>Let's play <span aria-hidden="true">→</span></button>
    </div></div>
  </main>;
}
