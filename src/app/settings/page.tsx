"use client";

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { Clock, RefreshCw, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getWorkflowSettings, updateWorkflowSetting, recalculateAllDeadlines } from '@/app/actions/settings-actions';
import { WorkflowSetting } from '@/types/vehicle';
import { cn } from '@/lib/utils';

interface TimeBreakdown {
  year: number;
  months: number;
  weeks: number;
  days: number;
  hours: number;
  minutes: number;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<WorkflowSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [breakdowns, setBreakdowns] = useState<Record<string, TimeBreakdown>>({});

  const stageOrder = [
    'ro_open_ahmer',
    'approval_sent',
    'approval_completed',
    'work_completed',
    'detail_received',
    'detail_completed',
    'detail_inspection',
    'parked_on_lot',
    'completed'
  ];

  const getFriendlyLabel = (name: string) => {
    const labels: Record<string, string> = {
      'ro_open_ahmer': 'Ro open',
      'approval_sent': 'Send approval',
      'approval_completed': 'Finalise Approval',
      'work_completed': 'Work completed',
      'detail_received': 'Detail received',
      'detail_completed': 'Detail completed',
      'detail_inspection': 'Detail inspection',
      'parked_on_lot': 'Parked on lot',
      'completed': 'Completed'
    };
    return labels[name] || name;
  };

  const loadSettings = async () => {
    setLoading(true);
    const result = await getWorkflowSettings();
    if (result.settings) {
      const newBreakdowns: Record<string, TimeBreakdown> = {};
      
      // Ensure all stages exist in local state
      stageOrder.forEach(stage => {
        const s = result.settings?.find(x => x.stage_name === stage);
        if (s && s.description && s.description.startsWith('{')) {
          newBreakdowns[s.id || stage] = JSON.parse(s.description);
        } else if (s) {
          const b: TimeBreakdown = { year: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0 };
          const unitKey = s.duration_unit === 'minutes' ? 'minutes' : 
                         s.duration_unit === 'hours' ? 'hours' : 
                         s.duration_unit === 'days' ? 'days' : 
                         s.duration_unit === 'weeks' ? 'weeks' : 
                         s.duration_unit === 'months' ? 'months' : 'year';
          b[unitKey as keyof TimeBreakdown] = s.duration_value;
          newBreakdowns[s.id] = b;
        } else {
          newBreakdowns[stage] = { year: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0 };
        }
      });

      // Sort settings based on our strict stageOrder
      const sortedSettings = [...(result.settings || [])].sort((a, b) => {
        return stageOrder.indexOf(a.stage_name) - stageOrder.indexOf(b.stage_name);
      });

      setSettings(sortedSettings);
      setBreakdowns(newBreakdowns);
    }
    setLoading(false);
  };

  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      const result = await getWorkflowSettings();
      if (isMounted && result.settings) {
        const newBreakdowns: Record<string, TimeBreakdown> = {};
        result.settings.forEach(s => {
          if (s.description && s.description.startsWith('{')) {
            newBreakdowns[s.id] = JSON.parse(s.description);
          } else {
            const b: TimeBreakdown = { year: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0 };
            const unitKey = s.duration_unit === 'minutes' ? 'minutes' : 
                           s.duration_unit === 'hours' ? 'hours' : 
                           s.duration_unit === 'days' ? 'days' : 
                           s.duration_unit === 'weeks' ? 'weeks' : 
                           s.duration_unit === 'months' ? 'months' : 'year';
            b[unitKey as keyof TimeBreakdown] = s.duration_value;
            newBreakdowns[s.id] = b;
          }
        });

        const sortedSettings = [...result.settings].sort((a, b) => {
          return stageOrder.indexOf(a.stage_name) - stageOrder.indexOf(b.stage_name);
        });

        setSettings(sortedSettings);
        setBreakdowns(newBreakdowns);
        setLoading(false);
      }
    };
    init();
    return () => { isMounted = false; };
  }, []);

  const handleUpdate = async (setting: WorkflowSetting) => {
    setSavingId(setting.id);
    setMessage(null);
    
    const b = breakdowns[setting.id];
    let primaryValue = 0;
    let primaryUnit: WorkflowSetting['duration_unit'] = 'minutes';
    
    if (b.year > 0) { primaryValue = b.year; primaryUnit = 'years'; }
    else if (b.months > 0) { primaryValue = b.months; primaryUnit = 'months'; }
    else if (b.weeks > 0) { primaryValue = b.weeks; primaryUnit = 'weeks'; }
    else if (b.days > 0) { primaryValue = b.days; primaryUnit = 'days'; }
    else if (b.hours > 0) { primaryValue = b.hours; primaryUnit = 'hours'; }
    else if (b.minutes > 0) { primaryValue = b.minutes; primaryUnit = 'minutes'; }

    try {
      const result = await updateWorkflowSetting(
        setting.stage_name,
        primaryValue,
        primaryUnit,
        JSON.stringify(b)
      );

      if (!result.success) throw new Error(result.message);

      setMessage({ type: 'success', text: `${getFriendlyLabel(setting.stage_name)} flow calibrated.` });
      setTimeout(() => setMessage(null), 5000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to synchronize flow with server.' });
    } finally {
      setSavingId(null);
    }
  };

  const updateBreakdown = (id: string, field: string, value: number) => {
    setBreakdowns(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  return (
    <main className="relative min-h-screen pt-24 pb-12 px-6 md:px-12 bg-[#f8fafc] font-sans">
      <Navbar isLoggedIn={true} />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-5">
            <div className="w-11 h-11 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#004b6a]">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#004b6a] tracking-tight leading-none uppercase">Workflow Logic Control</h2>
              <p className="text-[0.6rem] text-slate-400 font-bold tracking-tight mt-1 uppercase">Configure stage-by-stage operational durations</p>
            </div>
          </div>
          <button 
            onClick={() => loadSettings()}
            disabled={loading}
            className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400 hover:text-[#004b6a] transition-all"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>

        {message && (
          <div className={cn(
            "mb-6 p-3 rounded-xl border flex items-center gap-3 animate-in fade-in duration-300",
            message.type === 'success' ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-rose-50 border-rose-100 text-rose-700"
          )}>
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <p className="text-[0.65rem] font-black uppercase tracking-tight">{message.text}</p>
          </div>
        )}

        {loading && settings.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center gap-4">
            <Loader2 className="w-8 h-8 text-[#004b6a] animate-spin opacity-20" />
            <p className="text-slate-400 text-[0.6rem] font-black uppercase tracking-widest">Sequencing Pipeline...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {settings.map((setting) => {
              const b = breakdowns[setting.id] || { year: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0 };
              return (
                <div key={setting.id} className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-slate-100 transition-all hover:shadow-md">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-[#f0f4f8] flex items-center justify-center text-[#004b6a]">
                      <Clock className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-black text-[#004b6a] uppercase tracking-tight">{getFriendlyLabel(setting.stage_name)}</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                    <TimeInput label="YEAR" value={b.year} onChange={v => updateBreakdown(setting.id, 'year', v)} />
                    <TimeInput label="MONTHS" value={b.months} onChange={v => updateBreakdown(setting.id, 'months', v)} />
                    <TimeInput label="WEEKS" value={b.weeks} onChange={v => updateBreakdown(setting.id, 'weeks', v)} />
                    <TimeInput label="DAYS" value={b.days} onChange={v => updateBreakdown(setting.id, 'days', v)} />
                    <TimeInput label="HOURS" value={b.hours} onChange={v => updateBreakdown(setting.id, 'hours', v)} />
                    <TimeInput label="MINUTES" value={b.minutes} onChange={v => updateBreakdown(setting.id, 'minutes', v)} />
                  </div>

                  <button
                    onClick={() => handleUpdate(setting)}
                    disabled={savingId === setting.id}
                    className="w-full mt-6 py-4 rounded-xl bg-[#004b6a] text-white text-[0.65rem] font-black uppercase tracking-[0.1em] transition-all hover:bg-[#003a54] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {savingId === setting.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'SAVE & RECALCULATE'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

function TimeInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.55rem] font-black text-slate-400 uppercase tracking-widest px-1">{label}</span>
      <input
        type="number"
        value={value === 0 ? '' : value}
        onChange={e => {
          const val = e.target.value === '' ? 0 : parseInt(e.target.value);
          onChange(val);
        }}
        placeholder="0"
        className="w-full bg-[#f8fafc] border border-slate-200 rounded-lg py-2.5 text-center text-xs font-black text-[#004b6a] outline-none focus:border-[#004b6a] focus:bg-white transition-all"
      />
    </div>
  );
}
