import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

function AdminCustomers() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/customers");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.customers)
          ? res.data.customers
          : [];
      setCustomers(list);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load customer accounts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const query = q.trim().toLowerCase();
  const filtered = customers.filter((c) => {
    if (!query) return true;
    return (
      (c.name || "").toLowerCase().includes(query) ||
      (c.email || "").toLowerCase().includes(query) ||
      (c.phone || "").toLowerCase().includes(query) ||
      (c.location?.city || c.city || "").toLowerCase().includes(query)
    );
  });

  const totalOrders = customers.reduce(
    (sum, c) => sum + Number(c.ordersCount ?? c.bookingCount ?? c.bookingsCount ?? 0),
    0
  );
  const activeOrdering = customers.filter(
    (c) => Number(c.ordersCount ?? c.bookingCount ?? c.bookingsCount ?? 0) > 0
  ).length;
  const totalSpent = customers.reduce(
    (sum, c) => sum + Number(c.totalSpent ?? c.spent ?? 0),
    0
  );

  return (
    <PageShell
      title="Customer accounts"
      subtitle="Lifetime value, order frequency, and directory of registered customers."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Total customers"
          value={String(customers.length)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="With bookings"
          value={String(activeOrdering)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Total orders"
          value={String(totalOrders)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Total spend"
          value={`₹${totalSpent.toLocaleString("en-IN")}`}
          tint="bg-champagne text-navy"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">
              Customer directory
            </h3>
            <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
              {filtered.length}
            </Badge>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="h-4 w-4 text-mocha absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, email, phone, city"
                className="pl-9 h-9 w-64 rounded-full bg-cream border-gold/60"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchCustomers}
              disabled={loading}
              className="rounded-full border-gold/40 text-navy hover:bg-champagne/40"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading customer accounts...
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchCustomers}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-mocha py-8 text-center">
            No customers found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 text-left">
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">City</th>
                  <th className="py-3 px-3">Orders</th>
                  <th className="py-3 px-3">Total Spent</th>
                  <th className="py-3 px-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const initials = (c.name || "C")
                    .split(" ")
                    .map((s: string) => s[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const ordersCount =
                    c.ordersCount ?? c.bookingCount ?? c.bookingsCount ?? 0;
                  const spent = Number(c.totalSpent ?? c.spent ?? 0);
                  const city = c.location?.city || c.city || "—";

                  return (
                    <tr
                      key={c._id || c.id}
                      className="border-t border-gold/40 hover:bg-white/40"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-gradient-navy text-cream flex items-center justify-center text-xs font-display shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="text-navy font-medium">
                              {c.name || "Customer"}
                            </p>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Mail className="h-3 w-3" /> {c.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 text-mocha text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {c.phone || "—"}
                        </span>
                      </td>
                      <td className="px-3 text-mocha text-xs">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {city}
                        </span>
                      </td>
                      <td className="px-3">
                        <Badge className="rounded-full bg-champagne text-navy">
                          {ordersCount} order{ordersCount === 1 ? "" : "s"}
                        </Badge>
                      </td>
                      <td className="px-3 font-display text-navy tabular-nums">
                        ₹{spent.toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 text-mocha text-xs">
                        {c.createdAt
                          ? new Date(c.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageShell>
  );
}

function Stat({
  label,
  value,
  tint,
}: {
  label: string;
  value: string;
  tint: string;
}) {
  return (
    <Card className={`p-5 border-0 shadow-luxe ${tint}`}>
      <p className="text-[10px] uppercase tracking-[0.22em] opacity-75">
        {label}
      </p>
      <p className="font-display text-3xl mt-2">{value}</p>
    </Card>
  );
}
