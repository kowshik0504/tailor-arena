import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  Scissors,
  Activity,
  TrendingUp,
  MapPin,
  Star,
  ShoppingBag,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/reports")({
  component: AdminReports,
});

function AdminReports() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/reports");
      setData(res.data);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  if (loading && !data) {
    return (
      <PageShell
        title="Reports & Insights"
        subtitle="Platform analytics across users, services, and regions."
      >
        <Card className="p-10 border-gold/60 shadow-luxe flex items-center justify-center gap-3 text-mocha text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-navy" />
          Loading analytics...
        </Card>
      </PageShell>
    );
  }

  if (error && !data) {
    return (
      <PageShell
        title="Reports & Insights"
        subtitle="Platform analytics across users, services, and regions."
      >
        <Card className="p-6 border-rose-200 bg-rose-50 text-rose-800 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchReports}
            className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
          >
            Retry
          </Button>
        </Card>
      </PageShell>
    );
  }

  const {
    kpis = { totalCustomers: 0, totalTailors: 0, activeUsers: 0, bookingGrowth: "+0%" },
    bookings = [],
    services = [],
    regions = [],
    topTailors = [],
  } = data || {};

  return (
    <PageShell
      title="Reports & Insights"
      subtitle="Platform analytics across users, services, and regions."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi
          icon={<Users />}
          label="Total Customers"
          value={(kpis.totalCustomers ?? 0).toLocaleString()}
          trend="Live"
        />
        <Kpi
          icon={<Scissors />}
          label="Total Tailors"
          value={(kpis.totalTailors ?? 0).toLocaleString()}
          trend="Live"
        />
        <Kpi
          icon={<Activity />}
          label="Active Users (30d)"
          value={(kpis.activeUsers ?? 0).toLocaleString()}
          trend="Active"
        />
        <Kpi
          icon={<TrendingUp />}
          label="Booking Growth"
          value={kpis.bookingGrowth ?? "+0%"}
          trend="vs last month"
        />
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe">
          <h3 className="font-display text-xl text-navy mb-1">
            Booking growth
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Orders placed · last 6 months
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={bookings}
                margin={{ left: -10, right: 10, top: 10 }}
              >
                <defs>
                  <linearGradient id="bk" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="oklch(0.27 0.09 265)"
                      stopOpacity={0.45}
                    />
                    <stop
                      offset="100%"
                      stopColor="oklch(0.27 0.09 265)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="oklch(0.92 0.02 80)"
                  vertical={false}
                />
                <XAxis
                  dataKey="d"
                  stroke="oklch(0.5 0.04 260)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="oklch(0.5 0.04 260)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid oklch(0.91 0.02 80)",
                    borderRadius: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke="oklch(0.27 0.09 265)"
                  strokeWidth={2.5}
                  fill="url(#bk)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <h3 className="font-display text-xl text-navy mb-1">
            Most popular services
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Share of total orders
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={services} margin={{ left: -10, right: 10 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="oklch(0.92 0.02 80)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="oklch(0.5 0.04 260)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="oklch(0.5 0.04 260)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid oklch(0.91 0.02 80)",
                    borderRadius: 12,
                  }}
                />
                <Bar
                  dataKey="v"
                  fill="oklch(0.76 0.13 80)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center gap-2 mb-4">
            <Star className="h-4 w-4 text-gold" />
            <h3 className="font-display text-xl text-navy">
              Top performing tailors
            </h3>
          </div>
          <div className="space-y-2">
            {topTailors.length === 0 && (
              <p className="text-sm text-mocha">No data available.</p>
            )}
            {topTailors.map((t: any, i: number) => (
              <div
                key={`${t.name}-${i}`}
                className="flex items-center gap-3 p-3 rounded-xl border border-gold/40 bg-white/40"
              >
                <span className="h-8 w-8 rounded-lg bg-gradient-gold text-navy-deep flex items-center justify-center font-display text-sm">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <p className="text-sm text-navy font-medium">{t.name}</p>
                  <p className="text-[11px] text-muted-foreground">{t.city}</p>
                </div>
                <span className="text-xs text-mocha flex items-center gap-1">
                  <ShoppingBag className="h-3 w-3" /> {t.orders}
                </span>
                <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
                  ★ {t.rating}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">
              Regional analytics
            </h3>
          </div>
          <div className="space-y-3">
            {regions.map((r: any) => {
              const total = (r.customers || 0) + (r.tailors || 0);
              const pct = total === 0 ? 0 : (r.customers / total) * 100;
              return (
                <div key={r.r}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-navy font-medium">{r.r}</span>
                    <span className="text-mocha">
                      {(r.customers || 0).toLocaleString()} customers ·{" "}
                      {r.tailors || 0} tailors
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream mt-1.5 overflow-hidden flex">
                    <div
                      className="bg-gradient-navy"
                      style={{ width: `${pct}%` }}
                    />
                    <div className="bg-gradient-gold flex-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </PageShell>
  );
}

function Kpi({
  icon,
  label,
  value,
  trend,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  trend: string;
}) {
  return (
    <Card className="p-5 border-gold/60 shadow-luxe bg-cream">
      <div className="h-9 w-9 rounded-xl bg-gradient-navy text-cream flex items-center justify-center">
        {icon}
      </div>
      <p className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 mt-3">
        {label}
      </p>
      <p className="font-display text-2xl text-navy mt-1">{value}</p>
      <p className="text-[11px] text-emerald-700 mt-1">{trend}</p>
    </Card>
  );
}
