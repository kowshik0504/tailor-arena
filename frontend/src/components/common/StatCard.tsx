import { Card } from "@/components/ui/card";
import type { ReactNode } from "react";

export interface StatCardProps {
  label: string;
  value: string | number;
  tint?: string;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  tint = "bg-gradient-cream text-navy",
  hint,
  icon,
  className = "",
}: StatCardProps) {
  return (
    <Card className={`p-5 border-0 shadow-luxe ${tint} ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.22em] opacity-75 truncate">{label}</p>
          <p className="font-display text-2xl sm:text-3xl mt-2">{value}</p>
          {hint ? <p className="text-xs opacity-70 mt-1">{hint}</p> : null}
        </div>
        {icon ? <div className="opacity-80 shrink-0">{icon}</div> : null}
      </div>
    </Card>
  );
}
