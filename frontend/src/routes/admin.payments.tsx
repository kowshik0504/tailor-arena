import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CreditCard,
  TrendingUp,
  Wallet,
  Download,
  Users,
  Scissors,
  Sparkles,
  Clock,
  Search,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LogoLockup } from "@/components/Logo";

export const Route = createFileRoute("/admin/payments")({
  component: AdminPayments,
});

const statusTint: Record<string, string> = {
  Completed: "bg-emerald-100 text-emerald-800",
  Pending: "bg-gold/20 text-navy-deep",
  Refunded: "bg-rose-100 text-rose-800",
};

interface WithdrawalItem {
  _id: string;
  tailorId: string;
  tailorName?: string;
  amount: number;
  status: string;
  date: string;
}

function AdminPayments() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<any>(null);
  const [nameFilter, setNameFilter] = useState<string>("");

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/payments");
      setData(res.data);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load payment analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const downloadReport = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleWithdrawalAction = async (
    w: WithdrawalItem,
    action: "approve" | "reject"
  ) => {
    setProcessingId(w._id);
    setActionMsg(null);
    try {
      await api.put(
        `/admin/withdrawals/${w.tailorId}/${w._id}/${action}`
      );
      setActionMsg({
        type: "success",
        text:
          action === "approve"
            ? `Approved withdrawal of ₹${w.amount} for ${w.tailorName || "tailor"}.`
            : `Rejected withdrawal of ₹${w.amount} and refunded balance.`,
      });
      await fetchPayments();
    } catch (err: any) {
      console.error(err);
      setActionMsg({
        type: "error",
        text:
          err?.response?.data?.message ||
          `Error ${action === "approve" ? "approving" : "rejecting"} withdrawal.`,
      });
    } finally {
      setProcessingId(null);
    }
  };

  if (loading && !data) {
    return (
      <PageShell
        title="Payments"
        subtitle="Customer payments, tailor payouts, and platform revenue."
      >
        <Card className="p-10 border-gold/60 shadow-luxe flex items-center justify-center gap-3 text-mocha text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-navy" />
          Loading payments data...
        </Card>
      </PageShell>
    );
  }

  if (error && !data) {
    return (
      <PageShell
        title="Payments"
        subtitle="Customer payments, tailor payouts, and platform revenue."
      >
        <Card className="p-6 border-rose-200 bg-rose-50 text-rose-800 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchPayments}
            className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
          >
            Retry
          </Button>
        </Card>
      </PageShell>
    );
  }

  const { kpis, flow, txns = [], withdrawals = [] } = data || {};
  const query = nameFilter.trim().toLowerCase();
  const filteredTxns = query
    ? txns.filter(
        (t: any) =>
          (t.who || "").toLowerCase().includes(query) ||
          (t.id || "").toLowerCase().includes(query) ||
          (t.type || "").toLowerCase().includes(query) ||
          (t.paymentMethod || "").toLowerCase().includes(query)
      )
    : txns;

  const pendingWithdrawals: WithdrawalItem[] = (
    withdrawals as WithdrawalItem[]
  ).filter((w: WithdrawalItem) => w.status === "pending");

  return (
    <>
      <div className="hidden print:block p-8 bg-white min-h-screen text-black">
        <div className="flex justify-center mb-2">
          <LogoLockup size={40} variant="dark" />
        </div>
        <h2 className="text-xl mb-6 text-center text-mocha">
          Transaction Report
        </h2>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-gray-300">
              <th className="py-2">ID</th>
              <th>Participant</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Payment Method</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredTxns.map((t: any) => (
              <tr key={t.id} className="border-b border-gray-200">
                <td className="py-2">{t.id}</td>
                <td>{t.who}</td>
                <td>{t.type}</td>
                <td className="font-medium">{t.amount}</td>
                <td className="uppercase">{t.paymentMethod}</td>
                <td>{t.status}</td>
                <td>{new Date(t.when).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="print:hidden">
        <PageShell
          title="Payments"
          subtitle="Customer payments, tailor payouts, and platform revenue."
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

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <Stat
              icon={<Users className="h-5 w-5" />}
              label="Customer Payments"
              value={kpis?.customerPayments ?? "₹0"}
              trend="this week"
              tint="bg-gradient-navy text-cream"
            />
            <Stat
              icon={<Scissors className="h-5 w-5" />}
              label="Tailor Payouts"
              value={kpis?.tailorPayouts ?? "₹0"}
              trend="80% rev share"
              tint="bg-gradient-cream text-navy"
            />
            <Stat
              icon={<Sparkles className="h-5 w-5" />}
              label="Activation Fees"
              value={kpis?.activationFees ?? "₹0"}
              trend="Lifetime"
              tint="bg-gradient-champagne text-navy"
            />
            <Stat
              icon={<CreditCard className="h-5 w-5" />}
              label="Subscription Revenue"
              value={kpis?.subscriptionRevenue ?? "₹0"}
              trend="Not active"
              tint="bg-gradient-gold text-navy-deep"
            />
            <Stat
              icon={<Clock className="h-5 w-5" />}
              label="Pending Payments"
              value={kpis?.pendingPayments ?? "₹0"}
              trend="Open bookings"
              tint="bg-cream"
            />
            <Stat
              icon={<Wallet className="h-5 w-5" />}
              label="Completed (week)"
              value={String(kpis?.completedWeek ?? 0)}
              trend="Transactions"
              tint="bg-cream"
            />
          </div>

          <Card className="p-6 border-gold/60 shadow-luxe">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-display text-xl text-navy">
                  Payment flow
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gross processing volume · last 7 days
                </p>
              </div>
              <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
                <TrendingUp className="h-3 w-3 mr-1" /> Live
              </Badge>
            </div>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={flow || []}
                  margin={{ left: -10, right: 10, top: 10 }}
                >
                  <defs>
                    <linearGradient id="pay" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="oklch(0.76 0.13 80)"
                        stopOpacity={0.55}
                      />
                      <stop
                        offset="100%"
                        stopColor="oklch(0.76 0.13 80)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(0.92 0.02 80)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="d"
                    stroke="oklch(0.5 0.04 260)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="oklch(0.5 0.04 260)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "white",
                      border: "1px solid oklch(0.91 0.02 80)",
                      borderRadius: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="v"
                    stroke="oklch(0.27 0.09 265)"
                    strokeWidth={2.5}
                    fill="url(#pay)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6 border-gold/60 shadow-luxe mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl text-navy">
                Pending Withdrawals
              </h3>
              <Badge className="rounded-full bg-gold/15 text-navy-deep border border-gold/40">
                {pendingWithdrawals.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {pendingWithdrawals.length === 0 ? (
                <p className="text-sm text-mocha">No pending withdrawals.</p>
              ) : (
                pendingWithdrawals.map((w: WithdrawalItem, i: number) => (
                  <div
                    key={w._id || i}
                    className="flex items-center justify-between p-4 border border-gold/60 rounded-xl bg-white/40 flex-wrap gap-3"
                  >
                    <div>
                      <p className="font-semibold text-navy">
                        {w.tailorName || "Tailor"}
                      </p>
                      <p className="text-xs text-mocha">
                        {new Date(w.date).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-display text-lg text-rose-600 font-bold">
                        ₹{w.amount}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={processingId === w._id}
                          className="text-rose-600 border-rose-200 hover:bg-rose-50 rounded-full"
                          onClick={() => handleWithdrawalAction(w, "reject")}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          disabled={processingId === w._id}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full"
                          onClick={() => handleWithdrawalAction(w, "approve")}
                        >
                          Approve
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-6 border-gold/60 shadow-luxe">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <h3 className="font-display text-xl text-navy">
                Transaction history
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-mocha absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={nameFilter}
                    onChange={(e) => setNameFilter(e.target.value)}
                    placeholder="Filter by name, ID, type..."
                    className="pl-8 pr-8 h-9 w-56 rounded-full bg-cream border-gold/60 text-xs"
                  />
                  {nameFilter && (
                    <button
                      onClick={() => setNameFilter("")}
                      aria-label="Clear filter"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mocha hover:text-navy"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  onClick={downloadReport}
                  variant="outline"
                  size="sm"
                  className="rounded-full gap-2 border-gold/40 text-navy hover:bg-champagne/40"
                >
                  <Download className="h-3.5 w-3.5" /> Download report
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {filteredTxns.length === 0 && (
                <p className="text-sm text-mocha">No transactions found.</p>
              )}
              {filteredTxns.map((t: any, idx: number) => (
                <div
                  key={`${t.id}-${idx}`}
                  className="grid grid-cols-2 lg:grid-cols-6 items-center gap-3 p-3 rounded-xl border border-gold/60 bg-white/40"
                >
                  <div>
                    <p className="text-sm font-medium text-navy">{t.who}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {t.id} · {new Date(t.when).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className="rounded-full bg-champagne text-navy text-[10px] w-fit">
                    {t.type}
                  </Badge>
                  <p className="text-sm font-display text-navy tabular-nums">
                    {t.amount}
                  </p>
                  <Badge
                    className={`rounded-full text-[10px] w-fit ${
                      statusTint[t.status] || "bg-gray-100"
                    }`}
                  >
                    {t.status}
                  </Badge>
                  <span className="text-[11px] text-mocha lg:col-span-1 uppercase">
                    {t.paymentMethod}
                  </span>
                  <button
                    onClick={() => setSelectedTxn(t)}
                    className="text-xs text-gold hover:underline text-right"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Dialog
            open={!!selectedTxn}
            onOpenChange={(o) => !o && setSelectedTxn(null)}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Transaction Receipt</DialogTitle>
              </DialogHeader>
              {selectedTxn && (
                <div className="space-y-3 mt-4 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-mocha">Transaction ID</span>
                    <span className="font-medium text-navy">
                      {selectedTxn.id}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-mocha">Participant</span>
                    <span className="font-medium text-navy">
                      {selectedTxn.who}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-mocha">Amount</span>
                    <span className="font-medium text-navy">
                      {selectedTxn.amount}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-mocha">Payment Method</span>
                    <span className="font-medium uppercase text-navy">
                      {selectedTxn.paymentMethod}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-mocha">Status</span>
                    <Badge className={statusTint[selectedTxn.status]}>
                      {selectedTxn.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-mocha">Date</span>
                    <span className="text-navy">
                      {new Date(selectedTxn.when).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </PageShell>
      </div>
    </>
  );
}

function Stat({ icon, label, value, trend, tint }: any) {
  return (
    <Card className={`p-5 border-0 shadow-luxe ${tint}`}>
      {icon}
      <p className="text-[10px] uppercase tracking-[0.22em] mt-3 opacity-75">
        {label}
      </p>
      <p className="font-display text-2xl mt-1">{value}</p>
      <p className="text-[11px] mt-1 opacity-70">{trend}</p>
    </Card>
  );
}
