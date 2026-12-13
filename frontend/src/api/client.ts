import { ClubInfo, RosterData, TicketsSummary, TrafficStat } from './../types/booking';

const BASE = 'http://localhost:5000/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.detail || 'Σφάλμα επικοινωνίας με τον server');
  }
  return data as T;
}

export const api = {
  getClub: () => request<ClubInfo>('/club'),
  getRoster: () => request<RosterData>('/roster'),
  getTicketsSummary: () => request<TicketsSummary>('/tickets/summary'),
  bookSeason: (quantity: number, buyerName?: string) =>
    request<TicketsSummary>('/tickets/season', {
      method: 'POST',
      body: JSON.stringify({ quantity, buyerName })
    }),
  bookMatch: (matchId: number, quantity: number, buyerName?: string) =>
    request<TicketsSummary>('/tickets/match', {
      method: 'POST',
      body: JSON.stringify({ matchId, quantity, buyerName })
    }),
  getTrafficStats: () => request<TrafficStat[]>('/traffic/stats')
};
