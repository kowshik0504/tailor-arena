import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import api, { assetUrl } from "@/lib/api";
import {
  Sparkles, Search, CalendarDays, ArrowUpRight, Loader2,
  AlertCircle, RefreshCw, Compass,
} from "lucide-react";

export const Route = createFileRoute("/customer/catalog")({
  component: CustomerCatalog,
});

type CatalogDesign = {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  price: number;
  delivery: number;
  difficulty: string;
  fabric: string;
  featured: boolean;
  gradient: string;
  tailorId: string;
  tailorName: string;
  tailorPaused: boolean;
  tailorRating: number;
};

function CustomerCatalog() {
  const [designs, setDesigns] = useState<CatalogDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selected, setSelected] = useState<CatalogDesign | null>(null);
  const navigate = useNavigate();

  const fetchCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/tailors/all");
      const tailors = Array.isArray(res.data) ? res.data : [];
      const collected: CatalogDesign[] = [];

      for (const t of tailors) {
        const tId = String(t._id || t.id);
        const tName = t.shopName || t.user?.name || "Atelier";
        if (Array.isArray(t.designs)) {
          for (const d of t.designs) {
            if (!d || d.hidden) continue;
            collected.push({
              id: String(d._id || `${tId}-${d.name}`),
              name: d.name || "Custom Creation",
              category: d.category || "Custom Designs",
              description: d.description || "Handcrafted bespoke piece tailored to your measurements.",
              image: assetUrl(d.image),
              price: Number(d.price || 0),
              delivery: Number(d.delivery || 7),
              difficulty: d.difficulty || "Medium",
              fabric: d.fabric || "",
              featured: Boolean(d.featured),
              gradient: d.gradient || "bg-gradient-gold",
              tailorId: tId,
              tailorName: tName,
              tailorPaused: Boolean(t.isPaused),
              tailorRating: Number(t.rating || 4.8),
            });
          }
        }
      }

      collected.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      setDesigns(collected);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load the design catalog.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    designs.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [designs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return designs.filter((d) => {
      if (activeCategory !== "All" && d.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }
      if (q) {
        return (
          d.name.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.tailorName.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [designs, activeCategory, searchQuery]);

  return (
    <PageShell
      title="Curated Couture Catalog"
      subtitle="Bridal, festive, formal — explore atelier designs and book directly."
    >
      {/* Search & Categories */}
      <Card className="p-6 border-gold/40 shadow-luxe bg-card space-y-5">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-mocha/60" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lehengas, suits, fabrics, or atelier names…"
            className="pl-11 h-12 rounded-2xl bg-white border-gold/40"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition ${
                activeCategory === cat
                  ? "bg-gradient-gold text-navy-deep border-gold shadow-glow"
                  : "bg-white text-navy border-border hover:border-gold/40"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="p-16 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha/70">Curating couture designs…</p>
        </Card>
      ) : error ? (
        <Card className="p-10 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load catalog</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchCatalog}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <Sparkles className="h-10 w-10 text-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl text-navy">
            {designs.length === 0 ? "No designs published yet" : "No designs match your search"}
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            {designs.length === 0
              ? "Explore our verified ateliers to discuss custom designs directly."
              : "Try clearing your search or switching categories."}
          </p>
          {designs.length === 0 ? (
            <Link to="/customer/discover">
              <Button className="mt-5 rounded-xl bg-gradient-navy text-cream gap-2">
                <Compass className="h-4 w-4" /> Discover Tailors
              </Button>
            </Link>
          ) : (
            <Button
              variant="outline"
              className="mt-5 rounded-full border-navy/20 text-navy"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
              }}
            >
              Reset filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((d) => (
            <Card
              key={d.id}
              onClick={() => setSelected(d)}
              className="group overflow-hidden border-gold/60 shadow-luxe hover:shadow-glow hover:border-gold transition cursor-pointer flex flex-col"
            >
              <div className={`relative h-64 overflow-hidden ${d.gradient}`}>
                {d.image ? (
                  <img
                    src={d.image}
                    alt={d.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <Sparkles className="h-10 w-10 text-navy/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/85 via-navy-deep/20 to-transparent" />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <Badge className="bg-white/90 text-navy border-0 text-[10px] uppercase tracking-wider rounded-full">
                    {d.category}
                  </Badge>
                  {d.featured && (
                    <Badge className="bg-gradient-gold text-navy-deep border-0 text-[10px] gap-1 rounded-full">
                      <Sparkles className="h-3 w-3" /> Featured
                    </Badge>
                  )}
                </div>
                <div className="absolute bottom-3 left-4 right-4 text-cream">
                  <p className="font-display text-lg truncate">{d.name}</p>
                  <p className="text-xs text-cream/80 truncate">by {d.tailorName}</p>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4 bg-cream">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display text-base text-navy">
                    {d.price > 0 ? `₹${d.price.toLocaleString()}` : "Custom Quote"}
                  </span>
                  <span className="text-mocha/70">{d.delivery} days delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 rounded-xl h-9 text-xs border-navy/20 text-navy gap-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate({ to: "/customer/tailor/$id", params: { id: d.tailorId } });
                    }}
                  >
                    Atelier <ArrowUpRight className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    disabled={d.tailorPaused}
                    className="flex-1 rounded-xl h-9 text-xs bg-gradient-gold text-navy-deep font-bold gap-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate({ to: "/customer/book/$id", params: { id: d.tailorId } });
                    }}
                  >
                    <CalendarDays className="h-3 w-3" /> {d.tailorPaused ? "Paused" : "Book"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-3xl bg-cream border-gold/40">
          {selected && (
            <>
              <DialogHeader>
                <Badge className="w-fit bg-champagne text-navy text-[10px]">{selected.category}</Badge>
                <DialogTitle className="font-display text-2xl text-navy">{selected.name}</DialogTitle>
              </DialogHeader>
              <div className="grid md:grid-cols-2 gap-5 mt-2">
                <div className={`rounded-2xl overflow-hidden min-h-60 ${selected.gradient} flex items-center justify-center`}>
                  {selected.image ? (
                    <img src={selected.image} alt={selected.name} loading="lazy" decoding="async" className="w-full h-72 object-cover" />
                  ) : (
                    <Sparkles className="h-12 w-12 text-navy/40" />
                  )}
                </div>
                <div className="space-y-4">
                  <p className="text-sm text-mocha">{selected.description}</p>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/70 border border-gold/40">
                      <p className="text-[10px] uppercase tracking-wider text-mocha/70">Starting price</p>
                      <p className="font-display text-navy text-sm mt-0.5">
                        {selected.price > 0 ? `₹${selected.price.toLocaleString()}` : "Custom Quote"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/70 border border-gold/40">
                      <p className="text-[10px] uppercase tracking-wider text-mocha/70">Delivery</p>
                      <p className="font-display text-navy text-sm mt-0.5">{selected.delivery} days</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/70 border border-gold/40">
                      <p className="text-[10px] uppercase tracking-wider text-mocha/70">Atelier</p>
                      <p className="font-display text-navy text-sm mt-0.5 truncate">{selected.tailorName}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/70 border border-gold/40">
                      <p className="text-[10px] uppercase tracking-wider text-mocha/70">Difficulty</p>
                      <p className="font-display text-navy text-sm mt-0.5">{selected.difficulty}</p>
                    </div>
                  </div>
                  {selected.fabric && (
                    <p className="text-xs text-mocha">
                      <span className="font-semibold text-navy">Suggested fabric:</span> {selected.fabric}
                    </p>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      className="flex-1 rounded-xl border-navy/20 text-navy"
                      onClick={() => navigate({ to: "/customer/tailor/$id", params: { id: selected.tailorId } })}
                    >
                      View Atelier
                    </Button>
                    <Button
                      disabled={selected.tailorPaused}
                      className="flex-1 rounded-xl bg-gradient-gold text-navy-deep font-bold"
                      onClick={() => navigate({ to: "/customer/book/$id", params: { id: selected.tailorId } })}
                    >
                      {selected.tailorPaused ? "Bookings Paused" : "Book This Style"}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
