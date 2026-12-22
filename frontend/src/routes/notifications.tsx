import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, IndianRupee, CalendarDays, AlertCircle, Bell, Check, HandCoins, Clock, Loader2 } from "lucide-react";

const formatTime = (time: number) => {
  const diffMs = Date.now() - time;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;

  return new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export const Route = createFileRoute("/notifications")({ component: Notifications });

type FilterType = "All" | "Delivery" | "Payment" | "Appointment" | "Delayed";

type Reminder = {
  filterType: Exclude<FilterType, "All">;
  badgeLabel: string;
  title: string;
  detail: string;
  when: string;
  I: typeof Bell;
  tint: string;
  isCashRequest?: boolean;
  isOnlineRequest?: boolean;
  orderId?: string;
  onApprove?: () => void;
  onReject?: () => void;
  onOnlineApprove?: () => void;
  onOnlineReject?: () => void;
};

const filters: FilterType[] = ["All", "Delivery", "Payment", "Appointment", "Delayed"];

function Notifications() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("All");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setError("");
        const res = await api.get("/bookings/tailor");
        setOrders(res.data || []);
      } catch (err: any) {
        console.error("Failed to fetch orders", err);
        setError(err?.response?.data?.message || "Failed to load reminders.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleOnlineAction = async (orderId: string, action: "confirm-online" | "reject-online") => {
    try {
      await api.put(`/bookings/${orderId}/${action}`);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                onlinePaymentStatus: action === "confirm-online" ? "approved" : "rejected",
                paymentStatus: action === "confirm-online" ? "paid" : o.paymentStatus,
              }
            : o,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleCashAction = async (orderId: string, action: "confirm" | "reject") => {
    try {
      await api.put(`/bookings/${orderId}/${action}-cash`);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                cashRequestStatus: action === "confirm" ? "approved" : "rejected",
                paymentStatus: action === "confirm" ? "paid" : o.paymentStatus,
              }
            : o,
        ),
      );
    } catch (err) {
      console.error(`Failed to ${action} cash payment`, err);
    }
  };

  const activeStatuses = ["pending", "acknowledged", "confirmed", "in-progress", "delayed", "hold", "completed", "cancelled"];

  const reminders: Reminder[] = orders
    .filter((o) => {
      const st = (o.status || "").toLowerCase();
      return (
        activeStatuses.includes(st) ||
        o.cashRequestStatus === "pending" ||
        o.onlinePaymentStatus === "pending"
      );
    })
    .map((o) => {
      const st = (o.status || "").toLowerCase();
      let filterType: Exclude<FilterType, "All"> = "Appointment";
      let badgeLabel = "Appointment";
      let title = "Action needed";
      let I = CalendarDays;
      let tint = "bg-gradient-rose";

      const updateTime = new Date(o.updatedAt || o.createdAt).getTime();
      const dateStr = o.date ? new Date(o.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";
      let when = dateStr || formatTime(updateTime);
      let detail = "";
      let isCashRequest = false;
      let isOnlineRequest = false;
      const code = o.orderId || `TA-${o._id.slice(-6).toUpperCase()}`;
      const custName = o.customer?.name || "Customer";
      const garment = o.dressType || o.dress || "Custom Order";
      const remaining = Math.max(0, (o.amount || 0) - (o.baseAmountPaid || 0));

      if (o.cashRequestStatus === "pending") {
        filterType = "Payment";
        badgeLabel = "Payment";
        title = "Cash Payment Verification";
        detail = `[${code}] Remaining amount of ₹${remaining.toLocaleString()} requested via CASH`;
        I = HandCoins;
        tint = "bg-gradient-cream text-navy";
        when = formatTime(updateTime);
        isCashRequest = true;
      } else if (o.onlinePaymentStatus === "pending") {
        filterType = "Payment";
        badgeLabel = "Payment";
        title = "Online Payment Verification";
        detail = `[${code}] Remaining amount of ₹${remaining.toLocaleString()} paid via ${(o.paymentMethod || "upi").toUpperCase()}`;
        I = IndianRupee;
        tint = "bg-gradient-cream text-navy";
        when = formatTime(updateTime);
        isOnlineRequest = true;
      } else if (st === "pending" || st === "acknowledged") {
        filterType = "Appointment";
        badgeLabel = "Action Required";
        title = st === "acknowledged" ? "Acknowledged Request" : "New Booking Request";
        detail = `[${code}] ${custName} - ${garment}`;
        I = Clock;
        tint = "bg-champagne text-navy";
      } else if (st === "confirmed") {
        filterType = "Appointment";
        badgeLabel = "Confirmed";
        title = "Upcoming Fitting / Booking";
        detail = `[${code}] ${custName} - ${garment}${o.timeSlot ? ` (${o.timeSlot})` : ""}`;
        I = CalendarDays;
        tint = "bg-gradient-cream text-navy";
      } else if (st === "cancelled") {
        filterType = "Delayed";
        badgeLabel = "Cancelled";
        title = "Booking Cancelled";
        detail = `[${code}] ${custName} - ${garment}`;
        I = AlertCircle;
        tint = "bg-rose-100 text-rose-800";
      } else if (st === "hold") {
        filterType = "Delayed";
        badgeLabel = "On Hold";
        title = "Changes Requested / On Hold";
        detail = `[${code}] ${custName} — ${o.changesComment || "Customer requested changes"}`;
        I = AlertCircle;
        tint = "bg-terracotta/15 text-terracotta";
      } else if (st === "delayed") {
        filterType = "Delayed";
        badgeLabel = "Delayed";
        title = "Order Delayed";
        detail = `[${code}] ${custName} - ${garment}`;
        I = AlertCircle;
        tint = "bg-amber-100 text-amber-800";
      } else if (st === "completed") {
        filterType = "Delivery";
        badgeLabel = "Delivery";
        title = "Ready for Delivery";
        detail = `[${code}] ${custName} - Ready for Handover`;
        I = Package;
        tint = "bg-gradient-luxe text-primary-foreground";
      } else if (st === "in-progress") {
        filterType = "Delivery";
        badgeLabel = "In Stitching";
        title = "In Progress";
        detail = `[${code}] ${custName} - ${garment}`;
        I = Package;
        tint = "bg-gradient-cream text-navy";
      } else {
        filterType = "Appointment";
        badgeLabel = "Notice";
        title = "Order Update";
        detail = `[${code}] ${custName} - ${garment}`;
        I = AlertCircle;
        tint = "bg-gold/15 text-navy";
      }

      return {
        filterType,
        badgeLabel,
        title,
        detail,
        when,
        I,
        tint,
        isCashRequest,
        isOnlineRequest,
        orderId: o._id,
        onApprove: () => handleCashAction(o._id, "confirm"),
        onReject: () => handleCashAction(o._id, "reject"),
        onOnlineApprove: () => handleOnlineAction(o._id, "confirm-online"),
        onOnlineReject: () => handleOnlineAction(o._id, "reject-online"),
      };
    });

  const visibleReminders =
    activeFilter === "All"
      ? reminders
      : reminders.filter((r) => r.filterType === activeFilter);

  return (
    <PageShell title="Reminders" subtitle="Gentle nudges so nothing slips through.">
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Badge
            key={f}
            onClick={() => setActiveFilter(f)}
            variant={activeFilter === f ? "default" : "outline"}
            className="rounded-full px-4 py-1.5 cursor-pointer"
          >
            {f}
          </Badge>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-mocha gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
          <p className="text-sm">Loading reminders...</p>
        </div>
      ) : error ? (
        <Card className="p-6 border-rose-300 bg-rose-50 text-rose-700 text-sm">
          {error}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleReminders.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-muted-foreground bg-cream rounded-xl border border-gold/40">
              All caught up. No {activeFilter === "All" ? "" : `${activeFilter.toLowerCase()} `}reminders at the moment!
            </div>
          ) : (
            visibleReminders.map((r, i) => {
              const isPayment = r.isOnlineRequest || r.isCashRequest;
              return (
                <Card key={`${r.orderId}_${i}`} className="p-5 border-gold/60 shadow-luxe hover:shadow-glow transition group">
                  <Link
                    to={isPayment ? "/wallet" : "/order/$id"}
                    params={isPayment ? undefined : { id: r.orderId! }}
                    search={isPayment ? { highlight: r.orderId } : undefined}
                    className="block cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-luxe ${r.tint}`}>
                        <r.I className="h-4 w-4" />
                      </div>
                      <Badge variant="outline" className="rounded-full text-[10px] border-gold/70">
                        {r.badgeLabel}
                      </Badge>
                    </div>
                    <p className="font-display text-lg mt-4">{r.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{r.detail}</p>
                  </Link>

                  <div className="mt-4 pt-3 border-t border-gold/40 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-mocha">{r.when}</span>
                      {isPayment ? (
                        <div className="flex items-center gap-2">
                          {!r.isCashRequest && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-full h-7 text-xs px-3 border-rose-200 text-rose-600 hover:bg-rose-50"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                r.isOnlineRequest ? r.onOnlineReject?.() : r.onReject?.();
                              }}
                            >
                              No (Decline)
                            </Button>
                          )}
                          <Button
                            size="sm"
                            className="rounded-full h-7 text-xs px-3 bg-navy text-white hover:bg-navy/90 gap-1"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              r.isOnlineRequest ? r.onOnlineApprove?.() : r.onApprove?.();
                            }}
                          >
                            <Check className="h-3 w-3" /> Yes (Confirm)
                          </Button>
                        </div>
                      ) : (
                        <Link to={"/order/$id"} params={{ id: r.orderId! }}>
                          <Button size="sm" variant="ghost" className="rounded-full h-7 text-xs gap-1 opacity-60 group-hover:opacity-100">
                            <Check className="h-3 w-3" /> View Order
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </PageShell>
  );
}
