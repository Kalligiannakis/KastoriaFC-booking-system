export type TabKey = 'club' | 'roster' | 'tickets';

export interface ClubInfo {
  name: string;
  founded: number;
  historicMilestone: number;
  nickname: string;
  colors: string[];
  summary: string;
  stadium: {
    name: string;
    address: string;
    capacity: number;
    mapsShortUrl: string;
    mapsEmbedUrl: string;
  };
}

export interface Player {
  number: number;
  name: string;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  age: number;
}

export interface RosterData {
  coach: {
    name: string;
    role: string;
    nationality: string;
    formation: string;
    bio: string;
  };
  players: Player[];
}

export interface MatchItem {
  id: number;
  opponent: string;
  opponentLogo: string;
  matchDate: string;
  kickoffTime: string;
  trafficWeight: number;
  ticketPrice?: number;
  matchTicketsSold: number;
  availableTickets: number;
}

export interface TicketsSummary {
  stadiumName: string;
  totalCapacity: number;
   seasonTicketPrice?: number;
  seasonTicketsSold: number;
  baseAvailableForMatches: number;
  matches: MatchItem[];
}

export interface TrafficStat {
  matchId: number;
  opponent: string;
  trafficWeight: number;
  requests: number;
  ticketsBooked: number;
  avgLatencyMs: number;
}
