import { useEffect, useRef, useCallback, useState } from 'react';
import { MapContainer, TileLayer, Polygon, Marker, Polyline, Popup, useMap, useMapEvents } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Ruler, Trash2, Wifi } from 'lucide-react';
import type { AOBoundary, LatLng, AINode, AILink } from '../../state/scenario';
import type { Radio } from '../../lib/geo/coverage';
import type { EnvironmentType } from '../../lib/geo/pathloss';
import MeasureDistance, { calculateTotalDistance, formatDistance } from './MeasureDistance';
import CoverageOverlay from './CoverageOverlay';
import MapFlyTo from './MapFlyTo';
import LocationSearch from './LocationSearch';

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

interface Props {
  ao?: AOBoundary;
  onAOChange: (ao: AOBoundary | undefined) => void;
  center?: [number, number];
  zoom?: number;
  designNodes?: AINode[];
  designLinks?: AILink[];
  radio?: Radio;
  environment?: EnvironmentType;
}

// Calculate bounds from coordinates
const calculateBounds = (coords: LatLng[]) => {
  if (coords.length === 0) return undefined;
  const lats = coords.map(c => c.lat);
  const lngs = coords.map(c => c.lng);
  return {
    north: Math.max(...lats),
    south: Math.min(...lats),
    east: Math.max(...lngs),
    west: Math.min(...lngs),
  };
};

// Custom drawing component - click to add points
function PolygonDrawer({
  isDrawing,
  points,
  onAddPoint,
  onComplete
}: {
  isDrawing: boolean;
  points: LatLng[];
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

        if (distance < 20) { // 20 pixels threshold
          onComplete();
          return;
        }
      }

      onAddPoint(newPoint);
    },
  });

  // Render points and lines while drawing
  if (!isDrawing || points.length === 0) return null;

  const positions: L.LatLngExpression[] = points.map(p => [p.lat, p.lng]);

  return (
    <>
      {/* Draw the in-progress polygon outline */}
      <Polygon
        positions={positions}
        pathOptions={{
          color: '#f59e0b',
          weight: 2,
          fillOpacity: 0.1,
          fillColor: '#f59e0b',
          dashArray: '5, 5',
        }}
      />
      {/* Draw markers at each vertex */}
      {points.map((p, i) => (
        <CircleMarker key={i} center={[p.lat, p.lng]} first={i === 0} />
      ))}
    </>
  );
}

// Simple circle marker for vertices
function CircleMarker({ center, first }: { center: [number, number]; first: boolean }) {
  const map = useMap();
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    const marker = L.circleMarker(center, {
      radius: first ? 8 : 5,
      color: first ? '#22c55e' : '#f59e0b',
      fillColor: first ? '#22c55e' : '#f59e0b',
      fillOpacity: 1,
      weight: 2,
    });
    marker.addTo(map);
    markerRef.current = marker;

    return () => {
      marker.remove();
    };
  }, [center, first, map]);

  return null;
}

// Fit bounds component
function FitBounds({ ao }: { ao?: AOBoundary }) {
  const map = useMap();

  useEffect(() => {
    if (ao?.coordinates && ao.coordinates.length > 2) {
      const bounds = L.latLngBounds(
        ao.coordinates.map(c => [c.lat, c.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [ao, map]);

  return null;
}

export default function AODrawingMap({ ao, onAOChange, center = [39.8283, -98.5795], zoom = 4, designNodes = [], designLinks = [], radio, environment }: Props) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<LatLng[]>([]);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<LatLng[]>([]);
  const [flyToTarget, setFlyToTarget] = useState<[number, number] | null>(null);
  const [showCoverage, setShowCoverage] = useState(false);

  // Auto-enable coverage when design nodes arrive
  useEffect(() => {
    if (designNodes.length > 0 && radio && environment) {
      setShowCoverage(true);
    } else if (designNodes.length === 0) {
      setShowCoverage(false);
    }
  }, [designNodes, radio, environment]);

  // --- Drawing handlers ---

  const handleStartDrawing = useCallback(() => {
    setIsMeasuring(false);
    setMeasurePoints([]);
    setIsDrawing(true);
    setDrawingPoints([]);
  }, []);

  const handleAddPoint = useCallback((point: LatLng) => {
    setDrawingPoints(prev => [...prev, point]);
  }, []);

  const handleComplete = useCallback(() => {
    if (drawingPoints.length >= 3) {
      const newAO: AOBoundary = {
        type: 'polygon',
        coordinates: drawingPoints,
        bounds: calculateBounds(drawingPoints),
      };
      onAOChange(newAO);
    }
    setIsDrawing(false);
    setDrawingPoints([]);
  }, [drawingPoints, onAOChange]);

  const handleCancel = useCallback(() => {
    setIsDrawing(false);
    setDrawingPoints([]);
  }, []);

  const handleClear = useCallback(() => {
    onAOChange(undefined);
  }, [onAOChange]);

  const handleUndo = useCallback(() => {
    setDrawingPoints(prev => prev.slice(0, -1));
  }, []);

  // --- Measurement handlers ---

  const handleToggleMeasure = useCallback(() => {
    if (isDrawing) return;
    setIsMeasuring(prev => {
      if (prev) {
        setMeasurePoints([]);
      }
      return !prev;
    });
  }, [isDrawing]);

  const handleAddMeasurePoint = useCallback((point: LatLng) => {
    setMeasurePoints(prev => [...prev, point]);
  }, []);

  const handleClearMeasurement = useCallback(() => {
    setMeasurePoints([]);
  }, []);

  const handleUndoMeasurePoint = useCallback(() => {
    setMeasurePoints(prev => prev.slice(0, -1));
  }, []);

  // --- Location search handler ---

  const handleSelectLocation = useCallback((lat: number, lng: number, _name: string) => {
    setFlyToTarget([lat, lng]);
  }, []);

  // Convert AO coordinates to Leaflet format
  const aoPositions: L.LatLngExpression[] = ao?.coordinates?.map(
    c => [c.lat, c.lng] as [number, number]
  ) || [];

  return (
    <div className="relative">
      {/* Location Search */}
      <div className="mb-3">
        <LocationSearch onSelectLocation={handleSelectLocation} />
      </div>

      {/* Drawing & Measurement Controls */}
      <div className="mb-3 flex flex-wrap gap-2 items-center">
        {!isDrawing && !isMeasuring ? (
          <>
            <button
              onClick={handleStartDrawing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {ao ? 'Redraw AO' : 'Draw AO Polygon'}
            </button>
            <button
              onClick={handleToggleMeasure}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center gap-2"
            >
              <Ruler size={16} />
              Measure Distance
            </button>
            {designNodes.length > 0 && radio && environment && (
              <button
                onClick={() => setShowCoverage(prev => !prev)}
                className={`px-4 py-2 rounded-lg transition-colors font-medium flex items-center gap-2 ${
                  showCoverage
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
              >
                <Wifi size={16} />
                {showCoverage ? 'Hide Coverage' : 'Show Coverage'}
              </button>
            )}
            {ao && (
              <button
                onClick={handleClear}
                className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
              >
                Clear AO
              </button>
            )}
          </>
        ) : isDrawing ? (
          <>
            <button
              onClick={handleComplete}
              disabled={drawingPoints.length < 3}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Complete Polygon ({drawingPoints.length} points)
            </button>
            <button
              onClick={handleUndo}
              disabled={drawingPoints.length === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Undo Last Point
            </button>
            <button
              onClick={handleCancel}
              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              Cancel
            </button>
          </>
        ) : (
          /* isMeasuring */
          <>
            {measurePoints.length >= 2 && (
              <div className="px-3 py-2 bg-purple-50 border border-purple-200 rounded-lg text-sm text-purple-800 font-medium">
                Total: {formatDistance(calculateTotalDistance(measurePoints))}
              </div>
            )}
            <button
              onClick={handleUndoMeasurePoint}
              disabled={measurePoints.length === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Undo Point
            </button>
            <button
              onClick={handleClearMeasurement}
              disabled={measurePoints.length === 0}
              className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <Trash2 size={14} />
              Clear
            </button>
            <button
              onClick={handleToggleMeasure}
              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              Done Measuring
            </button>
          </>
        )}
      </div>

      {/* Instructions */}
      {isDrawing && (
        <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
          <strong>Drawing Mode:</strong> Click on the map to add polygon vertices.
          {drawingPoints.length >= 3 && (
            <span className="ml-1">
              Click the <span className="text-green-600 font-medium">green starting point</span> or press "Complete Polygon" to finish.
            </span>
          )}
          {drawingPoints.length < 3 && (
            <span className="ml-1">Add at least 3 points to create a polygon.</span>
          )}
        </div>
      )}
      {isMeasuring && (
        <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded-lg text-sm text-purple-800">
          <strong>Measure Mode:</strong> Click on the map to add measurement points.
          {measurePoints.length === 0 && ' Click your first point to begin.'}
          {measurePoints.length === 1 && ' Click a second point to see the distance.'}
          {measurePoints.length >= 2 && (
            <span className="ml-1">
              {measurePoints.length} points, {measurePoints.length - 1} segment{measurePoints.length - 1 !== 1 ? 's' : ''}.
              Click to add more points or press "Done Measuring" to finish.
            </span>
          )}
        </div>
      )}

      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: 500, width: '100%' }}
        className="rounded-lg border"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {!isDrawing && !isMeasuring && <FitBounds ao={ao} />}

        {/* Fly to search result */}
        <MapFlyTo center={flyToTarget} />

        {/* Render existing AO boundary when not drawing */}
        {!isDrawing && ao && aoPositions.length > 0 && (
          <Polygon
            positions={aoPositions}
            pathOptions={{
              color: '#3b82f6',
              weight: 3,
              fillOpacity: 0.15,
              fillColor: '#3b82f6',
            }}
          />
        )}

        {/* Drawing overlay */}
        <PolygonDrawer
          isDrawing={isDrawing}
          points={drawingPoints}
          onAddPoint={handleAddPoint}
          onComplete={handleComplete}
        />

        {/* Measurement overlay */}
        <MeasureDistance
          isMeasuring={isMeasuring}
          points={measurePoints}
          onAddPoint={handleAddMeasurePoint}
        />

        {/* RF Coverage overlay */}
        {radio && environment && (
          <CoverageOverlay
            nodes={designNodes}
            radio={radio}
            environment={environment}
            visible={showCoverage}
          />
        )}

        {/* Design overlay — nodes and links from AI design */}
        {designNodes.length > 0 && (() => {
          const byId: Record<string, AINode> = Object.fromEntries(designNodes.map(n => [n.id, n]));
          return (
            <>
              {designNodes.map(n => (
                <Marker key={n.id} position={[n.lat, n.lng] as LatLngExpression}>
                  <Popup>
                    <div className="space-y-1">
                      <div><b>{n.id}</b></div>
                      <div>Lat: {n.lat.toFixed(6)}, Lng: {n.lng.toFixed(6)}</div>
                      {n.height_m != null && <div>Height: {n.height_m} m</div>}
                      {n.antenna && <div>Antenna: {n.antenna}</div>}
                      {n.mgrs && <div>MGRS: {n.mgrs}</div>}
                    </div>
                  </Popup>
                </Marker>
              ))}
              {designLinks.map((l, i) => {
                const nodeA = byId[l.a];
                const nodeB = byId[l.b];
                if (!nodeA || !nodeB) return null;
                return (
                  <Polyline
                    key={i}
                    positions={[[nodeA.lat, nodeA.lng], [nodeB.lat, nodeB.lng]] as LatLngExpression[]}
                    pathOptions={{ color: '#059669', weight: 2, dashArray: '6, 4' }}
                  />
                );
              })}
            </>
          );
        })()}
      </MapContainer>

      {/* AO Status */}
      <div className="mt-3 text-sm">
        {ao ? (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700">
            <strong>AO Defined:</strong> Polygon with {ao.coordinates.length} vertices
            {ao.bounds && (
              <div className="mt-1 text-xs font-mono">
                Bounds: {ao.bounds.south.toFixed(4)}°N to {ao.bounds.north.toFixed(4)}°N, {' '}
                {ao.bounds.west.toFixed(4)}°E to {ao.bounds.east.toFixed(4)}°E
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
            No Area of Operations defined. Click "Draw AO Polygon" to begin.
          </div>
        )}
      </div>
    </div>
  );
}
