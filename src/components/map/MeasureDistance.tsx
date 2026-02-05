import { useEffect, useRef } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { LatLng } from '../../state/scenario';

interface Props {
  isMeasuring: boolean;
  points: LatLng[];
  onAddPoint: (point: LatLng) => void;
}

function metersToKm(m: number): number {
  return m / 1000;
}

function metersToMiles(m: number): number {
  return m * 0.000621371;
}

export function formatDistance(meters: number): string {
  const km = metersToKm(meters);
  const mi = metersToMiles(meters);
  return `${km.toFixed(2)} km / ${mi.toFixed(2)} mi`;
}

function calculateSegmentDistance(a: LatLng, b: LatLng): number {
  return L.latLng(a.lat, a.lng).distanceTo(L.latLng(b.lat, b.lng));
}

export function calculateTotalDistance(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += calculateSegmentDistance(points[i - 1], points[i]);
  }
  return total;
}

export default function MeasureDistance({ isMeasuring, points, onAddPoint }: Props) {
  const map = useMap();
  const layerGroupRef = useRef<L.LayerGroup>(L.layerGroup());

  // Handle clicks
  useMapEvents({
    click: (e) => {
      if (!isMeasuring) return;
      onAddPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  // Change cursor based on measuring mode
  useEffect(() => {
    const container = map.getContainer();
    if (isMeasuring) {
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = '';
    }
    return () => {
      container.style.cursor = '';
    };
  }, [isMeasuring, map]);

  // Render measurement visuals
  useEffect(() => {
    const group = layerGroupRef.current;
    group.clearLayers();

    if (!isMeasuring || points.length === 0) {
      group.remove();
      return;
    }

    group.addTo(map);

    // Draw vertex markers
    points.forEach((p) => {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 5,
        color: '#7c3aed',
        fillColor: '#7c3aed',
        fillOpacity: 1,
        weight: 2,
      });
      marker.addTo(group);
    });

    // Draw polyline and segment labels
    if (points.length >= 2) {
      const positions: L.LatLngExpression[] = points.map((p) => [p.lat, p.lng]);
      const line = L.polyline(positions, {
        color: '#7c3aed',
        weight: 3,
        dashArray: '8, 4',
      });
      line.addTo(group);

      // Add segment distance labels at midpoints
      for (let i = 1; i < points.length; i++) {
        const segDist = calculateSegmentDistance(points[i - 1], points[i]);
        const midLat = (points[i - 1].lat + points[i].lat) / 2;
        const midLng = (points[i - 1].lng + points[i].lng) / 2;

        const label = L.marker([midLat, midLng], {
          icon: L.divIcon({
            className: 'measurement-label',
            html: `<div style="
              background: white;
              border: 1px solid #7c3aed;
              border-radius: 4px;
              padding: 2px 6px;
              font-size: 11px;
              color: #7c3aed;
              white-space: nowrap;
              font-weight: 500;
              box-shadow: 0 1px 3px rgba(0,0,0,0.2);
            ">${formatDistance(segDist)}</div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: false,
        });
        label.addTo(group);
      }
    }

    return () => {
      group.clearLayers();
      group.remove();
    };
  }, [isMeasuring, points, map]);

  return null;
}
