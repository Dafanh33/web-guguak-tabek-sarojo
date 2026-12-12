"use client";

import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Sparkles, Loader2 } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Apa produk UMKM unggulan Guguak Tabek Sarojo?",
  "Cara menambahkan titik usaha ke Peta & Google Maps?",
  "Syarat urus Surat Keterangan Usaha (SKU)?",
  "Nomor darurat Puskesmas & BPBD Agam?",
];

export function UniAiWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Assalamu'alaikum, Sanak! Saya **Uni AI**, asisten virtual resmi Nagari Guguak Tabek Sarojo. Ada yang bisa Uni bantu terkait sentra emas, wisata, peta lokasi, layanan surat, atau info siaga bencana?",
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextHistory = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ||
            "Maaf Sanak, Uni AI belum dapat memproses pertanyaan tersebut. Silakan coba beberapa saat lagi.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Koneksi sedang terganggu, Sanak. Untuk layanan cepat darurat hubungi UPTD Puskesmas IV Koto (0752-625119) atau BPBD Agam (0752-76395).",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 bg-paper border border-stone-300 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
          {/* Header */}
          <div className="bg-emeraldNagari text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-amber-400/20 border border-amber-300/50 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <div className="font-serif font-bold text-sm leading-tight">
                  Uni AI Guguak Tabek Sarojo
                </div>
                <div className="text-[11px] text-emerald-200">
                  Asisten Virtual Resmi Nagari · Aktif 24 Jam
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-emeraldNagari-dark transition-colors"
              aria-label="Tutup asisten virtual"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-paper-warm/50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-emeraldNagari text-white rounded-br-sm"
                      : "bg-white text-paper-ink border border-stone-200 rounded-bl-sm shadow-sm"
                  }`}
                >
                  {msg.content.split("**").map((part, i) =>
                    i % 2 === 1 ? (
                      <strong key={i} className="font-semibold">
                        {part}
                      </strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-stone-200 rounded-2xl px-3.5 py-2.5 text-xs text-stone-500 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emeraldNagari" />
                  Uni AI sedang menuliskan jawaban…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-2.5 bg-paper border-t border-stone-200 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="text-left text-[11px] px-2.5 py-1 rounded-full bg-stone-100 hover:bg-emeraldNagari-soft hover:text-emeraldNagari border border-stone-200 text-stone-700 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-stone-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanyakan wisata, UMKM, surat, atau peta…"
              className="flex-1 text-sm px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:border-emeraldNagari bg-paper"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-lg bg-emeraldNagari text-white hover:bg-emeraldNagari-light disabled:opacity-50 transition-colors"
              aria-label="Kirim pertanyaan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-emeraldNagari hover:bg-emeraldNagari-light text-white shadow-xl border border-amber-300/40 transition-all hover:scale-[1.02]"
        aria-label="Buka Asisten Virtual Uni AI"
      >
        <MessageCircle className="w-5 h-5 text-amber-300" />
        <span className="text-sm font-semibold hidden sm:inline">Tanya Uni AI</span>
      </button>
    </div>
  );
}
