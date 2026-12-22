import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bell,
  AlertTriangle,
  UserCog,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/notifications")({
  component: AdminNotifications,
});

function AdminNotifications() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/activity");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load activity feed."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  const getIcon = (type: string) => {
    if (type === "tailor_registration") return UserCog;
    if (type === "alert") return AlertTriangle;
    return Bell;
  };

  return (
    <PageShell
      title="Notifications"
      subtitle="Platform-wide alerts and operational events."
    >
      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">Recent activity</h3>
            <Badge className="rounded-full bg-gradient-gold text-navy-deep ml-2">
              {items.length} items
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchActivity}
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
            Loading recent activity...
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
              onClick={fetchActivity}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <div className="h-12 w-12 rounded-2xl bg-champagne/60 text-navy flex items-center justify-center mx-auto mb-3">
              <Bell className="h-5 w-5" />
            </div>
            <p className="font-display text-lg text-navy">All caught up</p>
            <p className="text-xs text-mocha mt-1">
              No pending tailor registrations or system alerts right now.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((n, i) => {
              const Icon = getIcon(n.type);
              return (
                <div
                  key={n._id || i}
                  className="flex items-start gap-3 p-3 rounded-xl bg-gradient-soft border border-gold/60 hover:border-gold/40 transition"
                >
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                      n.tint || "bg-champagne text-navy"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy">{n.title}</p>
                    <p className="text-[12px] text-mocha mt-0.5">{n.desc}</p>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {n.when ? new Date(n.when).toLocaleDateString() : ""}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </PageShell>
  );
}
