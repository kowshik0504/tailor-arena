import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect, useMemo } from "react";
import api, { assetUrl } from "@/lib/api";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search, Send, Paperclip, Image as ImageIcon, Check, CheckCheck,
  Circle, Sparkles, Bot, CalendarDays, MessageCircle, Loader2, AlertCircle, RefreshCw,
} from "lucide-react";

export const Route = createFileRoute("/customer/chat")({
  validateSearch: (search: Record<string, unknown>): { tailorId?: string; name?: string } => ({
    ...(typeof search.tailorId === "string" && search.tailorId ? { tailorId: search.tailorId } : {}),
    ...(typeof search.name === "string" && search.name ? { name: search.name } : {}),
  }),
  component: CustomerChat,
});

type Thread = {
  id: string;
  tailorId: string;
  name: string;
  tailorName?: string;
  shop: string;
  initial: string;
  tint: string;
  last: string;
  unread: number;
  online: boolean;
  time: string;
};

type Msg = {
  id: string;
  from: "me" | "them";
  text?: string;
  image?: string;
  time: string;
  read?: boolean;
  system?: boolean;
  isAi?: boolean;
  requiresAction?: "escalate_confirm" | "booking_link";
};

function mapChatToThread(o: any): Thread {
  const tailorName = o.tailor?.user?.name || o.tailor?.shopName || "Tailor";
  const lastMsg = o.messages && o.messages.length > 0 ? o.messages[o.messages.length - 1] : null;
  return {
    id: String(o._id),
    tailorId: String(o.tailor?._id || o.tailor?.id || ""),
    name: tailorName,
    tailorName,
    shop: o.tailor?.shopName || "Tailor Shop",
    initial: tailorName.substring(0, 1).toUpperCase(),
    tint: "bg-gradient-gold text-navy-deep",
    last: lastMsg ? lastMsg.text || (lastMsg.image ? "Sent an image" : "Tap to message") : "Tap to message",
    unread: 0,
    online: false,
    time: lastMsg ? lastMsg.time || "" : "",
  };
}

function mapChatMessages(messages: any[] = []): Msg[] {
  return messages.map((msg: any, idx: number) => ({
    id: String(msg._id || `${Date.now()}-${idx}`),
    from: msg.from === "customer" ? "me" : "them",
    text: msg.text,
    image: msg.image,
    time: msg.time || "",
    read: true,
    isAi: msg.isAi,
    system: msg.system,
    requiresAction: msg.requiresAction,
  }));
}

function CustomerChat() {
  const { tailorId: searchTailorId } = Route.useSearch();
  const navigate = useNavigate();

  const [threads, setThreads] = useState<Thread[]>([]);
  const [conversation, setConversation] = useState<Record<string, Msg[]>>({});
  const [aiModes, setAiModes] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<string>("");
  const [draft, setDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchChats = async (isInitial = false) => {
    try {
      if (isInitial) setError(null);
      const res = await api.get("/chat/customer");
      const data = Array.isArray(res.data) ? res.data : [];

      const newThreads: Thread[] = [];
      const newConv: Record<string, Msg[]> = {};
      const newAiModes: Record<string, boolean> = {};

      data.forEach((o: any) => {
        const mapped = mapChatToThread(o);
        newThreads.push(mapped);
        newConv[mapped.id] = mapChatMessages(o.messages || []);
        newAiModes[mapped.id] = o.aiEnabled !== false;
      });

      setThreads(newThreads);
      setConversation(newConv);
      setAiModes((prev) => ({ ...prev, ...newAiModes }));
    } catch (err: any) {
      console.error("Failed to fetch chats", err);
      if (isInitial) {
        setError(err.response?.data?.message || "Could not load your conversations.");
      }
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchChats(true);
    const intervalId = setInterval(() => fetchChats(false), 5000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!active && threads.length > 0) {
      setActive(threads[0].id);
    }
  }, [threads, active]);

  useEffect(() => {
    if (!searchTailorId) return;
    const initChat = async () => {
      try {
        const res = await api.post("/chat/init", { tailorId: searchTailorId });
        const o = res.data;
        const mapped = mapChatToThread(o);
        setActive(mapped.id);
        setThreads((prev) => (prev.some((t) => t.id === mapped.id) ? prev : [mapped, ...prev]));
        setConversation((prev) =>
          prev[mapped.id] ? prev : { ...prev, [mapped.id]: mapChatMessages(o.messages || []) }
        );
        setAiModes((prev) => ({ ...prev, [mapped.id]: o.aiEnabled !== false }));
      } catch (err) {
        console.error("Failed to init chat", err);
      }
    };
    initChat();
  }, [searchTailorId]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.tailorName || "").toLowerCase().includes(q) ||
        t.shop.toLowerCase().includes(q)
    );
  }, [threads, searchQuery]);

  const thread = threads.find((t) => t.id === active) || threads[0];
  const msgs = thread ? conversation[thread.id] ?? [] : [];
  const isAiActive = thread ? aiModes[thread.id] !== false : true;

  const fallbackAnalyze = (text: string): string => {
    const lower = text.toLowerCase();
    const badWordsRegex = /\b(damn|hell|fuck|shit|bitch|crap|idiot|stupid)\b/i;
    if (badWordsRegex.test(lower)) {
      return "Please maintain a professional tone. I am an automated assistant for this atelier.";
    }
    const offTopic = ["weather", "politics", "movie", "sports", "game", "restaurant", "flight", "music"];
    if (offTopic.some((ot) => lower.includes(ot))) {
      return "I'm sorry, but I am a tailoring assistant. I can only assist you with questions related to clothing design.";
    }
    if (/\b(book|booking|appointment|schedule|slot)\b/i.test(lower)) {
      return "BOOKING_LINK";
    }
    if (/\b(hello|hi|hey)\b/i.test(lower)) {
      return "Hello! Welcome to our tailoring studio. How can I help you today?";
    }
    if (/\b(price|cost|charge|much)\b/i.test(lower)) {
      return "Our pricing depends on the fabric and dress type. A custom shirt usually starts at ₹1,500. What are you looking to stitch?";
    }
    if (/\b(time|days|how long)\b/i.test(lower)) {
      return "Normally, custom orders take around 5 to 7 business days. Do you have a specific deadline?";
    }
    if (/\b(fabric|material|cotton|silk)\b/i.test(lower)) {
      return "We have a wide range of premium fabrics including Egyptian cotton, linen, and silk. Would you like to check them out?";
    }
    if (lower.includes("human") || lower.includes("tailor") || lower.includes("person") || lower.includes("escalate") || lower.includes("chat with tailor")) {
      return "ESCALATE";
    }
    return "Thanks for reaching out! For detailed custom orders, click 'Talk to tailor' below or tell me what garment you'd like to stitch.";
  };

  const analyzeWithAI = async (text: string, tailorName: string, chatHistory: Msg[]): Promise<string> => {
    const apiKey = import.meta.env.VITE_GCP_API_KEY as string | undefined;
    if (!apiKey) {
      return fallbackAnalyze(text);
    }

    try {
      const systemInstruction = `You are a polite, highly capable AI assistant for a tailor shop named "${tailorName}".
Your job is to answer questions strictly related to tailoring, fabrics, measurements, pricing, and bookings.
Be extremely polite and helpful. Greet the customer warmly. Read the entire conversation context to understand what they need.
The AI must never create a booking automatically. The AI may only:
- Answer customer questions
- Recommend tailoring services
- Provide estimated pricing
- Explain measurement requirements
- Help choose suitable appointment dates
- Suggest dress styles and fabrics

The booking must only be created after the customer explicitly clicks "Book Appointment" and submits the booking form.
If the customer mentions booking at any point, politely guide them to the booking page or if they insist, reply with exactly the word "BOOKING_LINK" and nothing else.
If the customer asks about irrelevant topics, politely decline and steer them back to tailoring.
IMPORTANT: Whenever you answer a customer's specific question, provide details, or if they explicitly ask for a human tailor, you MUST end your response by asking: "Did I resolve your issue, or would you still like me to transfer you to a human tailor?" AND append the secret tag "[ESCALATE_CHECK]" at the very end of your message.`;

      const allMsgs = [...chatHistory, { from: "me" as const, text, system: false }];
      const filtered = allMsgs.filter((m) => m.text && !m.system);

      const coalescedHistory: any[] = [];
      for (const m of filtered) {
        const role = m.from === "me" ? "user" : "model";
        if (coalescedHistory.length > 0 && coalescedHistory[coalescedHistory.length - 1].role === role) {
          coalescedHistory[coalescedHistory.length - 1].parts[0].text += "\n" + m.text;
        } else {
          coalescedHistory.push({ role, parts: [{ text: m.text }] });
        }
      }

      if (coalescedHistory.length > 0 && coalescedHistory[0].role === "model") {
        coalescedHistory.shift();
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: { text: systemInstruction } },
            contents: coalescedHistory,
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 429) {
          return "I'm sorry, but I am receiving too many requests right now. Please wait a few seconds and try again.";
        }
        return fallbackAnalyze(text);
      }

      const data = await response.json();
      const textPart = data.candidates?.[0]?.content?.parts?.find((p: any) => p.text);
      return (textPart?.text || fallbackAnalyze(text)).trim();
    } catch {
      return fallbackAnalyze(text);
    }
  };

  const handleEscalate = async () => {
    if (!thread) return;
    const chatId = thread.id;
    setAiModes((prev) => ({ ...prev, [chatId]: false }));
    const systemMsg: Msg = {
      id: Date.now().toString(),
      from: "them",
      system: true,
      text: "Chat escalated to human tailor. The tailor has been notified and will respond shortly.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setConversation((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || []), systemMsg],
    }));

    try {
      await api.put(`/chat/${chatId}/ai`, { aiEnabled: false });
      await api.post(`/chat/${chatId}/message`, {
        from: "tailor",
        text: systemMsg.text,
        system: true,
        time: systemMsg.time,
      });
    } catch (err) {
      console.error("Failed to escalate", err);
    }
  };

  const handleSend = async () => {
    if (!draft.trim() || isTyping || !thread) return;
    const chatId = thread.id;
    const userText = draft;
    setDraft("");

    const newMsg: Msg = {
      id: Date.now().toString(),
      from: "me",
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      read: false,
    };

    setConversation((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || []), newMsg],
    }));

    try {
      await api.post(`/chat/${chatId}/message`, {
        from: "customer",
        text: userText,
        time: newMsg.time,
      });
    } catch (err) {
      console.error("Failed to send msg", err);
    }

    if (isAiActive) {
      setIsTyping(true);
      const aiResponse = await analyzeWithAI(userText, thread.name, msgs);
      setIsTyping(false);

      let replyMsg: Msg | null = null;
      let aiResponseText = aiResponse;
      let requiresAction: "escalate_confirm" | "booking_link" | undefined;

      if (aiResponseText.includes("BOOKING_LINK")) {
        replyMsg = {
          id: Date.now().toString(),
          from: "them",
          text: "I can help you set that up. Click the button below to choose your service, slot, and confirm your appointment.",
          isAi: true,
          requiresAction: "booking_link",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
      } else {
        if (aiResponseText.includes("[ESCALATE_CHECK]") || aiResponseText.includes("ESCALATE")) {
          aiResponseText = aiResponseText.replace("[ESCALATE_CHECK]", "").replace("ESCALATE", "").trim();
          requiresAction = "escalate_confirm";
        }

        replyMsg = {
          id: Date.now().toString(),
          from: "them",
          text: aiResponseText,
          isAi: true,
          requiresAction,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
      }

      if (replyMsg) {
        setConversation((prev) => ({ ...prev, [chatId]: [...(prev[chatId] || []), replyMsg!] }));
        try {
          await api.post(`/chat/${chatId}/message`, {
            from: "tailor",
            text: replyMsg.text,
            time: replyMsg.time,
            isAi: replyMsg.isAi,
            requiresAction: replyMsg.requiresAction,
          });
        } catch (err) {
          console.error("Failed to save AI msg", err);
        }
      }
    }
  };

  const handleActionClick = async (msgId: string, action: "continue_ai" | "escalate" | "book_now") => {
    if (!thread) return;
    const chatId = thread.id;

    if (action === "book_now") {
      if (thread.tailorId) {
        navigate({ to: "/customer/book/$id", params: { id: thread.tailorId } });
      }
      return;
    }

    const resolvedText =
      action === "continue_ai"
        ? "I'm glad I could help! Let me know if you need anything else."
        : "Transferring you to the tailor...";

    setConversation((prev) => {
      const currentMsgs = prev[chatId] || [];
      const updated = currentMsgs.map((m) =>
        m.id === msgId ? { ...m, requiresAction: undefined, text: resolvedText } : m
      );
      return { ...prev, [chatId]: updated };
    });

    try {
      await api.post(`/chat/${chatId}/message`, {
        from: "tailor",
        text: resolvedText,
        isAi: true,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (e) {
      console.error(e);
    }

    if (action === "escalate") {
      setTimeout(handleEscalate, 400);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!thread) return;
    const chatId = thread.id;
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target?.result as string;
        const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const newMsg: Msg = {
          id: Date.now().toString(),
          from: "me",
          image: base64String,
          time: timeStr,
          read: false,
        };
        setConversation((prev) => ({
          ...prev,
          [chatId]: [...(prev[chatId] || []), newMsg],
        }));
        try {
          await api.post(`/chat/${chatId}/message`, {
            from: "customer",
            image: base64String,
            time: timeStr,
          });
        } catch (err) {
          console.error("Failed to send image message", err);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  return (
    <PageShell title="Chat" subtitle="Private conversations with your tailors — share designs, fabrics & references.">
      {loading && threads.length === 0 ? (
        <Card className="p-16 text-center border-gold/60 shadow-luxe">
          <Loader2 className="h-8 w-8 animate-spin text-gold mx-auto mb-3" />
          <p className="text-sm text-mocha">Loading your conversations…</p>
        </Card>
      ) : error && threads.length === 0 ? (
        <Card className="p-12 text-center border-rose-200 bg-rose-50/70 shadow-luxe">
          <AlertCircle className="h-9 w-9 text-rose-600 mx-auto mb-3" />
          <p className="font-display text-lg text-navy">Unable to load messages</p>
          <p className="text-xs text-rose-700 mt-1">{error}</p>
          <Button size="sm" variant="outline" className="mt-4 rounded-full border-rose-300 text-rose-800 gap-1" onClick={() => fetchChats(true)}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      ) : threads.length === 0 ? (
        <Card className="p-14 text-center border-gold/60 shadow-luxe bg-gradient-cream">
          <div className="h-14 w-14 rounded-2xl bg-gradient-gold text-navy-deep flex items-center justify-center mx-auto mb-4 shadow-glow">
            <MessageCircle className="h-7 w-7" />
          </div>
          <h3 className="font-display text-2xl text-navy">No conversations yet</h3>
          <p className="text-sm text-mocha/75 mt-2 max-w-md mx-auto">
            Browse our verified tailors and tap Chat on any atelier to ask about fabrics, pricing, or custom designs.
          </p>
          <Link to="/customer/discover">
            <Button className="mt-6 rounded-xl bg-gradient-navy text-cream px-6">
              Discover Tailors
            </Button>
          </Link>
        </Card>
      ) : (
        <Card className="border-gold/60 shadow-luxe overflow-hidden">
          <div className="grid md:grid-cols-[320px_1fr] min-h-[640px]">
            <div className="border-r border-gold/60 bg-gradient-soft flex flex-col">
              <div className="p-4 border-b border-gold/60">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tailors…"
                    className="pl-9 bg-white/80 rounded-full h-10 border-gold/60"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-auto">
                {filteredThreads.length === 0 ? (
                  <p className="p-6 text-center text-xs text-mocha/70">No matching tailors.</p>
                ) : (
                  filteredThreads.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setActive(t.id)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 border-b border-gold/40 transition ${
                        thread?.id === t.id ? "bg-champagne/50" : "hover:bg-white/60"
                      }`}
                    >
                      <div className="relative">
                        <div className={`h-11 w-11 rounded-2xl ${t.tint} flex items-center justify-center font-display text-sm shadow-luxe`}>
                          {t.initial}
                        </div>
                        {t.online && (
                          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-cream" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-navy text-sm truncate">{t.tailorName || t.name}</p>
                          <span className="text-[10px] text-muted-foreground shrink-0">{t.time}</span>
                        </div>
                        <p className="text-[10px] text-mocha/70 truncate">{t.shop}</p>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-mocha truncate">{t.last}</p>
                          {t.unread > 0 && (
                            <Badge className="rounded-full bg-gradient-gold text-navy-deep h-5 min-w-5 px-1.5 text-[10px]">{t.unread}</Badge>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {thread && (
              <div className="flex flex-col bg-white/40">
                <div className="px-5 py-4 border-b border-gold/60 bg-white/80 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-2xl ${thread.tint} flex items-center justify-center font-display text-sm shadow-luxe`}>
                      {thread.initial}
                    </div>
                    <div>
                      <div className="font-display text-navy flex items-center gap-2">
                        {thread.tailorName || thread.name}
                        {isAiActive && (
                          <Badge className="h-5 text-[10px] bg-gradient-gold text-navy-deep px-1.5 gap-1">
                            <Bot className="h-3 w-3" /> AI Assist
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        {thread.online ? (
                          <><Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" /> Online · {thread.shop}</>
                        ) : (
                          `Last seen recently · ${thread.shop}`
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {thread.tailorId && (
                      <Button
                        size="sm"
                        className="rounded-full text-xs bg-gradient-gold text-navy-deep font-semibold h-8 px-3 gap-1"
                        onClick={() => navigate({ to: "/customer/book/$id", params: { id: thread.tailorId } })}
                      >
                        <CalendarDays className="h-3.5 w-3.5" /> Book
                      </Button>
                    )}
                    <Badge variant="outline" className="rounded-full text-[10px] border-gold/50 text-navy bg-gold/10 gap-1 h-8 px-3">
                      <Sparkles className="h-3 w-3" /> Design Consult
                    </Badge>
                  </div>
                </div>

                <div className="flex-1 overflow-auto p-5 space-y-3">
                  {msgs.length === 0 && (
                    <div className="text-center text-mocha/60 text-sm mt-10">
                      {isAiActive ? "The AI Assistant is ready to help you!" : `Send a message to start chatting with ${thread.name}`}
                    </div>
                  )}
                  {msgs.map((m) => (
                    <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 shadow-luxe relative ${
                          m.system
                            ? "bg-amber-100 text-amber-800 text-xs text-center border-none w-full shadow-none max-w-full my-4"
                            : m.from === "me"
                              ? "bg-gradient-navy text-cream rounded-br-md"
                              : "bg-cream rounded-bl-md border border-gold/60"
                        }`}
                      >
                        {m.isAi && (
                          <div className="absolute -left-2 -top-2 bg-gradient-gold rounded-full p-1 shadow-sm">
                            <Bot className="h-3 w-3 text-navy-deep" />
                          </div>
                        )}
                        {m.image && (
                          <div className="mb-2 rounded-xl overflow-hidden bg-gradient-cream h-40 w-56 flex items-center justify-center text-navy relative border border-gold/40">
                            <img src={assetUrl(m.image)} alt="attachment" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                          </div>
                        )}
                        {m.text && <p className={m.system ? "text-xs font-medium" : "text-sm whitespace-pre-wrap"}>{m.text}</p>}
                        {!m.system && (
                          <div className={`flex items-center gap-1 mt-1 text-[10px] ${m.from === "me" ? "text-cream/70 justify-end" : "text-muted-foreground"}`}>
                            <span>{m.time}</span>
                            {m.from === "me" && (m.read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                          </div>
                        )}
                        {m.requiresAction === "booking_link" && (
                          <div className="mt-3 pt-3 border-t border-gold/30">
                            <Button
                              size="sm"
                              onClick={() => handleActionClick(m.id, "book_now")}
                              className="w-full text-xs bg-gradient-gold text-navy-deep hover:opacity-95 font-bold gap-1.5"
                            >
                              <CalendarDays className="h-3.5 w-3.5" /> Book Appointment
                            </Button>
                          </div>
                        )}
                        {m.requiresAction === "escalate_confirm" && (
                          <div className="flex gap-2 mt-3 pt-3 border-t border-gold/30">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleActionClick(m.id, "continue_ai")}
                              className="flex-1 text-xs border-gold text-navy hover:bg-gold/10 gap-1.5"
                            >
                              Yes, resolved
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleActionClick(m.id, "escalate")}
                              className="flex-1 text-xs border-gold text-rose-600 hover:bg-rose-50 gap-1.5"
                            >
                              Talk to tailor
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-cream rounded-2xl rounded-bl-md border border-gold/60 px-4 py-3 shadow-luxe relative flex items-center gap-1">
                        <div className="absolute -left-2 -top-2 bg-gradient-gold rounded-full p-1 shadow-sm">
                          <Bot className="h-3 w-3 text-navy-deep" />
                        </div>
                        <span className="h-2 w-2 bg-mocha/40 rounded-full animate-bounce" />
                        <span className="h-2 w-2 bg-mocha/40 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                        <span className="h-2 w-2 bg-mocha/40 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-gold/60 bg-white/80 relative">
                  {isAiActive && (
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <Badge variant="outline" className="rounded-full text-[10px] border-gold/60 cursor-pointer hover:bg-champagne/40" onClick={() => setDraft("Hello, how does this work?")}>
                        Hello
                      </Badge>
                      <Badge variant="outline" className="rounded-full text-[10px] border-gold/60 cursor-pointer hover:bg-champagne/40" onClick={() => setDraft("What's the estimated cost for a dress?")}>
                        Estimated cost?
                      </Badge>
                      <Badge variant="outline" className="rounded-full text-[10px] border-gold/60 cursor-pointer hover:bg-champagne/40" onClick={() => setDraft("What is the delivery timeline?")}>
                        Delivery timeline?
                      </Badge>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <Button size="icon" variant="ghost" className="rounded-full" title="Attach file" aria-label="Attach file" onClick={() => fileInputRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="rounded-full" title="Send image" aria-label="Send image" onClick={() => fileInputRef.current?.click()}><ImageIcon className="h-4 w-4" /></Button>
                    <Input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSend()}
                      placeholder={isAiActive ? "Message AI assistant..." : "Message your tailor…"}
                      className="flex-1 rounded-full bg-cream border-gold/60 h-11"
                    />
                    <Button className="rounded-full bg-gradient-navy text-cream h-11 px-5 gap-2" onClick={handleSend}>
                      <Send className="h-4 w-4 text-cream" /> Send
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </PageShell>
  );
}
