import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileCheck,
  Check,
  X,
  IdCard,
  Camera,
  Wrench,
  ShieldAlert,
  MessageSquare,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import api, { assetUrl } from "@/lib/api";

export const Route = createFileRoute("/admin/verifications")({
  component: VerificationCenter,
});

type Doc = {
  label: string;
  icon: any;
  status: "Verified" | "Pending" | "Flagged" | "Changes Requested";
  url?: string;
};

type Item = {
  id: string;
  name: string;
  kind: "Tailor" | "Customer";
  city: string;
  submitted: string;
  status: "Pending" | "Rejected" | "Approved" | "Changes Requested";
  docs: Doc[];
  isAadharVerified?: boolean;
  aadharNumber?: string;
};

const statusTint: Record<string, string> = {
  Verified: "bg-emerald-100 text-emerald-800",
  Pending: "bg-gold/20 text-navy-deep",
  Flagged: "bg-rose-100 text-rose-700",
  Rejected: "bg-rose-100 text-rose-700",
  Approved: "bg-emerald-100 text-emerald-800",
  "Changes Requested": "bg-blue-100 text-blue-700",
};

function VerificationCenter() {
  const [filter, setFilter] = useState<
    "Pending" | "Changes Requested" | "Approved" | "All"
  >("Pending");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedTailor, setSelectedTailor] = useState<Item | null>(null);
  const [feedback, setFeedback] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [modalMode, setModalMode] = useState<
    "actions" | "changes" | "approve" | "reject"
  >("actions");
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let rawTailors: any[] = [];
      try {
        const res = await api.get("/admin/tailors");
        rawTailors = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.tailors)
            ? res.data.tailors
            : [];
      } catch {
        const res = await api.get("/admin/pending-tailors");
        rawTailors = Array.isArray(res.data) ? res.data : [];
      }

      const tailors: Item[] = rawTailors.map((t: any) => {
        const govtUrl = t.documents?.govtId || t.aadharDocUrl || "";
        const tailorPhotoUrl =
          t.documents?.tailorPhoto ||
          t.documents?.passportPhoto ||
          t.documents?.shopPhoto ||
          "";
        const machineUrl =
          t.documents?.machinePhoto || t.machinePhotoUrl || "";

        return {
          id: t._id,
          name: t.shopName || t.user?.name || "Unknown Tailor",
          kind: "Tailor",
          city: t.address?.city || "Unknown",
          submitted: new Date(t.createdAt).toLocaleDateString(),
          status:
            t.status === "changes_requested"
              ? "Changes Requested"
              : t.status === "approved"
                ? "Approved"
                : t.status === "rejected"
                  ? "Rejected"
                  : "Pending",
          isAadharVerified: Boolean(t.isAadharVerified),
          aadharNumber: t.aadharNumber,
          docs: [
            {
              label: "Government ID",
              icon: IdCard,
              status: t.isAadharVerified
                ? "Verified"
                : govtUrl
                  ? "Pending"
                  : "Flagged",
              url: govtUrl,
            },
            {
              label: "Tailor / Shop photo",
              icon: Camera,
              status: tailorPhotoUrl ? "Pending" : "Flagged",
              url: tailorPhotoUrl,
            },
            {
              label: "Machine photo",
              icon: Wrench,
              status: machineUrl ? "Pending" : "Flagged",
              url: machineUrl,
            },
          ],
        };
      });
      setItems(tailors);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load verification queue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleVerifyAadhar = async (id: string) => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.put(`/admin/verify-aadhar/${id}`);
      setActionMsg({
        type: "success",
        text: "Aadhaar marked as verified.",
      });
      setSelectedTailor((prev) =>
        prev ? { ...prev, isAadharVerified: true } : null
      );
      await fetchPending();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text: err?.response?.data?.message || "Failed to verify Aadhaar.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setSelectedTailor(null);
    setFeedback("");
    setRejectReason("");
    setModalMode("actions");
  };

  const handleVerify = async (
    id: string,
    status: "approved" | "rejected" | "changes_requested",
    reason?: string
  ) => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.put(`/admin/verify-tailor/${id}`, { status, reason });
      closeModal();
      setActionMsg({
        type: "success",
        text:
          status === "approved"
            ? "Tailor approved and notified via email."
            : status === "rejected"
              ? "Tailor rejected."
              : "Changes requested. Tailor will be notified.",
      });
      await fetchPending();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text: err?.response?.data?.message || "Failed to verify tailor.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = items.filter((i) => i.status === "Pending").length;
  const changesCount = items.filter(
    (i) => i.status === "Changes Requested"
  ).length;
  const approvedCount = items.filter((i) => i.status === "Approved").length;
  const flaggedCount = items.filter((i) =>
    i.docs.some((d) => d.status === "Flagged")
  ).length;

  const filtered = items.filter(
    (i) => filter === "All" || i.status === filter
  );

  const resolvedViewingUrl = viewingDocUrl ? assetUrl(viewingDocUrl) : "";

  return (
    <PageShell
      title="Account Verification Center"
      subtitle="Review tailor documents, identity proofs, and trust signals."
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Pending"
          value={String(pendingCount)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Changes requested"
          value={String(changesCount)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="Approved"
          value={String(approvedCount)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Missing docs"
          value={String(flaggedCount)}
          tint="bg-rose-100 text-rose-800"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <FileCheck className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">
              Verification queue
            </h3>
          </div>
          <div className="flex gap-1.5 p-1 rounded-full bg-cream border border-gold/60 flex-wrap">
            {(
              ["Pending", "Changes Requested", "Approved", "All"] as const
            ).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                  filter === f
                    ? "bg-gradient-navy text-cream shadow-luxe"
                    : "text-mocha hover:text-navy"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading verification queue...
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
              onClick={fetchPending}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.length === 0 && (
              <p className="text-sm text-mocha py-4">
                No tailors in the "{filter}" verification queue.
              </p>
            )}
            {filtered.map((it) => (
              <div
                key={it.id}
                className="p-5 rounded-2xl border border-gold/60 bg-gradient-soft"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => {
                      setModalMode("actions");
                      setSelectedTailor(it);
                    }}
                  >
                    <div className="h-12 w-12 rounded-xl bg-gradient-navy text-cream flex items-center justify-center font-display shadow-sm">
                      {it.name
                        .split(" ")
                        .map((s) => s[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div>
                      <p className="font-display text-navy hover:underline">
                        {it.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {it.id.slice(-6).toUpperCase()} · {it.kind} · {it.city}{" "}
                        · {it.submitted}
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={`rounded-full text-[10px] ${statusTint[it.status]}`}
                  >
                    {it.status}
                  </Badge>
                </div>

                <div
                  className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-4 cursor-pointer"
                  onClick={() => {
                    setModalMode("actions");
                    setSelectedTailor(it);
                  }}
                >
                  {it.docs.map((d) => (
                    <div
                      key={d.label}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-cream border border-gold/40 hover:bg-gold/10 transition"
                    >
                      <d.icon className="h-4 w-4 text-navy" />
                      <p className="text-xs text-navy flex-1">{d.label}</p>
                      <Badge
                        className={`rounded-full text-[10px] ${
                          statusTint[
                            it.status === "Changes Requested"
                              ? "Changes Requested"
                              : d.status
                          ]
                        }`}
                      >
                        {it.status === "Changes Requested"
                          ? "Changes Requested"
                          : d.status}
                      </Badge>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  <Button
                    onClick={() => {
                      setModalMode("actions");
                      setSelectedTailor(it);
                    }}
                    size="sm"
                    className="rounded-full bg-gradient-navy text-cream h-8 gap-1 shadow-md hover:shadow-lg"
                  >
                    <Check className="h-3 w-3" strokeWidth={3} /> Review
                    Documents
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* VERIFICATION MODAL */}
      {selectedTailor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
          <Card className="w-full max-w-3xl bg-cream border border-gold/40 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gold/20 flex justify-between items-center bg-white/50">
              <div>
                <h2 className="font-display text-2xl text-navy">
                  Document Verification
                </h2>
                <p className="text-sm text-mocha mt-1">
                  Reviewing {selectedTailor.name}'s submitted proofs
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={closeModal}
                className="rounded-full hover:bg-rose-50 text-mocha hover:text-rose-600"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {selectedTailor.docs.map((doc) => {
                  const docAsset = doc.url ? assetUrl(doc.url) : "";
                  if (doc.label === "Government ID") {
                    return (
                      <div
                        key={doc.label}
                        className="p-4 rounded-xl border border-gold/20 bg-white shadow-sm flex flex-col items-center justify-between text-center gap-3"
                      >
                        {docAsset ? (
                          <img
                            src={docAsset}
                            alt="Government ID"
                            onClick={() => setViewingDocUrl(doc.url || "")}
                            className="h-20 w-full object-cover rounded-lg border border-gold/20 cursor-pointer"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                            <ShieldAlert className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-navy">
                            Govt ID (Aadhaar)
                          </p>
                          <p className="text-[10px] text-mocha">
                            {selectedTailor.isAadharVerified
                              ? "Aadhaar Verified"
                              : selectedTailor.aadharNumber
                                ? `Aadhaar: ${selectedTailor.aadharNumber}`
                                : "Pending verification"}
                          </p>
                        </div>
                        <div className="flex gap-2 w-full justify-center flex-wrap">
                          {doc.url && (
                            <Button
                              onClick={() => setViewingDocUrl(doc.url || "")}
                              variant="outline"
                              size="sm"
                              className="h-7 text-[10px] rounded-full"
                            >
                              View
                            </Button>
                          )}
                          {selectedTailor.isAadharVerified ? (
                            <Badge
                              variant="outline"
                              className="border-emerald-200 text-emerald-700 bg-emerald-50"
                            >
                              Verified
                            </Badge>
                          ) : (
                            <Button
                              disabled={submitting}
                              onClick={() =>
                                handleVerifyAadhar(selectedTailor.id)
                              }
                              size="sm"
                              className="h-7 text-[10px] rounded-full bg-gradient-navy text-cream"
                            >
                              Mark Verified
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={doc.label}
                      className="p-4 rounded-xl border border-gold/20 bg-white shadow-sm flex flex-col items-center justify-between text-center gap-3"
                    >
                      {docAsset ? (
                        <img
                          src={docAsset}
                          alt={doc.label}
                          onClick={() => setViewingDocUrl(doc.url || "")}
                          className="h-20 w-full object-cover rounded-lg border border-gold/20 cursor-pointer"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-full bg-gold/10 flex items-center justify-center text-gold-deep">
                          <doc.icon className="h-6 w-6" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-navy">
                          {doc.label}
                        </p>
                        <p className="text-[10px] text-mocha">{doc.status}</p>
                      </div>
                      {doc.url ? (
                        <Button
                          onClick={() => setViewingDocUrl(doc.url || "")}
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs rounded-full"
                        >
                          View Image
                        </Button>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-rose-200 text-rose-700 bg-rose-50"
                        >
                          Missing
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Action Area */}
              {modalMode === "changes" ? (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-2 mb-2 text-navy">
                    <MessageSquare className="h-4 w-4" />
                    <p className="text-sm font-semibold">Request Changes</p>
                  </div>
                  <textarea
                    className="w-full bg-white border border-blue-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30 min-h-[100px]"
                    placeholder="E.g., Your Aadhaar card photo is too blurry, please re-upload a clear copy..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                  />
                  <div className="flex justify-end gap-2 mt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setModalMode("actions")}
                      className="text-mocha hover:text-navy hover:bg-white"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleVerify(
                          selectedTailor.id,
                          "changes_requested",
                          feedback
                        )
                      }
                      className="bg-gradient-navy text-cream rounded-lg shadow-sm"
                      disabled={!feedback.trim() || submitting}
                    >
                      {submitting ? "Sending..." : "Send to Tailor"}
                    </Button>
                  </div>
                </div>
              ) : modalMode === "reject" ? (
                <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-200">
                  <div className="flex items-center gap-2 mb-2 text-rose-800">
                    <X className="h-4 w-4" />
                    <p className="text-sm font-semibold">Reject Application</p>
                  </div>
                  <textarea
                    className="w-full bg-white border border-rose-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 min-h-[90px]"
                    placeholder="Enter reason for rejection..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                  <div className="flex justify-end gap-2 mt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setModalMode("actions")}
                      className="text-mocha hover:text-navy hover:bg-white"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleVerify(
                          selectedTailor.id,
                          "rejected",
                          rejectReason
                        )
                      }
                      className="bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-sm"
                      disabled={!rejectReason.trim() || submitting}
                    >
                      {submitting ? "Rejecting..." : "Confirm Rejection"}
                    </Button>
                  </div>
                </div>
              ) : modalMode === "approve" ? (
                <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200 flex flex-col items-center justify-center text-center">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </div>
                  <p className="font-semibold text-emerald-900">
                    Approve Tailor Registration?
                  </p>
                  <p className="text-xs text-emerald-700 mt-1 max-w-sm mb-4">
                    Are you sure these documents are valid? This will activate
                    their account and allow them to take orders.
                  </p>
                  <div className="flex justify-center gap-3 w-full">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setModalMode("actions")}
                      className="text-emerald-800 hover:bg-emerald-100 flex-1 max-w-[120px]"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={submitting}
                      onClick={() =>
                        handleVerify(selectedTailor.id, "approved")
                      }
                      className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm flex-1 max-w-[120px]"
                    >
                      {submitting ? "Saving..." : "Confirm"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t border-gold/20">
                  <Button
                    variant="outline"
                    onClick={() => setModalMode("reject")}
                    className="border-rose-200 text-rose-700 hover:bg-rose-50 flex-1 max-w-[200px]"
                  >
                    <X className="h-4 w-4 mr-2" /> Reject Application
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setModalMode("changes")}
                    className="border-blue-200 text-blue-700 hover:bg-blue-50 flex-1 max-w-[200px]"
                  >
                    <MessageSquare className="h-4 w-4 mr-2" /> Request Changes
                  </Button>
                  <Button
                    onClick={() => setModalMode("approve")}
                    className="bg-gradient-navy text-cream flex-1 max-w-[200px] shadow-md hover:shadow-lg"
                  >
                    <Check className="h-4 w-4 mr-2" /> Approve Tailor
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* VIEW IMAGE OVERLAY */}
      {viewingDocUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={() => setViewingDocUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end gap-3 w-full">
              <a
                href={resolvedViewingUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-gold underline inline-flex items-center gap-1"
              >
                Open in new tab <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewingDocUrl(null)}
                className="rounded-full text-white hover:bg-white/20"
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
            <img
              src={resolvedViewingUrl}
              alt="Document"
              className="max-w-full max-h-[82vh] object-contain rounded-lg shadow-2xl border border-white/20 bg-white"
            />
          </div>
        </div>
      )}
    </PageShell>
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
