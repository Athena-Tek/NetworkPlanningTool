import { AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

type Pt = { distance_km: number; rssi_dBm: number };
export default function CoverageChart({ data }: { data: Pt[] }) {
  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: 16, right: 16, top: 8, bottom: 8 }}>
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="distance_km" unit="km" />
          <YAxis dataKey="rssi_dBm" unit=" dBm" />
          <Tooltip />
          <Area type="monotone" dataKey="rssi_dBm" stroke="#8884d8" fillOpacity={1} fill="url(#g)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}