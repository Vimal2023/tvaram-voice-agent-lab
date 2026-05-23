import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendDirection?: "up" | "down" | "neutral";
  className?: string;
}

export function MetricCard({ title, value, icon: Icon, trend, trendDirection, className }: MetricCardProps) {
  return (
    <div className={cn("p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col justify-between gap-4", className)}>
      <div className="flex items-start justify-between">
        <h3 className="text-zinc-400 font-medium">{title}</h3>
        <div className="p-2 bg-zinc-800/50 rounded-lg">
          <Icon className="w-5 h-5 text-blue-400" />
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold text-zinc-100 tracking-tight">{value}</div>
        {trend && (
          <div className={cn(
            "text-sm font-medium mt-2 flex items-center gap-1",
            trendDirection === "up" ? "text-emerald-400" : 
            trendDirection === "down" ? "text-rose-400" : "text-zinc-500"
          )}>
            {trendDirection === "up" ? "↑" : trendDirection === "down" ? "↓" : ""}
            {trend}
          </div>
        )}
      </div>
    </div>
  );
}
