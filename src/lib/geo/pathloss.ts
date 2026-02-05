// ---- Environment types for path loss modeling ----

export type EnvironmentType =
  | 'free_space'
  | 'open_rural'
  | 'light_vegetation'
  | 'dense_forest'
  | 'suburban'
  | 'urban'
  | 'dense_urban';

export interface EnvironmentPreset {
  key: EnvironmentType;
  label: string;
  n: number;           // path loss exponent (at reference frequency 2.4 GHz)
  shadowMargin_dB: number; // log-normal shadow fading margin (at 2.4 GHz)
  description: string;
}

/**
 * Environment presets calibrated at 2.4 GHz reference frequency.
 * Use getAdjustedPreset() to get frequency-corrected values.
 *
 * Key insight: lower frequencies (900 MHz) penetrate vegetation and buildings
 * significantly better than higher frequencies (5.8 GHz). The path loss exponent
 * and shadow margin both decrease at lower frequencies.
 *
 * Calibration reference points (dense_forest @ 900 MHz, 37 dBm, 2 dBi each side):
 *   - Model predicts ~1.1 km reliable range → matches real-world 1 km
 *   - 30 dBm → ~650m → matches real-world 700m
 *   - Tower-mounted 9 dBi → well beyond 2 km → matches "2 km easy"
 */
export const ENVIRONMENT_PRESETS: EnvironmentPreset[] = [
  { key: 'free_space',       label: 'Free Space / LOS',   n: 2.0, shadowMargin_dB: 0,  description: 'Clear line of sight, no obstructions' },
  { key: 'open_rural',       label: 'Open / Rural',       n: 2.3, shadowMargin_dB: 3,  description: 'Flat terrain, minimal vegetation' },
  { key: 'light_vegetation', label: 'Light Vegetation',   n: 2.7, shadowMargin_dB: 5,  description: 'Scattered trees, light foliage' },
  { key: 'dense_forest',     label: 'Dense Forest',       n: 3.0, shadowMargin_dB: 8,  description: 'Heavy canopy, thick vegetation' },
  { key: 'suburban',         label: 'Suburban',           n: 2.8, shadowMargin_dB: 7,  description: 'Buildings, roads, moderate clutter' },
  { key: 'urban',            label: 'Urban',              n: 3.3, shadowMargin_dB: 10, description: 'Dense buildings, significant multipath' },
  { key: 'dense_urban',      label: 'Dense Urban',        n: 3.8, shadowMargin_dB: 14, description: 'High-rise corridors, severe NLOS' },
];

/** Reference frequency for preset calibration */
const REF_FREQ_HZ = 2.4e9;

/**
 * Frequency correction factors per decade of frequency change.
 * Lower frequencies (e.g., 900 MHz) get lower n and margin because
 * they diffract around obstacles and penetrate vegetation better.
 *
 * Based on published measurements:
 *   - Durgin et al. (1998): n ≈ 2.7-3.0 for forest @ 900 MHz
 *   - Phaiboon (2002): n ≈ 2.8 for tropical forest @ 900 MHz
 *   - General trend: Δn ≈ 0.4/decade, Δmargin ≈ 3 dB/decade
 */
const N_CORRECTION_PER_DECADE = 0.4;
const MARGIN_CORRECTION_PER_DECADE = 3.0;

export function getEnvironmentPreset(env: EnvironmentType): EnvironmentPreset {
  return ENVIRONMENT_PRESETS.find(p => p.key === env) || ENVIRONMENT_PRESETS[0];
}

/**
 * Returns environment preset with n and margin adjusted for the given frequency.
 * Lower frequencies get lower n and margin (better penetration).
 * Free space is not adjusted (n=2.0 is frequency-independent).
 */
export function getAdjustedPreset(env: EnvironmentType, freq_Hz: number): { n: number; shadowMargin_dB: number } {
  const preset = getEnvironmentPreset(env);

  // Free space: n=2.0 is frequency-independent (Friis handles frequency)
  if (env === 'free_space') {
    return { n: preset.n, shadowMargin_dB: preset.shadowMargin_dB };
  }

  // Decades from reference frequency (negative for lower freq → lower n/margin)
  const decades = Math.log10(freq_Hz / REF_FREQ_HZ);

  const n = Math.max(2.0, preset.n + N_CORRECTION_PER_DECADE * decades);
  const shadowMargin_dB = Math.max(0, preset.shadowMargin_dB + MARGIN_CORRECTION_PER_DECADE * decades);

  return { n, shadowMargin_dB };
}

// ---- Free-space received power (Friis) in dBm ----
// Used as the reference at d₀ = 1 m and kept for backward compatibility
// Pr = Pt + Gt + Gr + 20·log₁₀(λ) − 20·log₁₀(4πd)
export function friisPr_dBm({ Pt_dBm, Gt_dBi, Gr_dBi, freq_Hz, d_m }: {
  Pt_dBm: number; Gt_dBi: number; Gr_dBi: number; freq_Hz: number; d_m: number;
}) {
  const c = 299792458; // m/s
  const lambda = c / freq_Hz;
  const term = 20 * Math.log10(lambda) - 20 * Math.log10(4 * Math.PI * d_m);
  return Pt_dBm + Gt_dBi + Gr_dBi + term;
}

// ---- Log-distance path loss model (frequency-adjusted) ----
// PL(d) = PL(d₀) + 10·n(f)·log₁₀(d/d₀) + shadow_margin(f)
// where n(f) and shadow_margin(f) are frequency-adjusted environment parameters
//
// This model accounts for:
// - Frequency-dependent vegetation/foliage loss (lower freq → lower n)
// - Terrain scattering (via higher n)
// - Shadow fading margin, also frequency-dependent
// - Multipath in cluttered environments

export function pathLossPr_dBm({ Pt_dBm, Gt_dBi, Gr_dBi, freq_Hz, d_m, environment }: {
  Pt_dBm: number;
  Gt_dBi: number;
  Gr_dBi: number;
  freq_Hz: number;
  d_m: number;
  environment?: EnvironmentType;
}) {
  if (d_m <= 0) return Pt_dBm + Gt_dBi + Gr_dBi; // at transmitter

  const envType = environment || 'free_space';
  const { n, shadowMargin_dB } = getAdjustedPreset(envType, freq_Hz);
  const d0 = 1; // reference distance in meters

  // Received power at reference distance (Friis at 1 m)
  const pr_d0 = friisPr_dBm({ Pt_dBm, Gt_dBi, Gr_dBi, freq_Hz, d_m: d0 });

  // Log-distance attenuation beyond d₀
  const attenuation = 10 * n * Math.log10(d_m / d0);

  return pr_d0 - attenuation - shadowMargin_dB;
}

// ---- Fresnel zone radius F1 ----
// F1 = √(λ · d₁ · d₂ / D) where D = d₁ + d₂
export function fresnelF1_m({ freq_Hz, d1_m, d2_m }: {
  freq_Hz: number; d1_m: number; d2_m: number;
}) {
  const c = 299792458;
  const lambda = c / freq_Hz;
  const D = d1_m + d2_m;
  return Math.sqrt(lambda * d1_m * d2_m / D);
}
