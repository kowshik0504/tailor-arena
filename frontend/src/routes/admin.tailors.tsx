import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Scissors,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  Home,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/tailors")({
  component: AdminTailors,
});

const statusTint: Record<string, string> = {
  approved: "bg-emerald-100 text-emerald-800",
  pending: "bg-gold/20 text-navy-deep",
  changes_requested: "bg-blue-100 text-blue-700",
  rejected: "bg-rose-100 text-rose-700",
};

function AdminTailors() {
  const [tailors, setTailors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [q, setQ] = useState("");

  const fetchTailors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/tailors");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.tailors)
          ? res.data.tailors
          : [];
      setTailors(list);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to load tailors.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTailors();
  }, [fetchTailors]);

  const query = q.trim().toLowerCase();
  const filtered = tailors.filter((t) => {
    const matchesStatus =
      statusFilter === "all" ||
      (t.status || "pending").toLowerCase() === statusFilter;
    const matchesQuery =
      !query ||
      (t.shopName || "").toLowerCase().includes(query) ||
      (t.user?.name || "").toLowerCase().includes(query) ||
      (t.user?.email || "").toLowerCase().includes(query) ||
      (t.address?.city || "").toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  const approvedCount = tailors.filter((t) => t.status === "approved").length;
  const pendingCount = tailors.filter((t) => t.status === "pending").length;
  const verifiedAadharCount = tailors.filter((t) => t.isAadharVerified).length;

  return (
    <PageShell
      title="Tailors"
      subtitle="Onboarded ateliers, performance ratings, and verification status across every region."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Total ateliers"
          value={String(tailors.length)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="Approved"
          value={String(approvedCount)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Pending review"
          value={String(pendingCount)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Aadhaar verified"
          value={String(verifiedAadharCount)}
          tint="bg-champagne text-navy"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">All tailors</h3>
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
                placeholder="Search shop, tailor, city..."
                className="pl-9 h-9 w-60 rounded-full bg-cream border-gold/60"
              />
            </div>
            <div className="flex gap-1 p-1 rounded-full bg-cream border border-gold/60 flex-wrap">
              {(
                [
                  "all",
                  "approved",
                  "pending",
                  "changes_requested",
                  "rejected",
                ] as const
              ).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition ${
                    statusFilter === s
                      ? "bg-gradient-navy text-cream"
                      : "text-mocha hover:text-navy"
                  }`}
                >
                  {s.replace("_", " ")}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTailors}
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
            Loading tailors...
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
              onClick={fetchTailors}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-mocha py-8 text-center">
            No tailors match your search or status filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 text-left">
                  <th className="py-3 px-3">Atelier / Tailor</th>
                  <th className="py-3 px-3">Type & City</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-3">Activation</th>
                  <th className="py-3 px-3">Rating</th>
                  <th className="py-3 px-3">Earnings</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const name = t.shopName || t.user?.name || "Tailor Atelier";
                  const initials = name
                    .split(" ")
                    .map((s: string) => s[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const hasDocs = Boolean(
                    t.documents?.govtId ||
                      t.aadharDocUrl ||
                      t.documents?.machinePhoto ||
                      t.machinePhotoUrl
                  );

                  return (
                    <tr
                      key={t._id}
                      className="border-t border-gold/40 hover:bg-white/40"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-gradient-navy text-cream flex items-center justify-center text-xs font-display shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="text-navy font-medium">{name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {t.user?.email || t.phone || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 text-xs text-mocha">
                        <div className="flex items-center gap-1 capitalize text-navy">
                          {t.workType === "home" ? (
                            <Home className="h-3 w-3" />
                          ) : (
                            <Store className="h-3 w-3" />
                          )}
                          {t.workType || "shop"}
                        </div>
                        <p className="text-[11px]">
                          {t.address?.city || "—"}
                        </p>
                      </td>
                      <td className="px-3 text-xs">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1 text-navy">
                            <ShieldCheck
                              className={`h-3.5 w-3.5 ${
                                t.isAadharVerified
                                  ? "text-emerald-600"
                                  : "text-mocha/50"
                              }`}
                            />
                            {t.isAadharVerified
                              ? "Aadhaar verified"
                              : "Aadhaar pending"}
                          </span>
                          <span className="text-[11px] text-mocha">
                            {hasDocs ? "Docs uploaded" : "Missing docs"}
                          </span>
                        </div>
                      </td>
                      <td className="px-3">
                        <Badge
                          variant="outline"
                          className={`rounded-full text-[10px] capitalize ${
                            t.paymentStatus === "paid" || t.paid
                              ? "border-emerald-300 text-emerald-700 bg-emerald-50"
                              : "border-gold/50 text-mocha"
                          }`}
                        >
                          {t.paymentStatus === "paid" || t.paid
                            ? "Paid"
                            : "Unpaid"}
                        </Badge>
                      </td>
                      <td className="px-3 text-xs text-navy">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 text-gold" />{" "}
                          {t.rating ? Number(t.rating).toFixed(1) : "New"}
                        </span>
                      </td>
                      <td className="px-3 font-display text-navy tabular-nums">
                        ₹{Number(t.earnings || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3">
                        <Badge
                          className={`rounded-full text-[10px] capitalize ${
                            statusTint[t.status] || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {(t.status || "pending").replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-3 text-right">
                        <Link to="/admin/verifications">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs rounded-full border-gold/50 text-navy hover:bg-champagne/40"
                          >
                            Inspect
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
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
