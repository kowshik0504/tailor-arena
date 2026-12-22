import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import api, { assetUrl } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ImagePlus, Sparkles, Loader2, AlertCircle, RefreshCw, ArrowLeft,
  CalendarDays, MessageCircle, MapPin, Star, CheckCircle2,
} from "lucide-react";

export const Route = createFileRoute("/customer/tailor/$id")({
  component: TailorProfile,
});

function TailorProfile() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openRequest, setOpenRequest] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);

  const handleViewDesign = (d: any) => {
    setDetail(d);
    if (d._id || d.id) {
      api.put(`/tailors/${id}/designs/${d._id || d.id}/view`).catch((e) => console.error("Failed to track view", e));
    }
  };

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/tailors/${id}`);
      if (!res.data?.profile) {
        setError("Tailor profile not found.");
      } else {
        setProfile(res.data.profile);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load tailor profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  if (loading) {
    return (
      <PageShell title="Atelier Profile" subtitle="Loading portfolio and craftsmanship…">
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-gold mb-3" />
          <p className="text-sm text-mocha">Loading atelier profile…</p>
        </div>
      </PageShell>
    );
  }

  if (error || !profile) {
    return (
      <PageShell title="Atelier Profile" subtitle="Unable to load atelier">
        <Card className="max-w-lg mx-auto p-8 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-10 w-10 text-rose-600 mx-auto mb-3" />
          <h2 className="font-display text-xl text-navy mb-2">Profile Unavailable</h2>
          <p className="text-sm text-rose-700 mb-6">{error || "We couldn't find this atelier."}</p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" className="rounded-xl border-navy/20 text-navy" onClick={() => navigate({ to: "/customer/discover" })}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Discover Tailors
            </Button>
            <Button className="rounded-xl bg-gradient-navy text-cream gap-1" onClick={fetchProfile}>
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        </Card>
      </PageShell>
    );
  }

  const paused = profile.isPaused;
  const shopPhoto = assetUrl(profile.documents?.shopPhoto || profile.documents?.tailorPhoto);
  const locationText = [profile.address?.area, profile.address?.city].filter(Boolean).join(", ");

  return (
    <PageShell title={profile.shopName || "Atelier Profile"} subtitle="View tailor details, rates, and portfolio.">
      <div className="max-w-4xl mx-auto space-y-6">
        {requestSuccess && (
          <Card className="p-4 border-emerald-200 bg-emerald-50 text-emerald-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{requestSuccess}</span>
            </div>
            <Button size="sm" variant="ghost" className="text-emerald-800 h-7 text-xs" onClick={() => setRequestSuccess(null)}>
              Dismiss
            </Button>
          </Card>
        )}

        <Card className="p-8 lg:p-10 text-center border-gold/40 shadow-glow bg-cream relative overflow-hidden">
          {paused && (
            <div className="mb-4 flex justify-center">
              <Badge variant="outline" className="rounded-full bg-rose-100 text-rose-700 border-rose-200">
                Not accepting orders now
              </Badge>
            </div>
          )}

          {shopPhoto && (
            <div className="mx-auto mb-6 h-48 max-w-md rounded-2xl overflow-hidden border border-gold/40 shadow-luxe">
              <img src={shopPhoto} alt={profile.shopName} className="w-full h-full object-cover" />
            </div>
          )}

          <h2 className="font-display text-3xl text-navy mb-2">{profile.shopName || profile.user?.name || "Tailor Profile"}</h2>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-mocha mb-4">
            {locationText && (
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-gold" /> {locationText}</span>
            )}
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {profile.rating ? Number(profile.rating).toFixed(1) : "4.8"} ({profile.reviewCount || 0} reviews)
            </span>
            <span className="capitalize">{profile.workType === "home" ? "Home Atelier" : "Boutique Studio"}</span>
          </div>
          <p className="text-mocha max-w-xl mx-auto mb-6">
            {profile.houseDetails || "Bespoke stitching, alterations, and custom couture craftsmanship."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            <Button
              disabled={paused}
              className="rounded-xl bg-gradient-gold text-navy-deep font-bold shadow-glow px-6 gap-2"
              onClick={() => navigate({ to: "/customer/book/$id", params: { id: profile._id } })}
            >
              <CalendarDays className="h-4 w-4" /> {paused ? "Bookings Paused" : "Book Appointment"}
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-navy/20 text-navy px-5 gap-2"
              onClick={() => navigate({ to: "/customer/chat", search: { tailorId: profile._id, name: profile.shopName || profile.user?.name } })}
            >
              <MessageCircle className="h-4 w-4" /> Chat with Tailor
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-gold/60 text-navy px-5 gap-2"
              onClick={() => setOpenRequest(true)}
            >
              <Sparkles className="h-4 w-4 text-gold" /> Request Custom Design
            </Button>
          </div>

          {Array.isArray(profile.rates) && profile.rates.length > 0 && (
            <div className="mt-6 pt-6 border-t border-gold/30 text-left">
              <h3 className="font-display text-xl text-navy mb-3">Standard Rate Card</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {profile.rates.map((r: any, idx: number) => (
                  <div key={r._id || idx} className="p-3 rounded-xl bg-white/70 border border-gold/40 flex items-center justify-between">
                    <span className="text-sm font-medium text-navy">{r.dressType}</span>
                    <div className="text-right text-xs">
                      <p className="text-navy font-semibold">Stitch: ₹{r.stitchingCost}</p>
                      <p className="text-mocha/70">Alter: ₹{r.alterationRate}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Designs Portfolio */}
          <h3 className="font-display text-2xl text-navy text-left mt-10 mb-4">Design Catalog</h3>
          {profile.designs && profile.designs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-left">
              {profile.designs
                .filter((d: any) => !d.hidden)
                .map((d: any, idx: number) => {
                  const dImg = assetUrl(d.image);
                  return (
                    <Card key={d._id || idx} className="overflow-hidden border-gold/60 shadow-luxe group flex flex-col">
                      <button type="button" onClick={() => handleViewDesign(d)} className={`relative ${d.gradient || "bg-gradient-gold"} h-64 text-left overflow-hidden`}>
                        {dImg && <img src={dImg} className="absolute inset-0 w-full h-full object-cover" alt={d.name} />}
                        <div className="absolute inset-0 bg-black/25" />
                        <div className="absolute top-3 left-3 flex gap-1.5 z-10">
                          {d.featured && (
                            <Badge className="bg-gradient-gold text-navy border-0 text-[10px] gap-1">
                              <Sparkles className="h-3 w-3" />Featured
                            </Badge>
                          )}
                        </div>
                        <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-navy-deep/85 to-transparent text-cream">
                          <Badge className="bg-white/25 backdrop-blur text-cream border-0 text-[10px] uppercase tracking-wider rounded-full">{d.category}</Badge>
                          <p className="font-display text-base mt-1.5">{d.name}</p>
                        </div>
                      </button>
                    </Card>
                  );
                })}
            </div>
          ) : (
            <div className="h-36 rounded-2xl bg-gradient-soft border border-gold/20 flex items-center justify-center text-mocha">
              No portfolio designs added yet
            </div>
          )}

          {/* Completed Works */}
          <div className="flex justify-between items-center mt-12 mb-6">
            <h3 className="font-display text-2xl text-navy text-left">Completed Works</h3>
            <Button onClick={() => setOpenRequest(true)} className="rounded-full bg-gradient-navy text-cream shadow-sm hover:opacity-90 h-8 text-xs px-4">
              <Sparkles className="h-3 w-3 mr-1" /> Request Like This
            </Button>
          </div>
          {profile.completedWorks && profile.completedWorks.length > 0 ? (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5 text-left">
              {profile.completedWorks.map((c: any, idx: number) => {
                const cImg = assetUrl(c.image);
                return (
                  <Card key={c._id || idx} className={`relative overflow-hidden border-gold/60 shadow-luxe break-inside-avoid ${c.g || "bg-gradient-gold"} ${c.h || "h-80"}`}>
                    {cImg && <img src={cImg} className="absolute inset-0 w-full h-full object-cover" alt={c.title} />}
                    <div className="absolute inset-0 bg-black/15" />
                    <div className="absolute top-3 left-3"><Badge className="bg-white/90 text-navy border-0 text-[10px] shadow-sm">{c.tag || "Work"}</Badge></div>
                    <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/75 to-transparent text-white">
                      <p className="font-display text-sm">{c.title}</p>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="h-36 rounded-2xl bg-gradient-soft border border-gold/20 flex items-center justify-center text-mocha">
              No completed works to display yet
            </div>
          )}
        </Card>
      </div>

      <RequestDesignDialog
        open={openRequest}
        onOpenChange={setOpenRequest}
        tailorId={profile._id}
        designRef={detail}
        onSuccess={() => setRequestSuccess("Custom design request sent! The tailor will review it and reply shortly.")}
      />
      <CustomerDetailDialog
        design={detail}
        profile={profile}
        onClose={() => setDetail(null)}
        onRequest={() => {
          setDetail(null);
          setOpenRequest(true);
        }}
      />
    </PageShell>
  );
}

function RequestDesignDialog({
  open,
  onOpenChange,
  tailorId,
  designRef,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tailorId: string;
  designRef: any;
  onSuccess: () => void;
}) {
  const [note, setNote] = useState("");
  const [type, setType] = useState("Pinterest");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const previewUrl = image || assetUrl(designRef?.image);

  const handleSendRequest = async () => {
    if (!tailorId) return;
    setLoading(true);
    setErrMsg(null);
    try {
      await api.post("/bookings", {
        tailorId,
        dressType: type || designRef?.name || "Custom Design",
        date: new Date().toISOString(),
        timeSlot: "Flexible",
        workType: "stitching",
        amount: 0,
        paymentMethod: "online",
        notes: note,
        designImg: image || designRef?.image || "",
      });

      setNote("");
      setType("Pinterest");
      setImage("");
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setErrMsg(err.response?.data?.message || "Failed to send request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-cream/95 backdrop-blur-xl border-gold/40">
        <DialogHeader>
          <DialogTitle className="font-display text-navy text-xl">Request Custom Design</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {errMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errMsg}</span>
            </div>
          )}
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-[0.22em] text-mocha">Reference Photo</Label>
            <label className="relative h-40 rounded-xl border-2 border-dashed border-gold/60 flex flex-col items-center justify-center text-mocha cursor-pointer hover:border-gold transition overflow-hidden bg-white/40">
              {previewUrl ? (
                <img src={previewUrl} className="absolute inset-0 w-full h-full object-cover" alt="Reference" />
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 mb-2 opacity-50" />
                  Upload Sketch or Screenshot
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setImage(ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-[0.22em] text-mocha">Reference Type</Label>
            <Input value={type} onChange={(e) => setType(e.target.value)} placeholder="e.g. Pinterest, Instagram" className="bg-white/60 border-gold/40 text-navy" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-[0.22em] text-mocha">What do you need?</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Saw this on Pinterest — can you stitch a similar peach lehenga?" className="bg-white/60 border-gold/40 text-navy min-h-[80px] resize-none" />
          </div>
        </div>
        <div className="flex gap-3 justify-end pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-full text-mocha hover:text-navy hover:bg-white/50" disabled={loading}>Cancel</Button>
          <Button onClick={handleSendRequest} disabled={loading} className="rounded-full bg-gradient-navy text-cream shadow-luxe px-6">
            {loading ? "Sending..." : "Send Request"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white/60 rounded-lg p-2.5 border border-gold/60">
      <p className="text-[10px] uppercase tracking-[0.22em] text-mocha">{label}</p>
      <p className="font-display text-navy text-sm mt-0.5">{value}</p>
    </div>
  );
}

function CustomerDetailDialog({
  design,
  profile,
  onClose,
  onRequest,
}: {
  design: any;
  profile: any;
  onClose: () => void;
  onRequest: () => void;
}) {
  if (!design) return null;
  const imgUrl = assetUrl(design.image);
  return (
    <Dialog open={!!design} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-cream">
        <DialogHeader>
          <Badge className="w-fit bg-champagne text-navy text-[10px]">{design.category}</Badge>
          <DialogTitle className="font-display text-3xl text-navy">{design.name}</DialogTitle>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className={`${design.gradient || "bg-gradient-gold"} rounded-xl shadow-luxe overflow-hidden min-h-48 flex items-center justify-center`}>
              {imgUrl ? (
                <img src={imgUrl} className="w-full h-auto max-h-[70vh] object-contain" alt="Detail" />
              ) : (
                <Sparkles className="h-12 w-12 text-navy/40" />
              )}
            </div>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-mocha">{design.description}</p>
            <div className="grid grid-cols-2 gap-3">
              <Info label="Starting price" value={`₹${design.price?.toLocaleString() || 0}`} />
              <Info label="Delivery" value={`${design.delivery || 7} days`} />
              <Info label="Orders" value={`${design.orders || 0} completed`} />
              <Info label="Difficulty" value={design.difficulty || "Medium"} />
            </div>
            {design.fabric && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-mocha">Fabric suggestions</p>
                <p className="text-sm text-navy mt-1">{design.fabric}</p>
              </div>
            )}
            <Card className="p-3 bg-white/70 border-gold/60">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-gold flex items-center justify-center font-display text-navy-deep">
                  {profile?.user?.name ? profile.user.name.substring(0, 2).toUpperCase() : "TL"}
                </div>
                <div>
                  <p className="font-display text-navy text-sm">
                    {profile?.user?.name || "Tailor Name"} {profile?.shopName ? `· ${profile.shopName}` : ""}
                  </p>
                  <p className="text-[11px] text-mocha">
                    ★ {profile?.rating || 4.8} · {profile?.reviewCount || 0} reviews
                  </p>
                </div>
              </div>
            </Card>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={onRequest} className="rounded-full bg-gradient-navy text-cream shadow-luxe px-8 h-10 w-full font-semibold gap-2">
                <Sparkles className="h-4 w-4" /> Request Customization
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
