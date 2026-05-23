"use client";

import { useState, useEffect } from "react";
import { History, Bot, User, Loader2, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

type Interaction = {
  id: string;
  role: "user" | "agent";
  content: string;
  created_at: string;
};

type Session = {
  id: string;
  started_at: string;
  agent: {
    name: string;
  };
  interaction_logs: Interaction[];
};

export default function HistoryPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("/api/history");
        const json = await res.json();
        if (json.success) {
          setSessions(json.data);
          if (json.data.length > 0) {
            setSelectedSession(json.data[0]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch history", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString(undefined, { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex h-full w-full">
      {/* Left Pane: Session List */}
      <div className="w-80 border-r border-zinc-800 bg-zinc-950/50 flex flex-col h-full shrink-0">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <History className="w-5 h-5 text-blue-400" />
            Session History
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm p-4">No sessions found.</div>
          ) : (
            sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => setSelectedSession(session)}
                className={cn(
                  "w-full text-left px-3 py-3 rounded-lg transition-colors flex items-center justify-between group",
                  selectedSession?.id === session.id ? "bg-zinc-800" : "hover:bg-zinc-900"
                )}
              >
                <div className="flex flex-col overflow-hidden gap-1">
                  <span className="text-sm font-medium text-zinc-200 truncate flex items-center gap-2">
                    <Bot className="w-4 h-4 text-zinc-400" />
                    {session.agent?.name || "Unknown Agent"}
                  </span>
                  <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(session.started_at)}
                  </span>
                  <span className="text-xs text-zinc-500 mt-1">
                    {session.interaction_logs.length} messages
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Pane: Playback Detail */}
      <div className="flex-1 flex flex-col h-full bg-zinc-950">
        {selectedSession ? (
          <>
            <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 shrink-0 bg-zinc-950/80 backdrop-blur-md z-10">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-zinc-100 font-semibold">
                  <Bot className="w-5 h-5 text-blue-400" />
                  {selectedSession.agent?.name || "Unknown Agent"}
                </div>
                <div className="h-4 w-[1px] bg-zinc-800" />
                <div className="text-sm text-zinc-400">
                  {formatDate(selectedSession.started_at)}
                </div>
              </div>
              <div className="text-xs font-medium px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300">
                Read-only Playback
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
              <div className="max-w-3xl mx-auto space-y-6 pb-6">
                {selectedSession.interaction_logs.length === 0 ? (
                  <div className="text-center text-zinc-500 text-sm py-10">No interactions recorded in this session.</div>
                ) : (
                  selectedSession.interaction_logs.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={cn(
                        "flex gap-4",
                        msg.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      {msg.role === "agent" && (
                        <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
                          <Bot className="w-5 h-5 text-blue-400" />
                        </div>
                      )}
                      
                      <div 
                        className={cn(
                          "px-5 py-3.5 rounded-2xl max-w-[80%] text-sm leading-relaxed",
                          msg.role === "user" 
                            ? "bg-blue-600 text-white rounded-br-none" 
                            : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-none whitespace-pre-wrap"
                        )}
                      >
                        {msg.content}
                      </div>

                      {msg.role === "user" && (
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-zinc-400" />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 space-y-4">
            <History className="w-12 h-12 text-zinc-800" />
            <p>Select a session to view its playback history.</p>
          </div>
        )}
      </div>
    </div>
  );
}
