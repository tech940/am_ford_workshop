"use client";

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { Sparkles, Terminal, RefreshCw, Send, Bot, Loader2, User } from 'lucide-react';
import { queryInventory } from '@/app/actions/ai-actions';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

export default function AiPage() {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', text: 'Welcome to the Command Console. I have analyzed your live inventory. What would you like to know?' }
  ]);
  const [pulse, setPulse] = useState<string>('Analyzing your pipeline data for bottlenecks...');
  const [isPulseLoading, setIsPulseLoading] = useState(false);

  const refreshPulse = async () => {
    setIsPulseLoading(true);
    try {
      const result = await queryInventory("Analyze the current inventory pipeline and identify the single most critical bottleneck. Provide a concise recommendation.");
      if (result.success) {
        setPulse(result.message);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPulseLoading(false);
    }
  };

  useEffect(() => {
    refreshPulse();
  }, []);

  const handleSend = async () => {
    if (!query.trim() || isLoading) return;

    const userMsg = query;
    setQuery('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const result = await queryInventory(userMsg);
      setMessages(prev => [...prev, { role: 'ai', text: result.message }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: "I encountered an error while processing your request. Please check your API configuration." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen pt-24 pb-12 px-6 md:px-12" style={{ background: 'linear-gradient(180deg, #e8edf3 0%, #f0f4f8 100%)' }}>
      <Navbar isLoggedIn={true} />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 rounded-2xl bg-white shadow-xl flex items-center justify-center text-ford border border-white/50">
            <Sparkles className="w-6 h-6 animate-pulse text-amber-500" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-[#004b6a] tracking-tight uppercase">AI Intelligence Hub</h2>
            <p className="text-[0.6rem] text-slate-400 font-bold uppercase tracking-[0.3em]">Next-Gen Operations Assistant</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Command Console — Left Side */}
          <div className="lg:col-span-3 bg-white rounded-[2rem] shadow-2xl shadow-slate-200/50 border border-slate-100 flex flex-col overflow-hidden h-[700px]">
            {/* Console Header */}
            <div className="bg-[#004b6a] px-8 py-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <Terminal className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white tracking-tight uppercase">Command Console</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]"></span>
                    <p className="text-[0.55rem] font-bold text-emerald-100 uppercase tracking-widest">Neural Link Established</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 p-8 overflow-y-auto no-scrollbar space-y-6 bg-slate-50/30">
              {messages.map((msg, idx) => (
                <div key={idx} className={cn("flex gap-4 items-start", msg.role === 'user' ? "flex-row-reverse" : "")}>
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-sm",
                    msg.role === 'ai' ? "bg-white text-ford border-slate-100" : "bg-ford text-white border-ford"
                  )}>
                    {msg.role === 'ai' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                  </div>
                  <div className={cn(
                    "rounded-2xl px-6 py-4 max-w-[85%] shadow-sm leading-relaxed text-sm font-medium whitespace-pre-wrap",
                    msg.role === 'ai' 
                      ? "bg-white text-slate-700 rounded-tl-none border border-slate-100" 
                      : "bg-[#004b6a] text-white rounded-tr-none"
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 shadow-sm">
                    <Bot className="w-5 h-5 text-ford animate-bounce" />
                  </div>
                  <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none px-6 py-4 shadow-sm flex items-center gap-3">
                    <Loader2 className="w-4 h-4 text-ford animate-spin" />
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Processing Inventory...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 bg-white border-t border-slate-100">
              <div className="flex gap-4 bg-slate-50 p-2 rounded-[1.5rem] border border-slate-100 shadow-inner">
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Ask about delays, bottlenecks, or specific stock numbers..."
                  className="flex-1 bg-transparent px-5 py-4 text-sm font-bold text-slate-700 outline-none placeholder:text-slate-400 placeholder:font-medium"
                />
                <button 
                  onClick={handleSend}
                  disabled={isLoading || !query.trim()}
                  className="px-8 bg-[#004b6a] text-white rounded-2xl text-[0.65rem] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-[#003a54] transition-all disabled:opacity-50 shadow-lg shadow-blue-900/20 active:scale-95"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Ask AI
                </button>
              </div>
            </div>
          </div>

          {/* Right Side — Operational Pulse + Quick Queries */}
          <div className="lg:col-span-2 space-y-8">
            {/* Operational Pulse */}
            <div className="bg-[#004b6a] rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-[80px] -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-400/20">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white tracking-tight uppercase">Operational Pulse</h3>
                    <p className="text-[0.6rem] font-bold text-amber-200 uppercase tracking-widest">Automated Deep Scan</p>
                  </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 mb-8">
                  {isPulseLoading ? (
                    <div className="flex flex-col items-center py-8 gap-4">
                      <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
                      <p className="text-[0.6rem] font-black text-amber-200 uppercase tracking-widest">Scanning Pipeline Infrastructure...</p>
                    </div>
                  ) : (
                    <p className="text-[0.85rem] text-slate-100 font-medium leading-relaxed italic opacity-90">
                      &ldquo;{pulse}&rdquo;
                    </p>
                  )}
                </div>

                <button 
                  onClick={refreshPulse}
                  disabled={isPulseLoading}
                  className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-[0.7rem] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all border border-white/10 active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={cn("w-4 h-4", isPulseLoading && "animate-spin")} /> {isPulseLoading ? "Syncing..." : "Refresh Pulse"}
                </button>
              </div>
            </div>

            {/* Quick Queries */}
            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-slate-400" />
                </div>
                <h4 className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-slate-400">Quick Intel Queries</h4>
              </div>
              <div className="space-y-3">
                {[
                  { q: 'How many vehicles are delayed?', icon: Clock },
                  { q: 'Summary of inventory by source?', icon: Layers },
                  { q: 'Most critical bottleneck today?', icon: Zap }
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setQuery(item.q);
                    }}
                    className="w-full text-left px-5 py-4 bg-slate-50 rounded-2xl text-[0.8rem] font-bold text-slate-600 hover:bg-[#004b6a] hover:text-white transition-all border border-transparent flex items-center justify-between group"
                  >
                    <span>{item.q}</span>
                    <Send className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// Utility imports for icons missing in local scope but present in lucide-react
import { Clock, Layers, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

