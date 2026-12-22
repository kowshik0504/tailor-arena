import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CalendarDays, Clock, AlertCircle, User, Scissors,
  CreditCard, FileText, Image, Tag, ArrowLeft, Loader2, Printer, Check, RefreshCw,
} from "lucide-react";
import api, { assetUrl } from "@/lib/api";

export const Route = createFileRoute("/customer/order/$id")({
  component: CustomerOrderDetails,
});

function CustomerOrderDetails() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchBooking = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/bookings/${id}`);
      setBooking(res.data);
    } catch (err: any) {
      console.error("Failed to fetch booking:", err);
      setError(err.response?.data?.message || "Failed to load booking details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  if (loading) {
    return (
      <PageShell title="Loading..." subtitle="Fetching your booking details">
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-gold mb-4" />
          <p className="text-mocha">Loading booking details...</p>
        </div>
      </PageShell>
    );
  }

  if (error || !booking) {
    return (
      <PageShell title="Booking Not Found" subtitle="We couldn't find this booking.">
        <Card className="max-w-lg mx-auto p-8 text-center border-border shadow-luxe">
          <AlertCircle className="h-12 w-12 text-terracotta mx-auto mb-4" />
          <h2 className="font-display text-xl text-navy mb-2">Booking Not Found</h2>
          <p className="text-mocha text-sm mb-6">{error || "The booking you're looking for doesn't exist or you don't have access to it."}</p>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="outline"
              className="border-navy/20 text-navy"
              onClick={() => navigate({ to: "/customer" })}
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
            </Button>
            {error && (
              <Button
                className="bg-gradient-navy text-cream"
                onClick={fetchBooking}
              >
                <RefreshCw className="h-4 w-4 mr-2" /> Retry
              </Button>
            )}
          </div>
        </Card>
      </PageShell>
    );
  }

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    acknowledged: "bg-blue-100 text-blue-800",
    confirmed: "bg-emerald-100 text-emerald-800",
    completed: "bg-green-100 text-green-800",
    handed_over: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-rose-100 text-rose-800",
    hold: "bg-orange-100 text-orange-800",
    delayed: "bg-amber-100 text-amber-800",
    "in-progress": "bg-indigo-100 text-indigo-800",
  };

  const priorityColors: Record<string, string> = {
    Normal: "bg-secondary text-secondary-foreground",
    High: "bg-amber-100 text-amber-800",
    VIP: "bg-gradient-gold text-navy-deep",
  };

  const formattedDate = booking.date
    ? new Date(booking.date).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  const tailorId = booking.tailor?._id || booking.tailor?.id || "";
  const tailorName =
    booking.tailor?.shopName ||
    booking.tailor?.user?.name ||
    "Tailor";

  const statusLabel = (booking.status || "pending")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());

  const totalAmount = Number(booking.amount || 0);
  const advancePaid = typeof booking.baseAmountPaid === "number" ? booking.baseAmountPaid : 0;
  const remainingAmount = Math.max(0, totalAmount - advancePaid);
  const designImgUrl = assetUrl(booking.designImg);

  const handleCancelBooking = async () => {
    setCancelling(true);
    setActionError(null);
    try {
      await api.put(`/bookings/${id}/cancel`);
      setBooking((prev: any) => (prev ? { ...prev, status: "cancelled" } : prev));
      setConfirmCancel(false);
    } catch (err: any) {
      console.error("Cancel error:", err);
      setActionError(err.response?.data?.message || "Failed to cancel booking.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <PageShell title="Booking Details" subtitle={`Order #${booking.orderId || booking._id?.slice(-8).toUpperCase()}`}>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Print Only Invoice Header */}
        <div className="hidden print:block text-center space-y-1 mb-8 pt-8">
          <h1 className="font-display text-3xl text-navy font-bold tracking-[0.15em] mb-3">INVOICE</h1>
          <p className="text-xs text-mocha uppercase tracking-widest">{booking.tailor?.shopName || "TAILOR ARENA"}</p>
          <p className="text-sm text-navy mt-1">Order #{booking.orderId || booking._id?.slice(-8).toUpperCase()}</p>
          <p className="text-[10px] text-mocha">Printed on {new Date().toLocaleDateString()}</p>
        </div>

        {/* Back button */}
        <Button
          variant="ghost"
          className="print:hidden text-mocha hover:text-navy -ml-2"
          onClick={() => navigate({ to: "/customer/orders" })}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to My Bookings
        </Button>

        {/* Status banner */}
        <Card className="p-5 border-gold/60 shadow-luxe flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-luxe flex items-center justify-center">
              <Scissors className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-display text-xl text-navy">{booking.dressType}</h2>
              <p className="text-xs text-mocha capitalize">{booking.workType || "stitching"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {booking.priority && booking.priority !== "Normal" && (
              <Badge className={`rounded-full ${priorityColors[booking.priority] || ""}`}>
                {booking.priority}
              </Badge>
            )}
            <Badge className={`rounded-full ${statusColors[booking.status] || "bg-secondary text-secondary-foreground"}`}>
              {statusLabel}
            </Badge>
          </div>
        </Card>

        {/* Main details */}
        <Card className="p-6 border-gold/60 shadow-luxe">
          <h3 className="font-display text-lg text-navy mb-5">Booking Information</h3>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Tailor</p>
                <p className="font-medium text-navy">{tailorName}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0">
                <CalendarDays className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Appointment Date</p>
                <p className="font-medium text-navy">{formattedDate}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Time Slot</p>
                <p className="font-medium text-navy">{booking.timeSlot || "—"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0">
                <Tag className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Priority</p>
                <p className="font-medium text-navy">{booking.priority || "Normal"}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Payment details */}
        <Card className="p-6 border-gold/60 shadow-luxe print:shadow-none print:border-0 print:p-0">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display text-lg text-navy flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600 print:hidden" /> Payment Breakdown
            </h3>
            <Button size="sm" variant="outline" className="text-xs h-7 rounded-full print:hidden" onClick={() => window.print()}>
              <Printer className="h-3 w-3 mr-1" /> Print / Download
            </Button>
          </div>
          <div className="grid sm:grid-cols-2 gap-6 print:grid-cols-2">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0 print:hidden">
                <CreditCard className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Total Amount</p>
                <p className="font-display text-xl text-navy">₹{totalAmount}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0 print:hidden">
                <CreditCard className="h-4 w-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-600 mb-1">Advance Paid</p>
                <p className="font-display text-xl text-emerald-600">₹{advancePaid}</p>
                <p className="text-xs text-mocha">{advancePaid > 0 ? "Online" : "No advance"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-gold/20 pt-4">
              <div className="h-9 w-9 rounded-lg bg-rose-50 flex items-center justify-center shrink-0 print:hidden">
                <CreditCard className="h-4 w-4 text-rose-600" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-rose-600 mb-1">Remaining Balance</p>
                <p className="font-display text-xl text-rose-600">₹{remainingAmount}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-gold/20 pt-4">
              <div className="h-9 w-9 rounded-lg bg-champagne/50 flex items-center justify-center shrink-0 print:hidden">
                <Check className="h-4 w-4 text-navy" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">Payment Status</p>
                <Badge className={`rounded-full ${booking.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {(booking.paymentStatus || "pending").replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}
                </Badge>
                {booking.paymentStatus === "paid" && booking.paymentMethod && (
                  <p className="text-xs text-mocha mt-1">Paid via {booking.paymentMethod.toUpperCase()}</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Cash Rejected Banner */}
        {booking.cashRequestStatus === "rejected" && (
          <Card className="p-5 border-rose-200 bg-rose-50 shadow-sm animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-lg text-rose-800">Cash Payment Declined</h3>
                <p className="text-sm text-rose-700/90 mt-1 mb-4">
                  The tailor reported that they did not receive the cash payment from you by hand. Would you like to pay the remaining balance online or chat with the tailor to resolve this?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm"
                    onClick={() => navigate({ to: "/customer/dummy-payment", search: { orderId: booking._id, amount: String(remainingAmount), method: "online" } })}
                  >
                    Pay Remaining Online
                  </Button>
                  <Button
                    size="sm"
                    className="bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl shadow-sm"
                    onClick={() => navigate({ to: "/customer/dummy-payment", search: { orderId: booking._id, amount: String(remainingAmount), method: "cash" } })}
                  >
                    Request Cash Again
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-rose-200 text-rose-700 hover:bg-rose-100 rounded-xl"
                    onClick={() => navigate({ to: "/customer/chat", search: tailorId ? { tailorId } : undefined })}
                  >
                    Chat with Tailor
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Online Rejected Banner */}
        {booking.onlinePaymentStatus === "rejected" && (
          <Card className="p-5 border-rose-200 bg-rose-50 shadow-sm animate-in fade-in slide-in-from-top-2 mt-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-lg text-rose-800">Online Payment Declined</h3>
                <p className="text-sm text-rose-700/90 mt-1 mb-4">
                  The tailor reported that they did not receive your online payment. Would you like to try paying online again or chat with the tailor to resolve this?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm"
                    onClick={() => navigate({ to: "/customer/dummy-payment", search: { orderId: booking._id, amount: String(remainingAmount), method: "online" } })}
                  >
                    Try Online Payment Again
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-rose-200 text-rose-700 hover:bg-rose-100 rounded-xl"
                    onClick={() => navigate({ to: "/customer/chat", search: tailorId ? { tailorId } : undefined })}
                  >
                    Chat with Tailor
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Design image */}
        {designImgUrl && !booking.designImg.includes("linear-gradient") && (
          <Card className="p-6 border-gold/60 shadow-luxe">
            <h3 className="font-display text-lg text-navy mb-4 flex items-center gap-2">
              <Image className="h-5 w-5 text-mocha" /> Reference Design
            </h3>
            <div className="rounded-xl overflow-hidden border border-gold/30 inline-block">
              <img src={designImgUrl} alt="Reference design" className="max-h-64 object-cover" />
            </div>
          </Card>
        )}

        {/* Notes */}
        {booking.notes && (
          <Card className="p-6 border-gold/60 shadow-luxe">
            <h3 className="font-display text-lg text-navy mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-mocha" /> Additional Notes
            </h3>
            <p className="text-navy bg-cream/30 p-4 rounded-xl border border-border whitespace-pre-wrap">
              {booking.notes}
            </p>
          </Card>
        )}

        {/* Measurements */}
        {booking.measurements && booking.measurements.length > 0 && (
          <Card className="p-6 border-gold/60 shadow-luxe">
            <h3 className="font-display text-lg text-navy mb-4">Measurements</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {booking.measurements.map((m: any, i: number) => (
                <div key={i} className="bg-cream/30 p-3 rounded-xl border border-border">
                  <p className="text-[11px] uppercase tracking-wider text-mocha mb-1">{m.label}</p>
                  <p className="font-medium text-navy">{m.v || "—"}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Timestamps */}
        <Card className="p-5 border-gold/60 shadow-luxe bg-gradient-soft">
          <div className="flex flex-wrap gap-8 text-xs text-mocha">
            {booking.createdAt && (
              <div>
                <span className="uppercase tracking-wider">Booked On:</span>{" "}
                <span className="text-navy font-medium">
                  {new Date(booking.createdAt).toLocaleDateString("en-US", {
                    year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </span>
              </div>
            )}
            {booking.updatedAt && booking.updatedAt !== booking.createdAt && (
              <div>
                <span className="uppercase tracking-wider">Last Updated:</span>{" "}
                <span className="text-navy font-medium">
                  {new Date(booking.updatedAt).toLocaleDateString("en-US", {
                    year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </span>
              </div>
            )}
          </div>
        </Card>

        {actionError && (
          <Card className="p-4 border-rose-200 bg-rose-50 text-rose-700 text-sm flex items-center gap-2 print:hidden">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </Card>
        )}

        {confirmCancel && (
          <Card className="p-5 border-rose-200 bg-rose-50 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div>
              <p className="font-display text-navy text-base">Cancel this booking?</p>
              <p className="text-xs text-rose-700">This will release your appointment slot and notify the tailor.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setConfirmCancel(false)} disabled={cancelling}>
                Keep Booking
              </Button>
              <Button size="sm" className="rounded-xl bg-rose-600 text-white hover:bg-rose-700" onClick={handleCancelBooking} disabled={cancelling}>
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </Button>
            </div>
          </Card>
        )}

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-4 print:hidden">
          <Button
            variant="outline"
            className="flex-1 border-navy/20 text-navy h-12 rounded-xl"
            onClick={() => navigate({ to: "/customer" })}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
          </Button>
          {tailorId && (
            <Button
              variant="outline"
              className="flex-1 border-gold/60 text-navy h-12 rounded-xl"
              onClick={() => navigate({ to: "/customer/chat", search: { tailorId } })}
            >
              Chat with Tailor
            </Button>
          )}
          {(booking.status === "pending" || booking.status === "confirmed") && !confirmCancel && (
            <Button
              variant="outline"
              className="flex-1 border-rose-200 text-rose-600 hover:bg-rose-50 h-12 rounded-xl"
              onClick={() => setConfirmCancel(true)}
            >
              Cancel Booking
            </Button>
          )}
        </div>
      </div>
    </PageShell>
  );
}
