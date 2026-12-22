import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import api, { assetUrl } from "@/lib/api";
import {
  Heart, Star, MapPin, MessageCircle, CalendarDays, Trash2,
  Scissors, Loader2, AlertCircle, RefreshCw, ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/customer/saved")({ component: SavedTailors });

type SavedTailorItem = {
  id: string;
  name: string;
  shop: string;
  city: string;
  rating: string;
  reviewCount: number;
  price: string;
  img: string;
  isPaused: boolean;
};

function mapSavedTailor(t: any): SavedTailorItem {
  const rates = Array.isArray(t.rates)
    ? t.rates.filter((r: any) => r && typeof r.stitchingCost === "number")
    : [];
  const minPrice = rates.length > 0 ? Math.min(...rates.map((r: any) => r.stitchingCost)) : null;
  const city =
    [t.address?.area, t.address?.city].filter(Boolean).join(", ") ||
    (t.workType === "home" ? "Home Atelier" : "Boutique Studio");

  return {
    id: String(t._id || t.id),
    name: t.shopName || t.user?.name || "Atelier",
    shop: t.user?.name || (t.workType === "home" ? "Home Studio" : "Boutique Atelier"),
    city,
    rating: t.rating ? Number(t.rating).toFixed(1) : "4.8",
    reviewCount: Number(t.reviewCount || 0),
    price: minPrice && Number.isFinite(minPrice) ? `₹${minPrice.toLocaleString()}` : "Custom quote",
    img: assetUrl(t.documents?.shopPhoto || t.documents?.tailorPhoto || t.documents?.passportPhoto),
    isPaused: Boolean(t.isPaused),
  };
}

function SavedTailors() {
  const [list, setList] = useState<SavedTailorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchSaved = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/auth/saved-tailors");
      const raw = Array.isArray(res.data) ? res.data : res.data?.savedTailors || [];
      setList(raw.filter((t: any) => t && typeof t === "object").map(mapSavedTailor));
    } catch (err: any) {
      console.error("Failed to fetch saved tailors", err);
      setError(err.response?.data?.message || "Could not load your saved tailors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSaved();
  }, []);

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    const prevList = list;
    setList((l) => l.filter((x) => x.id !== id));
    try {
      await api.post(`/auth/saved-tailors/${id}`);
    } catch (err: any) {
      console.error("Failed to remove saved tailor", err);
      setList(prevList);
      setError(err.response?.data?.message || "Failed to update saved tailors.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <PageShell title="Saved Tailors" subtitle="Your favourite ateliers, ready to book anytime.">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-mocha/70">My favourites</p>
          <h3 className="font-display text-2xl text-navy">{list.length} saved tailors</h3>
        </div>
        <Link to="/customer/discover">
          <Button variant="outline" className="rounded-full border-navy/20 text-navy">Discover more</Button>
        </Link>
      </div>

      {loading ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha/70">Loading your saved ateliers…</p>
        </Card>
      ) : error ? (
        <Card className="p-10 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load saved tailors</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchSaved}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : list.length === 0 ? (
        <Card className="p-12 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <Heart className="h-10 w-10 text-terracotta mx-auto" />
          <h3 className="font-display text-2xl text-navy mt-3">No saved tailors yet</h3>
          <p className="text-sm text-muted-foreground mt-2">Tap the heart on any tailor to save them here.</p>
          <Link to="/customer/discover">
            <Button className="mt-5 bg-gradient-navy text-cream rounded-xl">Browse tailors</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {list.map((t) => (
            <Card key={t.id} className="overflow-hidden border-gold/60 shadow-luxe hover:border-gold/40 transition">
              <div className="grid sm:grid-cols-[140px_1fr]">
                <div className="relative h-44 sm:h-full bg-gradient-navy">
                  {t.img ? (
                    <img src={t.img} alt={t.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <Scissors className="h-8 w-8 text-gold/60" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent to-cream/10" />
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-lg text-navy truncate">{t.name}</p>
                      <p className="text-[11px] text-mocha/70 truncate">{t.shop}</p>
                    </div>
                    <Badge className="rounded-full bg-champagne text-navy text-[10px] gap-1 shrink-0">
                      <Star className="h-3 w-3 fill-gold text-gold" /> {t.rating}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-3 text-[11px] text-mocha">
                    <span className="flex items-center gap-1 truncate"><MapPin className="h-3 w-3 shrink-0" /> {t.city}</span>
                    <span className="text-right text-navy font-medium">{t.price}</span>
                    <span className="col-span-2 flex items-center gap-1 text-mocha/70">
                      <ShieldCheck className="h-3 w-3 text-gold" />
                      {t.reviewCount > 0 ? `${t.reviewCount} reviews` : "Saved Atelier"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-lg h-8 text-xs border-navy/20 text-navy flex-1"
                      onClick={() => navigate({ to: "/customer/tailor/$id", params: { id: t.id } })}
                    >
                      View
                    </Button>
                    <Link to="/customer/chat" search={{ tailorId: t.id, name: t.name }} className="flex-1">
                      <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs border-navy/20 text-navy gap-1 w-full">
                        <MessageCircle className="h-3 w-3" /> Chat
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      disabled={t.isPaused}
                      className="rounded-lg h-8 text-xs bg-gradient-navy text-cream gap-1 flex-1 disabled:opacity-50"
                      onClick={() => navigate({ to: "/customer/book/$id", params: { id: t.id } })}
                    >
                      <CalendarDays className="h-3 w-3" /> {t.isPaused ? "Paused" : "Book"}
                    </Button>
                    <button
                      type="button"
                      disabled={removingId === t.id}
                      onClick={() => handleRemove(t.id)}
                      title="Remove from favourites"
                      className="h-8 w-8 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
