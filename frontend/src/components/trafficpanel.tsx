import React from 'react';
import { TrafficStat } from '../types/booking';

const LOAD_LABELS: Record<number, string> = {
  4: 'HIGH LOAD (Derby)',
  3: 'MEDIUM-HIGH LOAD',
  2: 'MEDIUM LOAD',
  1: 'NORMAL LOAD'
};

export const TrafficPanel: React.FC<{ stats: TrafficStat[]; onRefresh: () => void }> = ({
  stats,
  onRefresh
}) => {
  return (
    <div className="panel">
      <div className="section-heading">
        <span>MongoDB Traffic Telemetry (Ένταση Κίνησης ανά Αγώνα)</span>
        <button className="btn-buy" style={{ height: 30, fontSize: '0.78rem' }} onClick={onRefresh}>
          Ανανέωση Logs
        </button>
      </div>

      <div className="grid-2">
        {stats.map((s) => (
          <div key={s.matchId} className="player-card" style={{ borderLeftColor: 'var(--brand-yellow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{s.opponent}</strong>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-orange)' }}>
                {LOAD_LABELS[s.trafficWeight] || 'ACTIVE'}
              </span>
            </div>
            <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>
              Requests: <strong>{s.requests}</strong> &bull; Εισιτήρια που κλείστηκαν:{' '}
              <strong>{s.ticketsBooked}</strong> &bull; Μέσος χρόνος lock: <strong>{s.avgLatencyMs}ms</strong>
            </small>
          </div>
        ))}
      </div>
    </div>
  );
};
