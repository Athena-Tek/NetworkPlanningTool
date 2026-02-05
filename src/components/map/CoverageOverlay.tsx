import { useEffect, useRef, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { AINode } from '../../state/scenario';
import type { Radio } from '../../lib/geo/coverage';
import { distanceForRSSI_m } from '../../lib/geo/coverage';
import type { EnvironmentType } from '../../lib/geo/pathloss';

export interface CoverageBand {
  label: string;
  minRSSI_dBm: number;
  color: string;
  opacity: number;
}

export const COVERAGE_BANDS: CoverageBand[] = [
  { label: 'Excellent', minRSSI_dBm: -65,  color: '#16a34a', opacity: 0.25 },
  { label: 'Good',      minRSSI_dBm: -75,  color: '#84cc16', opacity: 0.22 },
  { label: 'Moderate',  minRSSI_dBm: -85,  color: '#eab308', opacity: 0.20 },
  { label: 'Weak',      minRSSI_dBm: -95,  color: '#f97316', opacity: 0.18 },
  { label: 'Marginal',  minRSSI_dBm: -105, color: '#ef4444', opacity: 0.15 },
];

interface CoverageOverlayProps {
  nodes: AINode[];
  radio: Radio;
  environment: EnvironmentType;
  visible: boolean;
}

export default function CoverageOverlay({
  nodes,
  radio,
  environment,
  visible,
}: CoverageOverlayProps) {
  const map = useMap();
  const layerGroupRef = useRef<L.LayerGroup>(L.layerGroup());
  const legendRef = useRef<L.Control | null>(null);

  // Pre-compute radii for each band (same for every node)
  const bandRadii = useMemo(() => {
    return COVERAGE_BANDS.map((band) => ({
      ...band,
      radius_m: distanceForRSSI_m(radio, band.minRSSI_dBm, environment),
    }));
  }, [radio, environment]);

  // Create a custom pane for coverage circles that doesn't capture pointer events
  useEffect(() => {
    if (!map.getPane('coveragePane')) {
      const pane = map.createPane('coveragePane');
      pane.style.zIndex = '300'; // Below markers (600) and overlays (400)
      pane.style.pointerEvents = 'none'; // Allow clicks to pass through
    }
  }, [map]);

  // Render coverage circles
  useEffect(() => {
    const group = layerGroupRef.current;
    group.clearLayers();

    if (!visible || nodes.length === 0) {
      group.remove();
      return;
    }

    group.addTo(map);

    for (const node of nodes) {
      // Draw from outermost (weakest) to innermost (strongest) so green paints on top
      for (let i = bandRadii.length - 1; i >= 0; i--) {
        const band = bandRadii[i];
        if (band.radius_m <= 0) continue;

        const circle = L.circle([node.lat, node.lng], {
          radius: band.radius_m,
          color: band.color,
          weight: 1,
          opacity: 0.4,
          fillColor: band.color,
          fillOpacity: band.opacity,
          interactive: false,
          pane: 'coveragePane', // Use custom pane that allows click-through
        });
        circle.addTo(group);
      }
    }

    return () => {
      group.clearLayers();
      group.remove();
    };
  }, [visible, nodes, bandRadii, map]);

  // Legend control
  useEffect(() => {
    if (!visible) {
      if (legendRef.current) {
        legendRef.current.remove();
        legendRef.current = null;
      }
      return;
    }

    const legend = new L.Control({ position: 'bottomright' });
    legend.onAdd = () => {
      const div = L.DomUtil.create('div');
      div.style.cssText =
        'background:white; padding:8px 12px; border-radius:6px; ' +
        'box-shadow:0 1px 5px rgba(0,0,0,0.2); font-size:11px; line-height:1.6;';
      div.innerHTML =
        '<strong style="display:block;margin-bottom:4px">Signal Strength</strong>' +
        COVERAGE_BANDS.map(
          (b) =>
            `<div><span style="display:inline-block;width:12px;height:12px;` +
            `background:${b.color};opacity:0.7;border-radius:2px;margin-right:6px;` +
            `vertical-align:middle"></span>${b.label} (&ge; ${b.minRSSI_dBm} dBm)</div>`,
        ).join('');
      return div;
    };
    legend.addTo(map);
    legendRef.current = legend;

    return () => {
      legend.remove();
      legendRef.current = null;
    };
  }, [visible, map]);

  return null;
}
