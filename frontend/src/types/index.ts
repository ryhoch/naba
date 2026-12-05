export interface TeamRow {
  id: string;
  name: string;
  abbreviation: string;
  logoSlug: string | null;
  logoUrl: string | null;
  division: string | null;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  gamesPlayed: number;
  winPct: number;
  playersCount: number;
}

export interface PlayerRow {
  id: string;
  name: string;
  position: string | null;
  jerseyNumber: number | null;
  team: {
    id: string;
    name: string;
    abbreviation: string;
    logoSlug: string | null;
  };
  gamesPlayed: number;
  ppg: number;
  rpg: number;
  apg: number;
  bpg: number;
  spg: number;
  dpg: number;
  fgPct: number;
  efficiencyRating: number;
}

export interface GameRow {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  playedAt: string | null;
  status: string;
  week: number | null;
  season: string;
  homeTeam: { id: string; name: string; abbreviation: string };
  awayTeam: { id: string; name: string; abbreviation: string };
}

export const TEAM_NAMES = [
  "UHHH",
  "Roger That",
  "Bashers",
  "Ricky's Rebels",
  "The Chads",
  "The Bunglers",
  "Nantucket's Finest",
  "Blue Collar Brick Layers",
  "Bodabucks",
  "Zyn Dynasty",
] as const;

export const TEAM_SLUGS: Record<string, string> = {
  "UHHH":                     "uhhh",
  "Roger That":               "roger-that",
  "Bashers":                  "bashers",
  "Ricky's Rebels":           "rickeys-rebels",
  "The Chads":                "chads",
  "The Bunglers":             "bunglar",
  "Nantucket's Finest":       "nantuckets-finest",
  "Blue Collar Brick Layers": "blue-collar-brick-layers",
  "Bodabucks":                "bodabucks",
  "Zyn Dynasty":              "zyn-dynasty",
};
