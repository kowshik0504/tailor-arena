import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  IndianRupee,
  Scissors,
  Users,
  TrendingUp,
  Wallet,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/revenue")({
  component: RevenueAnalytics,
});

const PALETTE = [
  "oklch(0.76 0.13 80)",
  "oklch(0.27 0.09 265)",
  "oklch(0.65 0.13 40)",
  "oklch(0.55 0.10 260)",
  "oklch(0.55 0.05 50)",
  "oklch(0.86 0.10 85)",
];

function formatInr(val: number | string | undefined): string {
  if (val === undefined || val === null) return "₹0";
  if (typeof val === "string") return val;
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

function RevenueAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/revenue");
      setData(res.data);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load revenue analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  if (loading && !data) {
    return (
      <PageShell
        title="Revenue Analytics"
        subtitle="Total platform earnings, broken down by source."
      >
        <Card className="p-10 border-gold/60 shadow-luxe flex items-center justify-center gap-3 text-mocha text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-navy" />
          Loading revenue analytics...
        </Card>
      </PageShell>
    );
  }

  if (error && !data) {
    return (
      <PageShell
        title="Revenue Analytics"
        subtitle="Total platform earnings, broken down by source."
      >
        <Card className="p-6 border-rose-200 bg-rose-50 text-rose-800 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchRevenue}
            className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
          >
            Retry
          </Button>
        </Card>
      </PageShell>
    );
  }

  const kpis = data?.kpis || data || {};
  const totalRev = kpis.totalPlatformRevenue ?? kpis.totalRevenue ?? 0;
  const tailorRev = kpis.tailorRevenue ?? kpis.tailorPayouts ?? 0;
  const platformFeeRev =
    kpis.platformCommission ??
    kpis.customerRevenue ??
    kpis.activationFees ??
    0;
  const monthlyRev = kpis.monthlyRevenue ?? 0;
  const yearlyRunRate =
    kpis.yearlyRunRate ??
    (typeof monthlyRev === "number" ? monthlyRev * 12 : 0);

  const rawGrowth: any[] =
    data?.growth || data?.monthly || data?.monthlyRevenue || [];
  const growth = rawGrowth.map((item: any) => ({
    d: item.d || item.month || item.label || "",
    tailor: Number(item.tailor ?? item.tailorRevenue ?? item.bookings ?? 0),
    customer: Number(
      item.customer ?? item.platform ?? item.commission ?? item.activations ?? 0
    ),
    total: Number(item.total ?? item.v ?? 0),
  }));

  const hasSplitSeries = growth.some(
    (g) => g.tailor > 0 || g.customer > 0
  );

  const rawBreakdown: any[] = data?.breakdown || [];
  const breakdown =
    rawBreakdown.length > 0
      ? rawBreakdown.map((b: any, idx: number) => ({
          name: b.name || "Other",
          v: Number(b.v ?? b.value ?? b.percentage ?? 0),
          c: b.c || b.color || PALETTE[idx % PALETTE.length],
        }))
      : [{ name: "No revenue recorded", v: 100, c: PALETTE[0] }];

  return (
    <PageShell
      title="Revenue Analytics"
      subtitle="Total platform earnings, broken down by source."
    >
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={fetchRevenue}
          disabled={loading}
          className="rounded-full border-gold/40 text-navy hover:bg-champagne/40"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Big
          icon={<IndianRupee />}
          label="Total Platform Revenue"
          value={formatInr(totalRev)}
          trend={kpis.growthLabel || "Gross volume"}
          gold
        />
        <Kpi
          icon={<Scissors />}
          label="Tailor Share"
          value={formatInr(tailorRev)}
          trend="Order earnings"
        />
        <Kpi
          icon={<Users />}
          label="Platform & Fees"
          value={formatInr(platformFeeRev)}
          trend="Commission + activations"
        />
        <Kpi
          icon={<TrendingUp />}
          label="This Month"
          value={formatInr(monthlyRev)}
          trend="Current month"
        />
        <Kpi
          icon={<Wallet />}
          label="Yearly Run-rate"
          value={formatInr(yearlyRunRate)}
          trend="Annualized"
        />
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-xl text-navy">Revenue growth</h3>
              <p className="text-xs text-muted-foreground">
                Monthly earnings trend (₹)
              </p>
            </div>
            <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
              <TrendingUp className="h-3 w-3 mr-1" /> Live
            </Badge>
          </div>
          <div className="h-72">
            {growth.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-mocha">
                No monthly revenue data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={growth}
                  margin={{ left: -10, right: 10, top: 10 }}
                >
                  <defs>
                    <linearGradient id="rt" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="oklch(0.76 0.13 80)"
                        stopOpacity={0.55}
                      />
                      <stop
                        offset="100%"
                        stopColor="oklch(0.76 0.13 80)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient id="rc" x1="0" y1="0" x2="0" y2="1">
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
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {hasSplitSeries ? (
                    <>
                      <Area
                        name="Tailor Share"
                        type="monotone"
                        dataKey="tailor"
                        stroke="oklch(0.76 0.13 80)"
                        strokeWidth={2.5}
                        fill="url(#rt)"
                      />
                      <Area
                        name="Platform & Fees"
                        type="monotone"
                        dataKey="customer"
                        stroke="oklch(0.27 0.09 265)"
                        strokeWidth={2.5}
                        fill="url(#rc)"
                      />
                    </>
                  ) : (
                    <Area
                      name="Total Revenue"
                      type="monotone"
                      dataKey="total"
                      stroke="oklch(0.76 0.13 80)"
                      strokeWidth={2.5}
                      fill="url(#rt)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <h3 className="font-display text-xl text-navy">Revenue breakdown</h3>
          <p className="text-xs text-muted-foreground">
            By source · platform total
          </p>
          <div className="h-56 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="v"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {breakdown.map((b) => (
                    <Cell key={b.name} fill={b.c} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {breakdown.map((b) => (
              <div key={b.name} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: b.c }}
                />
                <span className="text-navy flex-1">{b.name}</span>
                <span className="text-mocha tabular-nums">{b.v}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </PageShell>
  );
}

function Big({ icon, label, value, trend, gold }: any) {
  return (
    <Card
      className={`p-5 border-0 shadow-luxe ${
        gold ? "bg-gradient-gold text-navy-deep" : "bg-gradient-navy text-cream"
      }`}
    >
      <div
        className={`h-9 w-9 rounded-xl flex items-center justify-center ${
          gold ? "bg-navy-deep/10 text-navy-deep" : "bg-white/10 text-cream"
        }`}
      >
        {icon}
      </div>
      <p className="text-[10px] uppercase tracking-[0.22em] mt-3 opacity-75">
        {label}
      </p>
      <p className="font-display text-3xl mt-1">{value}</p>
      <p className="text-[11px] mt-1 opacity-80">{trend}</p>
    </Card>
  );
}

function Kpi({ icon, label, value, trend }: any) {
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
