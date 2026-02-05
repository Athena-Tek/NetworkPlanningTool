import { useScenario } from '../state/scenario';
import ThreatZoneMap from '../components/map/ThreatZoneMap';
import { AlertTriangle, Shield } from 'lucide-react';

export default function ThreatAO() {
  const { scenario, addThreatZone, removeThreatZone } = useScenario();

  const hasAO = scenario.ao && scenario.ao.coordinates.length >= 3;
  const threatCount = scenario.threatZones?.length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Threat & Area of Operations</h2>
        <p className="text-gray-600">
          Define threat zones within your Area of Operations to account for electronic warfare,
          kinetic threats, and observation posts in network planning.
        </p>
      </div>

      {/* AO Check */}
      {!hasAO && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-amber-600 mt-0.5" size={20} />
            <div>
              <h3 className="font-medium text-amber-800">Area of Operations Required</h3>
              <p className="text-sm text-amber-700 mt-1">
                Please define an Area of Operations in the "Environment & Terrain" tab first.
                The AO boundary will be displayed on the map below for reference.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* AO Summary */}
      {hasAO && scenario.ao?.bounds && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Shield className="text-blue-600 mt-0.5" size={20} />
            <div>
              <h3 className="font-medium text-blue-800">Area of Operations Defined</h3>
              <p className="text-sm text-blue-700 mt-1">
                {scenario.ao.coordinates.length} vertices |{' '}
                {scenario.ao.bounds.south.toFixed(4)}°N to {scenario.ao.bounds.north.toFixed(4)}°N,{' '}
                {scenario.ao.bounds.west.toFixed(4)}°E to {scenario.ao.bounds.east.toFixed(4)}°E
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Threat Zone Map */}
      <div className="bg-white rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Threat Zones</h3>
        <p className="text-sm text-gray-500 mb-4">
          Draw polygons to mark threat areas. The AI will consider these when recommending
          network node placements and link paths.
        </p>
        <ThreatZoneMap
          ao={scenario.ao}
          threatZones={scenario.threatZones || []}
          onAddThreatZone={addThreatZone}
          onRemoveThreatZone={removeThreatZone}
        />
      </div>

      {/* Threat Summary */}
      <div className="bg-gray-50 rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Threat Assessment Summary</h3>
        {threatCount > 0 ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-white rounded border">
                <div className="text-2xl font-bold text-red-600">
                  {scenario.threatZones?.filter(z => z.type === 'ew').length || 0}
                </div>
                <div className="text-gray-500">EW Zones</div>
              </div>
              <div className="p-3 bg-white rounded border">
                <div className="text-2xl font-bold text-orange-600">
                  {scenario.threatZones?.filter(z => z.type === 'kinetic').length || 0}
                </div>
                <div className="text-gray-500">Kinetic Zones</div>
              </div>
              <div className="p-3 bg-white rounded border">
                <div className="text-2xl font-bold text-yellow-600">
                  {scenario.threatZones?.filter(z => z.type === 'observation').length || 0}
                </div>
                <div className="text-gray-500">Observation Zones</div>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              <strong>High Threat Areas:</strong>{' '}
              {scenario.threatZones?.filter(z => z.threatLevel === 'high').length || 0}
              {' | '}
              <strong>Medium:</strong>{' '}
              {scenario.threatZones?.filter(z => z.threatLevel === 'medium').length || 0}
              {' | '}
              <strong>Low:</strong>{' '}
              {scenario.threatZones?.filter(z => z.threatLevel === 'low').length || 0}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            No threat zones defined. Use the map above to draw threat areas.
          </p>
        )}
      </div>

      {/* Threat Types Info */}
      <div className="bg-white rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Threat Type Reference</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <h4 className="font-medium text-red-800 mb-1">Electronic Warfare (EW)</h4>
            <p className="text-red-700 text-xs">
              Jamming, interception, or direction-finding capabilities. Network nodes should
              maintain distance or use directional antennas to minimize exposure.
            </p>
          </div>
          <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
            <h4 className="font-medium text-orange-800 mb-1">Kinetic</h4>
            <p className="text-orange-700 text-xs">
              Direct fire or indirect fire threat areas. Network infrastructure should avoid
              these zones or use mobile/relocatable equipment.
            </p>
          </div>
          <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <h4 className="font-medium text-yellow-800 mb-1">Observation</h4>
            <p className="text-yellow-700 text-xs">
              Visual or sensor observation posts. Consider camouflage and concealment for
              network equipment in line-of-sight of these areas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
