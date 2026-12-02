"use client";

import React, { useMemo, useRef, useState } from "react";
import { Send, Minus, Volume2, VolumeX, X } from "lucide-react";
import { SERVICES_CATEGORIES } from "@/lib/services-data";
import { HQ_INFO } from "@/lib/constants";

interface ChatMsg {
  id: string;
  sender: "bot" | "user";
  text: string;
}

export default function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const flatServices = useMemo(() => {
    return SERVICES_CATEGORIES.flatMap((c) =>
      c.subcategories.flatMap((s) => s.items)
    );
  }, []);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      sender: "bot",
      text: `നമസ്കാരം! 🙏 ഡിജിറ്റൽ ഗ്രാമം CSC ലൈവ് AI സഹായിയിലേക്ക് സ്വാഗതം.\n\nഏത് സർട്ടിഫിക്കറ്റിന്റെയും ഡോക്യുമെന്റ്സ്, ഡിജി പ്രിന്റ്, അല്ലെങ്കിൽ ഫ്രാഞ്ചൈസി വിവരങ്ങൾ (₹6,999 / ₹14,999) ഇവിടെ ചോദിക്കാം!\n\n📞 കോൾ: ${HQ_INFO.phoneDisplay}\n💬 വാട്സാപ്പ്: ${HQ_INFO.whatsappDisplay}`,
    },
  ]);

  function pulseSpeaking(ms = 2400) {
    setSpeaking(true);
    setTimeout(() => setSpeaking(false), ms);
  }

  function speakText(text: string) {
    if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.slice(0, 180));
      utter.lang = "ml-IN";
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore browser voice errors
    }
  }

  async function sendQuery(raw: string) {
    const query = raw.trim();
    if (!query || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: "user", text: query },
    ]);
    setInput("");
    setLoading(true);
    pulseSpeaking(3000);

    const q = query.toLowerCase();

    // 1. Franchise instant answer
    if (q.includes("franchise") || q.includes("ഫ്രാഞ്ചൈസി") || q.includes("partner") || q.includes("plan")) {
      const reply = `🏢 ഡിജിറ്റൽ ഗ്രാമം ഫ്രാഞ്ചൈസി പ്ലാനുകൾ:\n\n1️⃣ Basic Partner Plan — ₹6,999 + GST\n• ബ്രാൻഡ് അംഗീകാരം, ഷോപ്പ് ഫ്ലെക്സ് ഡിസൈൻ, DTP ടെംപ്ലേറ്റുകൾ, ഹോൾസെയിൽ B2B പ്രിന്റിംഗ്, UTI PAN / BBPS ഗൈഡൻസ്.\n\n2️⃣ Complete Startup Plan — ₹14,999 + GST\n• Basic പ്ലാനിലെ എല്ലാം + 5 ദിവസത്തെ പ്രായോഗിക പരിശീലനം + മാർക്കറ്റിംഗ് കിറ്റ് + ₹1,000 ഫ്രീ വാലറ്റ് ക്രെഡിറ്റ്!\n\n👉 അപേക്ഷിക്കാൻ /franchise പേജ് സന്ദർശിക്കുക അല്ലെങ്കിൽ വാട്സാപ്പ് ചെയ്യുക: ${HQ_INFO.whatsappDisplay}`;
      setTimeout(() => {
        setMessages((prev) => [...prev, { id: `${Date.now()}-b`, sender: "bot", text: reply }]);
        speakText(reply);
        setLoading(false);
        endRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 250);
      return;
    }

    // 2. Local CSC Service Database Match
    const match = flatServices.find(
      (s) =>
        s.ml.toLowerCase().includes(q) ||
        s.en.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q)
    );

    if (match) {
      const reply = `✅ ${match.ml} (${match.en})\nപോർട്ടൽ: ${match.portal} | സമയം: ${match.time}\n\nആവശ്യമായ ഡോക്യുമെന്റുകൾ:\n${match.docs.map((d) => `• ${d}`).join("\n")}\n\n💬 വാട്സാപ്പ് വഴി അപേക്ഷിക്കാൻ: ${HQ_INFO.whatsappDisplay}`;
      setTimeout(() => {
        setMessages((prev) => [...prev, { id: `${Date.now()}-b`, sender: "bot", text: reply }]);
        speakText(reply);
        setLoading(false);
        endRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 250);
      return;
    }

    // 3. Server-side Gemini 2.5 Flash + Google Search API
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      const reply =
        data.reply ||
        `കൂടുതൽ വിവരങ്ങൾക്ക് ബന്ധപ്പെടുക: ${HQ_INFO.phoneDisplay} / WhatsApp: ${HQ_INFO.whatsappDisplay}`;
      setMessages((prev) => [...prev, { id: `${Date.now()}-b`, sender: "bot", text: reply }]);
      speakText(reply);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-b`,
          sender: "bot",
          text: `നേരിട്ട് ബന്ധപ്പെടുക: 📞 ${HQ_INFO.phoneDisplay} | 💬 ${HQ_INFO.whatsappDisplay}`,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {showBubble && !open && (
        <div className="mb-2 max-w-[230px] bg-white border-2 border-[#009e49] rounded-2xl rounded-br-sm px-3.5 py-2.5 shadow-xl relative text-xs text-slate-800 leading-snug">
          <button
            type="button"
            onClick={() => setShowBubble(false)}
            className="absolute top-1 right-2 text-slate-400 hover:text-slate-700"
            aria-label="Close bubble"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <p className="pr-3">
            👋 <strong>നമസ്കാരം!</strong> സർട്ടിഫിക്കറ്റുകളോ ഫ്രാഞ്ചൈസി വിവരങ്ങളോ എന്നോട് ചോദിക്കൂ!
          </p>
        </div>
      )}

      {open && (
        <div className="mb-3 w-[360px] max-w-[calc(100vw-24px)] h-[520px] max-h-[calc(100dvh-110px)] bg-white rounded-3xl shadow-2xl border-2 border-emerald-500/35 flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-white/95 border-2 border-emerald-300 overflow-hidden flex items-end justify-center">
                <img
                  src="/assets/ai-avatar-head.png"
                  alt="AI Avatar"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h4 className="font-extrabold text-sm">ഡിജിറ്റൽ ഗ്രാമം AI സഹായി</h4>
                <span className="text-[11px] text-emerald-200 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-300" />
                  3D AI Assistant • ഓൺലൈൻ
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                title="AI Voice On/Off"
              >
                {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-70" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Minimize chat"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3D AI Character Stage */}
          <div className="bg-gradient-to-b from-[#001f5c] via-[#003da5] to-[#009e49] px-4 pt-2 flex items-center gap-3 border-b border-emerald-400/30">
            <img
              src="/assets/ai-avatar-head.png"
              alt="3D AI Assistant"
              className={`w-20 h-20 object-contain object-bottom drop-shadow-lg transition-transform ${
                speaking || loading ? "scale-105 animate-bounce" : "animate-float-slow"
              }`}
            />
            <div className="text-white text-xs font-semibold pb-2">
              {loading
                ? "വിവരങ്ങൾ തിരയുന്നു..."
                : speaking
                ? "AI മറുപടി നൽകുന്നു..."
                : "നിങ്ങളെ സഹായിക്കാൻ തയ്യാറാണ്!"}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 bg-slate-50 space-y-2.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-end gap-2 ${
                  m.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.sender === "bot" && (
                  <img
                    src="/assets/ai-avatar-head.png"
                    alt="AI"
                    className="w-7 h-7 rounded-full border border-emerald-500 bg-sky-50 object-contain shrink-0"
                  />
                )}
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs whitespace-pre-line leading-relaxed ${
                    m.sender === "user"
                      ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white rounded-br-sm font-semibold"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {["വരുമാന സർട്ടിഫിക്കറ്റ്", "ഫ്രാഞ്ചൈസി പ്ലാൻ", "പാസ്പോർട്ട്", "റേഷൻ കാർഡ്"].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendQuery(chip)}
                  className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold whitespace-nowrap hover:bg-emerald-600 hover:text-white transition"
                >
                  {chip}
                </button>
              )
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="ചോദ്യം ടൈപ്പ് ചെയ്യൂ..."
              className="flex-1 rounded-full border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:border-[#009e49]"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-9 h-9 rounded-full bg-[#009e49] text-white flex items-center justify-center hover:bg-emerald-700 disabled:opacity-50"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* 3D Mascot Launcher Button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setShowBubble(false);
        }}
        className="relative flex flex-col items-center group focus:outline-none"
        aria-label="Open AI Chatbot"
      >
        <div className="w-20 h-5 rounded-full bg-emerald-500/40 blur-md animate-holo -mb-3" />
        <img
          src="/assets/ai-avatar.png"
          alt="Digital Gramam 3D AI Assistant"
          className="w-20 h-28 sm:w-24 sm:h-32 object-contain drop-shadow-xl animate-float-slow group-hover:scale-105 transition"
        />
        <span className="-mt-3 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white text-[11px] font-extrabold border-2 border-white shadow-lg flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
          എഐ സഹായി (AI Chat)
        </span>
      </button>
    </div>
  );
}
