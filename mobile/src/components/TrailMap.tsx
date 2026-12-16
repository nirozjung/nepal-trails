import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import type { FeatureCollection, LineString, Position } from 'geojson';
import { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { boundsOf, endpointsOf } from '../lib/geo';
import { BASEMAP_STYLE, ENDPOINT_COLOR_EXPRESSION, LINE_COLOR_EXPRESSION, NEPAL_CENTER } from '../lib/mapStyle';
import type { TrailCollection } from '../lib/types';

interface Props {
  trails: TrailCollection;
  /** Called with the trail id when a route line is tapped. */
  onSelect?: (id: string | number) => void;
  /** Also mark the start and end of each route. */
  showEndpoints?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Renders trail routes (GeoJSON) on a MapLibre map, coloured by difficulty. */
export function TrailMap({ trails, onSelect, showEndpoints = false, style }: Props) {
  const { bounds, endpoints } = useMemo(() => {
    const all: Position[] = trails.features.flatMap((f) => f.geometry.coordinates);
    return { bounds: boundsOf(all), endpoints: endpointsOf(trails.features) };
  }, [trails, showEndpoints]);

  const viewKey = bounds ? bounds.join(',') : 'nepal';

  return (
    <View style={[styles.container, style]}>
      <Map mapStyle={BASEMAP_STYLE} style={styles.map}>
        <Camera
          key={viewKey}
          initialViewState={
            bounds
              ? { bounds, padding: { top: 40, right: 40, bottom: 40, left: 40 } }
              : { center: NEPAL_CENTER, zoom: 6 }
          }
        />
        <GeoJSONSource
          id="trails"
          data={trails as FeatureCollection<LineString>}
          onPress={(e) => {
            const id = e.nativeEvent.features[0]?.id;
            if (id !== undefined && onSelect) {
              onSelect(id);
            }
          }}
        >
          <Layer
            id="trail-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#ffffff', 'line-width': 7 }}
          />
          <Layer
            id="trail-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': LINE_COLOR_EXPRESSION as never, 'line-width': 4 }}
          />
        </GeoJSONSource>
        {showEndpoints && (
          <GeoJSONSource id="endpoints" data={endpoints}>
            <Layer
              id="endpoint-circles"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': ENDPOINT_COLOR_EXPRESSION as never,
                'circle-stroke-color': '#ffffff',
                'circle-stroke-width': 2,
              }}
            />
          </GeoJSONSource>
        )}
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', backgroundColor: '#dfe8e2' },
  map: { flex: 1 },
});
