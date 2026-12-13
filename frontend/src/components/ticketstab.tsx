import React, { useState } from 'react';
import { api } from '../api/client';
import { TicketsSummary, TrafficStat } from '../types/booking';
import { TrafficPanel } from './trafficpanel';

interface Props {
  summary: TicketsSummary;
  trafficStats: TrafficStat[];
  onUpdated: (nextSummary: TicketsSummary) => void;
  onRefreshTraffic: () => void;
}

// Match Calendar
function formatGreekSunday(dateStr: string, timeStr: string): string {
  const clean = dateStr.slice(0, 10);
  const map: Record<string, string> = {
    '2027-01-03': 'Κυριακή 03 Ιανουαρίου',
    '2027-01-10': 'Κυριακή 10 Ιανουαρίου',
    '2027-01-17': 'Κυριακή 17 Ιανουαρίου',
    '2027-01-24': 'Κυριακή 24 Ιανουαρίου'
  };
  return `${map[clean] || clean} — ${timeStr}`;
}

// Opponent Logos
const OPPONENT_LOGOS: Record<string, string> = {
  'Μακεδονικός Σιάτιστας': '/Public/img/Μακεδονικός_Σιάτιστας.svg.webp',
  'Αναγέννηση Άρτας': '/Public/img/Anagenisi_Arta_logo.png',
  'ΠΑΣ Γιάννινα': '/Public/img/PAS_Giannina_emblem_2017.png',
  'Βέροια FC': '/Public/img/ΠΣ_Βέροια.svg'

};


export const TicketsTab: React.FC<Props> = ({
  summary,
  trafficStats,
  onUpdated,
  onRefreshTraffic
}) => {
  // Starting With 1 Ticket
  const [seasonQty, setSeasonQty] = useState<number>(1);
  const [matchQty, setMatchQty] = useState<Record<number, number>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const getQty = (matchId: number) => matchQty[matchId] ?? 1;

  const updateMatchQty = (matchId: number, raw: number, maxAllowed: number) => {
    const safe = Number.isFinite(raw) ? Math.max(1, Math.min(Math.max(1, maxAllowed), Math.floor(raw))) : 1;
    setMatchQty((prev) => ({ ...prev, [matchId]: safe }));
  };

  const handleSeasonBuy = async () => {
    setLoadingKey('season');
    setFeedback(null);
    try {
      const next = await api.bookSeason(seasonQty);
      onUpdated(next);
      setSeasonQty(1);
      setFeedback({
        kind: 'ok',
        text: `Κλείστηκαν ${seasonQty} εισιτήριο/α διαρκείας για τη σεζόν 2026-2027.`
       
      });
    } catch (e: any) {
      setFeedback({ kind: 'err', text: e.message });
    } finally {
      setLoadingKey(null);
    }
  };

  const handleMatchBuy = async (matchId: number, opponent: string) => {
    const qty = getQty(matchId);
    setLoadingKey(`match-${matchId}`);
    setFeedback(null);
    try {
      const next = await api.bookMatch(matchId, qty);
      onUpdated(next);
      onRefreshTraffic();
      setMatchQty((prev) => ({ ...prev, [matchId]: 1 }));
      setFeedback({
        kind: 'ok',
        text: `Κλείστηκαν ${qty} εισιτήριο/α για τον αγώνα Καστοριά FC - ${opponent}.`
      });
    } catch (e: any) {
      setFeedback({ kind: 'err', text: e.message });
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <>
      {/* Telemetry Bar */}
      <section className="telemetry-strip">
        <div className="stat-cell">
          <span>Συνολική Χωρητικότητα</span>
          <strong>{summary.totalCapacity.toLocaleString('el-GR')}</strong>
        </div>
        <div className="stat-cell">
          <span>Season Tickets Πωληθέντα</span>
          <strong>{summary.seasonTicketsSold.toLocaleString('el-GR')}</strong>
        </div>
        <div className="stat-cell">
          <span>Διαθέσιμη Βάση ανά Αγώνα</span>
          <strong>{summary.baseAvailableForMatches.toLocaleString('el-GR')}</strong>
        </div>
      </section>

      {feedback && <div className={`toast ${feedback.kind}`}>{feedback.text}</div>}

      {/* 1. Season Tickets */}
      <section className="panel">
        <h2 className="section-heading">Εισιτήρια Διαρκείας (Season Tickets)</h2>
        <div className="season-box">
            <div>
         <strong style={{ fontSize: '1.05rem' }}>
           Κάρτα Διαρκείας Σεζόν — Δημοτικό Στάδιο Καστοριάς{' '}
           <span style={{ color: '#fb923c', marginLeft: 8 }}>
             • {(summary.seasonTicketPrice ?? 80).toFixed(2)}€ / κάρτα
           </span>
         </strong>
         <p style={{ color: '#cbd5e1', fontSize: '0.88rem', marginTop: 4 }}>
           Σύνολο επιλογής:{' '}
           <strong>{(seasonQty * (summary.seasonTicketPrice ?? 80)).toFixed(2)}€</strong>
         </p>
       </div>


          <div className="booking-controls">
            <div className="stepper">
              <button
                type="button"
                aria-label="Μείωση διαρκείας"
                onClick={() => setSeasonQty((q) => Math.max(1, q - 1))}
              >
                -
              </button>
              <input
                type="number"
                min={1}
                max={summary.baseAvailableForMatches}
                value={seasonQty}
                onChange={(e) => setSeasonQty(Math.max(1, Number(e.target.value) || 1))}
              />
              <button
                type="button"
                aria-label="Αύξηση διαρκείας"
                onClick={() =>
                  setSeasonQty((q) => Math.min(summary.baseAvailableForMatches, q + 1))
                }
              >
                +
              </button>
            </div>

            <button
              className="btn-buy season"
              disabled={loadingKey === 'season' || summary.baseAvailableForMatches === 0}
              onClick={handleSeasonBuy}
            >
              {loadingKey === 'season' ? 'Κράτηση...' : 'Αγορά Διαρκείας'}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Match Tickets */}
      <section className="panel">
        <h2 className="section-heading">Εισιτήρια Αγώνων (Match Tickets)</h2>
        <div className="match-list">
          {summary.matches.map((m) => {
            const qty = getQty(m.id);
            const pctLeft = Math.round((m.availableTickets / summary.totalCapacity) * 100);
            const price = m.ticketPrice ?? 10;


            return (
              <article key={m.id} className="match-card">
                {/* Ημερομηνία & Ώρα πάνω από κάθε ματς */}
                <div className="match-date-bar">
                  <span>{formatGreekSunday(m.matchDate, m.kickoffTime)}</span>
                  <span className="traffic-pill">
                    {pctLeft}%
                  </span>
                </div>
                <div className="match-body">
                    <div className="teams-row">                   
                      <img src="Public/img/Kastoria_1980.png" alt="Kastoria FC" />
                      <strong>Καστοριά FC</strong>
                      <span className="vs-badge">VS</span>
                      <img
                      src={OPPONENT_LOGOS[m.opponent] || '/img/Kastoria_1980.png'}
                      alt={m.opponent}
                    />
                    <strong>{m.opponent}</strong>
                  </div>


                 <div className="remaining-box">
                   <div className="remaining-count">
                         {m.availableTickets.toLocaleString('el-GR')}{' '}
                          <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                       / {summary.baseAvailableForMatches.toLocaleString('el-GR')} διαθέσιμα
                      </span>
                   </div>
                 <div className="progress-track">
                 <div className="progress-fill" style={{ width: `${pctLeft}%` }} />
                 </div>
                 <div style={{ marginTop: 6, fontSize: '0.88rem', color: '#cbd5e1' }}>
                       Τιμή εισιτηρίου: <strong style={{ color: '#fb923c' }}>{price.toFixed(2)}€</strong>
                      {qty > 1 && (
                     <span style={{ color: '#94a3b8' }}>
                      {' '}(Σύνολο: <strong>{(qty * price).toFixed(2)}€</strong>)
                     </span>
                     )}
                    </div>
                </div>


                  <div className="booking-controls">
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label="Μείωση εισιτηρίων"
                        onClick={() => updateMatchQty(m.id, qty - 1, m.availableTickets)}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={m.availableTickets}
                        value={qty}
                        onChange={(e) =>
                          updateMatchQty(m.id, Number(e.target.value), m.availableTickets)
                        }
                      />
                      <button
                        type="button"
                        aria-label="Αύξηση εισιτηρίων"
                        onClick={() => updateMatchQty(m.id, qty + 1, m.availableTickets)}
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="btn-buy"
                      disabled={loadingKey === `match-${m.id}` || m.availableTickets === 0}
                      onClick={() => handleMatchBuy(m.id, m.opponent)}
                    >
                      {m.availableTickets === 0
                        ? 'Sold Out'
                        : loadingKey === `match-${m.id}`
                        ? 'Κράτηση...'
                        : 'Κράτηση'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
};
