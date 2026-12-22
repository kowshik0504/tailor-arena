import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Filter, Phone, Mail, MapPin, Star, Loader2, AlertCircle } from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/customers")({ component: Customers });

type TagFilter = "All" | "VIP" | "Regular" | "New";

function Customers() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<TagFilter>("All");

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/bookings/tailor");
      setOrders(data || []);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to load customer records.");
    } finally {
      setLoading(false);
    }
  };

  const customers = useMemo(() => {
    const customerMap = new Map<string, any>();
    orders.forEach((o) => {
      const cname = o.customer?.name || "Unknown";
      const key = o.customer?._id || o.customer?.email || cname;
      const city =
        o.customer?.location?.city ||
        o.customer?.address?.city ||
        "Not provided";
      if (!customerMap.has(key)) {
        customerMap.set(key, {
          id: key,
          name: cname,
          phone: o.customer?.phone || "Not provided",
          email: o.customer?.email || "Not provided",
          city,
          orders: 0,
          spentNum: 0,
        });
      }
      const c = customerMap.get(key);
      c.orders += 1;
      if (o.status !== "cancelled") {
        c.spentNum += Number(o.amount || 0);
      }
      if (c.phone === "Not provided" && o.customer?.phone) c.phone = o.customer.phone;
      if (c.email === "Not provided" && o.customer?.email) c.email = o.customer.email;
      if (c.city === "Not provided" && city !== "Not provided") c.city = city;
    });

    return Array.from(customerMap.values()).map((c) => {
      const words = c.name.trim().split(/\s+/);
      const initial =
        words.length > 1
          ? (words[0][0] + words[1][0]).toUpperCase()
          : c.name.slice(0, 2).toUpperCase();

      let tag: Exclude<TagFilter, "All"> = "New";
      let tint = "bg-gradient-cream";
      if (c.orders > 5) {
        tag = "VIP";
        tint = "bg-gradient-luxe text-primary-foreground";
      } else if (c.orders > 1) {
        tag = "Regular";
        tint = "bg-gradient-gold";
      }

      return {
        ...c,
        spent: `₹${c.spentNum.toLocaleString("en-IN")}`,
        tag,
        initial,
        tint,
      };
    });
  }, [orders]);

  const filteredCustomers = customers.filter((c) => {
    if (tagFilter !== "All" && c.tag !== tagFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  return (
    <PageShell
      title="Customers"
      subtitle="Your atelier's most valued patrons"
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by name, email, phone or city..."
    >
      <Card className="p-4 border-gold/60 shadow-luxe">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            <Filter className="h-4 w-4 text-mocha mr-1" />
            {(["All", "VIP", "Regular", "New"] as TagFilter[]).map((t) => (
              <Badge
                key={t}
                onClick={() => setTagFilter(t)}
                variant={tagFilter === t ? "default" : "outline"}
                className="rounded-full px-4 py-1.5 cursor-pointer"
              >
                {t}
              </Badge>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {filteredCustomers.length} {filteredCustomers.length === 1 ? "patron" : "patrons"}
          </span>
        </div>
      </Card>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-mocha gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
          <p className="text-sm">Loading customers...</p>
        </div>
      ) : error ? (
        <Card className="p-6 border-rose-300 bg-rose-50 text-rose-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button size="sm" variant="outline" onClick={fetchOrders}>
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCustomers.length === 0 ? (
              <div className="col-span-full py-12 text-center text-sm text-muted-foreground bg-cream rounded-xl border border-gold/40">
                {search || tagFilter !== "All"
                  ? "No customers found for your filter."
                  : "No customers yet. Start taking orders to see your patrons here."}
              </div>
            ) : (
              filteredCustomers.map((c) => (
                <Card key={c.id} className="p-6 border-gold/60 shadow-luxe hover:shadow-glow transition-all group">
                  <div className="flex items-start gap-4">
                    <div className={`h-14 w-14 rounded-2xl ${c.tint} flex items-center justify-center font-display text-xl shadow-luxe`}>
                      {c.initial}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg truncate">{c.name}</h3>
                        {c.tag === "VIP" && <Star className="h-3.5 w-3.5 fill-gold text-gold shrink-0" />}
                      </div>
                      <Badge variant="outline" className="rounded-full text-[10px] mt-1 border-gold/70 uppercase tracking-wider">
                        {c.tag}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-5 space-y-2 text-xs text-muted-foreground">
                    <p className="flex items-center gap-2"><Phone className="h-3 w-3 shrink-0" />{c.phone}</p>
                    <p className="flex items-center gap-2 truncate"><Mail className="h-3 w-3 shrink-0" />{c.email}</p>
                    <p className="flex items-center gap-2"><MapPin className="h-3 w-3 shrink-0" />{c.city}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-gold/60 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Orders</p>
                      <p className="font-display text-xl">{c.orders}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Lifetime</p>
                      <p className="font-display text-xl">{c.spent}</p>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {filteredCustomers.length > 0 && (
            <Card className="border-gold/60 shadow-luxe overflow-hidden">
              <div className="px-6 py-4 border-b border-gold/60 flex items-center justify-between">
                <h3 className="font-display text-lg">All customers</h3>
                <span className="text-xs text-muted-foreground">{filteredCustomers.length} records</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/50 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <tr>
                      <th className="text-left px-6 py-3 font-medium">Customer</th>
                      <th className="text-left px-6 py-3 font-medium">Contact</th>
                      <th className="text-left px-6 py-3 font-medium">City</th>
                      <th className="text-left px-6 py-3 font-medium">Orders</th>
                      <th className="text-left px-6 py-3 font-medium">Spent</th>
                      <th className="text-left px-6 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="border-t border-gold/40 hover:bg-secondary/40 transition">
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div className={`h-9 w-9 rounded-full ${c.tint} flex items-center justify-center text-xs font-semibold`}>
                            {c.initial}
                          </div>
                          <div>
                            <span className="font-medium block">{c.name}</span>
                            <span className="text-[11px] text-muted-foreground">{c.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">{c.phone}</td>
                        <td className="px-6 py-4 text-muted-foreground">{c.city}</td>
                        <td className="px-6 py-4">{c.orders}</td>
                        <td className="px-6 py-4 font-semibold tabular-nums">{c.spent}</td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className="rounded-full text-[10px] border-gold/70">
                            {c.tag}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </PageShell>
  );
}
