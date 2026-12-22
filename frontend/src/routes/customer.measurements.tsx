import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import {
  Ruler, Plus, Pencil, Trash2, Share2, ShieldCheck,
  Loader2, AlertCircle, RefreshCw, CheckCircle2,
} from "lucide-react";

export const Route = createFileRoute("/customer/measurements")({ component: Measurements });

const garmentGroups = [
  { group: "Women", items: ["Blouse", "Lehenga", "Chudidhar", "Saree Blouse", "Bridal Blouse", "Gown"] },
  { group: "Men", items: ["Shirt", "Pant", "Suit", "Kurta", "Sherwani"] },
  { group: "Kids", items: ["Kids Shirt", "Kids Dress", "Kids Traditional Wear"] },
];

const fields = ["Chest", "Waist", "Hip", "Shoulder", "Sleeve", "Neck", "Length"] as const;

type Saved = {
  id: string;
  garment: string;
  type: string;
  notes: string;
  updated: string;
  values: Record<string, string>;
};

function mapMeasurement(m: any): Saved {
  return {
    id: String(m._id || m.id),
    garment: m.label || m.garment || m.type || "Custom",
    type: m.type || "",
    notes: m.notes || "",
    updated: m.updatedAt
      ? new Date(m.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : m.updated || "Just now",
    values: m.values || {},
  };
}

function getGroupForGarment(garmentName: string): string {
  for (const g of garmentGroups) {
    if (g.items.includes(garmentName)) return g.group;
  }
  return "Custom";
}

function Measurements() {
  const [list, setList] = useState<Saved[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [garment, setGarment] = useState("Saree Blouse");
  const [notesDraft, setNotesDraft] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});

  const fetchMeasurements = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/auth/measurements");
      const raw = Array.isArray(res.data) ? res.data : res.data?.measurements || [];
      setList(raw.map(mapMeasurement));
    } catch (err: any) {
      console.error("Failed to fetch measurements", err);
      setError(err.response?.data?.message || "Could not load your saved measurements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeasurements();
  }, []);

  const startAdd = () => {
    setAdding(true);
    setEditing(null);
    setDraft({});
    setNotesDraft("");
    setFeedback(null);
  };

  const startEdit = (m: Saved) => {
    setEditing(m.id);
    setAdding(false);
    setGarment(m.garment);
    setNotesDraft(m.notes || "");
    setDraft({ ...m.values });
    setFeedback(null);
  };

  const save = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      if (adding) {
        const res = await api.post("/auth/measurements", {
          label: garment,
          type: getGroupForGarment(garment),
          notes: notesDraft,
          values: { ...draft },
        });
        const rawList = Array.isArray(res.data) ? res.data : res.data?.measurements;
        if (Array.isArray(rawList)) {
          setList(rawList.map(mapMeasurement));
        } else if (res.data?._id || res.data?.id) {
          setList((l) => [...l, mapMeasurement(res.data)]);
        } else {
          await fetchMeasurements();
        }
        setAdding(false);
        setFeedback({ type: "success", text: `${garment} measurement profile saved.` });
      } else if (editing) {
        const existing = list.find((m) => m.id === editing);
        const res = await api.put(`/auth/measurements/${editing}`, {
          label: existing?.garment || garment,
          type: existing?.type || getGroupForGarment(existing?.garment || garment),
          notes: notesDraft,
          values: { ...draft },
        });
        const rawList = Array.isArray(res.data) ? res.data : res.data?.measurements;
        if (Array.isArray(rawList)) {
          setList(rawList.map(mapMeasurement));
        } else if (res.data?._id || res.data?.id) {
          const updated = mapMeasurement(res.data);
          setList((l) => l.map((m) => (m.id === editing ? updated : m)));
        } else {
          setList((l) =>
            l.map((m) => (m.id === editing ? { ...m, values: { ...draft }, notes: notesDraft, updated: "Just now" } : m))
          );
        }
        setEditing(null);
        setFeedback({ type: "success", text: "Measurement profile updated." });
      }
      setDraft({});
      setNotesDraft("");
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to save measurements.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      await api.delete(`/auth/measurements/${id}`);
      setList((l) => l.filter((x) => x.id !== id));
      if (editing === id) {
        setEditing(null);
        setDraft({});
      }
      setFeedback({ type: "success", text: "Measurement profile deleted." });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete measurement profile.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleShareAll = async () => {
    if (list.length === 0) {
      setFeedback({ type: "error", text: "Add at least one measurement profile before sharing." });
      return;
    }
    const text = list
      .map((m) => {
        const vals = fields
          .filter((f) => m.values[f])
          .map((f) => `${f}: ${m.values[f]}"`)
          .join(", ");
        return `${m.garment}${vals ? ` — ${vals}` : ""}`;
      })
      .join("\n");

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setFeedback({ type: "success", text: "All measurement profiles copied to clipboard!" });
      }
    } catch {
      setFeedback({ type: "error", text: "Could not access clipboard." });
    }
  };

  return (
    <PageShell title="My Measurements" subtitle="Save once, share with every tailor on Tailor Arena.">
      {/* Privacy banner */}
      <Card className="p-5 border-gold/60 shadow-luxe bg-gradient-champagne flex flex-wrap items-start gap-4">
        <div className="h-11 w-11 rounded-2xl bg-gradient-navy text-cream flex items-center justify-center shrink-0">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-[200px]">
          <p className="font-display text-navy text-lg">Your measurements, your control</p>
          <p className="text-xs text-mocha mt-1">
            Tailors only see them when you book or explicitly share. Skip re-taking measurements every time.
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full border-navy/20 text-navy gap-1.5" onClick={handleShareAll}>
          <Share2 className="h-3.5 w-3.5" /> Share
        </Button>
      </Card>

      {feedback && (
        <Card
          className={`p-3.5 border text-xs flex items-center justify-between gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="text-[11px] underline">
            Dismiss
          </button>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-mocha/70">Saved profiles</p>
          <h3 className="font-display text-2xl text-navy">{list.length} measurement sets</h3>
        </div>
        <Button onClick={startAdd} className="rounded-xl bg-gradient-navy text-cream gap-2">
          <Plus className="h-4 w-4" /> Add measurement
        </Button>
      </div>

      {/* Add / Edit form */}
      {(adding || editing) && (
        <Card className="p-6 border-gold/40 shadow-glow bg-cream">
          <div className="flex items-center justify-between mb-4">
            <p className="font-display text-lg text-navy">
              {adding ? "New measurement set" : `Edit ${list.find((m) => m.id === editing)?.garment}`}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAdding(false);
                setEditing(null);
                setDraft({});
                setNotesDraft("");
              }}
              className="rounded-full text-mocha"
            >
              Cancel
            </Button>
          </div>
          {adding && (
            <div className="mb-4">
              <label className="text-[11px] uppercase tracking-[0.18em] text-mocha/70">Garment</label>
              <select
                value={garment}
                onChange={(e) => setGarment(e.target.value)}
                className="mt-1 w-full h-10 rounded-xl bg-white/60 border border-gold/60 px-3 text-sm text-navy"
              >
                {garmentGroups.map((g) => (
                  <optgroup key={g.group} label={g.group}>
                    {g.items.map((it) => (
                      <option key={it} value={it}>{it}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {fields.map((f) => (
              <div key={f}>
                <label className="text-[11px] uppercase tracking-[0.18em] text-mocha/70">{f} (in)</label>
                <Input
                  value={draft[f] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [f]: e.target.value }))}
                  placeholder="0"
                  className="mt-1 h-10 rounded-xl bg-white/60 border-gold/60"
                />
              </div>
            ))}
          </div>
          <div className="mt-3">
            <label className="text-[11px] uppercase tracking-[0.18em] text-mocha/70">Fit Notes (Optional)</label>
            <Input
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="e.g. Prefer relaxed fit around waist"
              className="mt-1 h-10 rounded-xl bg-white/60 border-gold/60"
            />
          </div>
          <Button onClick={save} disabled={saving} className="mt-5 rounded-xl bg-gradient-gold text-navy-deep shadow-glow">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Save measurements
          </Button>
        </Card>
      )}

      {/* List */}
      {loading ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha/70">Loading your measurements…</p>
        </Card>
      ) : error ? (
        <Card className="p-10 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-8 w-8 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load measurements</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={fetchMeasurements}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : list.length === 0 ? (
        <Card className="p-12 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <Ruler className="h-10 w-10 text-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl text-navy">No saved measurements yet</h3>
          <p className="text-sm text-muted-foreground mt-2">
            Add your garment sizes once and attach them effortlessly to any booking.
          </p>
          <Button onClick={startAdd} className="mt-5 bg-gradient-navy text-cream rounded-xl gap-2">
            <Plus className="h-4 w-4" /> Create your first profile
          </Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {list.map((m) => (
            <Card key={m.id} className="p-5 border-gold/60 shadow-luxe">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-gold text-navy-deep flex items-center justify-center">
                    <Ruler className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-lg text-navy">{m.garment}</p>
                    <p className="text-[11px] text-mocha/70">Updated {m.updated}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(m)}
                    title="Edit"
                    className="h-8 w-8 rounded-lg border border-gold/60 text-navy hover:bg-champagne/50 flex items-center justify-center"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === m.id}
                    onClick={() => handleDelete(m.id)}
                    title="Delete"
                    className="h-8 w-8 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center justify-center disabled:opacity-50"
                  >
                    {deletingId === m.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-4">
                {fields.map((f) => (
                  <div key={f} className="rounded-lg bg-gradient-soft border border-gold/40 p-2 text-center">
                    <p className="text-[9px] uppercase tracking-[0.15em] text-mocha/60">{f}</p>
                    <p className="text-sm font-display text-navy mt-0.5">
                      {m.values[f] || "—"}
                      <span className="text-[9px] text-mocha/60 ml-0.5">in</span>
                    </p>
                  </div>
                ))}
              </div>
              {m.notes && <p className="text-xs text-mocha/80 mt-3 italic">"{m.notes}"</p>}
              <Badge variant="outline" className="rounded-full text-[10px] mt-4 border-gold/40 text-navy bg-gold/10">
                Auto-shared on booking
              </Badge>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
