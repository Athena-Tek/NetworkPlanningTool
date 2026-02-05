import { useCallback } from 'react';
import LatLngInput from '../components/forms/LatLngInput';
import AODrawingMap from '../components/map/AODrawingMap';
import { useScenario, AOBoundary, AINode } from '../state/scenario';
import { latLngToMGRS } from '../lib/geo/mgrs';
import { ENVIRONMENT_PRESETS, type EnvironmentType } from '../lib/geo/pathloss';
import { Trees, Trash2, Eye } from 'lucide-react';

export default function EnvironmentThreatAO() {
  const {
    scenario, setScenario, setAO, setEnvironment,
    activeDesign, setActiveDesign,
    savedDesigns, loadDesign, deleteDesign,
  } = useScenario();

  // Handle AO change - also update reference location with centroid
  const handleAOChange = useCallback((ao: AOBoundary | undefined) => {
    setAO(ao);

    // If AO is defined, calculate centroid and update reference location
    if (ao && ao.coordinates.length >= 3) {
      // Calculate centroid of polygon
      const sumLat = ao.coordinates.reduce((sum, c) => sum + c.lat, 0);
      const sumLng = ao.coordinates.reduce((sum, c) => sum + c.lng, 0);
      const centerLat = sumLat / ao.coordinates.length;
      const centerLng = sumLng / ao.coordinates.length;

      // Convert to MGRS
      let mgrs = '';
      try {
        mgrs = latLngToMGRS(centerLat, centerLng, 5);
      } catch {
        // MGRS conversion might fail for some coordinates
      }

      // Update the reference location
      setScenario({
        coords: {
          lat: centerLat,
          lng: centerLng,
          mgrs,
        },
      });
    }
  }, [setAO, setScenario]);

  // Handle design node edits (move/delete)
  const handleDesignNodesChange = useCallback((nodes: AINode[]) => {
    if (!activeDesign) return;
    // Update the active design with the new nodes
    // Also filter out links that reference deleted nodes
    const nodeIds = new Set(nodes.map(n => n.id));
    const validLinks = activeDesign.links.filter(l => nodeIds.has(l.a) && nodeIds.has(l.b));
    setActiveDesign({
      ...activeDesign,
      nodes,
      links: validLinks,
    });
  }, [activeDesign, setActiveDesign]);

  const currentEnv = ENVIRONMENT_PRESETS.find(p => p.key === scenario.environment) || ENVIRONMENT_PRESETS[2];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4">Environment & Area of Operations</h2>
        <p className="text-gray-600 mb-4">
          Define the geographic area for your network planning scenario. Draw the Area of Operations
          on the map and the reference location will be automatically set to the center.
        </p>
      </div>

      {/* AO Drawing Map */}
      <div className="bg-white rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Area of Operations (AO)</h3>
        <p className="text-sm text-gray-500 mb-3">
          Draw a polygon on the map to define your operational boundary. The center point will
          automatically populate the reference location below.
        </p>
        <AODrawingMap
          ao={scenario.ao}
          onAOChange={handleAOChange}
          center={
            scenario.coords?.lat && scenario.coords?.lng
              ? [scenario.coords.lat, scenario.coords.lng]
              : undefined
          }
          designNodes={activeDesign?.nodes}
          designLinks={activeDesign?.links}
          radio={scenario.radio}
          environment={scenario.environment}
          onDesignNodesChange={handleDesignNodesChange}
        />

        {/* Active design indicator + controls */}
        {activeDesign && (
          <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="text-sm text-green-800">
                <strong>Active Design:</strong> {activeDesign.nodes.length} nodes, {activeDesign.links.length} links
                <span className="text-green-600 ml-2">(drag to move, click for options)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveDesign(undefined)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-md hover:bg-red-200 text-xs font-medium"
                >
                  <Trash2 size={12} />
                  Clear Design & Coverage
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Environment / Terrain Type */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex items-center gap-2 mb-3">
          <Trees size={20} className="text-green-600" />
          <h3 className="font-medium text-gray-900">Environment / Terrain Type</h3>
        </div>
        <p className="text-sm text-gray-500 mb-3">
          Select the dominant terrain type for the AO. This affects path loss calculations and
          realistic link range estimates.
        </p>
        <select
          value={scenario.environment || 'light_vegetation'}
          onChange={(e) => setEnvironment(e.target.value as EnvironmentType)}
          className="w-full rounded-md border px-3 py-2 outline-none focus:ring-2 ring-blue-400"
        >
          {ENVIRONMENT_PRESETS.map((preset) => (
            <option key={preset.key} value={preset.key}>
              {preset.label} — n={preset.n}, margin={preset.shadowMargin_dB} dB
            </option>
          ))}
        </select>
        <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
          <div className="font-medium text-gray-700">{currentEnv.label}</div>
          <div className="text-gray-500 text-xs mt-1">{currentEnv.description}</div>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs font-mono text-gray-600">
            <div>Path loss exponent (n): {currentEnv.n}</div>
            <div>Shadow margin: {currentEnv.shadowMargin_dB} dB</div>
          </div>
        </div>
      </div>

      {/* Center Point / Reference Location */}
      <div className="bg-white rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Reference Location (AO Center)</h3>
        <p className="text-sm text-gray-500 mb-3">
          This is automatically set to the center of your AO. You can also enter coordinates manually.
        </p>
        <LatLngInput
          value={scenario.coords || {}}
          onChange={(coords) => setScenario({ coords })}
        />
      </div>

      {/* AO Summary */}
      {scenario.ao && scenario.ao.bounds && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-medium text-blue-900 mb-2">AO Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-blue-600">North:</span>
              <span className="ml-2 font-mono">{scenario.ao.bounds.north.toFixed(6)}°</span>
            </div>
            <div>
              <span className="text-blue-600">South:</span>
              <span className="ml-2 font-mono">{scenario.ao.bounds.south.toFixed(6)}°</span>
            </div>
            <div>
              <span className="text-blue-600">East:</span>
              <span className="ml-2 font-mono">{scenario.ao.bounds.east.toFixed(6)}°</span>
            </div>
            <div>
              <span className="text-blue-600">West:</span>
              <span className="ml-2 font-mono">{scenario.ao.bounds.west.toFixed(6)}°</span>
            </div>
          </div>
          {scenario.coords?.lat && scenario.coords?.lng && (
            <div className="mt-3 pt-3 border-t border-blue-200">
              <span className="text-blue-600">Center:</span>
              <span className="ml-2 font-mono">
                {scenario.coords.lat.toFixed(6)}°, {scenario.coords.lng.toFixed(6)}°
              </span>
              {scenario.coords.mgrs && (
                <span className="ml-3 font-mono text-blue-800">({scenario.coords.mgrs})</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Saved Designs */}
      {savedDesigns.length > 0 && (
        <div className="bg-white rounded-lg border p-4">
          <h3 className="font-medium text-gray-900 mb-3">Saved Designs</h3>
          <div className="space-y-2">
            {savedDesigns.map((design) => (
              <div
                key={design.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-gray-900 truncate">{design.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {design.nodes.length} nodes, {design.links.length} links
                    <span className="mx-1">·</span>
                    {design.params.environment.replace(/_/g, ' ')}
                    <span className="mx-1">·</span>
                    {new Date(design.timestamp).toLocaleDateString()} {new Date(design.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <button
                    onClick={() => loadDesign(design.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-md hover:bg-green-200 text-xs font-medium"
                  >
                    <Eye size={12} />
                    Show on Map
                  </button>
                  <button
                    onClick={() => deleteDesign(design.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-md hover:bg-red-200 text-xs font-medium"
                  >
                    <Trash2 size={12} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
