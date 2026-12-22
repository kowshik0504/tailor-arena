import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, IndianRupee, CircleCheck, Clock, Loader2, AlertCircle, BarChart3 } from "lucide-react";
import {
  AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import api from "@/lib/api";

export const Route = createFileRoute("/reports")({ component: Reports });

type MonthlyPoint = { m: string; r: number };
type PopularGarment = { n: string; o: number; color: string };

const BAR_COLORS = [
  "bg-gradient-rose",
  "bg-gradient-cream",
  "bg-gradient-gold",
  "bg-gradient-luxe text-primary-foreground",
  "bg-gradient-soft",
];

function Reports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [earningsThisMonth, setEarningsThisMonth] = useState(0);
  const [completedOrders, setCompletedOrders] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [topCategory, setTopCategory] = useState("—");
  const [growthLabel, setGrowthLabel] = useState<string | null>(null);
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [popular, setPopular] = useState<PopularGarment[]>([]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/tailors/reports");

      const rawMonthly = data.monthly || data.monthlyRevenue || [];
      const parsedMonthly: MonthlyPoint[] = rawMonthly.map((item: any) => ({
        m: item.m || item.month || item.label || "",
        r: Number(item.r ?? item.revenue ?? item.amount ?? 0),
      }));

      const rawPopular = data.popular || data.popularGarments || [];
      const parsedPopular: PopularGarment[] = rawPopular.map((item: any, idx: number) => ({
        n: item.n || item.name || item.garment || item._id || "Custom",
        o: Number(item.o ?? item.orders ?? item.count ?? 0),
        color: BAR_COLORS[idx % BAR_COLORS.length],
      }));

      const k = data.kpis || data;
      setEarningsThisMonth(Number(k.earningsThisMonth ?? k.monthlyEarnings ?? 0));
      setCompletedOrders(Number(k.completedOrders ?? k.completedCount ?? 0));
      setPendingOrders(Number(k.pendingOrders ?? k.pendingCount ?? 0));
      setTopCategory(k.topCategory || parsedPopular[0]?.n || "—");

      const g = k.growth ?? k.growthPct;
      if (typeof g === "number") {
        setGrowthLabel(`${g >= 0 ? "+" : ""}${g}%`);
      } else if (typeof g === "string" && g.trim()) {
        setGrowthLabel(g);
      } else {
        setGrowthLabel(null);
      }

      setMonthly(parsedMonthly);
      setPopular(parsedPopular);
    } catch (err: any) {
      console.error("Failed to fetch tailor reports:", err);
      setError(err?.response?.data?.message || "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const kpis = [
    { l: "Earnings this month", v: `₹${earningsThisMonth.toLocaleString("en-IN")}`, I: IndianRupee, t: "bg-gradient-gold" },
    { l: "Completed orders", v: String(completedOrders), I: CircleCheck, t: "bg-gradient-luxe text-primary-foreground" },
    { l: "Pending orders", v: String(pendingOrders), I: Clock, t: "bg-gradient-rose" },
    { l: "Top category", v: topCategory, I: TrendingUp, t: "bg-gradient-cream" },
  ];

  const maxPopular = popular.length > 0 ? Math.max(...popular.map((x) => x.o), 1) : 1;

  return (
    <PageShell title="Reports" subtitle="A simple snapshot of your tailoring business.">
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-mocha gap-2">
          <Loader2 className="h-7 w-7 animate-spin text-gold" />
          <p className="text-sm">Calculating atelier reports...</p>
        </div>
      ) : error ? (
        <Card className="p-6 border-rose-300 bg-rose-50 text-rose-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button size="sm" variant="outline" onClick={fetchReports}>
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((k) => (
              <Card key={k.l} className={`p-5 border-0 shadow-luxe ${k.t}`}>
                <k.I className="h-5 w-5 opacity-80" />
                <p className="text-[10px] uppercase tracking-wider mt-4 opacity-75">{k.l}</p>
                <p className="font-display text-2xl mt-1 truncate">{k.v}</p>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 border-gold/60 shadow-luxe">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-display text-xl">Earnings summary</h3>
                  <p className="text-xs text-muted-foreground">Last 6 months</p>
                </div>
                {growthLabel && (
                  <Badge variant="outline" className="rounded-full border-gold/70 gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {growthLabel}
                  </Badge>
                )}
              </div>
              {monthly.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-mocha/60">
                  <BarChart3 className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">No monthly revenue data yet.</p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthly}>
                      <defs>
                        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="oklch(0.78 0.10 80)" stopOpacity={0.5} />
                          <stop offset="100%" stopColor="oklch(0.78 0.10 80)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.015 65)" vertical={false} />
                      <XAxis dataKey="m" stroke="oklch(0.5 0.025 50)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="oklch(0.5 0.025 50)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ background: "white", border: "1px solid oklch(0.92 0.015 65)", borderRadius: 12 }}
                        formatter={(val: number) => [`₹${Number(val).toLocaleString("en-IN")}`, "Revenue"]}
                      />
                      <Area type="monotone" dataKey="r" stroke="oklch(0.68 0.10 60)" strokeWidth={2.5} fill="url(#g1)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-6 border-gold/60 shadow-luxe">
              <h3 className="font-display text-xl mb-1">Popular designs</h3>
              <p className="text-xs text-muted-foreground mb-4">Orders by garment type</p>
              {popular.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No garment orders recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {popular.map((p) => (
                    <div key={p.n} className="flex items-center gap-3">
                      <span className="text-xs w-24 truncate">{p.n}</span>
                      <div className="flex-1 h-7 rounded-full bg-secondary/60 relative overflow-hidden">
                        <div className={`h-full rounded-full ${p.color}`} style={{ width: `${(p.o / maxPopular) * 100}%` }} />
                      </div>
                      <span className="text-sm font-display w-8 text-right">{p.o}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </PageShell>
  );
}
