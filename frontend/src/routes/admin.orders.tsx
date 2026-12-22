import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ShoppingBag,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

const statusTint: Record<string, string> = {
  pending: "bg-gold/20 text-navy-deep",
  acknowledged: "bg-blue-100 text-blue-700",
  confirmed: "bg-champagne text-navy",
  "in-progress": "bg-indigo-100 text-indigo-800",
  delayed: "bg-amber-100 text-amber-800",
  hold: "bg-orange-100 text-orange-800",
  completed: "bg-emerald-100 text-emerald-800",
  handed_over: "bg-emerald-200 text-emerald-900",
  cancelled: "bg-rose-100 text-rose-700",
};

const STATUS_FILTERS = [
  "all",
  "pending",
  "confirmed",
  "in-progress",
  "completed",
  "handed_over",
  "delayed",
  "hold",
  "cancelled",
] as const;

function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/orders");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.orders)
          ? res.data.orders
          : [];
      setOrders(list);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load platform orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const query = q.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    const matchesStatus =
      statusFilter === "all" || (o.status || "").toLowerCase() === statusFilter;
    const orderCode = (
      o.orderId || `TA-${(o._id || "").slice(-6).toUpperCase()}`
    ).toLowerCase();
    const customerName = (o.customer?.name || "").toLowerCase();
    const tailorName = (
      o.tailor?.shopName ||
      o.tailor?.user?.name ||
      ""
    ).toLowerCase();
    const dress = (o.dressType || "").toLowerCase();

    const matchesQuery =
      !query ||
      orderCode.includes(query) ||
      customerName.includes(query) ||
      tailorName.includes(query) ||
      dress.includes(query);

    return matchesStatus && matchesQuery;
  });

  const activeCount = orders.filter(
    (o) => !["completed", "handed_over", "cancelled"].includes(o.status)
  ).length;
  const completedCount = orders.filter((o) =>
    ["completed", "handed_over"].includes(o.status)
  ).length;
  const totalValue = orders.reduce(
    (sum, o) => sum + Number(o.amount || 0),
    0
  );

  return (
    <PageShell
      title="All orders"
      subtitle="Every order across every atelier — filter by status, garment, or participant."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Total orders"
          value={String(orders.length)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="Active pipeline"
          value={String(activeCount)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Completed"
          value={String(completedCount)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Gross order value"
          value={`₹${totalValue.toLocaleString("en-IN")}`}
          tint="bg-champagne text-navy"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">Platform orders</h3>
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
                placeholder="Search order ID, customer, tailor..."
                className="pl-9 h-9 w-64 rounded-full bg-cream border-gold/60"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchOrders}
              disabled={loading}
              className="rounded-full border-gold/40 text-navy hover:bg-champagne/40"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </div>

        <div className="flex gap-1.5 p-1 rounded-2xl bg-cream border border-gold/60 flex-wrap mb-4 w-fit">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition ${
                statusFilter === s
                  ? "bg-gradient-navy text-cream"
                  : "text-mocha hover:text-navy"
              }`}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading orders...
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
              onClick={fetchOrders}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-mocha py-8 text-center">
            No orders match the selected filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 text-left">
                  <th className="py-3 px-3">Order</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Tailor</th>
                  <th className="py-3 px-3">Garment</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const code =
                    o.orderId ||
                    `TA-${(o._id || "").slice(-6).toUpperCase()}`;
                  return (
                    <tr
                      key={o._id}
                      onClick={() => setSelectedOrder(o)}
                      className="border-t border-gold/40 hover:bg-white/50 cursor-pointer"
                    >
                      <td className="py-3 px-3">
                        <p className="font-medium text-navy">{code}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {o.date
                            ? new Date(o.date).toLocaleDateString()
                            : "—"}
                        </p>
                      </td>
                      <td className="px-3 text-navy">
                        {o.customer?.name || "Unknown"}
                      </td>
                      <td className="px-3 text-mocha">
                        {o.tailor?.shopName ||
                          o.tailor?.user?.name ||
                          "Unknown"}
                      </td>
                      <td className="px-3 text-mocha">
                        {o.dressType || "Custom"}
                      </td>
                      <td className="px-3 font-display text-navy tabular-nums">
                        ₹{Number(o.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3">
                        <Badge
                          variant="outline"
                          className="rounded-full text-[10px] capitalize border-gold/40"
                        >
                          {o.paymentStatus || "pending"}
                        </Badge>
                      </td>
                      <td className="px-3">
                        <Badge
                          className={`rounded-full text-[10px] capitalize ${
                            statusTint[o.status] || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {(o.status || "pending").replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-3 text-right text-xs text-gold font-medium">
                        Details
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog
        open={!!selectedOrder}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-navy">
              Order{" "}
              {selectedOrder?.orderId ||
                `TA-${(selectedOrder?._id || "").slice(-6).toUpperCase()}`}
            </DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-3 text-sm mt-2">
              <Row
                label="Customer"
                value={`${selectedOrder.customer?.name || "Unknown"} ${
                  selectedOrder.customer?.email
                    ? `(${selectedOrder.customer.email})`
                    : ""
                }`}
              />
              <Row
                label="Tailor"
                value={
                  selectedOrder.tailor?.shopName ||
                  selectedOrder.tailor?.user?.name ||
                  "Unknown"
                }
              />
              <Row
                label="Dress / Work Type"
                value={`${selectedOrder.dressType || "Custom"} (${
                  selectedOrder.workType || "stitching"
                })`}
              />
              <Row
                label="Appointment"
                value={`${
                  selectedOrder.date
                    ? new Date(selectedOrder.date).toLocaleDateString()
                    : "—"
                } · ${selectedOrder.timeSlot || "—"}`}
              />
              <Row
                label="Amount"
                value={`₹${Number(selectedOrder.amount || 0).toLocaleString(
                  "en-IN"
                )}`}
              />
              <Row
                label="Payment Status"
                value={`${selectedOrder.paymentStatus || "pending"} (${
                  selectedOrder.paymentMethod || "online"
                })`}
              />
              <Row
                label="Order Status"
                value={(selectedOrder.status || "pending").replace("_", " ")}
              />
              {selectedOrder.notes && (
                <div className="p-3 rounded-xl bg-cream border border-gold/30">
                  <p className="text-xs font-semibold text-navy mb-1">Notes</p>
                  <p className="text-xs text-mocha">{selectedOrder.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gold/20 pb-2">
      <span className="text-mocha">{label}</span>
      <span className="text-navy font-medium text-right capitalize">
        {value}
      </span>
    </div>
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
