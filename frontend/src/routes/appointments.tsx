import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft, ChevronRight, Calendar as CalIcon,
  Ruler, Scissors, PackageCheck, Sparkles, Coffee, Clock, Loader2, AlertCircle,
} from "lucide-react";

import api from "@/lib/api";

export const Route = createFileRoute("/appointments")({ component: Appointments });

type Appt = {
  time: string;
  customer: string;
  service: string;
  garment: string;
  status: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
};

const formatApptStatus = (raw?: string): string => {
  const s = (raw || "").toLowerCase();
  switch (s) {
    case "confirmed": return "Confirmed";
    case "acknowledged": return "Acknowledged";
    case "pending": return "Pending";
    case "in-progress": return "In Progress";
    case "hold": return "On Hold";
    case "delayed": return "Delayed";
    case "completed": return "Completed";
    case "handed_over": return "Handed Over";
    case "cancelled": return "Cancelled";
    default: return raw || "Pending";
  }
};

// Moved workQueue into component state

function Appointments() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  
  const [displayMonth, setDisplayMonth] = useState(currentMonth);
  const [displayYear, setDisplayYear] = useState(currentYear);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  const [allAppts, setAllAppts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAppts, setSelectedAppts] = useState<Appt[]>([]);
  const [tomorrow, setTomorrow] = useState<Appt[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [busyDays, setBusyDays] = useState<number[]>([]);
  const [trialDays, setTrialDays] = useState<number[]>([]);
  const [deliveryDays, setDeliveryDays] = useState<number[]>([]);
  const [leaveDays] = useState<number[]>([]);

  const [stats, setStats] = useState({
    pendingMeasurements: 0,
    underStitching: 0,
    upcomingDeliveries: 0,
    consultations: 0
  });

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get('/bookings/tailor');
      const allBookings = res.data;
      
      const formatLocalISODate = (d: Date) => {
        return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
      };

      const tmrDate = new Date();
      tmrDate.setDate(tmrDate.getDate() + 1);
      const tomStr = formatLocalISODate(tmrDate);

      const mapBooking = (b: any): Appt => {
        let icon = Ruler;
        let tint = "bg-gradient-cream";
        if (b.workType === 'alteration') {
           icon = Scissors;
           tint = "bg-gradient-gold";
        } else if (b.dressType?.toLowerCase().includes('consultation')) {
           icon = Sparkles;
           tint = "bg-gradient-luxe text-primary-foreground";
        } else {
           icon = PackageCheck;
           tint = "bg-gradient-rose";
        }
        return {
          time: b.timeSlot,
          customer: b.customer?.name || "Customer",
          service: b.dressType,
          garment: b.workType,
          status: formatApptStatus(b.status),
          icon,
          tint
        } as Appt;
      };

      setAllAppts(allBookings);

      setTomorrow(allBookings.filter((b: any) => b.date && formatLocalISODate(new Date(b.date)) === tomStr).map(mapBooking));

      // Stats calculation
      let pending = 0;
      let stitching = 0;
      let deliveries = 0;
      let consultations = 0;

      allBookings.forEach((b: any) => {
        if (!b.measurements || b.measurements.length === 0) pending++;
        if (b.status === 'in-progress') stitching++;
        if (b.status === 'completed') deliveries++;
        if (b.dressType?.toLowerCase().includes('consultation')) consultations++;
      });
      
      setStats({
        pendingMeasurements: pending,
        underStitching: stitching,
        upcomingDeliveries: deliveries,
        consultations
      });

    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to load schedule and appointments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    // Update selected appointments whenever selectedDate or allAppts changes
    const formatLocalISODate = (d: Date) => {
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    };
    
    const selStr = formatLocalISODate(selectedDate);
    const mapped = allAppts.filter((b: any) => b.date && formatLocalISODate(new Date(b.date)) === selStr).map(b => {
      let icon = Ruler;
      let tint = "bg-gradient-cream";
      if (b.workType === 'alteration') {
          icon = Scissors;
          tint = "bg-gradient-gold";
      } else if (b.dressType?.toLowerCase().includes('consultation')) {
          icon = Sparkles;
          tint = "bg-gradient-luxe text-primary-foreground";
      } else {
          icon = PackageCheck;
          tint = "bg-gradient-rose";
      }
      return {
        time: b.timeSlot,
        customer: b.customer?.name || "Customer",
        service: b.dressType,
        garment: b.workType,
        status: formatApptStatus(b.status),
        icon,
        tint
      } as Appt;
    }).filter(a => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return a.customer.toLowerCase().includes(q) || (a.service || "").toLowerCase().includes(q) || (a.garment || "").toLowerCase().includes(q);
    });
    setSelectedAppts(mapped);
  }, [selectedDate, allAppts, searchTerm]);

  useEffect(() => {
    // Mark busy days based on the currently displayed month
    const currentMonthBookings = allAppts.filter((b: any) => {
      if (!b.date) return false;
      const bd = new Date(b.date);
      return bd.getMonth() === displayMonth && bd.getFullYear() === displayYear;
    });
    
    const busy = currentMonthBookings.map((b: any) => new Date(b.date).getDate());
    setBusyDays([...new Set(busy)] as number[]);
    
    // For trial and delivery days, you can define logic if needed based on status
    const trials = currentMonthBookings.filter((b: any) => b.status === 'in-progress').map((b: any) => new Date(b.date).getDate());
    const deliveries = currentMonthBookings.filter((b: any) => b.status === 'completed').map((b: any) => new Date(b.date).getDate());
    setTrialDays([...new Set(trials)] as number[]);
    setDeliveryDays([...new Set(deliveries)] as number[]);
  }, [displayMonth, displayYear, allAppts]);

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  
  const goToPrevMonth = () => {
    setDisplayMonth((prev) => {
      if (prev === 0) {
        setDisplayYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  };

  const goToNextMonth = () => {
    setDisplayMonth((prev) => {
      if (prev === 11) {
        setDisplayYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  };

  const isCurrentMonth = displayMonth === currentMonth && displayYear === currentYear;
  
  const firstDay = new Date(displayYear, displayMonth, 1).getDay();
  const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
  
  const totalCells = (firstDay + daysInMonth) > 35 ? 42 : 35;
  const calendarCells = Array.from({ length: totalCells }, (_, i) => i - firstDay + 1);

  return (
    <PageShell title="Schedule" subtitle="Your atelier diary — appointments, fittings, and daily work queue." searchQuery={searchTerm} onSearchChange={setSearchTerm} searchPlaceholder="Search customer, service...">
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-mocha gap-2">
          <Loader2 className="h-7 w-7 animate-spin text-gold" />
          <p className="text-sm">Loading schedule & appointments...</p>
        </div>
      ) : error ? (
        <Card className="p-6 border-rose-300 bg-rose-50 text-rose-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button size="sm" variant="outline" onClick={fetchBookings}>Retry</Button>
        </Card>
      ) : (
      <>
      {/* Daily Work Queue */}
      <div className="grid md:grid-cols-4 gap-4">
        {[
          { label: "Pending Measurements", count: stats.pendingMeasurements, icon: Ruler, tint: "bg-gradient-rose" },
          { label: "Under Stitching", count: stats.underStitching, icon: Scissors, tint: "bg-gradient-gold" },
          { label: "Upcoming Deliveries", count: stats.upcomingDeliveries, icon: PackageCheck, tint: "bg-gradient-cream" },
          { label: "Consultations", count: stats.consultations, icon: Sparkles, tint: "bg-gradient-luxe text-primary-foreground" },
        ].map((c) => (
          <Card key={c.label} className={`p-5 border-0 shadow-luxe ${c.tint}`}>
            <div className="flex items-center justify-between">
              <c.icon className="h-5 w-5 opacity-80" />
              <Badge variant="outline" className="rounded-full text-[9px] bg-background/40 border-0">Total</Badge>
            </div>
            <p className="font-display text-3xl mt-3">{c.count}</p>
            <p className="text-xs mt-1 opacity-80">{c.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
        {/* Calendar — schedule overview */}
        <Card className="p-6 border-gold/60 shadow-luxe">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <CalIcon className="h-5 w-5 text-mocha" />
              <h3 className="font-display text-xl text-navy">{monthNames[displayMonth]} {displayYear}</h3>
            </div>
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" className="rounded-full" onClick={goToPrevMonth}><ChevronLeft className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="rounded-full" onClick={goToNextMonth}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {["S","M","T","W","T","F","S"].map((d, i) => (
              <div key={i} className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((d, i) => {
              const isToday = isCurrentMonth && d === todayDate;
              const inMonth = d > 0 && d <= daysInMonth;
              const busy = busyDays.includes(d);
              const trial = trialDays.includes(d);
              const delivery = deliveryDays.includes(d);
              const leave = leaveDays.includes(d);
              const isSelected = selectedDate.getDate() === d && selectedDate.getMonth() === displayMonth && selectedDate.getFullYear() === displayYear;
              return (
                <div
                  key={i}
                  onClick={() => inMonth && setSelectedDate(new Date(displayYear, displayMonth, d))}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm relative transition ${inMonth ? 'cursor-pointer' : ''}
                    ${isSelected ? "bg-gradient-luxe text-primary-foreground shadow-luxe ring-2 ring-offset-1 ring-gold" :
                      isToday ? "bg-secondary text-navy" :
                      leave ? "bg-terracotta/15 text-terracotta" :
                      busy ? "bg-champagne/70 text-navy" :
                      inMonth ? "hover:bg-secondary/60 text-navy" : "text-muted-foreground/40"}`}
                >
                  {inMonth ? d : ""}
                  <div className="flex gap-0.5 mt-0.5">
                    {trial && <span className={`h-1 w-1 rounded-full ${isSelected ? 'bg-cream' : 'bg-gold'}`} />}
                    {delivery && <span className={`h-1 w-1 rounded-full ${isSelected ? 'bg-cream' : 'bg-terracotta'}`} />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 mt-5 text-[10px] uppercase tracking-wider text-mocha/70">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-champagne" />Busy</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" />Trial fitting</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-terracotta" />Delivery</span>
            <span className="flex items-center gap-1.5"><Coffee className="h-3 w-3 text-terracotta" />Leave day</span>
          </div>
        </Card>

        {/* Appointments for selected date */}
        <Card className="p-6 border-gold/60 shadow-luxe bg-gradient-soft">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg text-navy">
                {selectedDate.toDateString() === now.toDateString() ? "Today's appointments" : "Appointments"}
              </h3>
              <p className="text-xs text-muted-foreground">{dayNames[selectedDate.getDay()]}, {selectedDate.getDate()} {monthNames[selectedDate.getMonth()]}</p>
            </div>
            <Badge className="rounded-full bg-gradient-gold text-navy-deep">{selectedAppts.length}</Badge>
          </div>
          <div className="mt-5 space-y-2 max-h-[420px] overflow-auto pr-2">
            {selectedAppts.length === 0 ? (
              <div className="h-32 rounded-2xl bg-white/50 border border-gold/20 flex flex-col items-center justify-center text-mocha/60">
                <Coffee className="h-6 w-6 mb-2 opacity-50" />
                <p className="text-sm">No appointments scheduled</p>
              </div>
            ) : (
              selectedAppts.map((a, idx) => (
                <div key={idx} className="flex items-stretch gap-3">
                  <div className="w-14 flex flex-col items-center justify-center text-xs">
                    <span className="font-display text-base text-navy">{a.time}</span>
                  </div>
                  <div className={`flex-1 rounded-xl p-3 shadow-luxe ${a.tint}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{a.customer}</p>
                        <p className="text-[11px] opacity-80 flex items-center gap-1 mt-0.5">
                          <a.icon className="h-3 w-3" /> {a.service}
                        </p>
                        <p className="text-[11px] opacity-70 mt-0.5">{a.garment}</p>
                      </div>
                      <Badge variant="outline" className="rounded-full text-[9px] bg-background/40 border-0 shrink-0">{a.status}</Badge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Tomorrow's appointments */}
      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-navy" />
            <h3 className="font-display text-lg text-navy">Tomorrow's appointments</h3>
          </div>
          <Badge variant="outline" className="rounded-full border-gold/60 text-[10px]">{tomorrow.length} scheduled</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Time</th>
                <th className="text-left px-4 py-3 font-medium">Customer</th>
                <th className="text-left px-4 py-3 font-medium">Service</th>
                <th className="text-left px-4 py-3 font-medium">Garment</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {tomorrow.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-mocha/60">
                    No appointments scheduled for tomorrow
                  </td>
                </tr>
              ) : (
                tomorrow.map((a, idx) => (
                  <tr key={`${a.time}-${idx}`} className="border-t border-gold/40 hover:bg-secondary/40 transition">
                    <td className="px-4 py-3 font-display text-navy">{a.time}</td>
                    <td className="px-4 py-3 font-medium">{a.customer}</td>
                    <td className="px-4 py-3 text-muted-foreground flex items-center gap-2">
                      <a.icon className="h-3.5 w-3.5" /> {a.service}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{a.garment}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="rounded-full text-[10px] border-gold/70">{a.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
      </>
      )}
    </PageShell>
  );
}






