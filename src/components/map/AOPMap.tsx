import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Polygon, Popup, useMap } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Radio } from '../../lib/geo/coverage';
import type { EnvironmentType } from '../../lib/geo/pathloss';
import type { LatLng } from '../../state/scenario';
import CoverageOverlay from './CoverageOverlay';

// Fix for default marker icons in Leaflet with webpack/vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

export type Node = { id: string; lat: number; lng: number; height_m?: number; mgrs?: string; antenna?: string };
export type Link = { a: string; b: string };

type Props = {
  nodes: Node[];
  links?: Link[];
  aoCoordinates?: LatLng[];
  radio?: Radio;
  environment?: EnvironmentType;
  showCoverage?: boolean;
};

/** Auto-fit map bounds to include AO polygon and all nodes */
function FitBoundsToContent({ nodes, aoCoordinates }: { nodes: Node[]; aoCoordinates?: LatLng[] }) {
  const map = useMap();

  useEffect(() => {
    const points: [number, number][] = [];

    // Add AO vertices
    if (aoCoordinates?.length) {
      aoCoordinates.forEach(c => points.push([c.lat, c.lng]));
    }

    // Add node positions
    nodes.forEach(n => points.push([n.lat, n.lng]));

    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [nodes, aoCoordinates, map]);

  return null;
}

export default function AOPMap({ nodes, links = [], aoCoordinates, radio, environment, showCoverage = false }: Props) {
  const defaultCenter: LatLngExpression = nodes[0]
    ? [nodes[0].lat, nodes[0].lng]
    : aoCoordinates?.[0]
      ? [aoCoordinates[0].lat, aoCoordinates[0].lng]
      : [39.8283, -98.5795];

  const byId: Record<string, Node> = Object.fromEntries(nodes.map(n => [n.id, n]));

  const aoPositions: LatLngExpression[] = aoCoordinates?.map(
    c => [c.lat, c.lng] as [number, number]
  ) || [];

  return (
    <MapContainer center={defaultCenter} zoom={12} style={{ height: 500, width: '100%' }} className="rounded-lg border">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <FitBoundsToContent nodes={nodes} aoCoordinates={aoCoordinates} />

      {/* AO boundary polygon */}
      {aoPositions.length > 2 && (
        <Polygon
          positions={aoPositions}
          pathOptions={{
            color: '#3b82f6',
            weight: 3,
            fillOpacity: 0.08,
            fillColor: '#3b82f6',
          }}
        />
      )}

      {/* RF Coverage overlay */}
      {radio && environment && (
        <CoverageOverlay
          nodes={nodes}
          radio={radio}
          environment={environment}
          visible={showCoverage}
        />
      )}

      {/* Node markers */}
      {nodes.map(n => (
        <Marker key={n.id} position={[n.lat, n.lng] as LatLngExpression}>
          <Popup>
            <div className="space-y-1">
              <div><b>{n.id}</b></div>
              <div>Lat: {n.lat.toFixed(6)}, Lng: {n.lng.toFixed(6)}</div>
              {n.height_m != null && <div>Height: {n.height_m} m</div>}
              {n.mgrs && <div>MGRS: {n.mgrs}</div>}
              {n.antenna && <div>Antenna: {n.antenna}</div>}
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Link lines */}
      {links.map((l, i) => byId[l.a] && byId[l.b] && (
        <Polyline
          key={i}
          positions={[[byId[l.a].lat, byId[l.a].lng], [byId[l.b].lat, byId[l.b].lng]] as LatLngExpression[]}
          pathOptions={{ color: '#059669', weight: 2, dashArray: '6, 4' }}
        />
      ))}
    </MapContainer>
  );
}
