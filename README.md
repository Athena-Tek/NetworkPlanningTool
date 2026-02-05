# Network Planning AI

RF network planning tool for tactical mesh network design with coverage-aware AI assistance.

## Features

### Interactive Map Tools
- **Draw AO Polygon**: Define your Area of Operations boundary
- **Place Access Points**: Click inside AO to place APs iteratively
- **Measure Distance**: Measure distances between points on the map
- **Coverage Overlay**: Visualize RF signal strength bands

### AP Placement Algorithm

The tool uses a propagation-based placement algorithm:

1. **First AP**: Placed at the center of the Area of Operations
2. **Propagation Analysis**: Calculates where signal reaches -85 dBm (reliable coverage edge)
3. **Next AP**: Placed at distance R (reliable range) from the nearest existing AP, in the direction of uncovered area
4. **Repeat**: Until the entire AO has at least -85 dBm signal coverage

This ensures:
- Proper overlap between AP coverage areas
- Connectivity between adjacent APs
- Efficient coverage without over-provisioning

### Path Loss Model

Frequency-adjusted log-distance path loss model calibrated against real-world data:

| Environment | Path Loss Exponent (n) | Shadow Margin | Description |
|-------------|------------------------|---------------|-------------|
| Free Space | 2.0 | 0 dB | Clear line of sight |
| Open Rural | 2.3 | 3 dB | Flat terrain, minimal vegetation |
| Light Vegetation | 2.7 | 5 dB | Scattered trees, light foliage |
| Dense Forest | 3.0 | 8 dB | Heavy canopy, thick vegetation |
| Suburban | 2.8 | 7 dB | Buildings, roads, moderate clutter |
| Urban | 3.3 | 10 dB | Dense buildings, multipath |
| Dense Urban | 3.8 | 14 dB | High-rise corridors, severe NLOS |

*Values shown at 2.4 GHz reference. Model applies frequency correction: lower frequencies (e.g., 900 MHz) get better penetration.*

**Calibration Reference (Dense Forest @ 900 MHz):**
- 37 dBm Tx, 2 dBi antennas: ~1 km reliable range
- 30 dBm Tx, 2 dBi antennas: ~700m reliable range
- 37 dBm Tx, 9 dBi tower antenna: >2 km reliable range

### Signal Strength Bands

| Band | RSSI Threshold | Color |
|------|----------------|-------|
| Excellent | >= -65 dBm | Green |
| Good | >= -75 dBm | Light Green |
| Moderate | >= -85 dBm | Yellow |
| Weak | >= -95 dBm | Orange |
| Marginal | >= -105 dBm | Red |

**-85 dBm** is used as the reliable coverage threshold for network planning.

## Usage

### Manual AP Placement Workflow

1. **Draw AO**: Click "Draw AO Polygon" and click on the map to define your operational boundary
2. **Set Radio Parameters**: Configure frequency, Tx power, antenna gains, and sensitivity
3. **Select Environment**: Choose terrain type (affects path loss calculations)
4. **Place APs**:
   - Click "Place Access Point" to enter placement mode
   - Click "Suggest Next" to auto-place at optimal position, OR
   - Click directly inside AO to manually place
5. **Refine**:
   - **Drag** markers to reposition APs (e.g., to known hilltops)
   - **Delete** individual APs via the popup menu
6. **Verify Coverage**: Ensure yellow (moderate) or better signal across entire AO

### AI-Assisted Design

1. Navigate to "Training Network Design" tab
2. Configure radio parameters and environment
3. Click "Generate Design" for AI-suggested placement
4. Review on "Environment & Terrain" tab
5. **Edit AI design**: Drag to move, click popup to delete
6. Add more APs manually if needed

## Technical Stack

- React 18 + TypeScript
- Vite build system
- Leaflet / react-leaflet for maps
- Zustand for state management
- Tailwind CSS for styling

## AI Providers

Supports multiple AI backends via environment variables:

```env
# OpenAI / Ollama
VITE_AI_PROVIDER=openai
VITE_OPENAI_BASE=http://localhost:11434/v1  # Ollama
VITE_OPENAI_MODEL=llama3

# Anthropic
VITE_AI_PROVIDER=anthropic
VITE_ANTHROPIC_API_KEY=your-key
```

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Type check
npx tsc --noEmit
```

## Future Enhancements

- [ ] Terrain elevation integration (Open-Elevation / Mapbox Terrain API)
- [ ] Automatic high-point detection for tower placement
- [ ] Link budget analysis between specific node pairs
- [ ] Export to military planning formats

## License

Proprietary - Athena-Tek
