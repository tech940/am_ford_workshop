"use client";

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { getDetailedDelayAnalytics } from '@/app/actions/analytics-actions';
import { VehicleAnalytics, StageDelay } from '@/types/vehicle';
import { 
  Clock, 
  Search,
  RefreshCcw,
  Eye,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AnalyticsPage() {
  const [analyticsData, setAnalyticsData] = useState<VehicleAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setLoading(true);
    const result = await getDetailedDelayAnalytics();
    if (result.success) {
      setAnalyticsData(result.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    let isMounted = true;
    
    async function init() {
      const result = await getDetailedDelayAnalytics();
      if (isMounted) {
        if (result.success) setAnalyticsData(result.data);
        setLoading(false);
      }
    }

    init();
    return () => { isMounted = false; };
  }, []);

  const filteredData = analyticsData.filter((item: VehicleAnalytics) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      item.vehicle.stock?.toLowerCase().includes(searchLower) ||
      item.vehicle.model?.toLowerCase().includes(searchLower) ||
      item.vehicle.make?.toLowerCase().includes(searchLower)
    );
  });

  const delayedUnitsCount = analyticsData.filter(item => 
    item.delays.some((d: StageDelay) => d.isDelayed)
  ).length;

  const onTimeCount = analyticsData.length - delayedUnitsCount;
  const efficiency = analyticsData.length > 0 
    ? Math.round((onTimeCount / analyticsData.length) * 100) 
    : 0;

  return (
    <main className="relative min-h-screen pt-24 pb-20 bg-[#f4f7fa]">
      <Navbar isLoggedIn={true} />

      <div className="max-w-[1400px] mx-auto px-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-[#004b6a] border border-slate-100">
              <Clock className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-black text-[#1e293b] tracking-tight">Delay Analytics Breakdown</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 transition-colors group-focus-within:text-[#004b6a]" />
              <input 
                type="text" 
                placeholder="Search Stock #..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white border border-slate-200 rounded-2xl pl-12 pr-6 py-3 text-sm font-bold outline-none focus:border-[#004b6a] focus:ring-4 focus:ring-[#004b6a]/5 transition-all w-72 shadow-sm"
              />
            </div>
            <button 
              onClick={() => loadData(true)}
              className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-[#004b6a] hover:border-[#004b6a] transition-all shadow-sm active:scale-95"
            >
              <RefreshCcw className={cn("w-5 h-5", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <MetricPill 
            label="ON-TIME PERFORMANCE" 
            value={onTimeCount} 
            color="green" 
          />
          <MetricPill 
            label="DELAYED UNITS" 
            value={delayedUnitsCount} 
            color="red" 
          />
          <MetricPill 
            label="CURRENT EFFICIENCY" 
            value={`${efficiency}%`} 
            color="amber" 
          />
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-50">
                  <th className="pl-12 py-8 text-[0.7rem] font-black text-slate-400 uppercase tracking-[0.2em]">Vehicle & Stock</th>
                  <th className="py-8 text-[0.7rem] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Status</th>
                  <th className="py-8 text-[0.7rem] font-black text-slate-400 uppercase tracking-[0.2em]">Delayed Stages</th>
                  <th className="pr-12 py-8 text-[0.7rem] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={4} className="px-12 py-10"><div className="h-6 bg-slate-50 rounded-full w-full" /></td>
                    </tr>
                  ))
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-32 text-center text-slate-400 font-black uppercase tracking-widest opacity-50 italic">No Operational Delays Detected</td>
                  </tr>
                ) : (
                  filteredData.map((item) => {
                    const hasDelays = item.delays.some((d: StageDelay) => d.isDelayed);
                    const delayedStages = item.delays.filter((d: StageDelay) => d.isDelayed);

                    return (
                      <tr key={item.vehicle.id} className="group hover:bg-slate-50/50 transition-all">
                        <td className="pl-12 py-10">
                          <h4 className="text-lg font-black text-slate-800 tracking-tight uppercase">
                            {item.vehicle.year} {item.vehicle.make} {item.vehicle.model}
                          </h4>
                          <p className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest mt-1">
                            {item.vehicle.stock}
                          </p>
                        </td>
                        <td className="py-10 text-center">
                          <span className={cn(
                            "px-5 py-2 rounded-xl text-[0.6rem] font-black uppercase tracking-[0.2em] shadow-sm border transition-all",
                            hasDelays 
                              ? "bg-rose-50 text-rose-500 border-rose-100" 
                              : "bg-emerald-50 text-emerald-500 border-emerald-100"
                          )}>
                            {hasDelays ? "DELAYED" : "ON TIME"}
                          </span>
                        </td>
                        <td className="py-10">
                          <div className="flex flex-wrap gap-3 max-w-2xl">
                            {delayedStages.length > 0 ? (
                              delayedStages.map((d: StageDelay, idx: number) => (
                                <div 
                                  key={idx}
                                  className={cn(
                                    "flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-sm transition-all hover:scale-105",
                                    d.isOngoing ? "bg-amber-50 border-amber-100" : "bg-rose-50 border-rose-100"
                                  )}
                                >
                                  <div className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    d.isOngoing ? "bg-amber-500 animate-pulse" : "bg-rose-500"
                                  )}></div>
                                  <span className={cn(
                                    "text-[0.65rem] font-black uppercase tracking-tight",
                                    d.isOngoing ? "text-amber-700" : "text-rose-700"
                                  )}>
                                    {d.stage}: <span className={d.isOngoing ? "text-amber-800" : "text-rose-900"}>{d.h}h {d.m}m {d.s}s</span>
                                    {d.isOngoing && <span className="ml-1 opacity-60 font-bold">(Ongoing)</span>}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-100 text-slate-400">
                                <span className="text-[0.65rem] font-black uppercase tracking-tight italic">Optimal Performance</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="pr-12 py-10 text-right">
                          <button className="p-3 bg-white border border-slate-100 rounded-xl text-slate-300 hover:text-[#004b6a] hover:border-[#004b6a]/30 transition-all shadow-sm active:scale-95 group-hover:shadow-md">
                            <Eye className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}

function MetricPill({ label, value, color }: { label: string, value: string | number, color: 'green' | 'red' | 'amber' }) {
  const styles = {
    green: "border-emerald-400 bg-white",
    red: "border-rose-400 bg-white",
    amber: "border-amber-400 bg-white"
  };

  return (
    <div className={cn(
      "px-6 py-5 rounded-[1.5rem] border-2 shadow-sm transition-all hover:shadow-md",
      styles[color]
    )}>
      <p className="text-[0.55rem] font-black text-slate-400 uppercase tracking-[0.15em] mb-2">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-3xl font-black text-[#1e293b] tracking-tight">{value}</h3>
      </div>
    </div>
  );
}
