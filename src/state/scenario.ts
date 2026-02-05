import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EnvironmentType } from '../lib/geo/pathloss';

export interface SOP {
  preferred_bands_GHz: number[];
  min_link_margin_dB: number;
  antenna_whitelist: string[];
  max_tower_height_m: number;
}

// A point with lat/lng coordinates
export interface LatLng {
  lat: number;
  lng: number;
}

// Area of Operations boundary - polygon defined by array of points
export interface AOBoundary {
  type: 'polygon' | 'rectangle';
  coordinates: LatLng[];
  // Computed bounding box for quick reference
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

// Threat zone definition
export interface ThreatZone {
  id: string;
  name: string;
  type: 'ew' | 'kinetic' | 'observation';
  coordinates: LatLng[];
  threatLevel: 'low' | 'medium' | 'high';
}

// AI-generated design node
export interface AINode {
  id: string;
  lat: number;
  lng: number;
  mgrs?: string;
  height_m?: number;
  antenna?: string;
}

// AI-generated design link
export interface AILink {
  a: string;
  b: string;
  expected_Pr_dBm?: number;
  margin_dB?: number;
}

// Active design currently displayed on the map
export interface ActiveDesign {
  nodes: AINode[];
  links: AILink[];
  rationale: string;
}

// Saved design with all associated parameters
export interface SavedDesign {
  id: string;
  name: string;
  timestamp: number;
  nodes: AINode[];
  links: AILink[];
  rationale: string;
  params: {
    radio: { Pt_dBm: number; Gt_dBi: number; Gr_dBi: number; freq_Hz: number; rx_sensitivity_dBm: number };
    environment: EnvironmentType;
    ao: AOBoundary;
  };
}

export interface Scenario {
  coords?: { lat?: number; lng?: number; mgrs?: string };
  radio?: { Pt_dBm: number; Gt_dBi: number; Gr_dBi: number; freq_Hz: number; rx_sensitivity_dBm: number };
  ao?: AOBoundary;
  threatZones?: ThreatZone[];
  sop: SOP;
  environment?: EnvironmentType;
}

const defaultScenario: Scenario = {
  coords: {},
  radio: { Pt_dBm: 20, Gt_dBi: 15, Gr_dBi: 15, freq_Hz: 5.8e9, rx_sensitivity_dBm: -85 },
  ao: undefined,
  threatZones: [],
  environment: 'light_vegetation',
  sop: {
    preferred_bands_GHz: [2.4, 5.8],
    min_link_margin_dB: 10,
    antenna_whitelist: [],
    max_tower_height_m: 30,
  },
};

type ScenarioState = {
  scenario: Scenario;
  activeDesign?: ActiveDesign;
  savedDesigns: SavedDesign[];
  setScenario: (patch: Partial<Scenario>) => void;
  setSOP: (patch: Partial<SOP>) => void;
  setAO: (ao: AOBoundary | undefined) => void;
  setEnvironment: (env: EnvironmentType) => void;
  addThreatZone: (zone: ThreatZone) => void;
  removeThreatZone: (id: string) => void;
  setActiveDesign: (design: ActiveDesign | undefined) => void;
  saveDesign: (design: SavedDesign) => void;
  deleteDesign: (id: string) => void;
  loadDesign: (id: string) => void;
  reset: () => void;
};

export const useScenario = create<ScenarioState>()(
  persist(
    (set, get) => ({
      scenario: defaultScenario,
      activeDesign: undefined,
      savedDesigns: [],

      setScenario: (patch) => set({ scenario: { ...get().scenario, ...patch } }),
      setSOP: (patch) => set({ scenario: { ...get().scenario, sop: { ...get().scenario.sop, ...patch } } }),
      setAO: (ao) => set({ scenario: { ...get().scenario, ao } }),
      setEnvironment: (env) => set({ scenario: { ...get().scenario, environment: env } }),

      addThreatZone: (zone) => set({
        scenario: {
          ...get().scenario,
          threatZones: [...(get().scenario.threatZones || []), zone]
        }
      }),
      removeThreatZone: (id) => set({
        scenario: {
          ...get().scenario,
          threatZones: (get().scenario.threatZones || []).filter(z => z.id !== id)
        }
      }),

      setActiveDesign: (design) => set({ activeDesign: design }),

      saveDesign: (design) => set({
        savedDesigns: [...get().savedDesigns, design],
      }),

      deleteDesign: (id) => set({
        savedDesigns: get().savedDesigns.filter(d => d.id !== id),
        // If we're deleting the currently active design, clear it
        activeDesign: get().activeDesign && get().savedDesigns.find(d => d.id === id)
          ? undefined
          : get().activeDesign,
      }),

      loadDesign: (id) => {
        const design = get().savedDesigns.find(d => d.id === id);
        if (design) {
          set({
            activeDesign: {
              nodes: design.nodes,
              links: design.links,
              rationale: design.rationale,
            },
          });
        }
      },

      reset: () => set({ scenario: defaultScenario, activeDesign: undefined, savedDesigns: [] }),
    }),
    { name: 'scenario' }
  )
);
