import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CircleCheck, CircleX, Scissors, CalendarDays, Truck,
  Bell, Sparkles, Clock, Loader2, AlertCircle, RefreshCw,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import api from "@/lib/api";

export const Route = createFileRoute("/customer/notifications")({ component: Notifications });

type NotifItem = {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
  title: string;
  body: string;
  time: string;
  timestamp: number;
  to: string;
  params?: Record<string, string>;
  search?: Record<string, string>;
};

const READ_STORAGE_KEY = "customer_notif_read_ids";

function formatRelative(ts: number): string {
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return "Yesterday";
  return `${diffDays} days ago`;
}

function Notifications() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = JSON.parse(localStorage.getItem(READ_STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? new Set(raw.map(String)) : new Set();
    } catch {
      return new Set();
    }
  });
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/bookings/customer");
      const bookings = Array.isArray(res.data) ? res.data : [];
      const built: NotifItem[] = [];

      for (const o of bookings) {
        const tName = o.tailor?.shopName || o.tailor?.user?.name || "Your tailor";
        const tId = String(o.tailor?._id || o.tailor?.id || "");
        const ts = new Date(o.updatedAt || o.createdAt || Date.now()).getTime();
        const orderCode = o.orderId || `#${String(o._id).slice(-6).toUpperCase()}`;

        if (o.cashRequestStatus === "approved" || o.cashRequestStatus === "rejected") {
          built.push({
            id: `${o._id}_cash_${o.cashRequestStatus}_${ts}`,
            icon: o.cashRequestStatus === "approved" ? CircleCheck : CircleX,
            tint: o.cashRequestStatus === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700",
            title: o.cashRequestStatus === "approved" ? "Cash Payment Confirmed" : "Cash Payment Declined",
            body:
              o.cashRequestStatus === "approved"
                ? `${tName} confirmed receiving your cash payment for ${orderCode}.`
                : `${tName} declined the cash handover request for ${orderCode}.`,
            time: formatRelative(ts),
            timestamp: ts,
            to: "/customer/order/$id",
            params: { id: o._id },
          });
        }

        if (o.onlinePaymentStatus === "approved" || o.onlinePaymentStatus === "rejected") {
          built.push({
            id: `${o._id}_online_${o.onlinePaymentStatus}_${ts}`,
            icon: o.onlinePaymentStatus === "approved" ? CircleCheck : CircleX,
            tint: o.onlinePaymentStatus === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700",
            title: o.onlinePaymentStatus === "approved" ? "Online Payment Verified" : "Online Payment Declined",
            body:
              o.onlinePaymentStatus === "approved"
                ? `${tName} verified your online payment for ${orderCode}.`
                : `${tName} could not confirm your online payment for ${orderCode}.`,
            time: formatRelative(ts),
            timestamp: ts,
            to: "/customer/order/$id",
            params: { id: o._id },
          });
        }

        if (o.status === "confirmed" && Number(o.amount) === 0 && tId) {
          built.push({
            id: `${o._id}_req_accepted`,
            icon: Sparkles,
            tint: "bg-gradient-gold text-navy-deep",
            title: "Design Request Accepted",
            body: `${tName} accepted your custom design request (${o.dressType}). Tap to start chatting!`,
            time: formatRelative(ts),
            timestamp: ts,
            to: "/customer/chat",
            search: { tailorId: tId },
          });
        } else {
          const dateLabel = o.date
            ? new Date(o.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
            : "";

          if (o.status === "confirmed" || o.status === "acknowledged") {
            built.push({
              id: `${o._id}_status_${o.status}`,
              icon: CalendarDays,
              tint: "bg-sky-100 text-sky-800",
              title: "Booking Confirmed",
              body: `${tName} confirmed your ${o.dressType} appointment (${dateLabel} · ${o.timeSlot}).`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else if (o.status === "in-progress") {
            built.push({
              id: `${o._id}_status_inprogress`,
              icon: Scissors,
              tint: "bg-navy/10 text-navy",
              title: "Stitching Started",
              body: `${tName} has started crafting your ${o.dressType} (${orderCode}).`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else if (o.status === "completed") {
            built.push({
              id: `${o._id}_status_completed`,
              icon: Truck,
              tint: "bg-emerald-100 text-emerald-800",
              title: "Ready for Pickup",
              body: `${tName}: your ${o.dressType} (${orderCode}) is complete and ready.`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else if (o.status === "handed_over") {
            built.push({
              id: `${o._id}_status_handed_over`,
              icon: CircleCheck,
              tint: "bg-emerald-100 text-emerald-800",
              title: "Order Delivered",
              body: `Your ${o.dressType} (${orderCode}) from ${tName} has been handed over.`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else if (o.status === "delayed" || o.status === "hold") {
            built.push({
              id: `${o._id}_status_${o.status}_${ts}`,
              icon: Clock,
              tint: "bg-amber-100 text-amber-800",
              title: o.status === "delayed" ? "Delivery Date Updated" : "Changes Requested",
              body:
                o.delayReason
                  ? `${tName} updated ${o.dressType} (${orderCode}): ${o.delayReason}`
                  : `${tName} requested a brief update on ${o.dressType} (${orderCode}).`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else if (o.status === "cancelled") {
            built.push({
              id: `${o._id}_status_cancelled`,
              icon: CircleX,
              tint: "bg-rose-100 text-rose-700",
              title: "Booking Cancelled",
              body: `Your booking for ${o.dressType} (${orderCode}) with ${tName} was cancelled.`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          } else {
            built.push({
              id: `${o._id}_status_pending`,
              icon: Clock,
              tint: "bg-amber-100 text-amber-800",
              title: "Booking Submitted",
              body: `Waiting for ${tName} to review your ${o.dressType} request (${orderCode}).`,
              time: formatRelative(ts),
              timestamp: ts,
              to: "/customer/order/$id",
              params: { id: o._id },
            });
          }
        }
      }

      built.sort((a, b) => b.timestamp - a.timestamp);
      setItems(built);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const persistReadIds = (next: Set<string>) => {
    setReadIds(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(next)));
    }
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    items.forEach((n) => next.add(n.id));
    persistReadIds(next);
  };

  const markOneRead = (id: string) => {
    if (readIds.has(id)) return;
    const next = new Set(readIds);
    next.add(id);
    persistReadIds(next);
  };

  const unreadCount = useMemo(
    () => items.filter((n) => !readIds.has(n.id)).length,
    [items, readIds]
  );

  return (
    <PageShell title="Notifications" subtitle="Booking updates, messages and delivery alerts.">
      <Card className="p-5 border-gold/60 shadow-luxe flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-gold text-navy-deep flex items-center justify-center shadow-glow">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-navy text-lg">{unreadCount} new updates</p>
            <p className="text-xs text-mocha/70">Personal alerts from your tailors and bookings</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={markAllRead}
          className="rounded-full border-navy/20 text-navy"
        >
          Mark all as read
        </Button>
      </Card>

      {loading ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha/70">Loading your alerts…</p>
        </Card>
      ) : error ? (
        <Card className="p-10 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load notifications</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchNotifications}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <Bell className="h-10 w-10 text-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl text-navy">You're all caught up</h3>
          <p className="text-sm text-muted-foreground mt-2">
            Booking confirmations, fitting reminders, and payment updates will appear here.
          </p>
          <Link to="/customer/discover">
            <Button className="mt-5 rounded-xl bg-gradient-navy text-cream">Discover Tailors</Button>
          </Link>
        </Card>
      ) : (
        <Card className="border-gold/60 shadow-luxe divide-y divide-border/40 overflow-hidden">
          {items.map((n) => {
            const isUnread = !readIds.has(n.id);
            const Icon = n.icon;
            return (
              <div
                key={n.id}
                onClick={() => {
                  markOneRead(n.id);
                  navigate({ to: n.to as any, params: n.params as any, search: n.search as any });
                }}
                className={`flex items-start gap-4 p-5 cursor-pointer hover:bg-black/5 transition ${
                  isUnread ? "bg-champagne/30" : ""
                }`}
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${n.tint}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-navy text-sm">{n.title}</p>
                    {isUnread && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
                  </div>
                  <p className="text-xs text-mocha mt-1">{n.body}</p>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">{n.time}</span>
              </div>
            );
          })}
        </Card>
      )}

      <Link to="/customer/settings" className="block">
        <Card className="p-5 border-gold/40 bg-gradient-cream shadow-glow flex items-center gap-3 hover:border-gold transition">
          <Sparkles className="h-4 w-4 text-gold shrink-0" />
          <p className="text-xs text-navy">
            Want fewer alerts? Customise in{" "}
            <Badge variant="outline" className="rounded-full text-[10px] border-navy/20 ml-1">
              Settings → Notifications
            </Badge>
          </p>
        </Card>
      </Link>
    </PageShell>
  );
}
