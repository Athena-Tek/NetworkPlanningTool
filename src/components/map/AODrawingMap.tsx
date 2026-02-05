import { useEffect, useRef, useCallback, useState } from 'react';
import { MapContainer, TileLayer, Polygon, Marker, Polyline, Popup, useMap, useMapEvents } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Ruler, Trash2, Wifi, Plus, Check, Undo2, MapPin } from 'lucide-react';
import type { AOBoundary, LatLng, AINode, AILink } from '../../state/scenario';
import type { Radio } from '../../lib/geo/coverage';
import { distanceForRSSI_m, reliableRSSI_dBm } from '../../lib/geo/coverage';
import type { EnvironmentType } from '../../lib/geo/pathloss';
import { haversineDistance_m, pointInPolygon } from '../../lib/geo/polygon';
import MeasureDistance, { calculateTotalDistance, formatDistance } from './MeasureDistance';
import CoverageOverlay from './CoverageOverlay';
import MapFlyTo from './MapFlyTo';
import LocationSearch from './LocationSearch';
import { latLngToMGRS } from '../../lib/geo/mgrs';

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
  onManualNodesChange?: (nodes: AINode[]) => void;
  onDesignNodesChange?: (nodes: AINode[]) => void;
}

// AP Placement click handler component
function APPlacer({
  isPlacing,
  onPlace,
}: {
  isPlacing: boolean;
  onPlace: (point: LatLng) => void;
}) {
  const map = useMap();

  useMapEvents({
    click: (e) => {
      if (!isPlacing) return;
      onPlace({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  // Change cursor when placing
  useEffect(() => {
    const container = map.getContainer();
    if (isPlacing) {
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = '';
    }
    return () => {
      container.style.cursor = '';
    };
  }, [isPlacing, map]);

  return null;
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

// Draggable marker with delete capability
function DraggableNodeMarker({
  node,
  onMove,
  onDelete,
  color = 'blue',
  label,
}: {
  node: AINode;
  onMove?: (nodeId: string, lat: number, lng: number) => void;
  onDelete?: (nodeId: string) => void;
  color?: 'blue' | 'orange';
  label?: string;
}) {
  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker && onMove) {
        const pos = marker.getLatLng();
        onMove(node.id, pos.lat, pos.lng);
      }
    },
  };

  const colorClass = color === 'orange' ? 'text-orange-600' : 'text-blue-600';

  return (
    <Marker
      ref={markerRef}
      position={[node.lat, node.lng] as LatLngExpression}
      draggable={!!onMove}
      eventHandlers={eventHandlers}
    >
      <Popup>
        <div className="space-y-2 min-w-[180px]">
          <div className="flex items-center justify-between">
            <span className="font-bold">{node.id}</span>
            {label && <span className={`text-xs ${colorClass}`}>({label})</span>}
          </div>
          <div className="text-xs space-y-1">
            <div>Lat: {node.lat.toFixed(6)}</div>
            <div>Lng: {node.lng.toFixed(6)}</div>
            {node.height_m != null && <div>Height: {node.height_m} m</div>}
            {node.mgrs && <div>MGRS: {node.mgrs}</div>}
          </div>
          {onMove && (
            <div className="text-xs text-gray-500 italic border-t pt-1">
              Drag marker to reposition
            </div>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(node.id)}
              className="w-full mt-2 px-3 py-1.5 bg-red-100 text-red-700 rounded text-xs font-medium hover:bg-red-200 flex items-center justify-center gap-1"
            >
              <Trash2 size={12} />
              Delete This AP
            </button>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

export default function AODrawingMap({ ao, onAOChange, center = [39.8283, -98.5795], zoom = 4, designNodes = [], designLinks = [], radio, environment, onManualNodesChange, onDesignNodesChange }: Props) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<LatLng[]>([]);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<LatLng[]>([]);
  const [flyToTarget, setFlyToTarget] = useState<[number, number] | null>(null);
  const [showCoverage, setShowCoverage] = useState(false);

  // Manual AP placement state
  const [isPlacingAP, setIsPlacingAP] = useState(false);
  const [manualNodes, setManualNodes] = useState<AINode[]>([]);
  const [placementWarning, setPlacementWarning] = useState<string | null>(null);

  // Combine design nodes and manual nodes for coverage display
  const allNodes = [...designNodes, ...manualNodes];

  // Auto-enable coverage when any nodes are present
  useEffect(() => {
    if (allNodes.length > 0 && radio && environment) {
      setShowCoverage(true);
    } else if (allNodes.length === 0) {
      setShowCoverage(false);
    }
  }, [allNodes.length, radio, environment]);

  // Notify parent of manual node changes
  useEffect(() => {
    onManualNodesChange?.(manualNodes);
  }, [manualNodes, onManualNodesChange]);

  // Compute reliable range for display
  const reliableRange = radio && environment
    ? distanceForRSSI_m(radio, reliableRSSI_dBm(radio), environment)
    : 0;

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

  // --- AP Placement handlers ---

  const handleStartPlacingAP = useCallback(() => {
    setIsDrawing(false);
    setIsMeasuring(false);
    setMeasurePoints([]);
    setIsPlacingAP(true);
  }, []);

  const handlePlaceAP = useCallback((point: LatLng) => {
    // Check if AO is defined
    if (!ao?.coordinates || ao.coordinates.length < 3) {
      setPlacementWarning('Please draw an Area of Operations first');
      setTimeout(() => setPlacementWarning(null), 3000);
      return;
    }

    // Check if point is inside AO
    if (!pointInPolygon(point, ao.coordinates)) {
      setPlacementWarning('Access Points must be placed INSIDE the Area of Operations');
      setTimeout(() => setPlacementWarning(null), 3000);
      return;
    }

    // Clear any previous warning
    setPlacementWarning(null);

    const nodeId = `AP${manualNodes.length + 1}`;
    let mgrs = '';
    try {
      mgrs = latLngToMGRS(point.lat, point.lng, 5);
    } catch {
      // MGRS might fail
    }

    const newNode: AINode = {
      id: nodeId,
      lat: point.lat,
      lng: point.lng,
      height_m: 10,
      mgrs: mgrs || undefined,
    };
    setManualNodes(prev => [...prev, newNode]);
  }, [manualNodes.length, ao]);

  const handleUndoAP = useCallback(() => {
    setManualNodes(prev => prev.slice(0, -1));
  }, []);

  const handleClearManualAPs = useCallback(() => {
    setManualNodes([]);
  }, []);

  const handleFinishPlacingAP = useCallback(() => {
    setIsPlacingAP(false);
  }, []);

  // --- Node editing handlers (move/delete) ---

  const handleMoveDesignNode = useCallback((nodeId: string, newLat: number, newLng: number) => {
    if (!onDesignNodesChange) return;
    const updated = designNodes.map(n =>
      n.id === nodeId
        ? { ...n, lat: newLat, lng: newLng, mgrs: (() => { try { return latLngToMGRS(newLat, newLng, 5); } catch { return n.mgrs; } })() }
        : n
    );
    onDesignNodesChange(updated);
  }, [designNodes, onDesignNodesChange]);

  const handleDeleteDesignNode = useCallback((nodeId: string) => {
    if (!onDesignNodesChange) return;
    const updated = designNodes.filter(n => n.id !== nodeId);
    onDesignNodesChange(updated);
  }, [designNodes, onDesignNodesChange]);

  const handleMoveManualNode = useCallback((nodeId: string, newLat: number, newLng: number) => {
    setManualNodes(prev => prev.map(n =>
      n.id === nodeId
        ? { ...n, lat: newLat, lng: newLng, mgrs: (() => { try { return latLngToMGRS(newLat, newLng, 5); } catch { return n.mgrs; } })() }
        : n
    ));
  }, []);

  const handleDeleteManualNode = useCallback((nodeId: string) => {
    setManualNodes(prev => prev.filter(n => n.id !== nodeId));
  }, []);

  // Compute mesh links for manual nodes (within 1.8× reliable range)
  const manualLinks: AILink[] = [];
  if (radio && environment && manualNodes.length >= 2) {
    const linkMaxM = reliableRange * 1.8;
    for (let i = 0; i < manualNodes.length; i++) {
      for (let j = i + 1; j < manualNodes.length; j++) {
        const d = haversineDistance_m(
          { lat: manualNodes[i].lat, lng: manualNodes[i].lng },
          { lat: manualNodes[j].lat, lng: manualNodes[j].lng },
        );
        if (d <= linkMaxM) {
          manualLinks.push({ a: manualNodes[i].id, b: manualNodes[j].id });
        }
      }
    }
  }

  // Find the best next AP position within the AO using propagation-based placement
  // Algorithm:
  // 1. First AP: place at AO center
  // 2. Run propagation: R = radius to -85 dBm edge
  // 3. Check if entire AO is covered (signal >= -85 dBm everywhere)
  // 4. If uncovered areas exist: place next AP at distance 2*R*0.95 from nearest AP
  //    (this creates 5% overlap at the -85 dBm boundaries)
  // 5. Never place where signal > -80 dBm (already well covered)
  // 6. Repeat until AO is fully covered
  const suggestNextPosition = useCallback((): LatLng | null => {
    if (!ao?.coordinates || ao.coordinates.length < 3 || !radio || !environment) {
      return null;
    }

    const coords = ao.coordinates;
    const allPlacedNodes = [...designNodes, ...manualNodes];
    const R = reliableRange; // Radius to -85 dBm signal level

    // Step 1: If no nodes yet, place at AO center
    if (allPlacedNodes.length === 0) {
      const sumLat = coords.reduce((s, c) => s + c.lat, 0);
      const sumLng = coords.reduce((s, c) => s + c.lng, 0);
      return { lat: sumLat / coords.length, lng: sumLng / coords.length };
    }

    // Spacing for 5% overlap: 2 * R * 0.95 = 1.9 * R
    // This means the -85 dBm edges overlap by 5% of the diameter
    const optimalSpacing = 2 * R * 0.95;

    // Distance threshold for "already covered" (signal better than -80 dBm)
    // At -80 dBm we have good signal, no need for another AP nearby
    const wellCoveredRange = R * 0.8; // Approximate distance for -80 dBm

    // Helper: convert meters to degrees
    const midLat = coords.reduce((s, c) => s + c.lat, 0) / coords.length;
    const DEG_PER_M_LAT = 1 / 111320;
    const DEG_PER_M_LNG = 1 / (111320 * Math.cos(midLat * (Math.PI / 180)));

    // Step 2: Generate grid to check coverage
    const lats = coords.map(c => c.lat);
    const lngs = coords.map(c => c.lng);
    const south = Math.min(...lats);
    const north = Math.max(...lats);
    const west = Math.min(...lngs);
    const east = Math.max(...lngs);

    const gridStepM = R / 5; // Fine grid for accurate coverage check
    const stepLat = gridStepM * DEG_PER_M_LAT;
    const stepLng = gridStepM * DEG_PER_M_LNG;

    // Find all uncovered points (signal < -85 dBm, i.e., beyond R from all APs)
    const uncoveredPoints: LatLng[] = [];
    for (let lat = south; lat <= north; lat += stepLat) {
      for (let lng = west; lng <= east; lng += stepLng) {
        const pt = { lat, lng };
        if (!pointInPolygon(pt, coords)) continue;

        // Find distance to nearest AP
        let minDistToAP = Infinity;
        for (const node of allPlacedNodes) {
          const d = haversineDistance_m(pt, { lat: node.lat, lng: node.lng });
          if (d < minDistToAP) minDistToAP = d;
        }

        // Uncovered = beyond reliable range from all APs
        if (minDistToAP > R) {
          uncoveredPoints.push(pt);
        }
      }
    }

    // If no uncovered points, AO is fully covered
    if (uncoveredPoints.length === 0) {
      return null;
    }

    // Step 3: Find optimal position for next AP
    // Target: at distance ~1.9*R from nearest existing AP, toward uncovered area

    // Find centroid of uncovered area
    const uncoveredCentroid = {
      lat: uncoveredPoints.reduce((s, p) => s + p.lat, 0) / uncoveredPoints.length,
      lng: uncoveredPoints.reduce((s, p) => s + p.lng, 0) / uncoveredPoints.length,
    };

    // Find the AP closest to the uncovered centroid
    let nearestAP = allPlacedNodes[0];
    let minDist = Infinity;
    for (const node of allPlacedNodes) {
      const d = haversineDistance_m(uncoveredCentroid, { lat: node.lat, lng: node.lng });
      if (d < minDist) {
        minDist = d;
        nearestAP = node;
      }
    }

    // Calculate direction from nearest AP toward uncovered centroid
    const dLat = uncoveredCentroid.lat - nearestAP.lat;
    const dLng = uncoveredCentroid.lng - nearestAP.lng;
    const dirLen = Math.sqrt(
      (dLat / DEG_PER_M_LAT) ** 2 + (dLng / DEG_PER_M_LNG) ** 2
    );

    if (dirLen < 1) {
      return uncoveredPoints[0];
    }

    // Normalize direction and place new AP at optimal spacing (1.9*R) from nearest AP
    const normLat = (dLat / DEG_PER_M_LAT) / dirLen;
    const normLng = (dLng / DEG_PER_M_LNG) / dirLen;

    const newLat = nearestAP.lat + normLat * optimalSpacing * DEG_PER_M_LAT;
    const newLng = nearestAP.lng + normLng * optimalSpacing * DEG_PER_M_LNG;

    const candidate = { lat: newLat, lng: newLng };

    // Verify candidate is inside AO and not too close to existing APs
    if (pointInPolygon(candidate, coords)) {
      // Check it's not in a well-covered zone (within -80 dBm of any AP)
      let tooClose = false;
      for (const node of allPlacedNodes) {
        const d = haversineDistance_m(candidate, { lat: node.lat, lng: node.lng });
        if (d < wellCoveredRange) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        return candidate;
      }
    }

    // Fallback: find best uncovered point at optimal spacing from nearest AP
    let bestPoint: LatLng | null = null;
    let bestScore = -Infinity;

    for (const pt of uncoveredPoints) {
      // Find distance to nearest AP
      let nearestDist = Infinity;
      for (const node of allPlacedNodes) {
        const d = haversineDistance_m(pt, { lat: node.lat, lng: node.lng });
        if (d < nearestDist) nearestDist = d;
      }

      // Skip if too close (in well-covered zone)
      if (nearestDist < wellCoveredRange) continue;

      // Best point is at or near optimal spacing (1.9*R) from nearest AP
      // Score higher for being closer to optimal spacing
      const distFromOptimal = Math.abs(nearestDist - optimalSpacing);
      const score = 1000 - distFromOptimal;

      if (score > bestScore) {
        bestScore = score;
        bestPoint = pt;
      }
    }

    // If no point at optimal spacing, take any uncovered point outside well-covered zone
    if (!bestPoint) {
      for (const pt of uncoveredPoints) {
        let nearestDist = Infinity;
        for (const node of allPlacedNodes) {
          const d = haversineDistance_m(pt, { lat: node.lat, lng: node.lng });
          if (d < nearestDist) nearestDist = d;
        }
        if (nearestDist >= wellCoveredRange) {
          bestPoint = pt;
          break;
        }
      }
    }

    return bestPoint || uncoveredPoints[0];
  }, [ao, designNodes, manualNodes, radio, environment, reliableRange]);

  // Handler for suggest button
  const handleSuggestPosition = useCallback(() => {
    const suggested = suggestNextPosition();
    if (suggested) {
      handlePlaceAP(suggested);
    } else {
      setPlacementWarning('No uncovered positions found within the AO');
      setTimeout(() => setPlacementWarning(null), 3000);
    }
  }, [suggestNextPosition, handlePlaceAP]);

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
        {!isDrawing && !isMeasuring && !isPlacingAP ? (
          <>
            <button
              onClick={handleStartDrawing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {ao ? 'Redraw AO' : 'Draw AO Polygon'}
            </button>
            {radio && environment && (
              <button
                onClick={handleStartPlacingAP}
                disabled={!ao}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                title={!ao ? 'Draw an AO first' : 'Click to place Access Points inside the AO'}
              >
                <Plus size={16} />
                Place Access Point
              </button>
            )}
            <button
              onClick={handleToggleMeasure}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center gap-2"
            >
              <Ruler size={16} />
              Measure Distance
            </button>
            {allNodes.length > 0 && radio && environment && (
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
            {manualNodes.length > 0 && (
              <button
                onClick={handleClearManualAPs}
                className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Clear APs ({manualNodes.length})
              </button>
            )}
          </>
        ) : isPlacingAP ? (
          <>
            <div className="px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-800 font-medium">
              APs: {manualNodes.length} — Range: {(reliableRange / 1000).toFixed(2)} km
            </div>
            <button
              onClick={handleSuggestPosition}
              disabled={!ao}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 disabled:opacity-50"
              title="Auto-place AP at best uncovered location"
            >
              <MapPin size={16} />
              Suggest Next
            </button>
            <button
              onClick={handleUndoAP}
              disabled={manualNodes.length === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Undo2 size={16} />
              Undo
            </button>
            <button
              onClick={handleClearManualAPs}
              disabled={manualNodes.length === 0}
              className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Trash2 size={14} />
              Clear All
            </button>
            <button
              onClick={handleFinishPlacingAP}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2"
            >
              <Check size={16} />
              Done Placing
            </button>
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

      {/* Placement Warning */}
      {placementWarning && (
        <div className="mb-3 p-3 bg-red-50 border border-red-300 rounded-lg text-sm text-red-800 font-medium">
          {placementWarning}
        </div>
      )}

      {/* Instructions */}
      {isPlacingAP && (
        <div className="mb-3 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-800">
          <strong>Access Point Placement:</strong> Click <strong>inside the AO boundary</strong> to place an AP.
          {!ao && (
            <span className="ml-1 text-red-600 font-medium">Draw an AO first!</span>
          )}
          {ao && manualNodes.length === 0 && (
            <span className="ml-1">
              Start by placing your first AP, or click <strong>"Suggest Next"</strong> to auto-place at the AO center.
            </span>
          )}
          {ao && manualNodes.length >= 1 && (
            <span className="ml-1">
              Place next AP at the <span className="text-orange-600 font-medium">edge of coverage</span> (yellow zone) with overlap for connectivity.
              Use <strong>"Suggest Next"</strong> to auto-find uncovered areas.
              {manualLinks.length > 0 && ` ${manualLinks.length} mesh links.`}
            </span>
          )}
        </div>
      )}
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

        {/* AP Placement handler */}
        <APPlacer
          isPlacing={isPlacingAP}
          onPlace={handlePlaceAP}
        />

        {/* RF Coverage overlay - shows coverage for ALL nodes (design + manual) */}
        {radio && environment && (
          <CoverageOverlay
            nodes={allNodes}
            radio={radio}
            environment={environment}
            visible={showCoverage}
          />
        )}

        {/* Design overlay — nodes and links from AI design (editable) */}
        {designNodes.length > 0 && (() => {
          const byId: Record<string, AINode> = Object.fromEntries(designNodes.map(n => [n.id, n]));
          return (
            <>
              {designNodes.map(n => (
                <DraggableNodeMarker
                  key={n.id}
                  node={n}
                  onMove={onDesignNodesChange ? handleMoveDesignNode : undefined}
                  onDelete={onDesignNodesChange ? handleDeleteDesignNode : undefined}
                  color="blue"
                  label="AI"
                />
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

        {/* Manual AP overlay — nodes and links from iterative placement (editable) */}
        {manualNodes.length > 0 && (() => {
          const byId: Record<string, AINode> = Object.fromEntries(manualNodes.map(n => [n.id, n]));
          return (
            <>
              {manualNodes.map(n => (
                <DraggableNodeMarker
                  key={`manual-${n.id}`}
                  node={n}
                  onMove={handleMoveManualNode}
                  onDelete={handleDeleteManualNode}
                  color="orange"
                  label="Manual"
                />
              ))}
              {manualLinks.map((l, i) => {
                const nodeA = byId[l.a];
                const nodeB = byId[l.b];
                if (!nodeA || !nodeB) return null;
                return (
                  <Polyline
                    key={`manual-link-${i}`}
                    positions={[[nodeA.lat, nodeA.lng], [nodeB.lat, nodeB.lng]] as LatLngExpression[]}
                    pathOptions={{ color: '#ea580c', weight: 2, dashArray: '6, 4' }}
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
