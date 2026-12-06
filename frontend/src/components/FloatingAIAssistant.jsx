import { useState, useEffect, useRef } from "react";

import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./FloatingAIAssistant.css";
import "../styles/AIAssistantPage.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getChatHistory,
  sendChatMessage,
  clearChatHistory,
  askPublicAssistant,
} from "../services/api";

const PROMPTS = {
  student: ["Explain a DSA concept", "Make me a 7-day study plan", "Common interview questions on OOPS", "Review my resume tips"],
  faculty: ["How many students are in my courses?", "Which of my students need help?", "How many doubts are open?", "Any patterns I should know about?"],
  admin: ["How many students are enrolled?", "Which faculty teaches which course?", "How many doubts are open?", "Which students need help? Any patterns?"],
  visitor: ["What is PrepGenius AI?", "What features does it have?", "What types of questions are there?", "Is it free?"],
};
const TITLE = { student: "AI Assistant", faculty: "Faculty Assistant", admin: "Admin Assistant", visitor: "PrepGenius Helper" };

export default function FloatingAIAssistant() {
  const { user } = useAuth();
  // on the public pages (landing, login, signup) everybody gets the visitor helper, even if they are logged in
  const { pathname } = useLocation();
  const publicPage = pathname === "/" || /^\/(login|signup|register|forgot|reset|verify)/.test(pathname);
  const isLoggedIn = !!user && !publicPage;
  const role = !isLoggedIn ? "visitor" : user.role === "admin" || user.role === "faculty" ? user.role : user.isAdmin ? "admin" : "student";
  const QUICK_PROMPTS = PROMPTS[role];

  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const scrollRef = useRef(null);
  useEffect(() => { setMessages([]); }, [isLoggedIn]);
  const inputRef = useRef(null);
  useEffect(() => {
  if (open && isLoggedIn && messages.length === 0) {
    setLoadingHistory(true);
    getChatHistory()
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }
}, [open, isLoggedIn]);

// Add this new effect right after the one above:
useEffect(() => {
  const handleOpenRequest = () => setOpen(true);
  window.addEventListener("open-ai-assistant", handleOpenRequest);
  return () => window.removeEventListener("open-ai-assistant", handleOpenRequest);
}, []);

  useEffect(() => {
    if (open && isLoggedIn && messages.length === 0) {
      setLoadingHistory(true);
      getChatHistory()
        .then((res) => setMessages(res.data.messages || []))
        .catch(() => {})
        .finally(() => setLoadingHistory(false));
    }
  }, [open, isLoggedIn]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  const handleSend = async (text) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;

    setMessages((prev) => [...prev, { role: "user", content }]);
    setInput("");
    setSending(true);

    try {
      if (!isLoggedIn) {
        const res = await askPublicAssistant(content, messages.slice(-6));
        setMessages((prev) => [...prev, { role: "assistant", content: res.data.reply }]);
        return;
      }
      const res = await sendChatMessage(content);
      setMessages((prev) => [...prev, res.data.reply]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong — try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };
  const handleNewChat = async () => {
    if (!isLoggedIn) { setMessages([]); return; }
    try {
      await clearChatHistory();
      setMessages([]);
    } catch (err) {
      console.error("Failed to clear chat:", err);
    }
  };

  return (
    <>
      {!open && (
        <button
          className="faiBubble"
          onClick={() => setOpen(true)}
          aria-label="Open AI Assistant"
        >
          <span className="faiBubble__icon">🐼</span>
          <span className="faiBubble__tooltip">Hey! Ask me anything 👋</span>
        </button>
      )}

      {open && (
        <div className={`faiPanel ${fullscreen ? "faiPanel--fullscreen" : ""}`}>
          <div className="aiChatPage__header faiPanel__header">
            <div className="aiChatPage__avatar">🐼</div>
            <div style={{ flex: 1 }}>
              <div className="aiChatPage__title">{TITLE[role]}</div>
              <div className="aiChatPage__status">
                <span className="aiChatPage__statusDot" /> Online
              </div>
            </div>
            <div className="faiPanel__controls">
              <button
                onClick={handleNewChat}
                aria-label="New chat"
                title="New chat"
              >
                🗑️
              </button>
              <button
                onClick={() => setFullscreen((f) => !f)}
                aria-label="Toggle fullscreen"
              >
                {fullscreen ? "⤡" : "⤢"}
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  setFullscreen(false);
                }}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {(
            <>
              <div className="aiChatPage__messages" ref={scrollRef}>
                {loadingHistory && (
                  <div className="faiPanel__loading">Loading chat…</div>
                )}

                {!loadingHistory && messages.length === 0 && (
                  <div className="aiChatPage__suggestions">
                    {role === "visitor" && <p className="faiPanel__hello">Hi! 👋 I can tell you what PrepGenius AI is and how it helps. Log in to get help with your own studies.</p>}
                    {QUICK_PROMPTS.map((p) => (
                      <button
                        key={p}
                        className="aiChatPage__suggestionChip"
                        onClick={() => handleSend(p)}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m, i) => (
                  <div
                    key={m._id || i}
                    className={`aiChatPage__bubbleRow ${
                      m.role === "user" ? "aiChatPage__bubbleRow--user" : ""
                    }`}
                  >
                    <div className="aiChatPage__bubbleAvatar">
                      {m.role === "user" ? "You" : "🐼"}
                    </div>
                    <div
                      className={
                        m.role === "user"
                          ? "aiChatPage__bubble--user"
                          : "aiChatPage__bubble--ai"
                      }
                    >
                      {m.role === "assistant" ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      ) : (
                        m.content
                      )}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="aiChatPage__bubbleRow">
                    <div className="aiChatPage__bubbleAvatar">🐼</div>
                    <div className="aiChatPage__bubble--ai aiChatPage__typing">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                )}
              </div>

              <div className="aiChatPage__inputBar faiPanel__inputBar">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Type your question…"
                  disabled={sending}
                />
                <button
                  className="aiChatPage__sendBtn"
                  onClick={() => handleSend()}
                  disabled={sending || !input.trim()}
                >
                  ➤
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
