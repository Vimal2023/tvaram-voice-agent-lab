"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Mic, Square, Activity, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  role: "user" | "agent";
  content: string;
  isStreaming?: boolean;
};

type Agent = {
  id: string;
  name: string;
};

export default function LiveSession() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"Disconnected" | "Connecting..." | "Connected">("Disconnected");
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAgentTyping, input]);

  // Pre-load voices for TTS
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await fetch("/api/agents");
        const json = await res.json();
        if (json.success && json.data.length > 0) {
          setAgents(json.data);
          setSelectedAgentId(json.data[0].id);
        }
      } catch (err) {
        console.error("Failed to fetch agents", err);
      } finally {
        setIsLoadingAgents(false);
      }
    };
    fetchAgents();
  }, []);

  useEffect(() => {
    const createSession = async () => {
      if (!selectedAgentId) return;
      setConnectionStatus("Connecting...");
      setMessages([]);
      setSessionId(null);
      try {
        const res = await fetch(`/api/agents/${selectedAgentId}/sessions`, { method: "POST" });
        const json = await res.json();
        if (json.success) {
          setSessionId(json.data.id);
          setConnectionStatus("Connected");
          setMessages([
            { id: Date.now().toString(), role: "agent", content: "Hello! I am ready to start the session. How can I assist you today?" }
          ]);
        }
      } catch (err) {
        console.error("Failed to create session", err);
        setConnectionStatus("Disconnected");
      }
    };
    createSession();
  }, [selectedAgentId]);

  const speakResponse = (text: string, agentName: string) => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel(); // Cancel any ongoing speech
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = voices.find(v => v.default);
    
    // Heuristic voice selection
    const isFemale = agentName.toLowerCase().includes('assistant') || agentName.toLowerCase().includes('support');
    
    if (isFemale) {
      selectedVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Zira')) || selectedVoice;
    } else {
      selectedVoice = voices.find(v => v.name.includes('Male') || v.name.includes('Alex') || v.name.includes('David')) || selectedVoice;
    }
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  };

  const handleMicClick = () => {
    if (isRecording) {
      setIsRecording(false);
      return; // The onend handler will take care of stopping it if we supported manual stop easily
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      
      if (finalTranscript) {
        setInput(prev => {
          const separator = prev && !prev.endsWith(' ') ? ' ' : '';
          return prev + separator + finalTranscript;
        });
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedAgentId || !sessionId || isAgentTyping) return;

    // Stop any ongoing speech when user sends a new message
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const userMessage: Message = { id: Date.now().toString(), role: "user", content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsAgentTyping(true);

    const agentMessageId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: agentMessageId, role: "agent", content: "", isStreaming: true }]);

    let fullResponseText = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id: selectedAgentId,
          session_id: sessionId,
          user_message: userMessage.content,
        }),
      });

      if (!response.body) throw new Error("No response body");
      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to get chat response");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let buffer = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          // Keep the last incomplete line in the buffer
          buffer = lines.pop() || "";
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.replace('data: ', '').trim();
              if (!dataStr) continue;
              
              try {
                const data = JSON.parse(dataStr);
                if (data.type === 'chunk') {
                  fullResponseText += data.content;
                  setMessages(prev => prev.map(msg => 
                    msg.id === agentMessageId 
                      ? { ...msg, content: msg.content + data.content } 
                      : msg
                  ));
                  // Yield to event loop to force React to render the text chunk-by-chunk
                  await new Promise(r => setTimeout(r, 20));
                } else if (data.type === 'done') {
                  setMessages(prev => prev.map(msg => 
                    msg.id === agentMessageId ? { ...msg, isStreaming: false } : msg
                  ));
                  // Trigger TTS
                  const agentName = agents.find(a => a.id === selectedAgentId)?.name || "Agent";
                  speakResponse(fullResponseText, agentName);
                } else if (data.type === 'error') {
                  console.error("Server error:", data.error);
                }
              } catch (parseErr) {
                // Ignore parse errors for incomplete JSON
              }
            }
          }
        }
      }
    } catch (err) {
      console.error("Chat streaming failed", err);
      setMessages(prev => prev.map(msg => 
        msg.id === agentMessageId ? { ...msg, isStreaming: false, content: msg.content + " (Connection error)" } : msg
      ));
    } finally {
      setIsAgentTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 shrink-0 bg-zinc-950/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-zinc-100 font-semibold">
            <div className={cn("w-2 h-2 rounded-full", connectionStatus === "Connected" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" : "bg-zinc-500")} />
            Live Session
          </div>
          <div className="h-4 w-[1px] bg-zinc-800" />
          {isLoadingAgents ? (
            <div className="text-zinc-500 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/> Loading agents...</div>
          ) : (
            <select 
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {agents.map(a => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
        </div>
        
        <div className={cn(
          "flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-full",
          connectionStatus === "Connected" ? "text-emerald-400 bg-emerald-400/10" : "text-zinc-400 bg-zinc-800/50"
        )}>
          <Activity className="w-4 h-4" />
          {connectionStatus}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg) => (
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
                {msg.isStreaming && <span className="inline-block w-1.5 h-4 ml-1 bg-blue-400 animate-pulse align-middle" />}
              </div>

              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-zinc-400" />
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-zinc-800 bg-zinc-950 shrink-0">
        <div className="max-w-3xl mx-auto relative">
          <form onSubmit={handleSend} className="relative flex items-end gap-2">
            <button 
              type="button"
              onClick={handleMicClick}
              className={cn(
                "p-3 rounded-xl shrink-0 transition-all",
                isRecording 
                  ? "bg-rose-500/20 text-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse" 
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-zinc-800"
              )}
            >
              <Mic className={cn("w-5 h-5", isRecording && "fill-current")} />
            </button>
            
            <div className="flex-1 relative">
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isRecording ? "Listening..." : "Type a message or use voice..."}
                disabled={connectionStatus !== "Connected" || isAgentTyping}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-4 pr-12 py-3.5 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent placeholder:text-zinc-600 disabled:opacity-50"
              />
              <button 
                type="submit"
                disabled={!input.trim() || connectionStatus !== "Connected" || isAgentTyping}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
