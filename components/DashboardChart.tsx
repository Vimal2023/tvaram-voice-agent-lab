"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

type ChartData = {
  time: string;
  latency: number;
};

export function DashboardChart({ data }: { data?: ChartData[] }) {
  const chartData = data && data.length > 0 ? data : [
    { time: '00:00', latency: 0 },
  ];

  return (
    <div className="w-full h-[300px] bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
      <div className="mb-4">
        <h3 className="text-zinc-100 font-medium tracking-tight">Latency Trends (ms)</h3>
        <p className="text-zinc-500 text-sm">Average response time over the recent interactions.</p>
      </div>
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
            <XAxis dataKey="time" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px', color: '#fafafa' }}
              itemStyle={{ color: '#3b82f6' }}
            />
            <Area type="monotone" dataKey="latency" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorLatency)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
