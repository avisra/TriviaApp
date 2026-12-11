import { useState } from 'react';
import type { PlayerScore, AnswerRecord } from '../types';
import { getCategory } from '../data/categories';
import './ResultsScreen.css';

interface Props { playerScores: PlayerScore[]; answers: AnswerRecord[]; onPlayAgain: () => void; onChangeSetup: () => void; onHome: () => void; }
export function ResultsScreen({ playerScores, answers, onPlayAgain, onChangeSetup, onHome }: Props) {
  const [onlyMissed,setOnlyMissed] = useState(true);
  const [reviewPlayer,setReviewPlayer] = useState('all');
  const sorted = [...playerScores].sort((a,b) => b.score - a.score);
  const leaders = sorted.filter(p => p.score === sorted[0].score);
  const solo = playerScores.length === 1;
  const missed = answers.filter(a => a.selectedAnswer !== a.question.answerIndex).length;
  const review = answers.filter(a => (!onlyMissed || a.selectedAnswer !== a.question.answerIndex) && (reviewPlayer === 'all' || a.playerNumber === Number(reviewPlayer)));
  return <main className="screen results-screen">
    <div className="results-intro"><span className="results-star" aria-hidden="true">✦</span><div className="eyebrow">Curiosity looks good on you</div>
      <h1>{solo ? 'Look what you learned!' : leaders.length > 1 ? 'A shared victory!' : leaders[0].name + ' takes the crown!'}</h1>
      <p className="subheading">{solo ? 'Every question is a little discovery. Ready for another?' : leaders.length > 1 ? leaders.map(p => p.name).join(' & ') + ' tied for first place.' : 'Great game, everyone. There’s always something new to discover.'}</p>
    </div>
    <section className="scoreboard panel" aria-labelledby="scores-title"><h2 id="scores-title">{solo ? 'Your score' : 'The final scores'}</h2>{sorted.map(p => <div className="score-row" key={p.playerNumber}><div className="score-player"><span className="score-rank">{solo ? '★' : sorted.findIndex(s => s.score === p.score) + 1}</span><span className="player-dot" style={{ background: p.color }} /><strong>{p.name}</strong></div><div className="final-score"><strong>{p.score}<span> / {p.totalQuestions}</span></strong><small>{Math.round(p.score / p.totalQuestions * 100)}% correct</small></div></div>)}</section>
    <div className="result-actions"><button className="primary-button" onClick={onPlayAgain}>Play again · same setup →</button><button className="secondary-button" onClick={onChangeSetup}>Change categories & settings</button><button className="text-button" onClick={onHome}>Back to home</button></div>
    <section className="review-section" aria-labelledby="review-title">
      <div className="review-heading"><div><div className="eyebrow">Take something with you</div><h2 id="review-title">Your question recap</h2></div><span className="pill">{answers.length - missed} correct · {missed} to revisit</span></div>
      <div className="review-controls"><label><input type="checkbox" checked={onlyMissed} onChange={e => setOnlyMissed(e.target.checked)} /> Show missed & skipped only</label>{!solo && <select value={reviewPlayer} onChange={e => setReviewPlayer(e.target.value)} aria-label="Filter recap by player"><option value="all">All players</option>{playerScores.map(p => <option key={p.playerNumber} value={p.playerNumber}>{p.name}</option>)}</select>}</div>
      {review.length === 0 ? <div className="panel recap-empty"><h3>{missed === 0 ? 'A perfect round. Nicely done!' : 'Nothing to revisit here.'}</h3><p>Uncheck the filter to see all your questions.</p></div> : <div className="review-list">{review.map((a,i) => <details className="review-item" key={a.playerNumber + '-' + a.question.id + '-' + i}>
        <summary><span className={a.selectedAnswer === a.question.answerIndex ? 'review-mark right' : 'review-mark'} aria-label={a.selectedAnswer === a.question.answerIndex ? 'Correct' : 'Missed'}>{a.selectedAnswer === a.question.answerIndex ? '✓' : '↻'}</span><span>{a.question.question}<small>{!solo && (playerScores.find(p => p.playerNumber === a.playerNumber)?.name + ' · ')}{a.question.topic || getCategory(a.question.category)?.name}</small></span><span className="review-expand" aria-hidden="true">+</span></summary>
        <div className="review-answer"><p>Your answer: <strong>{a.selectedAnswer === null ? 'Skipped' : a.question.options[a.selectedAnswer]}</strong></p><p>Correct answer: <strong>{a.question.options[a.question.answerIndex]}</strong></p>{a.question.explanation && <p>{a.question.explanation}</p>}</div>
      </details>)}</div>}
    </section>
  </main>;
}
