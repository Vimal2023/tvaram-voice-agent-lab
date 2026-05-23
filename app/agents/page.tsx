"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Settings2, Save, Trash2, Bot, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Agent = {
  id: string;
  name: string;
  system_prompt: string;
  created_at?: string;
};

export default function AgentConfig() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  
  const [formData, setFormData] = useState({ name: "", system_prompt: "", voice: "alloy" });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredAgents(agents);
    } else {
      setFilteredAgents(
        agents.filter((a) =>
          a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.system_prompt.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }
  }, [searchQuery, agents]);

  useEffect(() => {
    if (selectedId) {
      const agent = agents.find((a) => a.id === selectedId);
      if (agent) {
        setFormData({ name: agent.name, system_prompt: agent.system_prompt, voice: "alloy" });
      }
    } else if (!isCreatingNew) {
      setFormData({ name: "", system_prompt: "", voice: "alloy" });
    }
  }, [selectedId, agents, isCreatingNew]);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agents");
      const json = await res.json();
      if (json.success) {
        setAgents(json.data);
        // Only auto-select first agent if nothing is selected AND we are not creating a new one
        setAgents((prevAgents) => {
          // Access state inside setState to ensure latest, but wait, we have json.data
          return json.data;
        });
        
        // Use a functional state update to safely check selectedId and isCreatingNew without adding them to dependencies of fetchAgents (if we were using useCallback)
        // Since we are not in useCallback, we can just use the current values, but to be safe:
        if (json.data.length > 0 && !selectedId) {
          // Need to check isCreatingNew here, but fetchAgents is called on mount, where isCreatingNew is false
          setSelectedId(json.data[0].id);
        }
      } else {
        setError(json.error || "Failed to load agents.");
      }
    } catch (err) {
      setError("An error occurred while fetching agents.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNew = () => {
    setSelectedId(null);
    setIsCreatingNew(true);
    setFormData({ name: "New Agent", system_prompt: "", voice: "alloy" });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const url = selectedId ? `/api/agents/${selectedId}` : "/api/agents";
      const method = selectedId ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          system_prompt: formData.system_prompt,
        }),
      });
      const json = await res.json();
      
      if (json.success) {
        await fetchAgents();
        if (!selectedId) {
          setSelectedId(json.data.id);
          setIsCreatingNew(false);
        }
      } else {
        setError(json.error || "Failed to save agent.");
      }
    } catch (err) {
      setError("An error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    if (!confirm("Are you sure you want to delete this agent?")) return;
    
    setIsDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/agents/${selectedId}`, { method: "DELETE" });
      const json = await res.json();
      
      if (json.success) {
        setSelectedId(null);
        setIsCreatingNew(false);
        await fetchAgents();
      } else {
        setError(json.error || "Failed to delete agent.");
      }
    } catch (err) {
      setError("An error occurred while deleting.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex h-full w-full">
      {/* Left Pane: Agent List */}
      <div className="w-80 border-r border-zinc-800 bg-zinc-950/50 flex flex-col h-full">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-400" />
            Agents
          </h2>
          <button 
            onClick={handleNew}
            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 border-b border-zinc-800">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search agents..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-4 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm p-4">No agents found.</div>
          ) : (
            filteredAgents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => {
                  setSelectedId(agent.id);
                  setIsCreatingNew(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-3 rounded-lg transition-colors flex items-center justify-between group",
                  selectedId === agent.id ? "bg-zinc-800" : "hover:bg-zinc-900"
                )}
              >
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm font-medium text-zinc-200 truncate">{agent.name}</span>
                  <span className="text-xs text-zinc-500 truncate">{agent.system_prompt}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Pane: Agent Editor */}
      <div className="flex-1 flex flex-col h-full bg-zinc-950 relative">
        {error && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-lg text-sm z-50">
            {error}
          </div>
        )}
        
        {selectedId || isCreatingNew ? (
          <>
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between shrink-0">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {selectedId ? formData.name || "Unnamed Agent" : formData.name || "Unnamed Agent"}
                </h1>
                <p className="text-sm text-zinc-400 mt-1">Configure prompt and behavior</p>
              </div>
              <div className="flex items-center gap-3">
                {selectedId && (
                  <button 
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-400/10 transition-colors disabled:opacity-50"
                  >
                    {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    Delete
                  </button>
                )}
                <button 
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Changes
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-3xl space-y-8 pb-8">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-zinc-100 flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-zinc-400" />
                    Configuration
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-300">Agent Name</label>
                      <input 
                        type="text" 
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2.5 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-300">Voice Persona (Mocked)</label>
                      <select 
                        value={formData.voice}
                        onChange={(e) => setFormData({ ...formData, voice: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2.5 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                      >
                        <option value="alloy">Alloy</option>
                        <option value="echo">Echo</option>
                        <option value="nova">Nova</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Prompt Editor */}
                <div className="space-y-2 flex flex-col h-[400px]">
                  <div className="flex justify-between items-end">
                    <label className="text-sm font-medium text-zinc-300">System Prompt</label>
                    <span className="text-xs text-zinc-500">Defines the core behavior</span>
                  </div>
                  <textarea 
                    value={formData.system_prompt}
                    onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
                    className="flex-1 w-full bg-zinc-900 border border-zinc-800 rounded-lg p-4 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none font-mono text-sm leading-relaxed"
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 space-y-4">
            <Bot className="w-12 h-12 text-zinc-800" />
            <p>Select an agent to edit or create a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
