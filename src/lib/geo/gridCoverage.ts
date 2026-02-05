import type { LatLng } from '../../state/scenario';
import type { Radio } from './coverage';
import { maxRange_m, distanceForRSSI_m, reliableRSSI_dBm } from './coverage';
import type { EnvironmentType } from './pathloss';
import { pointInPolygon, aoDimensions } from './polygon';
import { latLngToMGRS } from './mgrs';

const MAX_GRID_POINTS = 500;

export interface GridPosition {
  lat: number;
  lng: number;
  mgrs: string;
}

export interface CoverageAnalysis {
  maxRange_km: number;
  reliableRange_km: number;
  ao_area_km2: number;
  ao_width_km: number;
  ao_height_km: number;
  ao_diagonal_km: number;
  coveragePerNode_km2: number;
  minNodes: number;
  gridSpacing_km: number;
  gridPositions: GridPosition[];
  truncated: boolean;
}

/**
 * Generate a hexagonal grid of candidate node positions inside the AO polygon.
 * Hex packing provides the most efficient coverage tiling.
 */
function generateHexGrid(
  aoCoords: LatLng[],
  spacingM: number,
): LatLng[] {
  if (aoCoords.length < 3 || spacingM <= 0) return [];

  const lats = aoCoords.map((c) => c.lat);
  const lngs = aoCoords.map((c) => c.lng);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);

  // Convert spacing from meters to approximate degrees
  const midLat = (north + south) / 2;
  const DEG_PER_M_LAT = 1 / 111_320;
  const DEG_PER_M_LNG = 1 / (111_320 * Math.cos(midLat * (Math.PI / 180)));

  const dx = spacingM * DEG_PER_M_LNG; // column spacing in degrees longitude
  const dy = spacingM * DEG_PER_M_LAT * (Math.sqrt(3) / 2); // row spacing for hex

  const points: LatLng[] = [];
  let row = 0;

  for (let lat = south + dy / 2; lat <= north; lat += dy) {
    const offset = row % 2 === 1 ? dx / 2 : 0;
    for (let lng = west + dx / 2 + offset; lng <= east; lng += dx) {
      const pt: LatLng = { lat, lng };
      if (pointInPolygon(pt, aoCoords)) {
        points.push(pt);
        if (points.length >= MAX_GRID_POINTS) return points;
      }
    }
    row++;
  }

  return points;
}

/**
 * Compute full coverage analysis for a given scenario.
 * Returns range info, AO dimensions, min node count, and suggested grid positions.
 */
export function computeCoverageAnalysis(
  radio: Radio,
  environment: EnvironmentType | undefined,
  aoCoords: LatLng[],
): CoverageAnalysis | null {
  if (!radio || !aoCoords || aoCoords.length < 3) return null;

  const env = environment || 'light_vegetation';

  // Compute ranges using the radio's actual sensitivity with margin
  const maxRangeM = maxRange_m(radio, env);
  const reliableThreshold = reliableRSSI_dBm(radio);
  const reliableRangeM = distanceForRSSI_m(radio, reliableThreshold, env);

  // Use the smaller of: reliable range, or max range
  const effectiveR = Math.min(reliableRangeM, maxRangeM);

  // Guard: radio too weak
  if (effectiveR < 10) {
    return {
      maxRange_km: maxRangeM / 1000,
      reliableRange_km: reliableRangeM / 1000,
      ao_area_km2: 0,
      ao_width_km: 0,
      ao_height_km: 0,
      ao_diagonal_km: 0,
      coveragePerNode_km2: 0,
      minNodes: 0,
      gridSpacing_km: 0,
      gridPositions: [],
      truncated: false,
    };
  }

  // AO dimensions
  const dims = aoDimensions(aoCoords);

  // Coverage per node (circular area)
  const effectiveR_km = effectiveR / 1000;
  const coveragePerNode = Math.PI * effectiveR_km * effectiveR_km;

  // Minimum nodes (hex packing efficiency ≈ 0.9069)
  const hexEfficiency = 0.9069;
  const minNodes = Math.max(1, Math.ceil(dims.area_km2 / (coveragePerNode * hexEfficiency)));

  // Hex grid spacing: distance between node centers for 5% overlap at -85 dBm
  // Optimal spacing = 2 * R * 0.95 = 1.9 * R (diameter minus 5% overlap)
  const gridSpacingM = effectiveR * 2 * 0.95;

  // Generate hex grid positions
  const rawGrid = generateHexGrid(aoCoords, gridSpacingM);

  // Convert to GridPosition with MGRS
  const gridPositions: GridPosition[] = rawGrid.map((p) => {
    let mgrs = '';
    try {
      mgrs = latLngToMGRS(p.lat, p.lng, 5);
    } catch {
      // MGRS conversion might fail near poles/edges
    }
    return { lat: p.lat, lng: p.lng, mgrs };
  });

  return {
    maxRange_km: maxRangeM / 1000,
    reliableRange_km: effectiveR_km,
    ao_area_km2: dims.area_km2,
    ao_width_km: dims.width_km,
    ao_height_km: dims.height_km,
    ao_diagonal_km: dims.diagonal_km,
    coveragePerNode_km2: coveragePerNode,
    minNodes,
    gridSpacing_km: gridSpacingM / 1000,
    gridPositions,
    truncated: rawGrid.length >= MAX_GRID_POINTS,
  };
}
