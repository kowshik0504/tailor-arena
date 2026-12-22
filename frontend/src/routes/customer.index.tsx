import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { useAuth } from "@/context/AuthContext";
import api, { assetUrl } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sparkles, Heart, Star, MapPin, Compass, Ruler, ShoppingBag,
  CalendarDays, ArrowUpRight, Crown, TrendingUp, Clock, Loader2,
  AlertCircle, Check, RefreshCw, Scissors,
} from "lucide-react";

export const Route = createFileRoute("/customer/")({
  validateSearch: (search: Record<string, unknown>): { view?: string } => ({
    ...(typeof search.view === "string" && search.view ? { view: search.view } : {}),
  }),
  component: CustomerDashboard,
});

const statusMeta: Record<string, { label: string; tint: string }> = {
  pending: { label: "Pending Approval", tint: "bg-amber-100 text-amber-800" },
  acknowledged: { label: "Acknowledged", tint: "bg-sky-100 text-sky-800" },
  confirmed: { label: "Confirmed", tint: "bg-emerald-100 text-emerald-800" },
  "in-progress": { label: "In Stitching", tint: "bg-navy/10 text-navy" },
  hold: { label: "Changes Requested", tint: "bg-orange-100 text-orange-800" },
  delayed: { label: "Delayed", tint: "bg-amber-100 text-amber-800" },
  completed: { label: "Ready for Pickup", tint: "bg-gradient-gold text-navy-deep" },
  handed_over: { label: "Delivered", tint: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Cancelled", tint: "bg-rose-100 text-rose-700" },
};

function CustomerDashboard() {
  const { user } = useAuth();
  const { view } = Route.useSearch();
  const navigate = useNavigate();

  const [tailors, setTailors] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [measurements, setMeasurements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (view) {
      navigate({ to: "/customer/order/$id", params: { id: view }, replace: true });
    }
  }, [view, navigate]);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tailorsRes, bookingsRes, savedRes, measurementsRes] = await Promise.allSettled([
        api.get("/tailors/all"),
        api.get("/bookings/customer"),
        api.get("/auth/saved-tailors"),
        api.get("/auth/measurements"),
      ]);

      if (tailorsRes.status === "fulfilled" && Array.isArray(tailorsRes.value.data)) {
        setTailors(tailorsRes.value.data);
      }
      if (bookingsRes.status === "fulfilled" && Array.isArray(bookingsRes.value.data)) {
        setBookings(bookingsRes.value.data);
      }
      if (savedRes.status === "fulfilled") {
        const rawSaved = Array.isArray(savedRes.value.data)
          ? savedRes.value.data
          : savedRes.value.data?.savedTailors || [];
        setSavedIds(new Set(rawSaved.map((t: any) => String(t._id || t.id || t))));
      }
      if (measurementsRes.status === "fulfilled") {
        const rawM = Array.isArray(measurementsRes.value.data)
          ? measurementsRes.value.data
          : measurementsRes.value.data?.measurements || [];
        setMeasurements(rawM);
      }

      if (
        tailorsRes.status === "rejected" &&
        bookingsRes.status === "rejected"
      ) {
        setError("Unable to load your dashboard data right now. Please try again.");
      }
    } catch {
      setError("Unable to load your dashboard data right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!view) {
      fetchDashboard();
    }
  }, [view]);

  const toggleSaveTailor = async (tailorId: string) => {
    if (!tailorId) return;
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tailorId)) next.delete(tailorId);
      else next.add(tailorId);
      return next;
    });
    try {
      await api.post(`/auth/saved-tailors/${tailorId}`);
    } catch (err) {
      console.error("Failed to toggle saved tailor", err);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (next.has(tailorId)) next.delete(tailorId);
        else next.add(tailorId);
        return next;
      });
    }
  };

  const handleShareMeasurements = async () => {
    if (measurements.length === 0) {
      navigate({ to: "/customer/measurements" });
      return;
    }
    const summary = measurements
      .map((m: any) => {
        const label = m.label || m.garment || "Profile";
        const vals = Object.entries(m.values || {})
          .filter(([, v]) => v)
          .map(([k, v]) => `${k}: ${v}"`)
          .join(", ");
        return `${label}${vals ? ` (${vals})` : ""}`;
      })
      .join(" | ");

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
        setShareFeedback("Measurement summary copied! Paste it in any tailor chat.");
        setTimeout(() => setShareFeedback(null), 4000);
      } else {
        navigate({ to: "/customer/chat" });
      }
    } catch {
      navigate({ to: "/customer/chat" });
    }
  };

  const recommendedTailors = useMemo(() => {
    return tailors.filter((t) => !t?.isPaused).slice(0, 3);
  }, [tailors]);

  const featuredTailor = recommendedTailors[0] || tailors[0];
  const featuredImg = assetUrl(
    featuredTailor?.documents?.shopPhoto ||
      featuredTailor?.documents?.tailorPhoto ||
      featuredTailor?.designs?.[0]?.image
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => !["completed", "handed_over", "cancelled"].includes(b.status)),
    [bookings]
  );

  const inStitchingCount = useMemo(
    () => bookings.filter((b) => b.status === "in-progress").length,
    [bookings]
  );

  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return bookings
      .filter((b) => !["cancelled", "completed", "handed_over"].includes(b.status))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 3);
  }, [bookings]);

  const nextFitting = upcomingAppointments[0];

  const trendingDesigns = useMemo(() => {
    const list: any[] = [];
    for (const t of tailors) {
      const tId = t._id || t.id;
      const tName = t.shopName || t.user?.name || "Atelier";
      if (Array.isArray(t.designs)) {
        for (const d of t.designs) {
          if (d && !d.hidden) {
            list.push({ ...d, tailorId: tId, tailorName: tName });
          }
        }
      }
    }
    return list
      .sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0) || (b.views || 0) - (a.views || 0))
      .slice(0, 4);
  }, [tailors]);

  const latestMeasurementDate = useMemo(() => {
    if (measurements.length === 0) return "None saved yet";
    const sorted = [...measurements].sort(
      (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
    );
    const d = sorted[0]?.updatedAt;
    return d
      ? `Updated ${new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
      : `${measurements.length} profile${measurements.length > 1 ? "s" : ""} ready`;
  }, [measurements]);

  if (view) return null;

  const firstName = user?.name?.split(" ")[0] || "Guest";

  return (
    <PageShell title={`Welcome back, ${firstName}`} subtitle="Your perfect stitch starts here.">
      {error && (
        <Card className="p-4 border-rose-200 bg-rose-50 text-rose-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button size="sm" variant="outline" className="rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchDashboard}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      )}

      {/* Hero */}
      <Card className="relative overflow-hidden p-8 lg:p-10 border-0 shadow-navy bg-gradient-navy text-cream">
        <div className="absolute -top-24 -right-10 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
        <div className="absolute bottom-0 left-10 h-40 w-40 rounded-full bg-rose/20 blur-2xl" />
        <div className="relative grid lg:grid-cols-[1.4fr_1fr] gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold text-[10px] uppercase tracking-[0.28em]">
              <Crown className="h-3 w-3" /> Atelier Member
            </div>
            <h2 className="font-display text-4xl lg:text-5xl mt-4 leading-[1.05] text-balance">
              Your Perfect Stitch Starts Here.
            </h2>
            <p className="text-cream/75 text-sm mt-3 max-w-md">
              Discover India's most refined ateliers, save your measurements once, and watch every fitting come alive.
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              <Link to="/customer/discover">
                <Button className="bg-gradient-gold text-navy-deep hover:opacity-95 rounded-xl h-11 px-5 shadow-glow gap-2">
                  <Compass className="h-4 w-4" /> Discover Tailors
                </Button>
              </Link>
              <Link to="/customer/catalog">
                <Button variant="outline" className="rounded-xl h-11 px-5 bg-cream/10 border-cream/30 text-cream hover:bg-cream/20">
                  Browse designs
                </Button>
              </Link>
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="relative h-64 rounded-3xl overflow-hidden gold-border shadow-glow bg-navy-deep">
              {featuredImg ? (
                <img
                  src={featuredImg}
                  alt={featuredTailor?.shopName || "Featured Atelier"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-navy to-navy-deep">
                  <Scissors className="h-14 w-14 text-gold/50" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/85 via-navy-deep/20" />
              <div className="absolute bottom-4 left-4 right-4 text-cream">
                <p className="text-[10px] uppercase tracking-[0.28em] text-gold">Featured Atelier</p>
                <p className="font-display text-xl mt-1 truncate">
                  {featuredTailor?.shopName || featuredTailor?.user?.name || "Curated Studios"}
                </p>
                {featuredTailor?.address?.city && (
                  <p className="text-xs text-cream/70 mt-0.5">{featuredTailor.address.city}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<ShoppingBag className="h-5 w-5" />}
          label="Active orders"
          value={loading ? "—" : String(activeBookings.length)}
          hint={inStitchingCount > 0 ? `${inStitchingCount} in stitching` : `${bookings.length} total bookings`}
          tint="bg-gradient-cream text-navy"
          onClick={() => navigate({ to: "/customer/orders" })}
        />
        <StatCard
          icon={<Ruler className="h-5 w-5" />}
          label="Measurements"
          value={loading ? "—" : measurements.length > 0 ? `${measurements.length} Saved` : "0 Saved"}
          hint={latestMeasurementDate}
          tint="bg-gradient-champagne text-navy"
          onClick={() => navigate({ to: "/customer/measurements" })}
        />
        <StatCard
          icon={<Heart className="h-5 w-5" />}
          label="Saved tailors"
          value={loading ? "—" : String(savedIds.size)}
          hint={savedIds.size > 0 ? "Your favourite ateliers" : "Tap heart to save"}
          tint="bg-gradient-rose text-navy"
          onClick={() => navigate({ to: "/customer/saved" })}
        />
        <StatCard
          icon={<CalendarDays className="h-5 w-5" />}
          label="Next fitting"
          value={
            loading
              ? "—"
              : nextFitting?.date
                ? new Date(nextFitting.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : "None"
          }
          hint={
            nextFitting
              ? `${nextFitting.tailor?.shopName || nextFitting.tailor?.user?.name || "Tailor"} · ${nextFitting.timeSlot}`
              : "Book a consultation"
          }
          tint="bg-gradient-navy text-cream"
          onClick={() => navigate({ to: "/customer/appointments" })}
        />
      </div>

      {/* Recommended tailors */}
      <Card className="p-6 glass-dark border-border shadow-luxe">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-xl text-navy">Recommended for you</h3>
            <p className="text-xs text-navy/60">Hand-picked ateliers ready for your next outfit</p>
          </div>
          <Link to="/customer/discover">
            <Button variant="ghost" size="sm" className="rounded-full text-gold hover:bg-gold/10">
              See all <ArrowUpRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-mocha/70">
            <Loader2 className="h-7 w-7 animate-spin text-gold mb-2" />
            <p className="text-xs">Loading curated ateliers…</p>
          </div>
        ) : recommendedTailors.length === 0 ? (
          <div className="py-10 text-center text-mocha/70">
            <p className="text-sm">No ateliers available right now.</p>
            <Link to="/customer/discover">
              <Button variant="outline" size="sm" className="mt-3 rounded-full border-navy/20 text-navy">
                Explore Discover
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {recommendedTailors.map((t) => {
              const tId = String(t._id || t.id);
              const name = t.shopName || t.user?.name || "Premium Atelier";
              const city = [t.address?.area, t.address?.city].filter(Boolean).join(" · ") || (t.workType === "home" ? "Home Atelier" : "Boutique Studio");
              const startPrice =
                Array.isArray(t.rates) && t.rates.length > 0
                  ? Math.min(...t.rates.filter((r: any) => typeof r?.stitchingCost === "number").map((r: any) => r.stitchingCost))
                  : null;
              const imgUrl = assetUrl(t.documents?.shopPhoto || t.documents?.tailorPhoto || t.documents?.passportPhoto);
              const isSaved = savedIds.has(tId);
              const specialties = Array.isArray(t.rates) && t.rates.length > 0
                ? t.rates.slice(0, 2).map((r: any) => r.dressType).join(" · ")
                : t.workType === "home"
                  ? "Home Boutique · Custom Stitching"
                  : "Bespoke Studio · Alterations";

              return (
                <div
                  key={tId}
                  onClick={() => navigate({ to: "/customer/tailor/$id", params: { id: tId } })}
                  className="group rounded-2xl overflow-hidden border border-border bg-cream hover:shadow-glow hover:border-gold/40 transition cursor-pointer"
                >
                  <div className="relative h-44 overflow-hidden bg-gradient-to-br from-navy/10 to-gold/10">
                    {imgUrl ? (
                      <img src={imgUrl} alt={name} className="h-full w-full object-cover group-hover:scale-105 transition duration-500" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-gradient-navy text-gold">
                        <Scissors className="h-10 w-10 opacity-60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/75 via-transparent" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaveTailor(tId);
                      }}
                      aria-label={isSaved ? "Unsave tailor" : "Save tailor"}
                      className="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/45 backdrop-blur flex items-center justify-center hover:bg-black/65 transition"
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? "fill-rose-400 text-rose-400" : "text-white"}`} />
                    </button>
                    <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur text-[11px] font-medium text-cream">
                      <Star className="h-3 w-3 fill-gold text-gold" /> {t.rating ? Number(t.rating).toFixed(1) : "4.8"}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-base text-navy truncate">{name}</p>
                        <p className="text-[11px] text-navy/60 flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="h-3 w-3 shrink-0" /> {city}
                        </p>
                      </div>
                      <Badge className="rounded-full bg-gold/20 text-navy border-gold/30 text-[10px] shrink-0">
                        {t.reviewCount ? `${t.reviewCount} reviews` : t.isVerified ? "Verified" : "Atelier"}
                      </Badge>
                    </div>
                    <p className="text-xs text-mocha/70 mt-2 truncate">{specialties}</p>
                    <div className="flex items-center justify-between mt-4">
                      <p className="text-sm font-display text-navy">
                        {startPrice && Number.isFinite(startPrice) ? `from ₹${startPrice.toLocaleString()}` : "Custom quote"}
                      </p>
                      <Button
                        size="sm"
                        className="rounded-full h-8 bg-gradient-gold text-navy-deep hover:opacity-95 font-bold"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate({ to: "/customer/book/$id", params: { id: tId } });
                        }}
                      >
                        Book
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Orders + Trending */}
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-navy" />
              <h3 className="font-display text-xl text-navy">Recent orders</h3>
            </div>
            <Link to="/customer/orders">
              <Button variant="ghost" size="sm" className="rounded-full text-navy hover:bg-champagne/50">
                All <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </div>
          {loading ? (
            <div className="py-10 text-center text-xs text-mocha/70">Loading your orders…</div>
          ) : bookings.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-mocha/70">You haven't placed any orders yet.</p>
              <Link to="/customer/discover">
                <Button size="sm" className="rounded-full bg-gradient-navy text-cream">Book your first stitch</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 3).map((b) => {
                const st = statusMeta[b.status] || { label: b.status || "Pending", tint: "bg-secondary text-navy" };
                const tName = b.tailor?.shopName || b.tailor?.user?.name || "Tailor";
                const deliveryText = b.expectedHandoverDate
                  ? new Date(b.expectedHandoverDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                  : b.date
                    ? new Date(b.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    : "TBD";

                return (
                  <Link
                    key={b._id}
                    to="/customer/order/$id"
                    params={{ id: b._id }}
                    className="flex items-center gap-4 p-3 rounded-2xl bg-gradient-soft border border-gold/60 hover:border-gold transition"
                  >
                    <div className="h-10 w-10 rounded-xl bg-gradient-navy text-cream flex items-center justify-center font-display text-[10px] px-1 text-center shrink-0">
                      {b.orderId ? b.orderId.replace("TA-", "") : String(b._id).slice(-4).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy truncate">{b.dressType}</p>
                      <p className="text-[11px] text-muted-foreground truncate">by {tName}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge className={`rounded-full text-[10px] ${st.tint}`}>{st.label}</Badge>
                      <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1 justify-end">
                        <Clock className="h-3 w-3" /> {deliveryText}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-navy" />
              <h3 className="font-display text-xl text-navy">Trending designs</h3>
            </div>
            <Link to="/customer/catalog">
              <Button variant="ghost" size="sm" className="rounded-full text-navy hover:bg-champagne/50">
                Catalog <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </div>
          {loading ? (
            <div className="py-10 text-center text-xs text-mocha/70">Loading designs…</div>
          ) : trendingDesigns.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-mocha/70">Explore our ateliers to discover custom designs.</p>
              <Link to="/customer/catalog">
                <Button size="sm" variant="outline" className="rounded-full border-navy/20 text-navy">Open Catalog</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {trendingDesigns.map((d, idx) => {
                const img = assetUrl(d.image);
                return (
                  <div
                    key={d._id || idx}
                    onClick={() => navigate({ to: "/customer/tailor/$id", params: { id: d.tailorId } })}
                    className="group relative rounded-2xl overflow-hidden h-36 cursor-pointer bg-gradient-navy"
                  >
                    {img ? (
                      <img src={img} alt={d.name} className="h-full w-full object-cover group-hover:scale-105 transition duration-500" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Sparkles className="h-7 w-7 text-gold/60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 via-navy-deep/30 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2.5">
                      <p className="text-[11px] font-medium text-cream truncate">{d.name}</p>
                      <p className="text-[10px] text-gold">
                        {d.price ? `₹${Number(d.price).toLocaleString()}` : d.tailorName}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Measurements + appointment */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe bg-gradient-champagne">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-navy text-cream flex items-center justify-center shrink-0">
              <Ruler className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-[0.22em] text-mocha">Measurement profile</p>
              <h3 className="font-display text-xl text-navy mt-1">
                {measurements.length > 0
                  ? `${measurements.length} measurement set${measurements.length > 1 ? "s" : ""} saved ✨`
                  : "Save your measurements once"}
              </h3>
              <p className="text-xs text-mocha/80 mt-1">
                {measurements.length > 0
                  ? `${measurements.map((m: any) => m.label || m.garment).slice(0, 4).join(" · ")} — ${latestMeasurementDate}`
                  : "Add Chest, Waist, Hip & Shoulder sizes so every tailor gets your exact fit."}
              </p>
              {shareFeedback && (
                <p className="mt-2 text-xs text-emerald-700 font-medium flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" /> {shareFeedback}
                </p>
              )}
              <div className="flex flex-wrap gap-2 mt-4">
                <Button
                  size="sm"
                  className="rounded-full bg-gradient-navy text-cream h-8"
                  onClick={() => navigate({ to: "/customer/measurements" })}
                >
                  {measurements.length > 0 ? "Update" : "Add Measurements"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full h-8 border-navy/20 text-navy bg-white/60"
                  onClick={handleShareMeasurements}
                >
                  Share with tailor
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-navy" />
              <h3 className="font-display text-xl text-navy">Upcoming appointments</h3>
            </div>
            <Link to="/customer/appointments">
              <Button variant="ghost" size="sm" className="rounded-full text-navy hover:bg-champagne/50">
                All <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </div>
          {upcomingAppointments.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-mocha/70">No upcoming fittings scheduled.</p>
              <Link to="/customer/discover">
                <Button size="sm" variant="outline" className="mt-3 rounded-full border-navy/20 text-navy">
                  Schedule a visit
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAppointments.slice(0, 2).map((b) => {
                const dateStr = b.date
                  ? `${new Date(b.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${b.timeSlot}`
                  : b.timeSlot;
                const tName = b.tailor?.shopName || b.tailor?.user?.name || "Tailor";
                return (
                  <Appt
                    key={b._id}
                    date={dateStr}
                    tailor={tName}
                    purpose={b.dressType}
                    onDetails={() => navigate({ to: "/customer/order/$id", params: { id: b._id } })}
                  />
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  tint,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  tint: string;
  onClick?: () => void;
}) {
  return (
    <Card
      onClick={onClick}
      className={`p-5 border-0 shadow-luxe ${tint} relative overflow-hidden ${onClick ? "cursor-pointer hover:shadow-glow transition" : ""}`}
    >
      {icon}
      <p className="text-[10px] uppercase tracking-[0.22em] mt-3 opacity-70">{label}</p>
      <p className="font-display text-3xl mt-1 truncate">{value}</p>
      <p className="text-[11px] mt-1 opacity-70 truncate">{hint}</p>
    </Card>
  );
}

function Appt({
  date,
  tailor,
  purpose,
  onDetails,
}: {
  date: string;
  tailor: string;
  purpose: string;
  onDetails: () => void;
}) {
  return (
    <div className="flex items-center gap-4 p-3 rounded-2xl bg-gradient-soft border border-gold/60">
      <div className="h-12 w-12 rounded-xl bg-gradient-gold text-navy-deep flex flex-col items-center justify-center shrink-0">
        <Sparkles className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-navy truncate">{purpose}</p>
        <p className="text-[11px] text-muted-foreground truncate">{tailor} · {date}</p>
      </div>
      <Button size="sm" variant="outline" className="rounded-full h-8 border-navy/20 text-navy shrink-0" onClick={onDetails}>
        Details
      </Button>
    </div>
  );
}
