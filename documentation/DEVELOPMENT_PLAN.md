# NetworkPlanningAI - Development Plan

**Document Version:** 1.0
**Date:** 2026-02-03
**Target:** Fully Operational MVP

---

## 1. Overview

This document outlines the development roadmap to transform NetworkPlanningAI from its current early-stage state to a fully operational application. The plan is organized into phases with clear deliverables and dependencies.

### Current State
- Infrastructure in place (React, TypeScript, Vite, Tailwind, Zustand)
- Several components partially implemented
- Core RF calculations working
- AI provider integrations coded but untested
- **Application cannot run** due to missing App.tsx implementation

### Target State
- Fully functional 3-tab application
- All input forms operational
- AI-powered network design working end-to-end
- Map visualization with nodes, links, and boundaries
- Data persistence and export capabilities

---

## 2. Development Phases

### Phase 1: Foundation & Critical Fixes
**Goal:** Make the application runnable

#### 1.1 Fix Application Entry Point
**Priority:** CRITICAL

| Task | Description | File(s) |
|------|-------------|---------|
| 1.1.1 | Implement main App component with state | `src/App.tsx` |
| 1.1.2 | Create TabNavigation component | `src/components/navigation/TabNavigation.tsx` |
| 1.1.3 | Wire up tab routing (no react-router needed) | `src/App.tsx` |
| 1.1.4 | Import and render all three page components | `src/App.tsx` |

**Deliverable:** Application loads and shows tabbed interface

#### 1.2 Consolidate Folder Structure
**Priority:** HIGH

| Task | Description | Action |
|------|-------------|--------|
| 1.2.1 | Remove duplicate `src/charts/` | Delete, keep `src/components/charts/` |
| 1.2.2 | Remove duplicate `src/map/` | Delete, keep `src/components/map/` |
| 1.2.3 | Remove duplicate `src/styling/` | Delete |
| 1.2.4 | Remove unused `src/components/forms/MGRSInput.tsx` | Delete |
| 1.2.5 | Clean up `src/geo/` vs `src/lib/geo/` | Consolidate to `src/lib/geo/` |

**Deliverable:** Clean, non-duplicated folder structure

#### 1.3 Fix TypeScript Configuration
**Priority:** HIGH

| Task | Description | File(s) |
|------|-------------|---------|
| 1.3.1 | Complete Vite environment type definitions | `src/vite-env.d.ts` |
| 1.3.2 | Fix Leaflet type imports in AOPMap | `src/components/map/AOPMap.tsx` |
| 1.3.3 | Enable strict TypeScript mode | `tsconfig.json` |
| 1.3.4 | Resolve all TypeScript errors | Various |

**Deliverable:** Zero TypeScript compilation errors

---

### Phase 2: Core UI Components
**Goal:** Complete all input forms and basic UI

#### 2.1 Tab 1 - Environment & Terrain
**Priority:** HIGH

| Task | Description | File(s) |
|------|-------------|---------|
| 2.1.1 | Create terrain input form (elevation, vegetation, urban) | `src/components/forms/TerrainForm.tsx` |
| 2.1.2 | Create weather/atmospheric input form | `src/components/forms/WeatherForm.tsx` |
| 2.1.3 | Integrate LatLngInput for AO center | Already exists |
| 2.1.4 | Add AO boundary input (bounding box or polygon) | `src/components/forms/AOBoundaryForm.tsx` |
| 2.1.5 | Update EnvironmentalThreatAO page to use forms | `src/pages/EnvironmentalThreatAO.tsx` |
| 2.1.6 | Add state management for environment data | `src/state/scenario.ts` |

**Deliverable:** Complete Environment & Terrain tab with all inputs

#### 2.2 Tab 2 - Threat & AO
**Priority:** HIGH

| Task | Description | File(s) |
|------|-------------|---------|
| 2.2.1 | Create threat zone input form | `src/components/forms/ThreatZoneForm.tsx` |
| 2.2.2 | Add multiple threat zone support | `src/state/scenario.ts` |
| 2.2.3 | Create EW capability input form | `src/components/forms/EWCapabilityForm.tsx` |
| 2.2.4 | Create dedicated Threat & AO page | `src/pages/ThreatAO.tsx` |
| 2.2.5 | Integrate SOPForm into workflow | Already exists |

**Deliverable:** Complete Threat & AO tab with threat modeling

#### 2.3 Tab 3 - Training Network Design
**Priority:** HIGH

| Task | Description | File(s) |
|------|-------------|---------|
| 2.3.1 | Create radio parameters input form | `src/components/forms/RadioParamsForm.tsx` |
| 2.3.2 | Add "Generate Design" button with loading state | `src/pages/TrainingNetworkDesign.tsx` |
| 2.3.3 | Improve DesignSuggestions error handling | `src/components/training/DesignSuggestions.tsx` |
| 2.3.4 | Add design history/versioning | `src/state/designs.ts` |
| 2.3.5 | Create link budget summary table | `src/components/tables/LinkBudgetTable.tsx` |

**Deliverable:** Complete Training Network Design tab

---

### Phase 3: Map Enhancements
**Goal:** Full map visualization capabilities

#### 3.1 Map Features
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 3.1.1 | Add AO boundary polygon rendering | `src/components/map/AOPMap.tsx` |
| 3.1.2 | Add threat zone rendering (red polygons) | `src/components/map/AOPMap.tsx` |
| 3.1.3 | Add restricted zone rendering | `src/components/map/AOPMap.tsx` |
| 3.1.4 | Implement map click to add coordinates | `src/components/map/AOPMap.tsx` |
| 3.1.5 | Add different marker icons by node type | `src/components/map/AOPMap.tsx` |
| 3.1.6 | Add link styling (color by signal strength) | `src/components/map/AOPMap.tsx` |

**Deliverable:** Rich map visualization with all overlays

#### 3.2 Map Interactions
**Priority:** LOW

| Task | Description | File(s) |
|------|-------------|---------|
| 3.2.1 | Add drawing tools for AO boundary | `src/components/map/DrawingTools.tsx` |
| 3.2.2 | Add drawing tools for threat zones | `src/components/map/DrawingTools.tsx` |
| 3.2.3 | Add node drag-to-reposition | `src/components/map/AOPMap.tsx` |

**Deliverable:** Interactive map editing

---

### Phase 4: AI Integration Hardening
**Goal:** Robust AI-powered design generation

#### 4.1 AI Provider Improvements
**Priority:** HIGH

| Task | Description | File(s) |
|------|-------------|---------|
| 4.1.1 | Add request timeout handling | `src/lib/ai/providers/*.ts` |
| 4.1.2 | Add retry logic with exponential backoff | `src/lib/ai/index.ts` |
| 4.1.3 | Add streaming response support | `src/lib/ai/providers/*.ts` |
| 4.1.4 | Improve JSON extraction from responses | `src/components/training/DesignSuggestions.tsx` |
| 4.1.5 | Add response validation/schema checking | `src/lib/ai/validation.ts` |

**Deliverable:** Reliable AI integration with error recovery

#### 4.2 Prompt Engineering
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 4.2.1 | Enhance system prompt with more RF context | `src/lib/ai/prompts.ts` |
| 4.2.2 | Add terrain/threat data to user prompt | `src/lib/ai/prompts.ts` |
| 4.2.3 | Add SOP constraints to prompt | `src/lib/ai/prompts.ts` |
| 4.2.4 | Create prompt templates for different scenarios | `src/lib/ai/prompts.ts` |

**Deliverable:** High-quality AI design recommendations

---

### Phase 5: Data & Export
**Goal:** Data management and export capabilities

#### 5.1 Scenario Management
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 5.1.1 | Add scenario export to JSON | `src/lib/export/scenario.ts` |
| 5.1.2 | Add scenario import from JSON | `src/lib/import/scenario.ts` |
| 5.1.3 | Add scenario naming/metadata | `src/state/scenario.ts` |
| 5.1.4 | Add multiple scenario support | `src/state/scenarios.ts` |
| 5.1.5 | Add scenario comparison view | `src/components/ScenarioCompare.tsx` |

**Deliverable:** Full scenario save/load capability

#### 5.2 Design Export
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 5.2.1 | Export node placement to CSV | `src/lib/export/nodes.ts` |
| 5.2.2 | Export node placement to JSON | `src/lib/export/nodes.ts` |
| 5.2.3 | Export link budget table to CSV | `src/lib/export/links.ts` |
| 5.2.4 | Add copy-to-clipboard for MGRS coordinates | `src/components/training/DesignSuggestions.tsx` |

**Deliverable:** Exportable design data

---

### Phase 6: Quality & Polish
**Goal:** Production-ready quality

#### 6.1 Testing
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 6.1.1 | Configure Jest with React Testing Library | `jest.config.js` |
| 6.1.2 | Add unit tests for RF calculations | `src/lib/geo/__tests__/` |
| 6.1.3 | Add unit tests for state management | `src/state/__tests__/` |
| 6.1.4 | Add component tests for forms | `src/components/__tests__/` |
| 6.1.5 | Add integration tests for AI flow | `src/__tests__/` |

**Deliverable:** 70%+ test coverage

#### 6.2 Code Quality
**Priority:** MEDIUM

| Task | Description | File(s) |
|------|-------------|---------|
| 6.2.1 | Configure ESLint | `.eslintrc.js` |
| 6.2.2 | Configure Prettier | `.prettierrc` |
| 6.2.3 | Add pre-commit hooks (husky) | `package.json` |
| 6.2.4 | Fix all linting errors | Various |

**Deliverable:** Consistent, clean codebase

#### 6.3 UX Polish
**Priority:** LOW

| Task | Description | File(s) |
|------|-------------|---------|
| 6.3.1 | Add loading skeletons | Various |
| 6.3.2 | Add form validation feedback | Various |
| 6.3.3 | Add keyboard navigation | Various |
| 6.3.4 | Add help tooltips | Various |
| 6.3.5 | Add dark mode support | `src/index.css` |

**Deliverable:** Polished user experience

---

## 3. Phase Dependencies

```
Phase 1 (Foundation)
    |
    v
Phase 2 (Core UI) -----> Phase 4 (AI Hardening)
    |                          |
    v                          v
Phase 3 (Map) ---------> Phase 5 (Data & Export)
                               |
                               v
                         Phase 6 (Quality)
```

---

## 4. Recommended Implementation Order

### Sprint 1: Get It Running
1. [ ] 1.1.1 - Implement App.tsx
2. [ ] 1.1.2 - Create TabNavigation
3. [ ] 1.1.3 - Wire up routing
4. [ ] 1.3.1 - Fix vite-env.d.ts
5. [ ] 1.2.* - Consolidate folders

### Sprint 2: Complete Forms
1. [ ] 2.3.1 - Radio parameters form
2. [ ] 2.1.1 - Terrain form
3. [ ] 2.1.4 - AO boundary form
4. [ ] 2.2.1 - Threat zone form
5. [ ] 2.1.5/2.2.4 - Update page components

### Sprint 3: Enhance Visualization
1. [ ] 3.1.1 - AO boundary on map
2. [ ] 3.1.2 - Threat zones on map
3. [ ] 2.3.5 - Link budget table
4. [ ] 3.1.5 - Custom markers
5. [ ] 3.1.6 - Link styling

### Sprint 4: AI & Data
1. [ ] 4.1.1-4.1.5 - AI improvements
2. [ ] 4.2.1-4.2.3 - Prompt improvements
3. [ ] 5.1.1-5.1.2 - Scenario export/import
4. [ ] 5.2.1-5.2.3 - Design export

### Sprint 5: Quality
1. [ ] 6.1.1-6.1.5 - Testing setup and tests
2. [ ] 6.2.1-6.2.4 - Linting setup
3. [ ] 6.3.* - UX polish

---

## 5. New Files to Create

### Components
```
src/components/
├── navigation/
│   └── TabNavigation.tsx       [NEW]
├── forms/
│   ├── TerrainForm.tsx         [NEW]
│   ├── WeatherForm.tsx         [NEW]
│   ├── AOBoundaryForm.tsx      [NEW]
│   ├── ThreatZoneForm.tsx      [NEW]
│   ├── EWCapabilityForm.tsx    [NEW]
│   └── RadioParamsForm.tsx     [NEW]
├── tables/
│   └── LinkBudgetTable.tsx     [NEW]
└── map/
    └── DrawingTools.tsx        [NEW]
```

### State
```
src/state/
├── scenario.ts                 [UPDATE]
├── designs.ts                  [NEW]
└── scenarios.ts                [NEW]
```

### Utilities
```
src/lib/
├── ai/
│   └── validation.ts           [NEW]
├── export/
│   ├── scenario.ts             [NEW]
│   ├── nodes.ts                [NEW]
│   └── links.ts                [NEW]
└── import/
    └── scenario.ts             [NEW]
```

### Pages
```
src/pages/
├── EnvironmentalThreatAO.tsx   [UPDATE - split into two]
├── ThreatAO.tsx                [NEW]
└── TrainingNetworkDesign.tsx   [UPDATE]
```

### Configuration
```
.eslintrc.js                    [NEW]
.prettierrc                     [NEW]
jest.config.js                  [NEW]
```

---

## 6. Files to Delete/Consolidate

| File/Folder | Action | Reason |
|-------------|--------|--------|
| `src/charts/` | DELETE | Duplicate of `src/components/charts/` |
| `src/map/` | DELETE | Duplicate of `src/components/map/` |
| `src/styling/` | DELETE | Orphan duplicate |
| `src/geo/` | DELETE | Consolidate to `src/lib/geo/` |
| `src/components/forms/MGRSInput.tsx` | DELETE | Unused stub |
| `src/app/routes.tsx` | DELETE or IMPLEMENT | Empty stub |

---

## 7. Environment & Configuration Updates

### package.json additions
```json
{
  "devDependencies": {
    "eslint": "^8.x",
    "prettier": "^3.x",
    "husky": "^9.x",
    "@types/leaflet": "^1.9.x"
  },
  "scripts": {
    "lint": "eslint src/",
    "format": "prettier --write src/",
    "test": "jest"
  }
}
```

### .env.example (create)
```
VITE_AI_PROVIDER=openai
VITE_OPENAI_API_KEY=your-key-here
VITE_OPENAI_BASE=https://api.openai.com/v1
VITE_OPENAI_MODEL=gpt-4o-mini
# VITE_AI_PROVIDER=anthropic
# VITE_ANTHROPIC_API_KEY=your-key-here
# VITE_ANTHROPIC_BASE=https://api.anthropic.com
# VITE_ANTHROPIC_MODEL=claude-3-5-sonnet-20240620
```

---

## 8. Definition of Done

The application is considered **fully operational** when:

### Functional
- [ ] Application loads without errors
- [ ] All three tabs are accessible and functional
- [ ] All input forms accept and validate data
- [ ] Data persists across browser sessions
- [ ] AI design generation works with both OpenAI and Anthropic
- [ ] Map displays nodes, links, AO boundary, and threat zones
- [ ] Coverage chart displays correctly
- [ ] Scenario can be exported and imported

### Technical
- [ ] Zero TypeScript compilation errors
- [ ] No duplicate files or folders
- [ ] ESLint passes with zero errors
- [ ] Test coverage >= 70%
- [ ] All environment variables documented

### User Experience
- [ ] Clear loading states during AI generation
- [ ] Meaningful error messages
- [ ] Form validation with user feedback
- [ ] Responsive on 1280px+ screens

---

## 9. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| AI API rate limits | Implement caching and debouncing |
| AI API costs | Use smaller models for development, add usage tracking |
| Browser storage limits | Warn user when approaching 5MB localStorage limit |
| Map tile loading | Add fallback tile providers |
| TypeScript complexity | Incremental strict mode adoption |

---

## 10. Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-03 | System | Initial development plan |
