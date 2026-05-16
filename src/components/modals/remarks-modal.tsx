"use client";

import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Send, Loader2, User, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Vehicle } from '@/types/vehicle';
import { addVehicleRemark } from '@/app/actions/vehicle-actions';
import { createClient } from '@/lib/supabase/client';

interface Remark {
  id: string;
  remark: string;
  user_name: string;
  timestamp: string;
}

interface RemarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  currentUserName: string;
}

export function RemarksModal({ isOpen, onClose, vehicle, currentUserName }: RemarksModalProps) {
  const [remarks, setRemarks] = useState<Remark[]>([]);
  const [newRemark, setNewRemark] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen && vehicle) {
      loadRemarks();
    }
  }, [isOpen, vehicle]);

  const loadRemarks = async () => {
    try {
      setIsLoading(true);
      const supabase = createClient();
      const { data, error } = await supabase
        .from('remarks_log')
        .select('*')
        .eq('vehicle_id', vehicle.id)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      setRemarks(data || []);
    } catch (error) {
      console.error('Error loading remarks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemark.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await addVehicleRemark(vehicle.id, newRemark.trim(), currentUserName);
      
      if (result.success) {
        setNewRemark('');
        await loadRemarks();
      } else {
        alert(result.error || 'Failed to add remark');
      }
    } catch (error) {
      console.error('Error adding remark:', error);
      alert('Failed to add remark');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-6 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl animate-in slide-in-from-bottom-8 duration-300">
        
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-ford/5 to-transparent">
          <div>
            <h4 className="text-xl md:text-2xl font-black text-ford tracking-tight flex items-center gap-3">
              <MessageSquare className="w-6 h-6" />
              Vehicle Remarks
            </h4>
            <p className="text-sm text-slate-500 mt-1 font-medium">
              {vehicle.vehicle_display} - Stock #{vehicle.stock}
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-ford hover:bg-ford/5 transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Remarks List */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4 bg-slate-50/30">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-ford animate-spin mb-3" />
              <p className="text-sm text-slate-400 font-medium">Loading remarks...</p>
            </div>
          ) : remarks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <MessageSquare className="w-8 h-8 text-slate-300" />
              </div>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">No remarks yet</p>
              <p className="text-xs text-slate-300 mt-1">Be the first to add a remark</p>
            </div>
          ) : (
            remarks.map((remark) => (
              <div 
                key={remark.id} 
                className={cn(
                  "p-4 rounded-2xl border transition-all",
                  remark.user_name === currentUserName 
                    ? "bg-ford/5 border-ford/20 ml-8" 
                    : "bg-white border-slate-100 mr-8"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black uppercase shrink-0",
                    remark.user_name === currentUserName 
                      ? "bg-ford text-white" 
                      : "bg-slate-100 text-slate-600"
                  )}>
                    {remark.user_name.substring(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <span className={cn(
                        "text-xs font-black uppercase tracking-widest",
                        remark.user_name === currentUserName ? "text-ford" : "text-slate-600"
                      )}>
                        {remark.user_name}
                      </span>
                      <span className="text-[0.65rem] text-slate-400 font-medium flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(remark.timestamp).toLocaleDateString()} at{' '}
                        {new Date(remark.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed break-words">
                      {remark.remark}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Remark Form */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 border-t border-slate-100 bg-white">
          <div className="flex gap-3">
            <div className="flex-1">
              <textarea
                value={newRemark}
                onChange={(e) => setNewRemark(e.target.value)}
                placeholder="Type your remark here..."
                rows={3}
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-ford focus:ring-2 focus:ring-ford/20 outline-none resize-none text-sm font-medium transition-all"
                disabled={isSubmitting}
              />
            </div>
            <button
              type="submit"
              disabled={!newRemark.trim() || isSubmitting}
              className={cn(
                "px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center gap-2 self-end",
                newRemark.trim() && !isSubmitting
                  ? "bg-ford text-white hover:bg-ford/90 shadow-lg shadow-ford/20"
                  : "bg-slate-100 text-slate-300 cursor-not-allowed"
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Made with Bob
