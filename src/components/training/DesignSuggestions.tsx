import { useEffect, useRef, useState, useCallback } from 'react';
import { getAI } from '../../lib/ai';
import { systemPrompt, buildUserPrompt, computeCoverageAnalysis } from '../../lib/ai/prompts';
import { parseAIDesignResponse, type AIDesignResponse } from '../../lib/ai/parseResponse';
import { AIError } from '../../lib/ai/errors';
import { haversineDistance_m, pointInPolygon } from '../../lib/geo/polygon';
import { distanceForRSSI_m, reliableRSSI_dBm } from '../../lib/geo/coverage';
import type { LatLng, AINode, AILink } from '../../state/scenario';
import AOPMap from '../map/AOPMap';
import CoverageChart from '../charts/CoverageChart';
import { linkBudgetAtDistances } from '../../lib/geo/coverage';
import { maxRange_m } from '../../lib/geo/coverage';
import { Save, MapPin, RotateCcw, CheckCircle, Wifi, Download } from 'lucide-react';
import { useScenario, type Scenario, type SavedDesign } from '../../state/scenario';

type Status = 'idle' | 'loading' | 'success' | 'error';

interface ErrorInfo {
  kind: string;
  title: string;
  message: string;
  rawResponse?: string;
}

function errorTitle(kind: string): string {
  switch (kind) {
    case 'auth': return 'Authentication Error';
    case 'rate_limit': return 'Rate Limited';
    case 'timeout': return 'Request Timeout';
    case 'server': return 'Server Error';
    case 'parse': return 'Response Parse Error';
    case 'validation': return 'Invalid Response';
    default: return 'Error';
  }
}

function errorGuidance(kind: string): string {
  switch (kind) {
    case 'auth': return 'Check your API key configuration in environment variables.';
    case 'rate_limit': return 'Too many requests. Wait a moment and try again.';
    case 'timeout': return 'The request took too long. Try again or simplify the scenario.';
    case 'server': return 'The AI service is experiencing issues. Try again shortly.';
    case 'parse': return 'The AI returned an unexpected format. Try regenerating.';
    case 'validation': return 'The AI response was missing required fields. Try regenerating.';
    default: return 'An unexpected error occurred.';
  }
}

/**
 * Filter AI-generated nodes to only those inside the AO boundary.
 * Also removes links that reference filtered-out nodes.
 */
function filterNodesToAO(
  nodes: AINode[],
  links: AILink[],
  aoCoords: LatLng[] | undefined,
): { nodes: AINode[]; links: AILink[]; filteredCount: number } {
  if (!aoCoords || aoCoords.length < 3) {
    return { nodes, links, filteredCount: 0 };
  }

  const validNodes = nodes.filter(n => pointInPolygon({ lat: n.lat, lng: n.lng }, aoCoords));
  const validNodeIds = new Set(validNodes.map(n => n.id));
  const validLinks = links.filter(l => validNodeIds.has(l.a) && validNodeIds.has(l.b));

  return {
    nodes: validNodes,
    links: validLinks,
    filteredCount: nodes.length - validNodes.length,
  };
}

/**
 * Build a network design directly from pre-computed hex grid positions.
 * Used as fallback when the AI fails to produce valid JSON.
 */
function buildFallbackDesign(scenario: Partial<Scenario>): AIDesignResponse | null {
  if (!scenario.radio || !scenario.ao?.coordinates?.length) return null;

  const analysis = computeCoverageAnalysis(
    scenario.radio,
    scenario.environment,
    scenario.ao.coordinates,
  );
  if (!analysis || analysis.gridPositions.length === 0) return null;

  console.log('[Fallback Design]', {
    aoArea_km2: analysis.ao_area_km2.toFixed(1),
    aoExtent: `${analysis.ao_width_km.toFixed(1)} × ${analysis.ao_height_km.toFixed(1)} km`,
    reliableRange_km: analysis.reliableRange_km.toFixed(2),
    gridSpacing_km: analysis.gridSpacing_km.toFixed(2),
    minNodes: analysis.minNodes,
    gridPositionsGenerated: analysis.gridPositions.length,
    truncated: analysis.truncated,
    environment: scenario.environment,
    aoVertices: scenario.ao.coordinates.length,
  });

  const threshold = reliableRSSI_dBm(scenario.radio);
  const reliableRangeM = distanceForRSSI_m(scenario.radio, threshold, scenario.environment);
  // Link range: nodes within 1.8× reliable range can link (allows some overlap)
  const linkMaxM = reliableRangeM * 1.8;

  const nodes = analysis.gridPositions.map((p, i) => ({
    id: `N${i + 1}`,
    lat: p.lat,
    lng: p.lng,
    mgrs: p.mgrs || undefined,
    height_m: 10,
  }));

  // Build mesh links between nodes within range
  const links: { a: string; b: string }[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = haversineDistance_m(
        { lat: nodes[i].lat, lng: nodes[i].lng },
        { lat: nodes[j].lat, lng: nodes[j].lng },
      );
      if (d <= linkMaxM) {
        links.push({ a: nodes[i].id, b: nodes[j].id });
      }
    }
  }

  const truncNote = analysis.truncated
    ? ` NOTE: Grid was capped at ${analysis.gridPositions.length} nodes. Full coverage requires ~${analysis.minNodes} nodes.`
    : '';

  return {
    nodes,
    links,
    rationale: `Auto-generated hex grid design. ${nodes.length} nodes placed using hex packing with ${analysis.gridSpacing_km.toFixed(2)} km spacing. Reliable range: ${analysis.reliableRange_km.toFixed(2)} km per radio. AO area: ${analysis.ao_area_km2.toFixed(1)} km². Minimum radios for full coverage: ${analysis.minNodes}. ${links.length} mesh links.${truncNote}`,
  };
}

export default function DesignSuggestions({ scenario }: { scenario: Partial<Scenario> }) {
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<AIDesignResponse | null>(null);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sentToMap, setSentToMap] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Use a ref for scenario so generate() doesn't re-create on every scenario change
  const scenarioRef = useRef(scenario);
  scenarioRef.current = scenario;

  const { setActiveDesign, saveDesign } = useScenario();
  // Stable ref for setActiveDesign to avoid re-triggering effects
  const setActiveDesignRef = useRef(setActiveDesign);
  setActiveDesignRef.current = setActiveDesign;

  const generate = useCallback(async () => {
    // Abort any in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setResult(null);
    setErrorInfo(null);
    setShowRaw(false);
    setSaved(false);
    setSentToMap(false);

    let rawContent = '';
    try {
      const ai = await getAI();
      rawContent = await ai.chat(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: buildUserPrompt(scenarioRef.current) },
        ],
        controller.signal,
      );

      // Don't update state if this request was aborted
      if (controller.signal.aborted) return;

      const parsedDesign = parseAIDesignResponse(rawContent);

      // Filter nodes to only those inside the AO boundary
      const { nodes: validNodes, links: validLinks, filteredCount } = filterNodesToAO(
        parsedDesign.nodes,
        parsedDesign.links,
        scenarioRef.current.ao?.coordinates,
      );

      // Log if we had to filter out-of-bounds nodes
      if (filteredCount > 0) {
        console.warn(`[DesignSuggestions] Filtered ${filteredCount} AI nodes outside AO boundary`);
      }

      // If all nodes were filtered, use fallback
      if (validNodes.length === 0 && filteredCount > 0) {
        console.warn('[DesignSuggestions] All AI nodes were outside AO, using fallback design');
        const fallback = buildFallbackDesign(scenarioRef.current);
        if (fallback) {
          fallback.rationale = `**Note:** AI placed all ${filteredCount} nodes outside the AO boundary. Using auto-generated hex grid instead.\n\n${fallback.rationale}`;
          setResult(fallback);
          setStatus('success');
          setActiveDesignRef.current({
            nodes: fallback.nodes,
            links: fallback.links,
            rationale: fallback.rationale,
          });
          setSentToMap(true);
          return;
        }
      }

      const design = {
        nodes: validNodes,
        links: validLinks,
        rationale: filteredCount > 0
          ? `${parsedDesign.rationale}\n\n**Note:** ${filteredCount} node(s) outside AO boundary were automatically removed.`
          : parsedDesign.rationale,
      };

      setResult(design);
      setStatus('success');

      // Auto-send design to the Environment & Terrain map
      setActiveDesignRef.current({
        nodes: design.nodes,
        links: design.links,
        rationale: design.rationale,
      });
      setSentToMap(true);
    } catch (e: unknown) {
      if (controller.signal.aborted) return;

      const kind = e instanceof AIError ? e.kind : 'unknown';

      // For parse/validation failures: try fallback grid design
      if (kind === 'parse' || kind === 'validation') {
        console.warn('[DesignSuggestions] AI parse failed, attempting fallback grid design...');
        const fallback = buildFallbackDesign(scenarioRef.current);
        if (fallback) {
          // Prepend AI rationale text (if any) to the fallback rationale
          const aiText = rawContent?.trim() || '';
          if (aiText) {
            fallback.rationale = `**AI Analysis:**\n${aiText}\n\n**Auto-placement:**\n${fallback.rationale}`;
          }
          setResult(fallback);
          setStatus('success');
          setActiveDesignRef.current({
            nodes: fallback.nodes,
            links: fallback.links,
            rationale: fallback.rationale,
          });
          setSentToMap(true);
          return;
        }
      }

      const message = e instanceof Error ? e.message : 'AI error';
      const rawResponse = (kind === 'parse' || kind === 'validation') && rawContent
        ? rawContent
        : undefined;

      setErrorInfo({
        kind,
        title: errorTitle(kind),
        message: kind === 'parse'
          ? 'Could not extract JSON from AI response'
          : message,
        rawResponse,
      });
      setStatus('error');
    }
  // Empty deps: generate is stable; reads scenario from ref
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only run once on mount
  useEffect(() => {
    generate();
    return () => {
      abortRef.current?.abort();
    };
  }, [generate]);

  /* ---------- Handlers ---------- */

  const handleSendToMap = useCallback(() => {
    if (!result) return;
    setActiveDesign({
      nodes: result.nodes,
      links: result.links,
      rationale: result.rationale,
    });
    setSentToMap(true);
  }, [result, setActiveDesign]);

  const handleSave = useCallback(() => {
    const sc = scenarioRef.current;
    if (!result || !sc.radio || !sc.ao || !saveName.trim()) return;

    const design: SavedDesign = {
      id: `design_${Date.now()}`,
      name: saveName.trim(),
      timestamp: Date.now(),
      nodes: result.nodes,
      links: result.links,
      rationale: result.rationale,
      params: {
        radio: sc.radio,
        environment: sc.environment || 'light_vegetation',
        ao: sc.ao,
      },
    };

    saveDesign(design);
    setShowSaveDialog(false);
    setSaveName('');
    setSaved(true);
  }, [result, saveName, saveDesign]);

  const handleDownload = useCallback(() => {
    if (!result) return;
    const sc = scenarioRef.current;
    const exportData = {
      name: saveName.trim() || `design_${new Date().toISOString().slice(0, 19)}`,
      timestamp: new Date().toISOString(),
      nodes: result.nodes,
      links: result.links,
      rationale: result.rationale,
      params: {
        radio: sc.radio,
        environment: sc.environment || 'light_vegetation',
        ao: sc.ao ? { type: sc.ao.type, coordinates: sc.ao.coordinates, bounds: sc.ao.bounds } : undefined,
      },
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportData.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [result, saveName]);

  /* ---------- Loading ---------- */
  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
        <p className="text-sm text-gray-600">Generating network design...</p>
        <button
          onClick={() => abortRef.current?.abort()}
          className="text-sm text-red-600 hover:text-red-800 underline"
        >
          Cancel
        </button>
      </div>
    );
  }

  /* ---------- Error ---------- */
  if (status === 'error' && errorInfo) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 space-y-3">
        <h3 className="font-semibold text-red-800">{errorInfo.title}</h3>
        <p className="text-sm text-red-700">{errorInfo.message}</p>
        <p className="text-xs text-red-600">{errorGuidance(errorInfo.kind)}</p>
        {errorInfo.rawResponse && (
          <div>
            <p className="text-xs font-medium text-red-700 mt-2">Raw AI response (first 500 chars):</p>
            <pre className="mt-1 max-h-48 overflow-auto rounded bg-red-100 p-2 text-xs whitespace-pre-wrap">
              {errorInfo.rawResponse.slice(0, 500)}{errorInfo.rawResponse.length > 500 ? '...' : ''}
            </pre>
            {errorInfo.rawResponse.length > 500 && (
              <button
                onClick={() => setShowRaw(v => !v)}
                className="text-xs text-red-600 underline mt-1"
              >
                {showRaw ? 'Hide' : 'Show'} full response ({errorInfo.rawResponse.length} chars)
              </button>
            )}
            {showRaw && (
              <pre className="mt-2 max-h-64 overflow-auto rounded bg-red-100 p-2 text-xs whitespace-pre-wrap">
                {errorInfo.rawResponse}
              </pre>
            )}
          </div>
        )}
        <button
          onClick={generate}
          className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  /* ---------- Idle / no result yet ---------- */
  if (!result) return null;

  /* ---------- Success ---------- */
  const radio = scenario?.radio || {
    Pt_dBm: 20, Gt_dBi: 15, Gr_dBi: 15, freq_Hz: 5.8e9, rx_sensitivity_dBm: -85,
  };
  const environment = scenario?.environment || 'light_vegetation';
  const range = maxRange_m(radio, environment);
  // Scale distances to the actual max range
  const maxDist = Math.min(range * 1.3, 50_000); // show 30% beyond max range, cap at 50km
  const distances_m = Array.from({ length: 30 }, (_, i) => Math.round(((i + 1) / 30) * maxDist));
  const coverage = linkBudgetAtDistances(radio, distances_m, environment);

  // Compute coverage stats for display
  const coverageStats = scenario.ao?.coordinates?.length
    ? computeCoverageAnalysis(radio, environment, scenario.ao.coordinates)
    : null;

  return (
    <div className="space-y-4">
      {/* Coverage Statistics — the answer to "how many radios do I need" */}
      {coverageStats && (
        <div className="rounded-xl border-2 border-blue-400 bg-blue-50 p-4">
          <h3 className="font-semibold text-blue-900 mb-3">Coverage Requirements</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-3 text-center border">
              <div className="text-2xl font-bold text-blue-700">{coverageStats.minNodes}</div>
              <div className="text-xs text-gray-600 mt-1">Radios Needed</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center border">
              <div className="text-2xl font-bold text-green-700">{result.nodes.length}</div>
              <div className="text-xs text-gray-600 mt-1">Radios Placed</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center border">
              <div className="text-2xl font-bold text-purple-700">{coverageStats.reliableRange_km.toFixed(2)} km</div>
              <div className="text-xs text-gray-600 mt-1">Range per Radio</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center border">
              <div className="text-2xl font-bold text-gray-700">{coverageStats.ao_area_km2.toFixed(1)} km²</div>
              <div className="text-xs text-gray-600 mt-1">AO Area</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-blue-800 space-y-1">
            <div>AO extent: {coverageStats.ao_width_km.toFixed(1)} km (E-W) × {coverageStats.ao_height_km.toFixed(1)} km (N-S)</div>
            <div>Grid spacing: {coverageStats.gridSpacing_km.toFixed(2)} km (hex packing) — Environment: {environment.replace(/_/g, ' ')}</div>
            {result.nodes.length < coverageStats.minNodes && (
              <div className="text-red-700 font-medium mt-1">
                Warning: {coverageStats.minNodes - result.nodes.length} more radios needed for full AO coverage
              </div>
            )}
            {result.nodes.length >= coverageStats.minNodes && (
              <div className="text-green-700 font-medium mt-1">Full AO coverage achieved</div>
            )}
          </div>
        </div>
      )}

      {/* Action buttons — at the TOP so they're always visible */}
      <div className="flex flex-wrap gap-2 items-center p-3 bg-gray-50 rounded-lg border">
        <button
          onClick={handleSendToMap}
          disabled={sentToMap}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium ${
            sentToMap
              ? 'bg-green-100 text-green-700 cursor-default'
              : 'bg-green-600 text-white hover:bg-green-700'
          }`}
        >
          {sentToMap ? <CheckCircle size={16} /> : <MapPin size={16} />}
          {sentToMap ? 'Sent to Map' : 'Send to Map'}
        </button>

        {!showSaveDialog ? (
          <>
            <button
              onClick={() => setShowSaveDialog(true)}
              disabled={saved}
              className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium ${
                saved
                  ? 'bg-green-100 text-green-700 cursor-default'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {saved ? <CheckCircle size={16} /> : <Save size={16} />}
              {saved ? 'Design Saved' : 'Save to App'}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded px-4 py-2 text-sm font-medium bg-purple-600 text-white hover:bg-purple-700"
            >
              <Download size={16} />
              Download File
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Design name..."
              className="rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 ring-blue-400 w-48"
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setShowSaveDialog(false); }}
            />
            <button
              onClick={handleSave}
              disabled={!saveName.trim()}
              className="rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
              title="Save to browser storage"
            >
              Save
            </button>
            <button
              onClick={() => { handleDownload(); setShowSaveDialog(false); }}
              disabled={!saveName.trim()}
              className="rounded bg-purple-600 px-3 py-2 text-sm text-white hover:bg-purple-700 disabled:opacity-50"
              title="Download as JSON file"
            >
              Download
            </button>
            <button
              onClick={() => setShowSaveDialog(false)}
              className="rounded bg-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        )}

        <button
          onClick={() => setShowCoverage(prev => !prev)}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium ${
            showCoverage
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-green-100 text-green-700 hover:bg-green-200'
          }`}
        >
          <Wifi size={16} />
          {showCoverage ? 'Hide Coverage' : 'Show Coverage'}
        </button>

        <button
          onClick={generate}
          className="flex items-center gap-2 rounded bg-gray-600 px-4 py-2 text-sm text-white hover:bg-gray-700 font-medium ml-auto"
        >
          <RotateCcw size={16} />
          Regenerate
        </button>
      </div>

      {/* Auto-sent notification */}
      {sentToMap && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
          Design has been sent to the <strong>Environment & Terrain</strong> tab map. Switch tabs to see nodes and links overlaid on your AO.
        </div>
      )}

      <AOPMap
        nodes={result.nodes}
        links={result.links.map(l => ({ a: l.a, b: l.b }))}
        aoCoordinates={scenario.ao?.coordinates}
        radio={radio}
        environment={environment}
        showCoverage={showCoverage}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border p-3">
          <h3 className="font-semibold mb-1">Coverage (RSSI vs distance)</h3>
          <p className="text-xs text-gray-500 mb-2">
            Environment: <span className="font-medium">{environment.replace(/_/g, ' ')}</span> — Est. max range: <span className="font-mono font-medium">{(range / 1000).toFixed(1)} km</span>
          </p>
          <CoverageChart data={coverage} />
        </div>
        <div className="rounded-xl border p-3">
          <h3 className="font-semibold mb-2">AI Rationale</h3>
          {result.rationale && (
            <p className="text-sm text-gray-700 mb-3 whitespace-pre-wrap">{result.rationale}</p>
          )}
          <pre className="text-xs whitespace-pre-wrap">{JSON.stringify({ nodes: result.nodes, links: result.links }, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}
