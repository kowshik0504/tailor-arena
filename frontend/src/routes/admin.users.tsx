import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

const roleTint: Record<string, string> = {
  tailor: "bg-champagne text-navy",
  customer: "bg-rose/30 text-terracotta",
  admin: "bg-gradient-gold text-navy-deep",
};

function AdminUsers() {
  const [role, setRole] = useState<"All" | "Tailor" | "Customer" | "Admin">(
    "All"
  );
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/users");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.users)
          ? res.data.users
          : [];
      setUsers(list);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const query = q.trim().toLowerCase();
  const filtered = users.filter((u) => {
    const userRole = (u.role || "customer").toLowerCase();
    const matchesRole = role === "All" || userRole === role.toLowerCase();
    const matchesQuery =
      !query ||
      (u.name || "").toLowerCase().includes(query) ||
      (u.email || "").toLowerCase().includes(query) ||
      (u.phone || "").toLowerCase().includes(query) ||
      (u.location?.city || u.city || "").toLowerCase().includes(query);
    return matchesRole && matchesQuery;
  });

  const totalCount = users.length;
  const tailorCount = users.filter(
    (u) => (u.role || "").toLowerCase() === "tailor"
  ).length;
  const customerCount = users.filter(
    (u) => (u.role || "").toLowerCase() === "customer"
  ).length;
  const adminCount = users.filter(
    (u) => (u.role || "").toLowerCase() === "admin"
  ).length;

  return (
    <PageShell
      title="User Directory"
      subtitle="Every customer, tailor, and admin registered on Tailor Arena."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Total users"
          value={String(totalCount)}
          tint="bg-gradient-navy text-cream"
        />
        <Stat
          label="Tailors"
          value={String(tailorCount)}
          tint="bg-gradient-gold text-navy-deep"
        />
        <Stat
          label="Customers"
          value={String(customerCount)}
          tint="bg-gradient-cream text-navy"
        />
        <Stat
          label="Admins"
          value={String(adminCount)}
          tint="bg-champagne text-navy"
        />
      </div>

      <Card className="p-6 border-gold/60 shadow-luxe">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-navy" />
            <h3 className="font-display text-xl text-navy">All users</h3>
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
                placeholder="Search name, email, or city"
                className="pl-9 h-9 w-64 rounded-full bg-cream border-gold/60"
              />
            </div>
            <div className="flex gap-1 p-1 rounded-full bg-cream border border-gold/60">
              {(["All", "Tailor", "Customer", "Admin"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition ${
                    role === r
                      ? "bg-gradient-navy text-cream"
                      : "text-mocha hover:text-navy"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchUsers}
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
            Loading users...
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
              onClick={fetchUsers}
              className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-mocha py-8 text-center">
            No users match your search or role filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.22em] text-mocha/70 text-left">
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Phone</th>
                  <th className="py-3 px-3">City</th>
                  <th className="py-3 px-3">Bookings</th>
                  <th className="py-3 px-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const initials = (u.name || "U")
                    .split(" ")
                    .map((s: string) => s[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  const roleLower = (u.role || "customer").toLowerCase();
                  const roleLabel =
                    roleLower.charAt(0).toUpperCase() + roleLower.slice(1);
                  const bookingsCount =
                    u.bookingCount ?? u.bookingsCount ?? u.ordersCount ?? 0;

                  return (
                    <tr
                      key={u._id || u.id}
                      className="border-t border-gold/40 hover:bg-white/40"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-gradient-navy text-cream flex items-center justify-center text-xs font-display shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="text-navy font-medium">
                              {u.name || "Unnamed User"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3">
                        <Badge
                          className={`rounded-full ${
                            roleTint[roleLower] || "bg-champagne text-navy"
                          }`}
                        >
                          {roleLabel}
                        </Badge>
                      </td>
                      <td className="px-3 text-mocha">{u.phone || "—"}</td>
                      <td className="px-3 text-mocha">
                        {u.location?.city || u.city || "—"}
                      </td>
                      <td className="px-3 text-navy font-medium tabular-nums">
                        {bookingsCount}
                      </td>
                      <td className="px-3 text-mocha">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString()
                          : "—"}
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
