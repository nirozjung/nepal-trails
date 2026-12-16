import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { colors, difficultyColor } from './theme';

/**
 * Development basemap: OpenStreetMap raster tiles.
 *
 * NOTE: tile.openstreetmap.org is fine for development, but its usage policy does not allow
 * heavy production traffic or bulk offline downloads. Before launch, switch to your own
 * vector tiles (e.g. a Nepal extract as PMTiles on Cloudflare R2, rendered by MapLibre).
 * The attribution below must stay.
 */
export const BASEMAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

/** Roughly the centre of Nepal, for when there is nothing to fit yet. */
export const NEPAL_CENTER: [number, number] = [84.124, 28.3949];

/** MapLibre style expressions shared by the native and web maps. */
export const LINE_COLOR_EXPRESSION: unknown[] = [
  'match',
  ['get', 'difficulty'],
  'EASY',
  difficultyColor.EASY,
  'MODERATE',
  difficultyColor.MODERATE,
  'HARD',
  difficultyColor.HARD,
  'EXTREME',
  difficultyColor.EXTREME,
  colors.primary,
];

export const ENDPOINT_COLOR_EXPRESSION: unknown[] = ['match', ['get', 'kind'], 'start', '#2e9e5b', '#b3261e'];
