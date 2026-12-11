import { useEffect, useRef, useState } from 'react';
import { getCategory } from '../data/categories';
import type { Question, PlayerScore } from '../types';
import './GameScreen.css';

interface Props {
  currentPlayer: number; currentQuestion: Question; questionNumber: number; totalQuestions: number;
  playerScores: PlayerScore[]; selection: { value: number | null } | null;
  saveAvailable: boolean;
  onSelect: (value: number | null) => void; onContinue: () => void; onQuit: () => void;
}
export function GameScreen({ currentPlayer, currentQuestion, questionNumber, totalQuestions, playerScores, selection, onSelect, onContinue, onQuit, saveAvailable }: Props) {
  const [ready, setReady] = useState(playerScores.length === 1 || selection !== null);
  const [showQuit, setShowQuit] = useState(false);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const handoffRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const player = playerScores[currentPlayer];
  const correct = selection?.value === currentQuestion.answerIndex;
  const finished = (questionNumber - 1) * playerScores.length + currentPlayer + (selection ? 1 : 0);
  const gameTotal = totalQuestions * playerScores.length;
  const last = questionNumber === totalQuestions && currentPlayer === playerScores.length - 1;
  const category = getCategory(currentQuestion.category);
  useEffect(() => { if (ready && !selection) questionRef.current?.focus(); }, [ready, selection]);
  useEffect(() => { if (!ready) handoffRef.current?.focus(); }, [ready]);
  useEffect(() => { if (selection) feedbackRef.current?.focus(); }, [selection]);
  useEffect(() => {
    if (showQuit) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [showQuit]);
  return <main className="screen game-screen">
    <div className="game-toolbar"><span className="pill"><span className="player-dot" style={{ background: player.color }} /><span>{player.name}'s turn</span></span><button className="text-button" onClick={() => setShowQuit(true)}>Pause game</button></div>
    <div className="progress-label"><span>Round {questionNumber} of {totalQuestions}</span><span>{finished} / {gameTotal} answered</span></div>
    <progress className="game-progress" aria-label="Game progress" value={finished} max={gameTotal} />
    {!ready ? <section className="handoff panel">
      <div className="handoff-art" aria-hidden="true">✋</div><div className="eyebrow">Pass the device</div>
      <h1 ref={handoffRef} tabIndex={-1}>You're up, {player.name}!</h1><p className="muted">Your question is ready when you are.</p>
      <button className="primary-button" onClick={() => setReady(true)}>I'm ready →</button>
    </section> : <section className="question-panel panel">
      <div className="question-meta"><span>{category?.icon} {currentQuestion.topic || category?.name}</span><span className={'difficulty-badge ' + currentQuestion.difficulty}>{currentQuestion.difficulty}</span></div>
      <h1 className="question-text" tabIndex={-1} ref={questionRef}>{currentQuestion.question}</h1>
      <p className="question-instruction">Choose one answer.</p>
      <div className="answers-grid">{currentQuestion.options.map((option, index) => {
        const isAnswer = selection !== null && index === currentQuestion.answerIndex;
        const wrong = selection !== null && selection.value === index && !correct;
        return <button key={index} className={'answer-button' + (isAnswer ? ' correct' : wrong ? ' incorrect' : '')} disabled={selection !== null} onClick={() => onSelect(index)}>
          <span className="answer-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span><span className="answer-text">{option}</span>
          {isAnswer && <span className="answer-status">✓ <span className="sr-only">Correct answer</span></span>}
          {wrong && <span className="answer-status">✕ <span className="sr-only">Your answer, incorrect</span></span>}
        </button>;
      })}</div>
      {selection ? <div className={'answer-feedback ' + (correct ? 'success' : 'learn')} ref={feedbackRef} tabIndex={-1} role="status">
        <h2>{correct ? 'Nicely done!' : selection.value === null ? 'A new fact for next time.' : 'Good try. Here’s the answer.'}</h2>
        <p><strong>{currentQuestion.options[currentQuestion.answerIndex]}</strong>{currentQuestion.explanation && ' — ' + currentQuestion.explanation}</p>
        <button className="primary-button continue-button" onClick={onContinue}>{last ? 'See results' : playerScores.length > 1 ? 'Next player' : 'Next question'} <span aria-hidden="true">→</span></button>
      </div> : <div className="question-bottom"><span>Take your time.</span><button className="text-button" onClick={() => onSelect(null)}>Skip question</button></div>}
    </section>}
    <div className="live-scoreboard" aria-label="Current scores">{playerScores.map((p,i) => <div key={p.playerNumber} className={i === currentPlayer ? 'live-score active' : 'live-score'}><span className="player-dot" style={{ background: p.color }} /><span>{p.name}</span><strong>{p.score + (i === currentPlayer && selection && correct ? 1 : 0)}</strong></div>)}</div>
    <dialog ref={dialogRef} className="pause-dialog" aria-labelledby="pause-title" onCancel={() => setShowQuit(false)} onClose={() => setShowQuit(false)}>
      <h2 id="pause-title">Take a little break?</h2><p>{saveAvailable ? 'Your game is saved on this device. You can come back to this question later.' : 'This browser could not save your game. Keep this tab open to resume; refreshing or closing it will lose your progress.'}</p><div className="button-row"><button className="primary-button" autoFocus onClick={() => setShowQuit(false)}>Keep playing</button><button className="secondary-button" onClick={onQuit}>{saveAvailable ? 'Save & go home' : 'Back to home'}</button></div>
    </dialog>
  </main>;
}
