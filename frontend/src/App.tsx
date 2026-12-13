import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { Navbar } from './components/navbar';
import { ClubTab } from './components/clubtab';
import { RosterTab } from './components/rostertab';
import { TicketsTab } from './components/ticketstab';
import { ClubInfo, RosterData, TabKey, TicketsSummary, TrafficStat } from './types/booking';
import './styles/tokens.css';
import './styles/app.css';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('tickets');
  const [club, setClub] = useState<ClubInfo | null>(null);
  const [roster, setRoster] = useState<RosterData | null>(null);
  const [summary, setSummary] = useState<TicketsSummary | null>(null);
  const [traffic, setTraffic] = useState<TrafficStat[]>([]);

  const loadTraffic = () => {
    api.getTrafficStats().then(setTraffic).catch(() => {});
  };

  useEffect(() => {
    api.getClub().then(setClub).catch(() => {});
    api.getRoster().then(setRoster).catch(() => {});
    api.getTicketsSummary().then(setSummary).catch(() => {});
    loadTraffic();
  }, []);

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} onSelect={setActiveTab} />

      {activeTab === 'club' && <ClubTab club={club} />}
      {activeTab === 'roster' && <RosterTab roster={roster} />}
      {activeTab === 'tickets' &&
        (summary ? (
          <TicketsTab
            summary={summary}
            trafficStats={traffic}
            onUpdated={setSummary}
            onRefreshTraffic={loadTraffic}
          />
        ) : (
          <div className="panel">Σύνδεση με MySQL &amp; MongoDB...</div>
        ))}
    </div>
  );
}
