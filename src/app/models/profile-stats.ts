export type DistanceUnit = 'km' | 'mi';

export interface UserPreferences {
  username: string;
  default_unit: DistanceUnit;
  show_fun_facts: boolean;
  display_tutorial: boolean;
}

export interface ProfileStats {
  level: number | null;
  distanceWalked: number | null;
  distanceUnit: DistanceUnit | null;
  pokemonCaught: number | null;
  pokestopsVisited: number | null;
  totalXp: number | null;
  stardust?: number | null;
  username: string | null;
  entryName?: string | null;
  /** True when level came from the total-XP fallback rather than OCR of the badge/XP bar. */
  levelDerivedFromXp?: boolean;
}

export interface ProfileOcrResult {
  stats: ProfileStats;
  rawText: string;
}
