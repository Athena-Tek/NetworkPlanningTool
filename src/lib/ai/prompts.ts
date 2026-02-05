import type { Scenario } from '../../state/scenario';
import { getEnvironmentPreset, getAdjustedPreset, type EnvironmentType } from '../geo/pathloss';
import { computeCoverageAnalysis, type CoverageAnalysis } from '../geo/gridCoverage';

// Re-export so DesignSuggestions can use it directly for fallback
export { computeCoverageAnalysis, type CoverageAnalysis };

/* ---------- section formatters ---------- */

function formatRadio(radio: Scenario['radio']): string {
  if (!radio) return '';
  const eirp = radio.Pt_dBm + radio.Gt_dBi;
  const freqGHz = (radio.freq_Hz / 1e9).toFixed(2);
  return `Radio: ${freqGHz} GHz, Tx ${radio.Pt_dBm} dBm, Gt ${radio.Gt_dBi} dBi, Gr ${radio.Gr_dBi} dBi, EIRP ${eirp} dBm, Sensitivity ${radio.rx_sensitivity_dBm} dBm`;
}

function formatAO(ao: Scenario['ao']): string {
  if (!ao || !ao.coordinates?.length) return '';
  const lats = ao.coordinates.map(c => c.lat);
  const lngs = ao.coordinates.map(c => c.lng);
  const bbox = {
    north: Math.max(...lats), south: Math.min(...lats),
    east: Math.max(...lngs), west: Math.min(...lngs),
  };
  return `AO bounding box: N ${bbox.north.toFixed(6)}, S ${bbox.south.toFixed(6)}, E ${bbox.east.toFixed(6)}, W ${bbox.west.toFixed(6)}
All nodes MUST be within this boundary.`;
}

function formatEnvironment(env?: EnvironmentType, freq_Hz?: number): string {
  if (!env) return '';
  const preset = getEnvironmentPreset(env);
  if (freq_Hz) {
    const adjusted = getAdjustedPreset(env, freq_Hz);
    return `Terrain: ${preset.label} (path loss exponent n=${adjusted.n.toFixed(2)}, shadow margin ${adjusted.shadowMargin_dB.toFixed(1)} dB at ${(freq_Hz / 1e9).toFixed(2)} GHz)`;
  }
  return `Terrain: ${preset.label} (path loss exponent n=${preset.n}, shadow margin ${preset.shadowMargin_dB} dB at 2.4 GHz ref)`;
}

function formatCoverageAnalysis(analysis: CoverageAnalysis): string {
  let text = `Coverage: reliable range ${analysis.reliableRange_km.toFixed(2)} km, AO ${analysis.ao_area_km2.toFixed(1)} km², min ${analysis.minNodes} nodes needed, grid spacing ${analysis.gridSpacing_km.toFixed(2)} km`;

  if (analysis.gridPositions.length > 0) {
    // Show up to 10 positions to keep prompt small
    const maxShow = Math.min(analysis.gridPositions.length, 10);
    const positions = analysis.gridPositions.slice(0, maxShow)
      .map((p, i) => `G${i + 1}:(${p.lat.toFixed(6)},${p.lng.toFixed(6)})`)
      .join(' ');
    text += `\nGrid positions (${maxShow} of ${analysis.gridPositions.length}): ${positions}`;
    if (analysis.gridPositions.length > maxShow) {
      text += `\nContinue hex pattern for remaining ${analysis.gridPositions.length - maxShow} positions.`;
    }
  }

  return text;
}

function formatThreats(zones: Scenario['threatZones']): string {
  if (!zones?.length) return '';
  return zones.map(z => {
    const center = z.coordinates.length > 0
      ? `near (${z.coordinates[0].lat.toFixed(4)},${z.coordinates[0].lng.toFixed(4)})`
      : '';
    return `Threat: ${z.name} [${z.type}/${z.threatLevel}] ${center}`;
  }).join('\n');
}

/* ---------- prompts ---------- */

export const systemPrompt = `You are a military radio network planner. You output JSON network designs.

CRITICAL RULES:
1. Your response MUST START with a JSON object. No text before the JSON.
2. After the JSON, you may add a brief rationale.
3. The JSON format is exactly:
{"nodes":[{"id":"N1","lat":0.0,"lng":0.0,"height_m":10}],"links":[{"a":"N1","b":"N2"}]}
4. Use ALL suggested grid positions as starting nodes. Add more if needed, never fewer.
5. Create links between nodes within reliable range of each other.
6. Every point in the AO must be covered by at least one node.

RESPOND WITH JSON FIRST, then explanation.`;

export function buildUserPrompt(scenario: Partial<Scenario>): string {
  const parts: string[] = [];

  const radio = formatRadio(scenario.radio);
  if (radio) parts.push(radio);

  const env = formatEnvironment(scenario.environment, scenario.radio?.freq_Hz);
  if (env) parts.push(env);

  const ao = formatAO(scenario.ao);
  if (ao) parts.push(ao);

  if (scenario.radio && scenario.ao?.coordinates?.length) {
    const analysis = computeCoverageAnalysis(
      scenario.radio,
      scenario.environment,
      scenario.ao.coordinates,
    );
    if (analysis && analysis.minNodes > 0) {
      parts.push(formatCoverageAnalysis(analysis));
    }
  }

  const threats = formatThreats(scenario.threatZones);
  if (threats) parts.push(threats);

  parts.push('Design a network with full AO coverage. Output JSON first, then rationale.');

  return parts.join('\n\n');
}

/** @deprecated Use buildUserPrompt instead */
export const userPrompt = (scenarioJson: any) => buildUserPrompt(scenarioJson as Scenario);
