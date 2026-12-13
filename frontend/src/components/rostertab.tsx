import React, { useState } from 'react';
import { RosterData } from '../types/booking';

export const RosterTab: React.FC<{ roster: RosterData | null }> = ({ roster }) => {
  const [posFilter, setPosFilter] = useState<'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD'>('ALL');

  if (!roster) return <div className="panel">Φόρτωση ρόστερ από MongoDB...</div>;

  const filtered =
    posFilter === 'ALL'
      ? roster.players
      : roster.players.filter((p) => p.position === posFilter);

  return (
    <div className="panel">
      <div className="season-box" style={{ marginBottom: 18 }}>
        <div>
          <span style={{ color: 'var(--brand-yellow)', fontSize: '0.78rem', fontWeight: 700 }}>
            HEAD COACH &bull; ΣΧΗΜΑΤΙΣΜΟΣ {roster.coach.formation}
          </span>
          <h3 style={{ fontSize: '1.2rem', marginTop: 2 }}>{roster.coach.name}</h3>
          <p style={{ color: '#cbd5e1', fontSize: '0.88rem', marginTop: 4 }}>{roster.coach.bio}</p>
        </div>
      </div>

      <div className="section-heading">
        <span>Ρόστερ Ποδοσφαιριστών ({filtered.length})</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
            <button
              key={pos}
              className={`nav-btn ${posFilter === pos ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => setPosFilter(pos)}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      <div className="roster-grid">
        {filtered.map((player) => (
          <div key={player.number} className="player-card">
            <div>
              <span className="player-num">#{player.number}</span>
              <strong>{player.name}</strong>
            </div>
            <small style={{ color: 'var(--text-muted)' }}>
              Θέση: {player.position} &bull; Ηλικία: {player.age}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
};
