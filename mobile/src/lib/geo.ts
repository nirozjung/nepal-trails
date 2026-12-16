import type { Feature, FeatureCollection, LineString, Point, Position } from 'geojson';

/** [west, south, east, north] of a set of positions, or null if empty. */
export function boundsOf(positions: Position[]): [number, number, number, number] | null {
  if (positions.length === 0) {
    return null;
  }
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lon, lat] of positions) {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [west, south, east, north];
}

/** Evenly samples up to `count` elevation values from a route. */
export function sampleElevations(positions: Position[], count: number): number[] {
  if (positions.length === 0) {
    return [];
  }
  if (positions.length <= count) {
    return positions.map((p) => p[2] ?? 0);
  }
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (positions.length - 1)) / (count - 1));
    out.push(positions[idx][2] ?? 0);
  }
  return out;
}

/** Start and end markers for every route, as a Point collection ({kind: 'start' | 'end'}). */
export function endpointsOf(features: Feature<LineString>[]): FeatureCollection<Point> {
  const points: Feature<Point>[] = [];
  for (const f of features) {
    const coords = f.geometry.coordinates;
    if (coords.length > 0) {
      points.push(
        { type: 'Feature', properties: { kind: 'start' }, geometry: { type: 'Point', coordinates: coords[0] } },
        { type: 'Feature', properties: { kind: 'end' }, geometry: { type: 'Point', coordinates: coords[coords.length - 1] } },
      );
    }
  }
  return { type: 'FeatureCollection', features: points };
}
