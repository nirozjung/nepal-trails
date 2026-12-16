import 'maplibre-gl/dist/maplibre-gl.css';

import {
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { boundsOf, endpointsOf } from '../lib/geo';
import {
  BASEMAP_STYLE,
  ENDPOINT_COLOR_EXPRESSION,
  LINE_COLOR_EXPRESSION,
  NEPAL_CENTER,
} from '../lib/mapStyle';
import type { TrailCollection } from '../lib/types';

// The worker file is copied into /public by scripts/copy-maplibre-worker.mjs (runs on npm install).
setWorkerUrl(new URL('/maplibre-gl-worker.mjs', window.location.origin).href);

interface Props {
  trails: TrailCollection;
  /** Called with the trail id when a route line is clicked. */
  onSelect?: (id: string | number) => void;
  /** Also mark the start and end of each route. */
  showEndpoints?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Web version of TrailMap (MapLibre GL JS). Same props as the native component. */
export function TrailMap({ trails, onSelect, showEndpoints = false, style }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loaded = useRef(false);

  // Always read the latest props from inside map callbacks.
  const latest = useRef({ trails, showEndpoints, onSelect });
  latest.current = { trails, showEndpoints, onSelect };

  /** Push the current trails into the map sources and fit the view. */
  const sync = useRef(() => {
    const map = mapRef.current;
    if (!map || !loaded.current) {
      return;
    }
    const { trails: data, showEndpoints: endpoints } = latest.current;
    (map.getSource('trails') as GeoJSONSource | undefined)?.setData(data);
    (map.getSource('endpoints') as GeoJSONSource | undefined)?.setData(
      endpoints ? endpointsOf(data.features) : { type: 'FeatureCollection', features: [] },
    );
    const bounds = boundsOf(data.features.flatMap((f) => f.geometry.coordinates));
    if (bounds) {
      map.fitBounds(bounds, { padding: 40, duration: 0, maxZoom: 14 });
    }
  });

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const map = new MapLibreMap({
      container: container.current,
      style: BASEMAP_STYLE as unknown as StyleSpecification,
      center: NEPAL_CENTER,
      zoom: 6,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('trails', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('endpoints', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'trail-casing',
        type: 'line',
        source: 'trails',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 7 },
      });
      map.addLayer({
        id: 'trail-line',
        type: 'line',
        source: 'trails',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        // The expression is shared with the native map, so it is typed loosely here.
        paint: { 'line-color': LINE_COLOR_EXPRESSION as never, 'line-width': 4 },
      });
      map.addLayer({
        id: 'endpoint-circles',
        type: 'circle',
        source: 'endpoints',
        paint: {
          'circle-radius': 6,
          'circle-color': ENDPOINT_COLOR_EXPRESSION as never,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      });

      map.on('click', 'trail-line', (e: MapLayerMouseEvent) => {
        const id = e.features?.[0]?.id;
        if (id !== undefined) {
          latest.current.onSelect?.(id);
        }
      });
      map.on('mouseenter', 'trail-line', () => {
        map.getCanvas().style.cursor = latest.current.onSelect ? 'pointer' : '';
      });
      map.on('mouseleave', 'trail-line', () => {
        map.getCanvas().style.cursor = '';
      });

      loaded.current = true;
      sync.current();
    });

    return () => {
      loaded.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    sync.current();
  }, [trails, showEndpoints]);

  return (
    <View style={[styles.container, style]}>
      <div ref={container} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', backgroundColor: '#dfe8e2' },
});
