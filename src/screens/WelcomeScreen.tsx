import { useState } from 'react';
import { CATEGORIES, totalQuestionCount } from '../data/categories';
import './WelcomeScreen.css';

interface Props { onSelectPlayers: (count: number) => void; onQuickPlay: () => void; onResume?: () => void; initialCount: number; }
export function WelcomeScreen({ onSelectPlayers, onQuickPlay, onResume, initialCount }: Props) {
  const [count, setCount] = useState(initialCount);
  return <main className="screen welcome-screen">
    <div className="welcome-hero">
      <div className="welcome-copy">
        <div className="eyebrow">A little curiosity. A lot of fun.</div>
        <h1>Big questions.<br /><span>Brilliant little minds.</span></h1>
        <p className="welcome-description">Pick your favorites. Play solo or pass the device around.</p>
      </div>
      <section className="welcome-play panel" aria-labelledby="play-heading">
        {onResume && <button className="primary-button resume-button" onClick={onResume}>Resume saved game →</button>}
        <h2 id="play-heading">Who's playing?</h2>
        <p className="muted">Go solo or pass the device around.</p>
        <div className="player-grid" aria-label="Number of players">{[1,2,3,4,5,6,7,8].map(n => <button key={n} aria-pressed={count === n} className={count === n ? 'player-button selected' : 'player-button'} onClick={() => setCount(n)} aria-label={n + (n === 1 ? ' player' : ' players')}>{n}</button>)}</div>
        <button className="primary-button" onClick={() => onSelectPlayers(count)}>{count === 1 ? 'Set up my game' : 'Set up ' + count + ' players'} <span aria-hidden="true">→</span></button>
        <button className="text-button quick-play" onClick={onQuickPlay}>Quick solo game · 5 questions</button>
      </section>
    </div>
    <div className="welcome-stats" aria-label="Game library"><span><strong>{totalQuestionCount.toLocaleString()}</strong> questions</span><span><strong>{CATEGORIES.length}</strong> categories</span><span><strong>1–8</strong> players</span></div>
    <p className="feature-note">No timer. No pressure. Just one more question.</p>
    <section className="discover" aria-labelledby="discover-heading">
      <div className="discover-heading"><h2 id="discover-heading">Find your kind of curious</h2><span className="muted">A world for everyone</span></div>
      <div className="discovery-grid">
        <div className="discovery-card lavender"><span aria-hidden="true">⚡</span><div><h3>Calling all wizards</h3><p>Characters, Hogwarts, spells & creatures.<br />Explore the world of Harry Potter.</p></div></div>
        <div className="discovery-card peach"><span aria-hidden="true">🔱</span><div><h3>Gods, heroes & demigods</h3><p>Greek mythology meets Percy Jackson.<br />Your next quest starts here.</p></div></div>
        <div className="discovery-card mint"><span aria-hidden="true">🌿</span><div><h3>Stay wonderfully curious</h3><p>Animals, dinosaurs, games & stories.<br />Learn something new as you play.</p></div></div>
      </div>
    </section>
    <p className="welcome-footer">Made for family game night · Play at your own pace</p>
  </main>;
}
