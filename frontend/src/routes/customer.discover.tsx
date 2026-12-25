import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api, { assetUrl } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  Search, MapPin, Star, Heart, MessageCircle, CalendarDays,
  Scissors, AlertCircle, RefreshCw, ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/customer/discover")({ component: DiscoverPage });

const categories = [
  "All",
  "Shop",
  "Home",
  "Women",
  "Men",
  "Kids",
  "Bridal",
  "Alteration",
  "Designer Wear",
];

const categoryKeywords: Record<string, string[]> = {
  Women: ["women", "blouse", "lehenga", "saree", "salwar", "kurti", "gown", "anarkali", "dress", "bridal"],
  Men: ["men", "shirt", "pant", "suit", "kurta", "blazer", "sherwani", "bandhgala", "tuxedo"],
  Kids: ["kid", "frock", "children", "baby"],
  Bridal: ["bridal", "lehenga", "sherwani", "wedding", "trousseau"],
  Alteration: ["alteration", "alter", "repair", "fitting"],
  "Designer Wear": ["designer", "couture", "bespoke", "custom", "bridal", "lehenga", "sherwani"],
};

function matchesCategory(t: any, active: string): boolean {
  if (active === "All") return true;
  const lower = active.toLowerCase();
  if (lower === "shop" || lower === "home") {
    return t.workType?.toLowerCase() === lower;
  }

  const haystackParts: string[] = [
    t.workType,
    t.category,
    t.shopName,
    t.houseDetails,
    ...(Array.isArray(t.services) ? t.services.flatMap((s: any) => [s?.name, s?.description]) : []),
    ...(Array.isArray(t.designs) ? t.designs.flatMap((d: any) => [d?.name, d?.category, d?.description]) : []),
    ...(Array.isArray(t.rates) ? t.rates.map((r: any) => r?.dressType) : []),
  ].filter(Boolean);

  if (active === "Alteration" && Array.isArray(t.rates) && t.rates.some((r: any) => Number(r?.alterationRate) > 0)) {
    return true;
  }

  const haystack = haystackParts.join(" ").toLowerCase();
  if (haystack.includes(lower)) return true;

  const keywords = categoryKeywords[active] || [];
  if (keywords.some((kw) => haystack.includes(kw))) return true;

  // If tailor hasn't tagged specific garments yet, don't wipe them out on broad gender/designer filters
  if (
    (!Array.isArray(t.rates) || t.rates.length === 0) &&
    (!Array.isArray(t.services) || t.services.length === 0) &&
    (!Array.isArray(t.designs) || t.designs.length === 0)
  ) {
    return true;
  }

  return false;
}

function DiscoverPage() {
  const { user } = useAuth();
  const [active, setActive] = useState("All");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [tailors, setTailors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchTailors = async () => {
    setLoading(true);
    setError(null);
    try {
      const requests: Promise<any>[] = [api.get("/tailors/all")];
      if (user) {
        requests.push(api.get("/auth/saved-tailors").catch(() => ({ data: [] })));
      }
      const [tailorsRes, savedRes] = await Promise.all(requests);
      setTailors(Array.isArray(tailorsRes.data) ? tailorsRes.data : []);
      if (savedRes) {
        const rawSaved = Array.isArray(savedRes.data)
          ? savedRes.data
          : savedRes.data?.savedTailors || [];
        setSaved(new Set(rawSaved.map((t: any) => String(t._id || t.id || t))));
      }
    } catch (err: any) {
      console.error("Failed to fetch tailors", err);
      setError(err.response?.data?.message || "Failed to load ateliers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTailors();
  }, [user]);

  const toggleSave = async (id: string) => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    setSaved((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    try {
      await api.post(`/auth/saved-tailors/${id}`);
    } catch (err) {
      console.error("Failed to toggle saved tailor", err);
      setSaved((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      });
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const loc = locationQuery.trim().toLowerCase();
    return tailors.filter((t) => {
      if (!t) return false;
      if (!matchesCategory(t, active)) return false;

      if (q) {
        const nameMatch = (t.shopName || t.user?.name || "").toLowerCase().includes(q);
        const rateMatch = Array.isArray(t.rates) && t.rates.some((r: any) => r?.dressType?.toLowerCase().includes(q));
        const serviceMatch = Array.isArray(t.services) && t.services.some((s: any) => s?.name?.toLowerCase().includes(q));
        if (!nameMatch && !rateMatch && !serviceMatch) return false;
      }

      if (loc) {
        const addrStr = [t.address?.house, t.address?.street, t.address?.area, t.address?.city]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!addrStr.includes(loc)) return false;
      }

      return true;
    });
  }, [tailors, active, searchQuery, locationQuery]);

  return (
    <PageShell title="Discover Ateliers" subtitle="Find India's finest tailors near you.">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Search & Filters */}
        <Card className="bg-card border-gold/20 p-6 md:p-8 shadow-luxe relative z-10">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-mocha/60" />
              <Input
                placeholder="Search ateliers, styles, or garments..."
                className="pl-12 h-14 bg-white border-border text-navy rounded-2xl focus:border-gold/50 transition-all text-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="relative md:w-64">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-mocha/60" />
              <Input
                placeholder="City or area..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="pl-12 h-14 bg-white border-border text-navy rounded-2xl focus:border-gold/50 transition-all text-lg"
              />
            </div>
            <Button
              type="button"
              onClick={() => {
                if (searchQuery || locationQuery || active !== "All") {
                  setSearchQuery("");
                  setLocationQuery("");
                  setActive("All");
                }
              }}
              className="h-14 px-8 bg-gradient-gold text-navy-deep rounded-2xl font-bold shadow-glow text-base"
            >
              {searchQuery || locationQuery || active !== "All" ? "Reset" : "Browse All"}
            </Button>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
            {categories.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setActive(c)}
                className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap border ${
                  active === c
                    ? "bg-gradient-gold text-navy-deep border-gold shadow-glow"
                    : "bg-white text-navy border-border hover:border-gold/30"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </Card>

        {/* Tailor Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
          {loading ? (
            <div className="col-span-full py-20 text-center bg-card border-border shadow-sm rounded-3xl">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mx-auto" />
              <p className="text-mocha/60 mt-4">Loading Ateliers...</p>
            </div>
          ) : error ? (
            <div className="col-span-full py-16 text-center bg-rose-50/70 border border-rose-200 shadow-sm rounded-3xl">
              <AlertCircle className="h-10 w-10 text-rose-600 mx-auto mb-3" />
              <h3 className="text-xl font-display text-navy">Unable to load ateliers</h3>
              <p className="text-rose-700 text-sm mt-1">{error}</p>
              <Button variant="outline" className="mt-5 rounded-full border-rose-300 text-rose-800 gap-1.5" onClick={fetchTailors}>
                <RefreshCw className="h-4 w-4" /> Retry
              </Button>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map((t) => {
              const tId = String(t._id || t.id);
              const rates = Array.isArray(t.rates)
                ? t.rates.filter((r: any) => r && typeof r.stitchingCost === "number")
                : [];
              const startPrice = rates.length > 0 ? Math.min(...rates.map((r: any) => r.stitchingCost)) : null;
              const photoUrl = assetUrl(
                t.documents?.shopPhoto || t.documents?.tailorPhoto || t.documents?.passportPhoto
              );
              const locationLabel =
                [t.address?.area, t.address?.city].filter(Boolean).join(", ") ||
                (t.workType === "home" ? "Home Atelier" : "Boutique Studio");
              const workLabel = t.workType === "home" ? "Home Studio" : "Boutique";

              return (
                <Card
                  key={tId}
                  onClick={() => navigate({ to: "/customer/tailor/$id", params: { id: tId } })}
                  className="group overflow-hidden border-gold/60 shadow-luxe hover:border-gold/40 transition-all duration-500 cursor-pointer relative bg-card"
                >
                  <div className="relative h-56 overflow-hidden bg-gradient-navy">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={t.shopName || t.user?.name || "Tailor"}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-navy to-navy-deep">
                        <Scissors className="h-12 w-12 text-gold/50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-deep via-transparent opacity-80" />

                    {!t.isVerified && (
                      <div className="absolute top-4 left-4 bg-rose-500/90 backdrop-blur-md text-white px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-rose-400/50 shadow-sm z-10">
                        Pending Verification
                      </div>
                    )}

                    {t.isPaused && (
                      <div className="absolute top-12 left-4 bg-rose-100 text-rose-700 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-rose-200 shadow-sm z-10 mt-1">
                        Not accepting orders
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSave(tId);
                      }}
                      aria-label={saved.has(tId) ? "Remove from saved" : "Save tailor"}
                      className="absolute top-4 right-4 h-10 w-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/10 hover:bg-white/20 transition-all"
                    >
                      <Heart className={`h-5 w-5 ${saved.has(tId) ? "fill-gold text-gold" : "text-white"}`} />
                    </button>
                    <div className="absolute bottom-4 left-4 flex items-center gap-2">
                      <div className="bg-gold text-navy-deep px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                        {workLabel}
                      </div>
                      <div className="bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] font-bold text-cream border border-white/10 gap-1 flex items-center">
                        <Star className="h-3 w-3 fill-gold text-gold" /> {t.rating ? Number(t.rating).toFixed(1) : "4.8"}
                      </div>
                    </div>
                  </div>

                  <div className="p-6">
                    <div>
                      <p className="font-display text-lg text-navy truncate">{t.shopName || t.user?.name}</p>
                      <p className="text-[11px] text-mocha/70 truncate">{t.user?.name || "Premium Atelier"}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4 text-[12px] text-mocha">
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0" /> {locationLabel}
                      </span>
                      <span className="text-right text-navy font-medium">
                        {startPrice && Number.isFinite(startPrice) ? `From ₹${startPrice}` : "Custom Quote"}
                      </span>
                      <span className="col-span-2 flex items-center gap-1.5 text-mocha/70">
                        <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                        {t.reviewCount ? `${t.reviewCount} customer reviews` : t.established ? `Established ${t.established}` : "Verified Atelier"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-6">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="flex-1 rounded-xl h-10 text-xs border-navy/20 text-navy"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate({ to: "/customer/tailor/$id", params: { id: tId } });
                        }}
                      >
                        Profile
                      </Button>
                      <Link
                        to="/customer/chat"
                        search={{ tailorId: tId, name: t.shopName || t.user?.name || "Tailor" }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1"
                      >
                        <Button type="button" size="sm" variant="outline" className="w-full rounded-xl h-10 text-xs border-navy/20 text-navy gap-1">
                          <MessageCircle className="h-3.5 w-3.5" /> Chat
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        disabled={t.isPaused}
                        className={`flex-[1.5] ${
                          t.isPaused
                            ? "bg-gray-200 text-mocha cursor-not-allowed shadow-none border-none"
                            : "bg-gradient-gold text-navy-deep shadow-glow"
                        } rounded-xl h-10 font-bold text-xs gap-1`}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate({ to: "/customer/book/$id", params: { id: tId } });
                        }}
                      >
                        <CalendarDays className="h-3.5 w-3.5" /> {t.isPaused ? "Unavailable" : "Book Now"}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="col-span-full py-20 text-center bg-card border-border shadow-sm rounded-3xl">
              <div className="text-5xl mb-4 opacity-60">🧵</div>
              <h3 className="text-2xl font-display text-navy">No Ateliers Found</h3>
              <p className="text-mocha/70 mt-2">Try adjusting your filters or search query.</p>
              <Button
                variant="link"
                className="mt-6 text-gold"
                onClick={() => {
                  setActive("All");
                  setSearchQuery("");
                  setLocationQuery("");
                }}
              >
                Clear all filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
