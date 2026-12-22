import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/support")({
  component: AdminSupport,
});

const severityTint: Record<string, string> = {
  high: "bg-rose-100 text-rose-700 border-rose-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-blue-100 text-blue-700 border-blue-200",
};

function AdminSupport() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [severityFilter, setSeverityFilter] = useState<
    "all" | "high" | "medium" | "low"
  >("all");
  const [q, setQ] = useState("");
  const [selectedAlert, setSelectedAlert] = useState<any | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [resolving, setResolving] = useState(false);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/alerts");
      setAlerts(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load support & alert queue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleResolve = async () => {
    if (!selectedAlert || !resolutionNotes.trim()) return;
    setResolving(true);
    setFeedback(null);
    try {
      await api.put(`/admin/alerts/${selectedAlert._id}/resolve`, {
        resolutionNotes,
      });
      setSelectedAlert(null);
      setResolutionNotes("");
      setFeedback({
        type: "success",
        text: "Ticket / alert resolved successfully.",
      });
      await fetchAlerts();
    } catch (err: any) {
      console.error(err);
      setFeedback({
        type: "error",
        text: err?.response?.data?.message || "Failed to resolve alert.",
      });
    } finally {
      setResolving(false);
    }
  };

  const query = q.trim().toLowerCase();
  const filtered = alerts.filter((a) => {
    const matchesSeverity =
      severityFilter === "all" || a.severity === severityFilter;
    const matchesQuery =
      !query ||
      (a.title || "").toLowerCase().includes(query) ||
      (a.description || "").toLowerCase().includes(query) ||
      (a.type || "").toLowerCase().includes(query);
    return matchesSeverity && matchesQuery;
  });

  const highCount = alerts.filter((a) => a.severity === "high").length;
  const mediumCount = alerts.filter((a) => a.severity === "medium").length;
  const supportCount = alerts.filter(
    (a) => a.type === "customer_support"
  ).length;

  return (
    <PageShell
      title="Support & Alert Queue"
      subtitle="Triage, investigate, and resolve customer support tickets and platform alerts."
    >
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-sm ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Open queue"
          value={String(alerts.length)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="High severity"
          value={String(highCount)}
          tint="bg-rose-100 text-rose-800"
        />
        <Stat
          label="Medium severity"
          value={String(mediumCount)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Customer support"
          value={String(supportCount)}
          tint="bg-gradient-cream text-navy"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">
              Pending alerts & tickets
            </h3>
            <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
              {filtered.length}
            </Badge>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="h-4 w-4 text-mocha absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, type, details..."
                className="pl-9 h-9 w-56 rounded-full bg-cream border-gold/60"
              />
            </div>
            <div className="flex gap-1 p-1 rounded-full bg-cream border border-gold/60">
              {(["all", "high", "medium", "low"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSeverityFilter(s)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition ${
                    severityFilter === s
                      ? "bg-gradient-navy text-cream"
                      : "text-mocha hover:text-navy"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAlerts}
              disabled={loading}
              className="rounded-full border-gold/40 text-navy hover:bg-champagne/40"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-mocha gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-navy" />
            Loading support queue...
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
              onClick={fetchAlerts}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="font-display text-lg text-navy">Queue is clear</p>
            <p className="text-xs text-mocha mt-1">
              No pending alerts or support tickets match your filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => (
              <div
                key={a._id}
                className="p-4 rounded-2xl border border-gold/60 bg-gradient-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {a.severity === "high" ? (
                      <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    ) : (
                      <Bell className="h-4 w-4 text-gold-deep shrink-0" />
                    )}
                    <p className="font-display text-navy">{a.title}</p>
                    <Badge
                      className={`rounded-full text-[10px] uppercase ${
                        severityTint[a.severity] || severityTint.medium
                      }`}
                    >
                      {a.severity || "medium"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="rounded-full text-[10px] border-gold/40 text-mocha capitalize"
                    >
                      {(a.type || "support").replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <p className="text-xs text-mocha leading-relaxed">
                    {a.description}
                  </p>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1 pt-0.5">
                    <Clock className="h-3 w-3" />
                    {a.createdAt
                      ? new Date(a.createdAt).toLocaleString()
                      : "Recently"}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setResolutionNotes("");
                    setSelectedAlert(a);
                  }}
                  className="rounded-full bg-gradient-navy text-cream shrink-0"
                >
                  <Check className="h-3.5 w-3.5 mr-1.5" /> Resolve
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog
        open={!!selectedAlert}
        onOpenChange={(open) => !open && !resolving && setSelectedAlert(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-navy">
              Resolve Alert / Ticket
            </DialogTitle>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4 mt-2">
              <div className="p-3 rounded-xl bg-cream border border-gold/30">
                <p className="text-sm font-semibold text-navy">
                  {selectedAlert.title}
                </p>
                <p className="text-xs text-mocha mt-1">
                  {selectedAlert.description}
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-navy block">
                  Resolution Notes (Required)
                </label>
                <textarea
                  className="w-full text-sm border border-gold/40 rounded-xl p-3 bg-white focus:ring-1 focus:ring-gold min-h-[100px] outline-none"
                  placeholder="Describe the action taken to resolve this issue..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 mt-2">
            <Button
              variant="outline"
              onClick={() => setSelectedAlert(null)}
              disabled={resolving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleResolve}
              disabled={!resolutionNotes.trim() || resolving}
              className="bg-gradient-navy text-cream"
            >
              {resolving ? "Resolving..." : "Mark Resolved"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
