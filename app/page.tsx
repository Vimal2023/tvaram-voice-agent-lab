"use client";

import { useEffect, useState } from "react";
import { MetricCard } from "@/components/MetricCard";
import { DashboardChart } from "@/components/DashboardChart";
import { PhoneCall, Zap, Clock, AlertTriangle, Loader2 } from "lucide-react";

export default function Dashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await fetch("/api/metrics");
        const json = await res.json();
        if (json.success) {
          setMetrics(json.data);
        }
      } catch (error) {
        console.error("Failed to fetch metrics", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  const totalCalls = metrics?.totalCalls || 0;
  const avgLatency = metrics?.avgLatency || 0;
  const activeAgents = metrics?.activeAgents || [];
  const chartData = metrics?.chartData || [];

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-zinc-400 mt-1">Overview of your voice agents performance and metrics.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Calls"
            value={totalCalls.toLocaleString()}
            icon={PhoneCall}
            trend="+0% from last week"
            trendDirection="neutral"
          />
          <MetricCard
            title="Avg Latency"
            value={`${avgLatency}ms`}
            icon={Zap}
            trend="Stable"
            trendDirection="neutral"
          />
          <MetricCard
            title="Avg Duration"
            value="N/A"
            icon={Clock}
            trend="Not tracked yet"
            trendDirection="neutral"
          />
          <MetricCard
            title="Error Rate"
            value="0.0%"
            icon={AlertTriangle}
            trend="Stable"
            trendDirection="neutral"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DashboardChart data={chartData} />
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col">
            <h3 className="text-zinc-100 font-medium tracking-tight mb-4">Recent Active Agents</h3>
            <div className="flex-1 flex flex-col gap-4">
              {activeAgents.length === 0 ? (
                <div className="text-zinc-500 text-sm">No agents found.</div>
              ) : (
                activeAgents.map((agent: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/50">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${agent.status === 'online' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-zinc-600'}`} />
                      <span className="text-zinc-200 font-medium">{agent.name}</span>
                    </div>
                    <span className="text-zinc-500 text-sm">{agent.calls} calls</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
