import { SidebarTrigger } from "@/components/ui/sidebar";
import { useEffect, useState } from "react";
import { Search, Bell, LogOut, Crown, ChevronLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouterState, useNavigate, Link } from "@tanstack/react-router";
import { roleFromPath, roleMeta } from "@/lib/role";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { formatTime } from "@/lib/format";
import { Logo } from "./Logo";

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function TopBar({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
}: {
  title: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const role = roleFromPath(pathname);
  const meta = roleMeta[role];
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const getStorageKey = () => role === "admin" ? "admin_notifications" : role === "tailor" ? "tailor_notifications" : "customer_notifications";

  const getViewedKey = () => role === "admin" ? "admin_viewed" : role === "tailor" ? "tailor_viewed" : "customer_viewed";

  const [localSearch, setLocalSearch] = useState("");
  const [notifications, setNotifications] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const cached = safeJsonParse<any[] | null>(localStorage.getItem(getStorageKey()), null);
      let viewed = safeJsonParse<Record<string, number>>(localStorage.getItem(getViewedKey()), {});
      if (Array.isArray(viewed)) viewed = {}; // Handle previous array migration
      
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      
      if (Array.isArray(cached)) {
        return cached.filter((n: any) => {
          if (viewed[n.id]) {
            if (Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS) return false;
            n.read = true;
            return true;
          }
          n.read = false;
          return true;
        });
      }
    }
    
    // Default system alerts for admin if none exist
    if (role === "admin") {
      let viewed = typeof window !== "undefined"
        ? safeJsonParse<Record<string, number>>(localStorage.getItem(getViewedKey()), {})
        : {};
      if (Array.isArray(viewed)) viewed = {};
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      
      return [
        { id: "admin_1", title: "New tailor registration", message: "Maison Aarav (Mumbai) — awaiting initial review", time: "8m", type: "verification" },
        { id: "admin_2", title: "Verification request", message: "Studio Kavya uploaded GST & shop photos", time: "1h", type: "verification" },
        { id: "admin_3", title: "Suspicious activity", message: "Multiple chargebacks on TX-9817 — House of Couture", time: "2h", type: "alert" },
        { id: "admin_4", title: "Payment failure", message: "Subscription renewal failed for 6 tailors", time: "3h", type: "alert" },
        { id: "admin_5", title: "Freemium expiring", message: "5 freemium tailor trials end today", time: "Today", type: "alert" }
      ].map(n => ({ ...n, read: !!viewed[n.id] })).filter((n: any) => !(viewed[n.id] && Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS));
    }
    return [];
  });

  useEffect(() => {
    const handleStorage = () => {
      const cached = safeJsonParse<any[] | null>(localStorage.getItem(getStorageKey()), null);
      let viewed = safeJsonParse<Record<string, number>>(localStorage.getItem(getViewedKey()), {});
      if (Array.isArray(viewed)) viewed = {};
      if (Array.isArray(cached)) {
        setNotifications(cached.filter((n: any) => !viewed[n.id]));
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [role]);

  useEffect(() => {
    if (!user) return;
    
    const fetchNotifs = () => {
      let viewed = safeJsonParse<Record<string, number>>(localStorage.getItem(getViewedKey()), {});
      if (Array.isArray(viewed)) viewed = {};
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

      if (role === "tailor") {
        api.get('/bookings/tailor').then(res => {
          const newNotifs: any[] = [];
          
          res.data.forEach((o: any) => {
            const updateTime = new Date(o.updatedAt || o.createdAt).getTime();
            
            if (o.cashRequestStatus === 'pending' && o.paymentMethod === 'cash') {
              newNotifs.push({
                id: `${o._id}_cash_${updateTime}`,
                title: "Cash Payment Verification",
                message: `${o.customer?.name || 'Customer'} requested to pay ₹${o.amount - (o.baseAmountPaid || 0)} via CASH. Verify for TA-${o._id.slice(-6).toUpperCase()}.`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "payment"
              });
            } else if (o.onlinePaymentStatus === 'pending') {
              newNotifs.push({
                id: `${o._id}_online_${updateTime}`,
                title: "Online Payment Verification",
                message: `${o.customer?.name || 'Customer'} paid ₹${o.amount - (o.baseAmountPaid || 0)} via ${(o.paymentMethod || 'online').toUpperCase()}. Verify for ${o.orderId || `TA-${o._id.slice(-6).toUpperCase()}`}.`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "payment"
              });
            } else if (o.cashRequestStatus === 'pending') {
              const isDeliveryToday = o.deliveryDate ? new Date(o.deliveryDate).toDateString() === new Date().toDateString() : false;
              newNotifs.push({
                id: `${o._id}_cash_${updateTime}`,
                title: isDeliveryToday ? "🚨 Handover Day: Cash Collection" : "Cash Handover Pending",
                message: isDeliveryToday 
                  ? `TODAY IS HANDOVER DAY: You must receive ₹${o.amount - (o.baseAmountPaid || 0)} cash from ${o.customer?.name || 'Customer'} for ${o.orderId || `TA-${o._id.slice(-6).toUpperCase()}`}. Please confirm when you receive it!`
                  : `${o.customer?.name || 'Customer'} requested to pay ₹${o.amount - (o.baseAmountPaid || 0)} via CASH. Verify for ${o.orderId || `TA-${o._id.slice(-6).toUpperCase()}`}.`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "payment"
              });
            }
            const statusLower = (o.status || "").toLowerCase();
            if (statusLower === "pending" || statusLower === "new") {
              newNotifs.push({
                id: `${o._id}_new_${updateTime}`,
                title: "New Booking Request",
                message: `${o.customer?.name || 'Customer'} requested a new booking.`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "booking"
              });
            }
          });

          const validNotifs = newNotifs.filter(n => {
            if (viewed[n.id]) {
              if (Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS) return false;
              n.read = true;
              return true;
            }
            n.read = false;
            return true;
          });
          
          setNotifications(prev => {
            const existingIds = new Set(prev.map(n => n.id));
            const trulyNew = validNotifs.filter(n => !existingIds.has(n.id));
            if (trulyNew.length > 0) {
              const updated = [...trulyNew, ...prev].filter(n => !(viewed[n.id] && Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS));
              localStorage.setItem(getStorageKey(), JSON.stringify(updated));
              return updated;
            }
            return prev.filter(n => !(viewed[n.id] && Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS));
          });
        }).catch(console.error);
      } else if (role === "customer") {
        api.get('/bookings/customer').then(res => {
          const updates = res.data
            .filter((o: any) => o.cashRequestStatus === 'approved' || o.cashRequestStatus === 'rejected')
            .map((o: any) => {
              const updateTime = new Date(o.updatedAt || o.createdAt).getTime();
              return {
                id: `${o._id}_cash_update_${o.cashRequestStatus}_${updateTime}`,
                title: o.cashRequestStatus === 'approved' ? "Payment Received" : "Payment Declined",
                message: o.cashRequestStatus === 'approved' 
                  ? `${o.tailor?.user?.name || 'Your tailor'} confirmed receiving your cash payment of ₹${o.amount - (o.baseAmountPaid || 0)}.`
                  : `${o.tailor?.user?.name || 'Your tailor'} declined the cash handover request.`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "payment_update"
              };
            });
            
          const acceptedReqs = res.data
            .filter((o: any) => o.status === 'confirmed' && o.amount === 0)
            .map((o: any) => {
              const updateTime = new Date(o.updatedAt || o.createdAt).getTime();
              return {
                id: `${o._id}_req_accepted`,
                title: "Design Request Accepted",
                message: `${o.tailor?.user?.name || 'A tailor'} accepted your design request. Tap to start chatting!`,
                time: formatTime(updateTime),
                orderId: o._id,
                type: "alert",
                link: `/customer/chat?tailorId=${o.tailor?._id || o.tailor?.id}`
              };
            });
            
          const allUpdates = [...updates, ...acceptedReqs];
          
          const validUpdates = allUpdates.filter((n: any) => {
            if (viewed[n.id]) {
              if (Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS) return false;
              n.read = true;
              return true;
            }
            n.read = false;
            return true;
          });

          setNotifications(prev => {
            const existingIds = new Set(prev.map(n => n.id));
            const trulyNew = validUpdates.filter((n: any) => !existingIds.has(n.id));
            if (trulyNew.length > 0) {
              const updated = [...trulyNew, ...prev].filter(n => !(viewed[n.id] && Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS));
              localStorage.setItem(getStorageKey(), JSON.stringify(updated));
              return updated;
            }
            return prev.filter(n => !(viewed[n.id] && Date.now() - viewed[n.id] > TWENTY_FOUR_HOURS));
          });
        }).catch(console.error);
      }
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 10000);
    return () => clearInterval(interval);
  }, [role, user]);

  const markAsRead = () => {
    if (notifications.length === 0) return;
    
    let viewed = safeJsonParse<Record<string, number>>(localStorage.getItem(getViewedKey()), {});
    if (Array.isArray(viewed)) viewed = {};
    
    let changed = false;
    notifications.forEach(n => {
      if (!viewed[n.id]) {
        viewed[n.id] = Date.now();
        changed = true;
      }
    });
    
    if (changed) {
      localStorage.setItem(getViewedKey(), JSON.stringify(viewed));
      const updated = notifications.map(n => ({ ...n, read: true }));
      setNotifications(updated);
      localStorage.setItem(getStorageKey(), JSON.stringify(updated));
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const accountName = user?.name || (role === "admin" ? "Super Admin" : role === "customer" ? "Riya Malhotra" : "Aarav Kapoor");
  const initials = accountName.split(" ").filter(Boolean).map(n => n[0]).join("").slice(0, 2).toUpperCase() || "TA";

  const signOut = () => {
    logout();
    navigate({ to: "/login" } as any);
  };

  const isHome = pathname === meta.homePath || pathname === meta.homePath + "/";

  const handleNotificationSelect = (n: any) => {
    markAsRead();
    if (n.link) {
      navigate({ to: n.link as any });
    } else if (role === "admin") {
      navigate({ to: n.type === "verification" ? "/admin/verifications" : "/admin/notifications" });
    } else if (n.type === "payment" || n.type === "payment_update") {
      navigate({ to: role === "customer" ? "/customer/notifications" : "/wallet", search: { highlight: n.orderId } } as any);
    } else if (n.orderId) {
      navigate({ to: role === "customer" ? `/customer/order/${n.orderId}` : `/order/${n.orderId}` } as any);
    } else {
      navigate({ to: role === "customer" ? "/customer/notifications" : "/notifications" } as any);
    }
  };

  return (
    <header className="sticky top-0 z-30 glass border-b border-border/50 print:hidden">
      <div className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3">
        <SidebarTrigger className="text-muted-foreground shrink-0" />
        
        {!isHome && (
          <button 
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center justify-center h-8 w-8 rounded-full bg-secondary/40 hover:bg-secondary text-navy transition-colors border border-border/60 shadow-sm shrink-0"
            title="Go Back"
            aria-label="Go Back"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden lg:flex h-9 w-9 rounded-xl bg-cream gold-border items-center justify-center shadow-luxe shrink-0">
            <Logo size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-xl text-navy leading-tight truncate">{title}</h1>
            {subtitle && <p className="hidden md:block text-xs text-muted-foreground truncate">{subtitle}</p>}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder || "Search…"}
              value={onSearchChange ? (searchQuery ?? "") : localSearch}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                if (onSearchChange) onSearchChange(e.target.value);
                else setLocalSearch(e.target.value);
              }}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (!onSearchChange && e.key === "Enter" && localSearch.trim()) {
                  const target =
                    role === "admin"
                      ? "/admin/users"
                      : role === "customer"
                        ? "/customer/discover"
                        : "/orders";
                  navigate({ to: target as any });
                }
              }}
              className="pl-9 w-48 lg:w-64 bg-background/60 border-border/60 rounded-full h-9"
            />
          </div>

          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-navy text-[10px] uppercase tracking-[0.22em]">
            <Crown className="h-3 w-3 text-gold" />
            {meta.label}
          </div>

          <DropdownMenu onOpenChange={(open) => { if(!open) markAsRead(); }}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
                className="relative h-9 w-9 rounded-full bg-secondary/70 flex items-center justify-center border border-border/60 hover:bg-accent transition"
              >
                <Bell className="h-4 w-4 text-navy" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 animate-pulse border border-cream" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-2xl w-80 p-0 overflow-hidden border-gold/40 shadow-luxe">
              <div className="bg-gradient-soft border-b border-gold/20 px-4 py-3 flex items-center justify-between">
                <p className="font-display text-navy text-sm">Notifications</p>
                {unreadCount > 0 && <span className="bg-rose-100 text-rose-700 text-[10px] px-2 py-0.5 rounded-full font-bold">{unreadCount} New</span>}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-mocha/70 text-sm">No new notifications</div>
                ) : (
                  notifications.map((n, i) => (
                    <div
                      key={i}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleNotificationSelect(n)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleNotificationSelect(n);
                        }
                      }}
                      className={`p-4 border-b border-gold/10 hover:bg-gold/5 transition cursor-pointer ${!n.read ? 'bg-gold/10' : 'bg-white'}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <p className="text-sm font-medium text-navy">{n.title}</p>
                        <span className="text-[10px] text-mocha shrink-0 ml-4">{n.time}</span>
                      </div>
                      <p className="text-xs text-mocha whitespace-pre-wrap">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Account menu for ${accountName}`}
                className="h-9 w-9 rounded-full bg-gradient-gold gold-border flex items-center justify-center text-xs font-semibold text-navy-deep shadow-luxe"
              >
                {initials}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-2xl w-56 p-1.5">
              <DropdownMenuLabel className="text-navy">
                <p className="font-display text-sm leading-tight">{accountName}</p>
                <p className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 mt-0.5">{meta.label}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                <Link to={role === "customer" ? "/customer/profile" : role === "admin" ? "/admin/settings" : "/settings"}>
                  Account settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut} className="rounded-xl cursor-pointer text-rose-700 focus:text-rose-700 gap-2">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

export function PageShell({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  children,
}: {
  title: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <TopBar
        title={title}
        subtitle={subtitle}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        searchPlaceholder={searchPlaceholder}
      />
      <div className="p-6 lg:p-8 print:p-0 space-y-6 animate-in fade-in duration-500">{children}</div>
    </>
  );
}








