import { TextField } from './TextField';
import { useScenario } from '../../state/scenario';

export default function SOPForm(){
  const sop = useScenario(s => s.scenario.sop);
  const setSOP = useScenario(s => s.setSOP);
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <TextField label="Preferred Bands (GHz)" value={sop.preferred_bands_GHz.join(', ')}
        onChange={e=> setSOP({ preferred_bands_GHz: e.target.value.split(',').map(x=>parseFloat(x)).filter(n=>!Number.isNaN(n)) })} />
      <TextField label="Min Link Margin (dB)" type="number" value={sop.min_link_margin_dB}
        onChange={e=> setSOP({ min_link_margin_dB: Number(e.target.value) })} />
      <TextField label="Max Tower Height (m)" type="number" value={sop.max_tower_height_m}
        onChange={e=> setSOP({ max_tower_height_m: Number(e.target.value) })} />
      <TextField label="Antenna Whitelist" value={sop.antenna_whitelist.join(', ')}
        onChange={e=> setSOP({ antenna_whitelist: e.target.value.split(',').map(s=>s.trim()).filter(Boolean) })} />
    </div>
  );
}