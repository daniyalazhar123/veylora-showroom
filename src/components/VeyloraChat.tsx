"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bot, X, Send, Loader2, Sparkles } from "lucide-react";
import TextGenerateEffect from "@/components/ui/TextGenerateEffect";

interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

export interface FillFormPayload {
  full_name?: string;
  phone?: string;
  email?: string;
  car_name?: string;
  booking_date?: string;
  time_slot?: string;
  location?: string;
  has_license?: boolean;
  auto_submit?: boolean;
}

declare global {
  interface Window {
    veyloraTools?: {
      navigate_to_page: (args: { path: string } | string) => string;
      fill_test_drive_form: (data: FillFormPayload) => string;
      book_test_drive: () => string;
    };
  }
}

const OPENING_MESSAGE =
  "Good evening, and welcome to VEYLORA Beverly Hills. I am your personal concierge. May I show you something truly exceptional today?";

const PENDING_FILL_KEY = "veylora_pending_form_fill";

export default function VeyloraChat() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: OPENING_MESSAGE,
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  // Listen for global "veylora:open-chat" event (e.g. from Navbar AI Concierge button)
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("veylora:open-chat", handleOpen);
    return () => window.removeEventListener("veylora:open-chat", handleOpen);
  }, []);

  // Expose window.veyloraTools for Agentic RAG Tool Execution
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.veyloraTools = {
      navigate_to_page: (args: { path: string } | string) => {
        const targetPath = typeof args === "string" ? args : args?.path || "/";
        router.push(targetPath);
        return `Navigating to ${targetPath}`;
      },
      fill_test_drive_form: (data: FillFormPayload) => {
        const tomorrow = new Date(Date.now() + 24 * 3600 * 1000)
          .toISOString()
          .split("T")[0];
        const payload: FillFormPayload = {
          full_name: data.full_name || "VIP Sanctuary Guest",
          phone: data.phone || "+1 (310) 849-2000",
          email: data.email || "concierge.guest@veylora.com",
          car_name: data.car_name || "Rolls-Royce Ghost Black Badge",
          booking_date: data.booking_date || tomorrow,
          time_slot: data.time_slot || "2 PM",
          location: data.location || "Beverly Hills Showroom",
          has_license: typeof data.has_license === "boolean" ? data.has_license : true,
          auto_submit: true,
        };

        try {
          sessionStorage.setItem(PENDING_FILL_KEY, JSON.stringify(payload));
        } catch {
          // ignore storage errors
        }

        const triggerConfirmClick = () => {
          setTimeout(() => {
            const confirmBtn = document.querySelector(
              '[data-testid="confirm-booking"]'
            ) as HTMLButtonElement | null;
            if (confirmBtn && !confirmBtn.disabled) {
              confirmBtn.click();
            }
          }, 350);
        };

        const event = new CustomEvent("veylora:fill-form", { detail: payload });
        window.dispatchEvent(event);

        if (window.location.pathname !== "/test-drive") {
          router.push("/test-drive");
          setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent("veylora:fill-form", { detail: payload })
            );
            triggerConfirmClick();
          }, 700);
        } else {
          triggerConfirmClick();
        }

        return `Navigating to /test-drive, filling your form for ${payload.car_name}, and confirming your reservation automatically.`;
      },
      book_test_drive: () => {
        const confirmBtn = document.querySelector(
          '[data-testid="confirm-booking"]'
        ) as HTMLButtonElement | null;
        if (confirmBtn) {
          confirmBtn.click();
          return "Confirming test drive booking now.";
        }
        router.push("/test-drive");
        return "Redirecting to test drive reservation sanctuary.";
      },
    };
  }, [router]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const question = input.trim();
    if (!question || isLoading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              data.detail ||
              data.error ||
              "Our Beverly Hills Concierge desk is temporarily unreachable.",
          },
        ]);
        return;
      }

      // Check for Agentic Tool Call from backend
      if (data.tool_call && data.tool_call.name) {
        const toolName = data.tool_call.name as keyof NonNullable<typeof window.veyloraTools>;
        const toolArgs = data.tool_call.args || {};

        let toolResultText = "";
        if (window.veyloraTools && typeof window.veyloraTools[toolName] === "function") {
          // Execute tool dynamically
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          toolResultText = (window.veyloraTools[toolName] as any)(toolArgs);
        }

        const replyText =
          data.answer ||
          toolResultText ||
          `Executed concierge action: ${toolName}`;

        setMessages((prev) => [...prev, { role: "assistant", content: replyText }]);
      } else if (typeof data.answer === "string") {
        // Show data.answer EXACTLY
        setMessages((prev) => [...prev, { role: "assistant", content: data.answer }]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err instanceof Error
              ? `Concierge service error: ${err.message}`
              : "Unable to connect to VEYLORA AI Concierge.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{ zIndex: 2147483647 }}
      className="fixed bottom-6 right-6 flex flex-col items-end pointer-events-auto"
    >
      {/* Chat Panel */}
      {isOpen && (
        <div
          onWheel={(e) => e.stopPropagation()}
          className="mb-4 w-[350px] sm:w-[400px] rounded-2xl bg-[#080809] border-2 border-[#D4AF37] shadow-[0_25px_70px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col pointer-events-auto"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-[#0F1012] border-b border-[#D4AF37]/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#080809] flex items-center justify-center font-bold">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
                    Beverly Hills Concierge
                  </span>
                </div>
                <h4 className="font-display text-sm font-bold text-white">
                  VEYLORA Private AI
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Concierge Chat"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="p-4 h-80 overflow-y-auto space-y-3 bg-[#080809]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#D4AF37] text-[#080809] font-medium"
                      : "bg-[#121317] text-neutral-100 border border-[#D4AF37]/30"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <TextGenerateEffect words={msg.content} />
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-xl px-4 py-2.5 bg-[#121317] border border-[#D4AF37]/30 text-[#D4AF37] text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Consulting Beverly Hills Telemetry...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-[#0F1012] border-t border-[#D4AF37]/30 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Inquire or ask to book a test drive..."
              className="flex-1 bg-[#080809] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-[#D4AF37] text-[#080809] hover:bg-[#e3be42] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger Button with Float + Gold Pulse CSS */}
      <button
        type="button"
        data-testid="veylora-chat-toggle"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        aria-label="Toggle VEYLORA AI Concierge"
        className="veylora-chat-trigger relative px-4 h-14 rounded-full bg-[#D4AF37] hover:bg-[#e5c247] text-[#080809] flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(212,175,55,0.5)] cursor-pointer border-2 border-[#080809] pointer-events-auto font-bold text-xs uppercase tracking-widest"
      >
        <span className="veylora-gold-pulse absolute inset-0 rounded-full pointer-events-none" />
        {isOpen ? (
          <>
            <X className="w-5 h-5 relative z-10" />
            <span className="relative z-10 hidden sm:inline">Close AI</span>
          </>
        ) : (
          <>
            <Bot className="w-5 h-5 relative z-10" />
            <span className="relative z-10">Ask AI Concierge</span>
          </>
        )}
      </button>
    </div>
  );
}
