import { pathLossPr_dBm, friisPr_dBm, getAdjustedPreset, type EnvironmentType } from './pathloss';

export type Radio = {
  Pt_dBm: number;
  Gt_dBi: number;
  Gr_dBi: number;
  freq_Hz: number;
  rx_sensitivity_dBm: number;
};

/**
 * Closed-form inverse of the log-distance path loss model (frequency-adjusted).
 * Returns the distance (meters) at which received power equals targetRSSI_dBm.
 * Returns 0 when the target is unreachable even at the 1 m reference distance.
 */
export function distanceForRSSI_m(
  radio: Radio,
  targetRSSI_dBm: number,
  environment?: EnvironmentType,
): number {
  const { n, shadowMargin_dB } = getAdjustedPreset(environment || 'free_space', radio.freq_Hz);
  const d0 = 1; // reference distance

  const pr_d0 = friisPr_dBm({
    Pt_dBm: radio.Pt_dBm,
    Gt_dBi: radio.Gt_dBi,
    Gr_dBi: radio.Gr_dBi,
    freq_Hz: radio.freq_Hz,
    d_m: d0,
  });

  const headroom = pr_d0 - shadowMargin_dB - targetRSSI_dBm;
  if (headroom <= 0) return 0;

  return Math.pow(10, headroom / (10 * n));
}

export function linkBudgetAtDistances(
  radio: Radio,
  distances_m: number[],
  environment?: EnvironmentType,
) {
  return distances_m.map(d_m => ({
    distance_km: d_m / 1000,
    rssi_dBm: pathLossPr_dBm({ ...radio, d_m, environment }),
  }));
}

// Binary search for the max distance where RSSI >= sensitivity
export function maxRange_m(radio: Radio, environment?: EnvironmentType): number {
  let lo = 1;       // 1 m
  let hi = 200_000;  // 200 km upper bound

  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    const rssi = pathLossPr_dBm({ ...radio, d_m: mid, environment });
    if (rssi >= radio.rx_sensitivity_dBm) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.round(lo);
}

/**
 * Compute a practical "reliable" RSSI threshold for coverage planning.
 *
 * Fixed at -85 dBm based on empirical calibration:
 *   - Dense forest, 900 MHz, 37 dBm Tx, 2 dBi antennas → ~1 km (user-verified)
 *   - Dense forest, 900 MHz, 30 dBm Tx, 2 dBi antennas → ~700m (user-verified)
 *   - Dense forest, 900 MHz, 37 dBm Tx, 9 dBi tower → >2 km (user-verified)
 *
 * This threshold accounts for body absorption, foliage movement, equipment
 * variations, and other real-world losses not captured by the path loss model.
 * While radios may have -107 to -113 dBm sensitivity, -85 dBm represents
 * the practical limit for reliable tactical communications.
 */
export function reliableRSSI_dBm(_radio: Radio): number {
  return -85;
}
