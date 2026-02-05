import { useState } from 'react';
import { useScenario } from '../../state/scenario';
import { TextField } from './TextField';
import { maxRange_m } from '../../lib/geo/coverage';

// Common frequency presets for tactical radios
const FREQUENCY_PRESETS = [
  { label: 'UHF (450 MHz)', value: 450e6 },
  { label: '900 MHz (802.11ah)', value: 900e6 },
  { label: 'L-Band (1.5 GHz)', value: 1.5e9 },
  { label: '2.4 GHz ISM', value: 2.4e9 },
  { label: '4.9 GHz Public Safety', value: 4.9e9 },
  { label: '5.8 GHz ISM', value: 5.8e9 },
];

export default function RadioParamsForm() {
  const { scenario, setScenario } = useScenario();
  const radio = scenario.radio || {
    Pt_dBm: 20,
    Gt_dBi: 15,
    Gr_dBi: 15,
    freq_Hz: 5.8e9,
    rx_sensitivity_dBm: -85,
  };

  const isPreset = FREQUENCY_PRESETS.some(p => p.value === radio.freq_Hz);
  const [customMode, setCustomMode] = useState(!isPreset);

  const updateRadio = (patch: Partial<typeof radio>) => {
    setScenario({ radio: { ...radio, ...patch } });
  };

  // Format frequency for display
  const formatFreq = (hz: number): string => {
    if (hz >= 1e9) return `${(hz / 1e9).toFixed(2)} GHz`;
    if (hz >= 1e6) return `${(hz / 1e6).toFixed(1)} MHz`;
    return `${hz} Hz`;
  };

  return (
    <div className="space-y-6">
      {/* Transmit Power */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <TextField
            label="Transmit Power (dBm)"
            type="number"
            value={radio.Pt_dBm}
            onChange={(e) => updateRadio({ Pt_dBm: parseFloat(e.target.value) || 0 })}
            placeholder="e.g., 20"
          />
          <p className="mt-1 text-xs text-gray-500">
            Typical: 20-30 dBm for handheld, 30-40 dBm for mobile/base
          </p>
        </div>

        <div>
          <label className="block text-sm text-gray-600 mb-1">Power (Watts)</label>
          <div className="px-3 py-2 bg-gray-100 rounded-md font-mono text-sm">
            {(Math.pow(10, radio.Pt_dBm / 10) / 1000).toFixed(3)} W
          </div>
        </div>
      </div>

      {/* Antenna Gains */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="TX Antenna Gain (dBi)"
          type="number"
          value={radio.Gt_dBi}
          onChange={(e) => updateRadio({ Gt_dBi: parseFloat(e.target.value) || 0 })}
          placeholder="e.g., 15"
        />
        <TextField
          label="RX Antenna Gain (dBi)"
          type="number"
          value={radio.Gr_dBi}
          onChange={(e) => updateRadio({ Gr_dBi: parseFloat(e.target.value) || 0 })}
          placeholder="e.g., 15"
        />
      </div>
      <p className="text-xs text-gray-500 -mt-4">
        Typical: 0-3 dBi for omni, 10-20 dBi for directional/sector, 20-30 dBi for parabolic
      </p>

      {/* Frequency */}
      <div>
        <label className="block text-sm text-gray-600 mb-1">Operating Frequency</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <select
              className="w-full rounded-md border px-3 py-2 outline-none focus:ring-2 ring-blue-400"
              value={customMode ? 'custom' : radio.freq_Hz}
              onChange={(e) => {
                if (e.target.value === 'custom') {
                  setCustomMode(true);
                } else {
                  setCustomMode(false);
                  updateRadio({ freq_Hz: parseFloat(e.target.value) });
                }
              }}
            >
              {FREQUENCY_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
              <option value="custom">Custom...</option>
            </select>
          </div>
          {customMode && (
            <TextField
              label=""
              type="number"
              value={radio.freq_Hz / 1e6}
              onChange={(e) => updateRadio({ freq_Hz: (parseFloat(e.target.value) || 0) * 1e6 })}
              placeholder="MHz"
            />
          )}
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Current: {formatFreq(radio.freq_Hz)} (wavelength: {(299792458 / radio.freq_Hz * 100).toFixed(2)} cm)
        </p>
      </div>

      {/* Receiver Sensitivity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <TextField
            label="RX Sensitivity (dBm)"
            type="number"
            value={radio.rx_sensitivity_dBm}
            onChange={(e) => updateRadio({ rx_sensitivity_dBm: parseFloat(e.target.value) || -85 })}
            placeholder="e.g., -85"
          />
          <p className="mt-1 text-xs text-gray-500">
            Minimum signal level for reliable reception. Typical: -80 to -95 dBm
          </p>
        </div>

        {/* Link Budget Summary */}
        <div className="bg-blue-50 rounded-lg p-3">
          <h4 className="text-sm font-medium text-blue-900 mb-2">Link Budget Summary</h4>
          <div className="text-xs space-y-1 text-blue-800 font-mono">
            <div>EIRP: {(radio.Pt_dBm + radio.Gt_dBi).toFixed(1)} dBm</div>
            <div>System Gain: {(radio.Gt_dBi + radio.Gr_dBi).toFixed(1)} dB</div>
            <div>Max Path Loss: {(radio.Pt_dBm + radio.Gt_dBi + radio.Gr_dBi - radio.rx_sensitivity_dBm).toFixed(1)} dB</div>
            <div className="pt-1 border-t border-blue-200 mt-1">
              Est. Max Range: {(maxRange_m(radio, scenario.environment) / 1000).toFixed(1)} km
              <span className="text-blue-600 ml-1">
                ({(scenario.environment || 'light_vegetation').replace(/_/g, ' ')})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
