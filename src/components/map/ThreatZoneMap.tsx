import { useEffect, useRef, useCallback, useState } from 'react';
import { MapContainer, TileLayer, Polygon, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { AOBoundary, ThreatZone, LatLng } from '../../state/scenario';

interface Props {
  ao?: AOBoundary;
  threatZones: ThreatZone[];
  onAddThreatZone: (zone: ThreatZone) => void;
  onRemoveThreatZone: (id: string) => void;
  center?: [number, number];
  zoom?: number;
}

// Threat zone colors by type
const THREAT_COLORS = {
  ew: { color: '#dc2626', fill: '#fee2e2' },        // Red - Electronic Warfare
  kinetic: { color: '#ea580c', fill: '#ffedd5' },   // Orange - Kinetic
  observation: { color: '#ca8a04', fill: '#fef9c3' }, // Yellow - Observation
};

const THREAT_LEVELS = {
  low: 0.15,
  medium: 0.25,
  high: 0.35,
};

// Polygon drawer for threat zones
function ThreatZoneDrawer({
  isDrawing,
  points,
  threatType,
  onAddPoint,
  onComplete,
}: {
  isDrawing: boolean;
  points: LatLng[];
  threatType: ThreatZone['type'];
  onAddPoint: (point: LatLng) => void;
  onComplete: () => void;
}) {
  const map = useMap();

  useMapEvents({
    click: (e) => {
      if (!isDrawing) return;

      const newPoint: LatLng = { lat: e.latlng.lat, lng: e.latlng.lng };

      // Check if clicking near the first point to close polygon
      if (points.length >= 3) {
        const first = points[0];
        const clickPoint = map.latLngToContainerPoint(e.latlng);
        const firstPoint = map.latLngToContainerPoint([first.lat, first.lng]);
        const distance = clickPoint.distanceTo(firstPoint);

        if (distance < 20) {
          onComplete();
          return;
        }
      }

      onAddPoint(newPoint);
    },
  });

  if (!isDrawing || points.length === 0) return null;

  const positions: L.LatLngExpression[] = points.map((p) => [p.lat, p.lng]);
  const colors = THREAT_COLORS[threatType];

  return (
    <>
      <Polygon
        positions={positions}
        pathOptions={{
          color: colors.color,
          weight: 2,
          fillOpacity: 0.2,
          fillColor: colors.color,
          dashArray: '5, 5',
        }}
      />
      {/* Vertex markers */}
      {points.map((p, i) => (
        <VertexMarker key={i} center={[p.lat, p.lng]} first={i === 0} color={colors.color} />
      ))}
    </>
  );
}

function VertexMarker({ center, first, color }: { center: [number, number]; first: boolean; color: string }) {
  const map = useMap();

  useEffect(() => {
    const marker = L.circleMarker(center, {
      radius: first ? 8 : 5,
      color: first ? '#22c55e' : color,
      fillColor: first ? '#22c55e' : color,
      fillOpacity: 1,
      weight: 2,
    });
    marker.addTo(map);
    return () => { marker.remove(); };
  }, [center, first, color, map]);

  return null;
}

// Fit bounds to AO
function FitBounds({ ao }: { ao?: AOBoundary }) {
  const map = useMap();

  useEffect(() => {
    if (ao?.coordinates && ao.coordinates.length > 2) {
      const bounds = L.latLngBounds(
        ao.coordinates.map((c) => [c.lat, c.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [ao, map]);

  return null;
}

export default function ThreatZoneMap({
  ao,
  threatZones,
  onAddThreatZone,
  onRemoveThreatZone,
  center = [39.8283, -98.5795],
  zoom = 4,
}: Props) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<LatLng[]>([]);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneType, setNewZoneType] = useState<ThreatZone['type']>('ew');
  const [newZoneLevel, setNewZoneLevel] = useState<ThreatZone['threatLevel']>('medium');

  const handleStartDrawing = useCallback(() => {
    setIsDrawing(true);
    setDrawingPoints([]);
  }, []);

  const handleAddPoint = useCallback((point: LatLng) => {
    setDrawingPoints((prev) => [...prev, point]);
  }, []);

  const handleComplete = useCallback(() => {
    if (drawingPoints.length >= 3) {
      const newZone: ThreatZone = {
        id: `threat-${Date.now()}`,
        name: newZoneName || `Threat Zone ${threatZones.length + 1}`,
        type: newZoneType,
        coordinates: drawingPoints,
        threatLevel: newZoneLevel,
      };
      onAddThreatZone(newZone);
      setNewZoneName('');
    }
    setIsDrawing(false);
    setDrawingPoints([]);
  }, [drawingPoints, newZoneName, newZoneType, newZoneLevel, threatZones.length, onAddThreatZone]);

  const handleCancel = useCallback(() => {
    setIsDrawing(false);
    setDrawingPoints([]);
  }, []);

  const handleUndo = useCallback(() => {
    setDrawingPoints((prev) => prev.slice(0, -1));
  }, []);

  // Convert AO coordinates
  const aoPositions: L.LatLngExpression[] =
    ao?.coordinates?.map((c) => [c.lat, c.lng] as [number, number]) || [];

  return (
    <div className="space-y-4">
      {/* Drawing Controls */}
      <div className="flex flex-wrap items-end gap-3">
        {!isDrawing ? (
          <>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Zone Name</label>
              <input
                type="text"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="e.g., Enemy EW Site"
                className="rounded-md border px-3 py-2 text-sm w-48"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Threat Type</label>
              <select
                value={newZoneType}
                onChange={(e) => setNewZoneType(e.target.value as ThreatZone['type'])}
                className="rounded-md border px-3 py-2 text-sm"
              >
                <option value="ew">Electronic Warfare</option>
                <option value="kinetic">Kinetic</option>
                <option value="observation">Observation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Threat Level</label>
              <select
                value={newZoneLevel}
                onChange={(e) => setNewZoneLevel(e.target.value as ThreatZone['threatLevel'])}
                className="rounded-md border px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <button
              onClick={handleStartDrawing}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm"
            >
              Draw Threat Zone
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handleComplete}
              disabled={drawingPoints.length < 3}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50"
            >
              Complete ({drawingPoints.length} pts)
            </button>
            <button
              onClick={handleUndo}
              disabled={drawingPoints.length === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm disabled:opacity-50"
            >
              Undo
            </button>
            <button
              onClick={handleCancel}
              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm"
            >
              Cancel
            </button>
          </>
        )}
      </div>

      {/* Drawing Instructions */}
      {isDrawing && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          <strong>Drawing Threat Zone:</strong> Click on the map to add vertices.
          {drawingPoints.length >= 3 && ' Click the green start point or "Complete" to finish.'}
        </div>
      )}

      {/* Map */}
      <MapContainer
        center={ao?.bounds ? [(ao.bounds.north + ao.bounds.south) / 2, (ao.bounds.east + ao.bounds.west) / 2] : center}
        zoom={zoom}
        style={{ height: 450, width: '100%' }}
        className="rounded-lg border"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {!isDrawing && <FitBounds ao={ao} />}

        {/* AO Boundary */}
        {ao && aoPositions.length > 0 && (
          <Polygon
            positions={aoPositions}
            pathOptions={{
              color: '#3b82f6',
              weight: 2,
              fillOpacity: 0.05,
              fillColor: '#3b82f6',
            }}
          />
        )}

        {/* Existing Threat Zones */}
        {threatZones.map((zone) => {
          const positions: L.LatLngExpression[] = zone.coordinates.map((c) => [c.lat, c.lng]);
          const colors = THREAT_COLORS[zone.type];
          const opacity = THREAT_LEVELS[zone.threatLevel];

          return (
            <Polygon
              key={zone.id}
              positions={positions}
              pathOptions={{
                color: colors.color,
                weight: 2,
                fillOpacity: opacity,
                fillColor: colors.color,
              }}
            />
          );
        })}

        {/* Drawing overlay */}
        <ThreatZoneDrawer
          isDrawing={isDrawing}
          points={drawingPoints}
          threatType={newZoneType}
          onAddPoint={handleAddPoint}
          onComplete={handleComplete}
        />
      </MapContainer>

      {/* Threat Zones List */}
      {threatZones.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900 text-sm">Defined Threat Zones:</h4>
          {threatZones.map((zone) => (
            <div
              key={zone.id}
              className="flex items-center justify-between p-3 rounded-lg border"
              style={{ borderLeftWidth: 4, borderLeftColor: THREAT_COLORS[zone.type].color }}
            >
              <div>
                <span className="font-medium">{zone.name}</span>
                <span className="ml-2 text-xs text-gray-500">
                  ({zone.type.toUpperCase()} - {zone.threatLevel})
                </span>
              </div>
              <button
                onClick={() => onRemoveThreatZone(zone.id)}
                className="text-red-600 hover:text-red-800 text-sm"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-gray-600">
        <div className="flex items-center gap-1">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: THREAT_COLORS.ew.color }}></span>
          <span>EW</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: THREAT_COLORS.kinetic.color }}></span>
          <span>Kinetic</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: THREAT_COLORS.observation.color }}></span>
          <span>Observation</span>
        </div>
        <span className="text-gray-400">|</span>
        <span>Opacity indicates threat level (low/medium/high)</span>
      </div>
    </div>
  );
}
