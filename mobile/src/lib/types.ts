import type { Feature, FeatureCollection, LineString } from 'geojson';

export type Difficulty = 'EASY' | 'MODERATE' | 'HARD' | 'EXTREME';

export const DIFFICULTIES: Difficulty[] = ['EASY', 'MODERATE', 'HARD', 'EXTREME'];

export interface TrailProps {
  name: string;
  region: string;
  difficulty: Difficulty;
  lengthKm: number;
  elevationGainM: number;
  maxElevationM: number | null;
}

export interface TrailDetailProps extends TrailProps {
  description: string | null;
  createdBy: string | null;
  createdAt: string;
}

/** Coordinates are [longitude, latitude, elevationMetres]. */
export type TrailFeature = Feature<LineString, TrailProps>;
export type TrailCollection = FeatureCollection<LineString, TrailProps>;
export type TrailDetail = Feature<LineString, TrailDetailProps>;

export interface Me {
  subject: string;
  username: string | null;
  email: string | null;
  roles: string[];
}
