import { PLAYER_COLORS } from '../utils/playerColors';
import type { Player } from '../types';
import './PlayerCustomizationScreen.css';

const colorNames = ['Purple','Pink','Blue','Green','Sunset','Teal','Pastel','Coral'];
interface Props { players: Player[]; onChange: (players: Player[]) => void; onComplete: (players: Player[]) => void; onBack: () => void; }
export function PlayerCustomizationScreen({ players, onChange, onComplete, onBack }: Props) {
  const update = (index: number, change: Partial<Player>) => onChange(players.map((p,i) => i === index ? { ...p, ...change } : p));
  return <main className="screen customization-screen">
    <button className="back-button" onClick={onBack}>← Number of players</button>
    <div className="eyebrow">Step 1 of 2 · Meet the players</div>
    <h1>{players.length === 1 ? 'Make yourself at home.' : 'Get the whole crew ready.'}</h1>
    <p className="subheading">Add a name and a favorite color. Ages are only used if you turn on age-based difficulty.</p>
    <form onSubmit={e => { e.preventDefault(); onComplete(players.map(p => ({ ...p, name: p.name.trim() || 'Player ' + p.playerNumber }))); }}>
      <div className="player-forms">{players.map((player,index) => <section className="player-form panel" key={player.playerNumber}>
        <div className="player-form-heading"><span className="player-avatar" style={{ background: player.color }}>{player.playerNumber}</span><h2>Player {player.playerNumber}</h2></div>
        <div className="player-inputs"><label htmlFor={'name-' + index}>Name<input id={'name-' + index} autoComplete="off" maxLength={20} value={player.name} placeholder={'Player ' + player.playerNumber} onChange={e => update(index,{ name: e.target.value })} /></label>
        <label className="age-input" htmlFor={'age-' + index}>Age<input id={'age-' + index} type="number" inputMode="numeric" min={4} max={99} required value={Number.isNaN(player.age) ? '' : player.age} onChange={e => update(index,{ age: e.target.valueAsNumber })} /></label></div>
        <fieldset className="color-field"><legend>Pick a color</legend><div className="color-grid">{PLAYER_COLORS.map((color,i) => <button type="button" key={color} className={player.color === color ? 'color-option selected' : 'color-option'} style={{ background: color }} aria-label={colorNames[i]} aria-pressed={player.color === color} onClick={() => update(index,{ color })}>{player.color === color && <span aria-hidden="true">✓</span>}</button>)}</div></fieldset>
      </section>)}</div>
      <div className="customization-actions"><p className="muted">Names can be nicknames. It's all for fun.</p><button className="primary-button" type="submit">Choose categories →</button></div>
    </form>
  </main>;
}
