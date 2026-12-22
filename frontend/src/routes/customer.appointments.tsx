import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import {
  CalendarDays, Clock, MapPin, MessageCircle, ArrowUpRight,
  Sparkles, Loader2, AlertCircle, RefreshCw, Compass,
} from "lucide-react";

export const Route = createFileRoute("/customer/appointments")({
  component: CustomerAppointments,
});

const statusBadge: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending Approval", cls: "bg-amber-100 text-amber-800" },
  acknowledged: { label: "Acknowledged", cls: "bg-sky-100 text-sky-800" },
  confirmed: { label: "Confirmed", cls: "bg-emerald-100 text-emerald-800" },
  "in-progress": { label: "In Stitching", cls: "bg-navy/10 text-navy" },
  hold: { label: "Changes Requested", cls: "bg-orange-100 text-orange-800" },
  delayed: { label: "Delayed", cls: "bg-amber-100 text-amber-800" },
  completed: { label: "Ready for Pickup", cls: "bg-gradient-gold text-navy-deep" },
  handed_over: { label: "Completed", cls: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Cancelled", cls: "bg-rose-100 text-rose-700" },
};

function CustomerAppointments() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"Upcoming" | "Completed" | "All">("Upcoming");
  const navigate = useNavigate();

  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/bookings/customer");
      setBookings(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load your appointments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const upcomingList = useMemo(
    () =>
      bookings
        .filter((b) => !["completed", "handed_over", "cancelled"].includes(b.status))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [bookings]
  );

  const completedList = useMemo(
    () =>
      bookings
        .filter((b) => ["completed", "handed_over"].includes(b.status))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [bookings]
  );

  const visibleList = tab === "Upcoming" ? upcomingList : tab === "Completed" ? completedList : bookings;
  const nextAppt = upcomingList[0];

  return (
    <PageShell
      title="Appointments"
      subtitle="Consultations, trial fittings, and studio visits across your booked ateliers."
    >
      {/* Hero Summary */}
      <Card className="relative overflow-hidden p-7 border-0 shadow-navy bg-gradient-navy text-cream">
        <div className="absolute -top-20 -right-12 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold text-[10px] uppercase tracking-[0.26em]">
              <Sparkles className="h-3 w-3" /> Fittings & Visits
            </div>
            <h2 className="font-display text-3xl mt-3">
              {nextAppt
                ? `Next visit: ${new Date(nextAppt.date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })} at ${nextAppt.timeSlot}`
                : "No upcoming studio visits scheduled"}
            </h2>
            <p className="text-cream/75 text-sm mt-2">
              {nextAppt
                ? `${nextAppt.dressType} with ${nextAppt.tailor?.shopName || nextAppt.tailor?.user?.name || "Atelier"}`
                : "Discover verified ateliers and reserve a fitting slot at your convenience."}
            </p>
          </div>
          <Link to="/customer/discover">
            <Button className="bg-gradient-gold text-navy-deep hover:opacity-95 rounded-xl h-11 px-5 shadow-glow font-bold gap-2">
              <Compass className="h-4 w-4" /> Book New Visit
            </Button>
          </Link>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {(["Upcoming", "Completed", "All"] as const).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition border ${
                tab === t
                  ? "bg-gradient-navy text-cream border-navy shadow-navy"
                  : "bg-cream text-navy border-gold/60 hover:border-gold"
              }`}
            >
              {t} ({t === "Upcoming" ? upcomingList.length : t === "Completed" ? completedList.length : bookings.length})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha/70">Loading your appointments…</p>
        </Card>
      ) : error ? (
        <Card className="p-10 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load appointments</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchAppointments}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : visibleList.length === 0 ? (
        <Card className="p-12 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <CalendarDays className="h-10 w-10 text-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl text-navy">No appointments in {tab}</h3>
          <p className="text-sm text-muted-foreground mt-2">
            Pick an atelier and reserve a fitting or consultation slot.
          </p>
          <Link to="/customer/discover">
            <Button className="mt-5 rounded-xl bg-gradient-navy text-cream">Explore Ateliers</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {visibleList.map((b) => {
            const d = b.date ? new Date(b.date) : null;
            const month = d ? d.toLocaleDateString("en-US", { month: "short" }) : "—";
            const day = d ? d.getDate() : "—";
            const tId = String(b.tailor?._id || b.tailor?.id || "");
            const tName = b.tailor?.shopName || b.tailor?.user?.name || "Atelier";
            const addr = [b.tailor?.address?.area, b.tailor?.address?.city].filter(Boolean).join(", ");
            const st = statusBadge[b.status] || { label: b.status || "Pending", cls: "bg-secondary text-navy" };

            return (
              <Card key={b._id} className="p-5 border-gold/60 shadow-luxe hover:border-gold transition flex flex-col justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-gold text-navy-deep flex flex-col items-center justify-center shrink-0 shadow-glow">
                    <span className="text-[10px] uppercase tracking-wider font-bold">{month}</span>
                    <span className="font-display text-xl leading-none">{day}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-lg text-navy truncate">{b.dressType}</p>
                      <Badge className={`rounded-full text-[10px] shrink-0 ${st.cls}`}>{st.label}</Badge>
                    </div>
                    <p className="text-xs text-mocha mt-0.5 truncate">{tName}</p>
                    <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground mt-2">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-gold" /> {b.timeSlot}</span>
                      {addr && <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-gold" /> {addr}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-gold/30">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 rounded-xl h-9 text-xs border-navy/20 text-navy gap-1"
                    onClick={() => navigate({ to: "/customer/order/$id", params: { id: b._id } })}
                  >
                    Order Details <ArrowUpRight className="h-3 w-3" />
                  </Button>
                  {tId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-xl h-9 text-xs border-navy/20 text-navy gap-1"
                      onClick={() => navigate({ to: "/customer/chat", search: { tailorId: tId, name: tName } })}
                    >
                      <MessageCircle className="h-3 w-3" /> Chat
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
