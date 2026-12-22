import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  UserCog,
  Check,
  X,
  Clock,
  Mail,
  Phone,
  Camera,
  ShieldAlert,
  MessageSquare,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  IdCard,
  Wrench,
} from "lucide-react";
import api, { assetUrl } from "@/lib/api";

export const Route = createFileRoute("/admin/registrations")({
  component: AdminRegistrations,
});

type RegStatus = "Pending" | "Approved" | "Rejected" | "Changes Requested";

type Reg = {
  id: string;
  name: string;
  shopName?: string;
  kind: "Tailor" | "Customer";
  email: string;
  phone: string;
  city: string;
  date: string;
  createdAt?: string;
  status: RegStatus;
  aadharNumber?: string;
  isAadharVerified?: boolean;
  documents: {
    govtId: string;
    shopPhoto: string;
    machinePhoto: string;
    tailorPhoto: string;
  };
};

const statusTint: Record<string, string> = {
  Pending: "bg-gold/20 text-navy-deep",
  Approved: "bg-emerald-100 text-emerald-800",
  Rejected: "bg-rose-100 text-rose-700",
  "Changes Requested": "bg-blue-100 text-blue-700",
};

function mapTailorToReg(t: any): Reg {
  const statusMap: Record<string, RegStatus> = {
    pending: "Pending",
    approved: "Approved",
    changes_requested: "Changes Requested",
    rejected: "Rejected",
  };
  return {
    id: t._id,
    name: t.shopName || t.user?.name || "Unknown Tailor",
    shopName: t.shopName,
    kind: "Tailor",
    email: t.user?.email || "",
    phone: t.phone || "",
    city: t.address?.city || "Unknown",
    date: new Date(t.createdAt).toLocaleDateString(),
    createdAt: t.createdAt,
    status: statusMap[t.status] || "Pending",
    aadharNumber: t.aadharNumber,
    isAadharVerified: Boolean(t.isAadharVerified),
    documents: {
      govtId: assetUrl(t.documents?.govtId || t.aadharDocUrl || ""),
      shopPhoto: assetUrl(t.documents?.shopPhoto || t.shopPhotoUrl || ""),
      machinePhoto: assetUrl(
        t.documents?.machinePhoto || t.machinePhotoUrl || ""
      ),
      tailorPhoto: assetUrl(
        t.documents?.tailorPhoto || t.documents?.passportPhoto || ""
      ),
    },
  };
}

function AdminRegistrations() {
  const [filter, setFilter] = useState<
    "Pending" | "Approved" | "Rejected" | "Changes Requested" | "All"
  >("Pending");
  const [kind, setKind] = useState<"All" | "Tailor" | "Customer">("All");

  const [queue, setQueue] = useState<Reg[]>([]);
  const [totalCustomers, setTotalCustomers] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedTailor, setSelectedTailor] = useState<Reg | null>(null);
  const [feedback, setFeedback] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [modalMode, setModalMode] = useState<
    "actions" | "changes" | "approve" | "reject" | "delete"
  >("actions");
  const [previewDoc, setPreviewDoc] = useState<{
    label: string;
    url: string;
  } | null>(null);

  const fetchRegistrations = useCallback(async () => {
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

      try {
        const statsRes = await api.get("/admin/stats");
        setTotalCustomers(statsRes.data?.kpis?.totalCustomers ?? 0);
      } catch {
        // Optional stats supplement
      }

      setQueue(rawTailors.map(mapTailorToReg));
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load registrations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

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
      setActionMsg({
        type: "success",
        text:
          status === "approved"
            ? "Tailor registration approved."
            : status === "rejected"
              ? "Tailor registration rejected."
              : "Change request sent to tailor.",
      });
      closeModal();
      await fetchRegistrations();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text: err?.response?.data?.message || "Failed to update tailor status.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.delete(`/admin/tailors/${id}`);
      setActionMsg({
        type: "success",
        text: "Tailor account and uploaded files deleted.",
      });
      closeModal();
      await fetchRegistrations();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text: err?.response?.data?.message || "Failed to delete tailor.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = queue.filter((q) => q.status === "Pending").length;
  const approvedCount = queue.filter((q) => q.status === "Approved").length;
  const rejectedCount = queue.filter((q) => q.status === "Rejected").length;

  const filtered = queue.filter(
    (q) =>
      (filter === "All" || q.status === filter) &&
      (kind === "All" || q.kind === kind)
  );

  return (
    <PageShell
      title="Registrations"
      subtitle="New tailor & customer signups awaiting review."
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
          label="Pending tailors"
          value={String(pendingCount)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="Registered customers"
          value={String(totalCustomers)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Approved tailors"
          value={String(approvedCount)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Rejected"
          value={String(rejectedCount)}
          tint="bg-rose-100 text-rose-800"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <UserCog className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">
              Registration queue
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <Tabs
              value={kind}
              setValue={setKind}
              options={["All", "Tailor", "Customer"]}
            />
            <Tabs
              value={filter}
              setValue={setFilter}
              options={[
                "Pending",
                "Approved",
                "Rejected",
                "Changes Requested",
                "All",
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading registrations...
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
              onClick={fetchRegistrations}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.length === 0 && (
              <p className="text-sm text-mocha py-4">
                No registrations match the selected filters.
              </p>
            )}
            {filtered.map((q) => (
              <div
                key={q.id}
                onClick={() => {
                  setModalMode("actions");
                  setSelectedTailor(q);
                }}
                className="flex flex-col lg:flex-row lg:items-center gap-4 p-4 rounded-2xl border border-gold/60 bg-gradient-soft transition hover:border-gold/80 hover:shadow-md cursor-pointer"
              >
                <div className="flex items-center gap-3 lg:w-64">
                  <div className="h-11 w-11 rounded-xl bg-gradient-navy text-cream flex items-center justify-center font-display shrink-0">
                    {q.name
                      .split(" ")
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy truncate">
                      {q.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {q.id.slice(-6).toUpperCase()} · {q.city}
                    </p>
                  </div>
                </div>
                <div className="flex-1 flex flex-wrap items-center gap-3 text-xs">
                  <Badge
                    className={`rounded-full ${
                      q.kind === "Tailor"
                        ? "bg-champagne text-navy"
                        : "bg-rose/30 text-terracotta"
                    }`}
                  >
                    {q.kind}
                  </Badge>
                  {q.email && (
                    <span className="text-mocha inline-flex items-center gap-1">
                      <Mail className="h-3 w-3" /> {q.email}
                    </span>
                  )}
                  {q.phone && (
                    <span className="text-mocha inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {q.phone}
                    </span>
                  )}
                  <span className="text-muted-foreground inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {q.date}
                  </span>
                  <Badge className={`rounded-full ${statusTint[q.status]}`}>
                    {q.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-navy font-medium underline underline-offset-2">
                    Review Docs
                  </span>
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
                <DocCard
                  icon={<IdCard className="h-6 w-6 text-navy" />}
                  title="Govt ID (Aadhaar)"
                  subtitle={
                    selectedTailor.isAadharVerified
                      ? "Aadhaar verified"
                      : selectedTailor.aadharNumber
                        ? `ID: ${selectedTailor.aadharNumber}`
                        : "Submitted ID proof"
                  }
                  url={selectedTailor.documents.govtId}
                  onPreview={(url) =>
                    setPreviewDoc({ label: "Govt ID (Aadhaar)", url })
                  }
                />
                <DocCard
                  icon={<Camera className="h-6 w-6 text-gold-deep" />}
                  title="Shop / Studio Photo"
                  subtitle="Exterior or workspace view"
                  url={selectedTailor.documents.shopPhoto}
                  onPreview={(url) =>
                    setPreviewDoc({ label: "Shop Photo", url })
                  }
                />
                <DocCard
                  icon={<Wrench className="h-6 w-6 text-gold-deep" />}
                  title="Machine Photo"
                  subtitle="Equipment & setup"
                  url={selectedTailor.documents.machinePhoto}
                  onPreview={(url) =>
                    setPreviewDoc({ label: "Machine Photo", url })
                  }
                />
              </div>

              {selectedTailor.documents.tailorPhoto && (
                <div className="p-3 rounded-xl bg-white border border-gold/20 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-navy">
                    Tailor Portrait / Passport Photo
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPreviewDoc({
                          label: "Tailor Photo",
                          url: selectedTailor.documents.tailorPhoto,
                        })
                      }
                      className="h-7 text-xs rounded-full"
                    >
                      Preview
                    </Button>
                    <a
                      href={selectedTailor.documents.tailorPhoto}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-navy underline inline-flex items-center gap-1"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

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
                    <p className="text-sm font-semibold">
                      Reject Application
                    </p>
                  </div>
                  <textarea
                    className="w-full bg-white border border-rose-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 min-h-[90px]"
                    placeholder="Provide a clear reason for rejection (sent to the applicant)..."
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
                    their account and allow them to accept bookings.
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
              ) : modalMode === "delete" ? (
                <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 text-center">
                  <p className="font-semibold text-rose-900">
                    Permanently delete this tailor account?
                  </p>
                  <p className="text-xs text-rose-700 mt-1 mb-4">
                    This removes their tailor profile, user record, and uploaded
                    documents.
                  </p>
                  <div className="flex justify-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setModalMode("actions")}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleDelete(selectedTailor.id)}
                      className="bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      {submitting ? "Deleting..." : "Confirm Delete"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 pt-4 border-t border-gold/20">
                  <div className="flex flex-col sm:flex-row justify-center gap-3">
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
                  <Button
                    variant="ghost"
                    onClick={() => setModalMode("delete")}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 self-center text-xs mt-2 w-fit"
                  >
                    <ShieldAlert className="h-3 w-3 mr-1" /> Delete Account &
                    Uploads
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* DOCUMENT PREVIEW LIGHTBOX */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/90 backdrop-blur-md p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full text-white">
              <span className="font-display text-lg">{previewDoc.label}</span>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline inline-flex items-center gap-1 text-gold"
                >
                  Open in new tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-full text-white hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <img
              src={previewDoc.url}
              alt={previewDoc.label}
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/20 bg-white"
            />
          </div>
        </div>
      )}
    </PageShell>
  );
}

function DocCard({
  icon,
  title,
  subtitle,
  url,
  onPreview,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  url: string;
  onPreview: (url: string) => void;
}) {
  return (
    <div className="p-4 rounded-xl border border-gold/20 bg-white shadow-sm flex flex-col items-center justify-between text-center gap-3">
      {url ? (
        <img
          src={url}
          alt={title}
          onClick={() => onPreview(url)}
          className="h-24 w-full object-cover rounded-lg border border-gold/20 cursor-pointer hover:opacity-90 transition"
        />
      ) : (
        <div className="h-12 w-12 rounded-full bg-gold/10 flex items-center justify-center">
          {icon}
        </div>
      )}
      <div>
        <p className="text-sm font-semibold text-navy">{title}</p>
        <p className="text-[10px] text-mocha mt-0.5">{subtitle}</p>
      </div>
      {url ? (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPreview(url)}
            className="h-7 text-xs rounded-full"
          >
            Preview
          </Button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-navy underline inline-flex items-center gap-1"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ) : (
        <Badge
          variant="outline"
          className="border-rose-200 text-rose-700 bg-rose-50"
        >
          Not Uploaded
        </Badge>
      )}
    </div>
  );
}

function Tabs<T extends string>({
  value,
  setValue,
  options,
}: {
  value: T;
  setValue: (v: T) => void;
  options: T[];
}) {
  return (
    <div className="flex gap-1 p-1 rounded-full bg-cream border border-gold/60 flex-wrap">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => setValue(o)}
          className={`px-3 py-1 rounded-full text-[11px] font-medium transition ${
            value === o
              ? "bg-gradient-navy text-cream"
              : "text-mocha hover:text-navy"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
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
