import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RefreshCw,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import api, { assetUrl } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/change-requests")({
  component: ChangeRequests,
});

interface ChangeItem {
  key: string;
  from: string;
  to: string;
  img?: string;
  details?: string[];
}

function formatAddress(addr: any): string {
  if (!addr) return "None";
  if (typeof addr === "string") return addr;
  const parts = [addr.house, addr.street, addr.area, addr.city].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "None";
}

function formatRates(rates: any): string[] {
  if (!Array.isArray(rates) || rates.length === 0) return [];
  return rates.map(
    (r: any) =>
      `${r.dressType || "Garment"}: ₹${r.stitchingCost ?? 0} stitching · ₹${r.alterationRate ?? 0} alteration`
  );
}

function formatAddons(addons: any): string[] {
  if (!Array.isArray(addons) || addons.length === 0) return [];
  return addons.map(
    (a: any) =>
      `${a.name || "Add-on"}: ₹${a.price ?? 0}${a.description ? ` (${a.description})` : ""}`
  );
}

function ChangeRequests() {
  const [reqs, setReqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedReq, setSelectedReq] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/change-requests");
      setReqs(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load change requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApprove = async (id: string) => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.put(`/admin/approve-change/${id}`);
      setSelectedReq(null);
      setActionMsg({
        type: "success",
        text: "Change request approved and applied.",
      });
      await fetchData();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text:
          err?.response?.data?.message || "Failed to approve change request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (id: string) => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.put(`/admin/reject-change/${id}`, { reason: rejectReason });
      setRejectReason("");
      setSelectedReq(null);
      setActionMsg({
        type: "success",
        text: "Change request rejected and tailor notified.",
      });
      await fetchData();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text:
          err?.response?.data?.message || "Failed to reject change request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getChangesList = (r: any): ChangeItem[] => {
    const pf = r.pendingFields || {};
    const list: ChangeItem[] = [];

    if (pf.shopName) {
      list.push({
        key: "Shop Name",
        from: r.shopName || "None",
        to: pf.shopName,
      });
    }
    if (pf.phone) {
      list.push({
        key: "Phone",
        from: r.phone || "None",
        to: pf.phone,
      });
    }
    if (pf.shopNumber) {
      list.push({
        key: "Shop Number",
        from: r.shopNumber || "None",
        to: pf.shopNumber,
      });
    }
    if (pf.houseDetails) {
      list.push({
        key: "House / Studio Details",
        from: r.houseDetails || "None",
        to: pf.houseDetails,
      });
    }
    if (pf.address) {
      list.push({
        key: "Address",
        from: formatAddress(r.address),
        to: formatAddress(pf.address),
      });
    }
    if (pf.rates) {
      const oldRates = formatRates(r.rates);
      const newRates = formatRates(pf.rates);
      list.push({
        key: "Stitching Rates",
        from:
          oldRates.length > 0
            ? `${oldRates.length} rate item(s)`
            : "None",
        to:
          newRates.length > 0
            ? `${newRates.length} updated rate item(s)`
            : "Updated rates",
        details: newRates,
      });
    }
    if (pf.addons) {
      const oldAddons = formatAddons(r.addons);
      const newAddons = formatAddons(pf.addons);
      list.push({
        key: "Add-ons",
        from:
          oldAddons.length > 0
            ? `${oldAddons.length} add-on(s)`
            : "None",
        to:
          newAddons.length > 0
            ? `${newAddons.length} updated add-on(s)`
            : "Updated add-ons",
        details: newAddons,
      });
    }
    if (pf.documentUrl) {
      list.push({
        key: "Supporting Document",
        from: "Existing Document",
        to: "New Uploaded Proof",
        img: assetUrl(pf.documentUrl),
      });
    }

    return list;
  };

  return (
    <PageShell
      title="Change requests"
      subtitle="Profile, rate, and document update requests from tailors."
    >
      {actionMsg && (
        <div
          className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-sm ${
            actionMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMsg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{actionMsg.text}</span>
          </div>
          <button
            onClick={() => setActionMsg(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">Pending changes</h3>
            <Badge className="rounded-full bg-gradient-gold text-navy-deep ml-2">
              {reqs.length}
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
            className="rounded-full border-gold/40 text-navy hover:bg-champagne/40"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading change requests...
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
              onClick={fetchData}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {reqs.length === 0 && (
              <p className="text-mocha text-sm py-4">
                No pending change requests at this time.
              </p>
            )}
            {reqs.map((r) => {
              const changes = getChangesList(r);
              return (
                <div
                  key={r._id}
                  className="p-4 rounded-2xl border border-gold/60 bg-gradient-soft cursor-pointer hover:shadow-md transition-all"
                  onClick={() => {
                    setRejectReason("");
                    setSelectedReq(r);
                  }}
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap pointer-events-none">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.22em] text-mocha/70">
                        {r.shopId || r._id.slice(-6).toUpperCase()} ·{" "}
                        {new Date(r.updatedAt).toLocaleDateString()}
                      </p>
                      <p className="font-display text-navy mt-1">
                        {r.shopName || r.user?.name || "Tailor"}
                      </p>
                      <p className="text-sm text-mocha">
                        Requested {changes.length} change
                        {changes.length === 1 ? "" : "s"}
                        {r.pendingFields?.reason
                          ? ` · "${r.pendingFields.reason}"`
                          : ""}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="rounded-full border-gold/50 text-navy text-[10px]"
                    >
                      Review
                    </Badge>
                  </div>

                  {changes.length > 0 && (
                    <div className="mt-3 flex items-center gap-3 text-xs pointer-events-none flex-wrap">
                      {changes.slice(0, 1).map((c, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 flex-1 min-w-[240px]"
                        >
                          <div className="px-3 py-1.5 rounded-lg bg-white/80 border border-gold/40">
                            <span className="text-[10px] uppercase tracking-wider text-mocha/60">
                              From {c.key}
                            </span>
                            <p className="text-navy font-medium">
                              {c.from || "None"}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-mocha/50 shrink-0" />
                          <div className="px-3 py-1.5 rounded-lg bg-gradient-gold/20 border border-gold/40">
                            <span className="text-[10px] uppercase tracking-wider text-mocha/60">
                              To
                            </span>
                            <p className="text-navy font-medium">{c.to}</p>
                          </div>
                        </div>
                      ))}
                      {changes.length > 1 && (
                        <Badge variant="outline">
                          +{changes.length - 1} more
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog
        open={!!selectedReq}
        onOpenChange={(o) => !o && !submitting && setSelectedReq(null)}
      >
        <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-navy">
              Review Change Request
            </DialogTitle>
          </DialogHeader>
          {selectedReq && (
            <div className="space-y-4">
              <div className="text-sm text-navy">
                <strong>Tailor:</strong>{" "}
                {selectedReq.shopName || selectedReq.user?.name || "Unknown"}
                {selectedReq.user?.email && (
                  <span className="text-mocha ml-2 text-xs">
                    ({selectedReq.user.email})
                  </span>
                )}
              </div>

              {selectedReq.pendingFields?.reason && (
                <div className="p-3 bg-champagne/40 border border-gold/30 rounded-xl">
                  <p className="text-xs font-bold text-navy">
                    Reason for change provided by Tailor:
                  </p>
                  <p className="text-sm text-mocha mt-1">
                    {selectedReq.pendingFields.reason}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-sm font-semibold text-navy">
                  Requested Changes:
                </p>
                {getChangesList(selectedReq).length === 0 ? (
                  <p className="text-xs text-mocha">
                    No field modifications detected.
                  </p>
                ) : (
                  getChangesList(selectedReq).map((c, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-gold/20 pb-3"
                    >
                      <div>
                        <p className="text-xs text-mocha">Old {c.key}</p>
                        <p className="text-sm text-navy/80 mt-0.5">{c.from}</p>
                      </div>
                      <div>
                        <p className="text-xs text-mocha">New {c.key}</p>
                        <p className="text-sm font-medium text-navy mt-0.5">
                          {c.to}
                        </p>
                        {c.details && c.details.length > 0 && (
                          <ul className="mt-1.5 space-y-1 text-xs text-mocha list-disc pl-4">
                            {c.details.map((line, idx) => (
                              <li key={idx}>{line}</li>
                            ))}
                          </ul>
                        )}
                        {c.img && (
                          <div className="mt-2 space-y-1.5">
                            <img
                              src={c.img}
                              alt="Proof"
                              className="h-32 w-full rounded-lg object-cover border border-gold/30"
                            />
                            <a
                              href={c.img}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-navy underline hover:text-gold-deep"
                            >
                              Open full document{" "}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-3 border-t border-gold/20">
                <p className="text-sm font-semibold text-rose-700">
                  If Rejecting, provide a reason:
                </p>
                <Input
                  placeholder="e.g., Upload a clearer photo of your GST certificate..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2 mt-4">
            <Button
              variant="outline"
              disabled={submitting || !selectedReq}
              onClick={() => selectedReq && handleReject(selectedReq._id)}
              className="border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              {submitting ? "Processing..." : "Reject / Request Update"}
            </Button>
            <Button
              disabled={submitting || !selectedReq}
              onClick={() => selectedReq && handleApprove(selectedReq._id)}
              className="bg-gradient-navy text-cream"
            >
              {submitting ? "Applying..." : "Approve Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
