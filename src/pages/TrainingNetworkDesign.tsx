import { useState } from 'react';
import { useScenario } from '../state/scenario';
import RadioParamsForm from '../components/forms/RadioParamsForm';
import SOPForm from '../components/forms/SOPForm';
import DesignSuggestions from '../components/training/DesignSuggestions';
import { Settings, Radio, Zap } from 'lucide-react';

export default function TrainingNetworkDesign() {
  const { scenario } = useScenario();
  const [showDesign, setShowDesign] = useState(false);

  // Check if we have minimum required data
  const hasAO = scenario.ao && scenario.ao.coordinates.length >= 3;
  const hasRadio = scenario.radio && scenario.radio.freq_Hz > 0;

  const canGenerate = hasAO && hasRadio;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Training Network Design</h2>
        <p className="text-gray-600">
          Configure radio parameters and constraints, then generate an AI-powered network design recommendation.
        </p>
      </div>

      {/* Prerequisites Check */}
      {!hasAO && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
          <strong>Note:</strong> Please define an Area of Operations in the "Environment & Terrain" tab first.
        </div>
      )}

      {/* Radio Parameters */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex items-center gap-2 mb-4">
          <Radio size={20} className="text-blue-600" />
          <h3 className="font-medium text-gray-900">Radio Equipment Parameters</h3>
        </div>
        <RadioParamsForm />
      </div>

      {/* SOP Constraints */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex items-center gap-2 mb-4">
          <Settings size={20} className="text-blue-600" />
          <h3 className="font-medium text-gray-900">Standard Operating Procedures (SOP)</h3>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Define operational constraints for the network design.
        </p>
        <SOPForm />
      </div>

      {/* Generate Design Button */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-gray-900 mb-1">Generate Network Design</h3>
            <p className="text-sm text-gray-500">
              Use AI to generate optimal network topology based on your AO and parameters.
            </p>
          </div>
          <button
            onClick={() => setShowDesign(true)}
            disabled={!canGenerate}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors
              ${canGenerate
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            <Zap size={20} />
            Generate Design
          </button>
        </div>

        {!canGenerate && (
          <div className="mt-3 text-sm text-gray-500">
            <span className="font-medium">Requirements:</span>
            <ul className="mt-1 ml-4 list-disc">
              {!hasAO && <li className="text-amber-600">Define Area of Operations</li>}
              {!hasRadio && <li className="text-amber-600">Configure radio parameters</li>}
            </ul>
          </div>
        )}
      </div>

      {/* AI Design Results */}
      {showDesign && canGenerate && (
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">AI Network Design Recommendation</h3>
            <button
              onClick={() => setShowDesign(false)}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Hide
            </button>
          </div>
          <DesignSuggestions scenario={scenario} />
        </div>
      )}

      {/* Scenario Summary */}
      <div className="bg-gray-50 rounded-lg border p-4">
        <h3 className="font-medium text-gray-900 mb-3">Current Scenario Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-500">AO Status:</span>
            <span className={`ml-2 font-medium ${hasAO ? 'text-green-600' : 'text-amber-600'}`}>
              {hasAO ? `Defined (${scenario.ao?.coordinates.length} vertices)` : 'Not defined'}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Frequency:</span>
            <span className="ml-2 font-mono">
              {scenario.radio?.freq_Hz ? `${(scenario.radio.freq_Hz / 1e9).toFixed(2)} GHz` : 'Not set'}
            </span>
          </div>
          <div>
            <span className="text-gray-500">TX Power:</span>
            <span className="ml-2 font-mono">
              {scenario.radio?.Pt_dBm ? `${scenario.radio.Pt_dBm} dBm` : 'Not set'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
