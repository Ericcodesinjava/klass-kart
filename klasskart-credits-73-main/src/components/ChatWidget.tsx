import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

type Action = { type: "NAVIGATE"; classId: string };

type Message = { role: "user" | "bot"; text: string; action?: Action };

export default function ChatWidget(): JSX.Element {
  // Small inline action button which navigates to the class page
  function ActionButton({ classId }: { classId: string }) {
    const navigate = useNavigate();
    return (
      <div className="mt-2">
        <button
          onClick={() => navigate(`/class/${classId}`)}
          className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-1 rounded hover:bg-indigo-100"
        >
          Open class
        </button>
      </div>
    );
  }
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          role: "bot",
          text: 'Hi 👋 I can help you check credits or find classes (try "show yoga classes").',
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    setError(null);
    const trimmed = input.trim();
    if (!trimmed) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const userId = localStorage.getItem("userId") || "";
      const res = await fetch("http://localhost:4000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, userId }),
      });

      const payload = await res.json();
      let botText = payload?.reply ?? "Okay";
      const botAction: Action | undefined = payload?.action;

      if (payload?.data) {
        if (Array.isArray(payload.data)) {
          botText +=
            "\n\n" +
            payload.data
              .slice(0, 5)
              .map((c: any, i: number) => `${i + 1}. ${c.title}`)
              .join("\n");
        } else if (payload.data.credits !== undefined) {
          botText += `\n\nCredits: ${payload.data.credits}`;
        }
      }

      setMessages((prev) => [...prev, { role: "bot", text: botText, ...(botAction ? { action: botAction } : {}) }]);
    } catch (err: any) {
      setError("Server error");
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Something went wrong. Try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey && !loading) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999 }}>
      {/* Chat toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-14 h-14 rounded-full bg-indigo-600 text-white shadow-xl flex items-center justify-center"
      >
        💬
      </button>

      {/* Chat panel */}
      {open && (
        <div className="absolute right-0 bottom-16 w-[360px] rounded-2xl bg-white shadow-2xl border overflow-hidden">
          <div className="px-4 py-3 border-b flex justify-between items-center">
            <strong>Assistant</strong>
            <button onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="h-[320px] overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`px-3 py-2 text-sm max-w-[70%] rounded-xl whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {m.text}
                  {/* Render action button inline for bot messages with action */}
                  {m.role === "bot" && m.action && m.action.type === "NAVIGATE" && (
                    <ActionButton classId={m.action.classId} />
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask something..."
              className="flex-1 border rounded-full px-3 py-2 text-sm"
              disabled={loading}
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              className="bg-indigo-600 text-white px-4 py-2 rounded-full"
            >
              Send
            </button>
          </div>

          {error && (
            <div className="px-4 pb-3 text-xs text-red-500">{error}</div>
          )}
        </div>
      )}
    </div>
  );
}

