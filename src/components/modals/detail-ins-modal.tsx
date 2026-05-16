"use client";

import React, { useState, useTransition } from 'react';
import { X, ShieldCheck, User, CheckCircle2, Loader2 } from 'lucide-react';
import { Vehicle } from '@/types/vehicle';
import { updateVehicleStage } from '@/app/actions/vehicle-actions';

interface DetailInsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  userName?: string;
}

export function DetailInsModal({ isOpen, onClose, vehicle, userName }: DetailInsModalProps) {
  const [inspector, setInspector] = useState(vehicle?.detail_inspection_by || '');
  const [status, setStatus] = useState('Approved');
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async () => {
    startTransition(async () => {
      const result = await updateVehicleStage(vehicle.id, 'detail_inspection_actual', {
        detail_inspection_by: inspector,
        comments: `${vehicle.comments ? vehicle.comments + '\n' : ''}DETAIL INSPECTION: ${status}`
      }, userName || 'System User');
      if (result.success) {
        onClose();
      } else {
        alert(result.error || 'Failed to confirm inspection');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-lg p-10 relative rounded-[2.5rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-12 duration-500">
        <button onClick={onClose} className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-50 transition-colors">
          <X className="w-6 h-6 text-slate-400" />
        </button>

        <div className="mb-10">
          <div className="w-16 h-16 bg-ford/5 rounded-2xl flex items-center justify-center mb-6">
            <ShieldCheck className="w-8 h-8 text-ford" />
          </div>
          <h4 className="text-3xl font-black text-ford tracking-tight uppercase">Detail Inspection</h4>
          <p className="text-sm text-slate-500 mt-2 font-medium">Quality check for <br/><span className="font-bold text-ford text-lg">{vehicle.vehicle_display}</span></p>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold px-1">Inspector</label>
              <div className="relative group">
                <User className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input 
                  type="text" 
                  value={inspector}
                  onChange={(e) => setInspector(e.target.value)}
                  placeholder="Your Name" 
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-12 py-3 text-sm outline-none focus:border-ford transition-all font-medium text-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold px-1">Status</label>
              <select 
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none font-bold text-ford"
              >
                <option value="Approved">Approved</option>
                <option value="Denied">Denied</option>
              </select>
            </div>
          </div>

          <button 
            onClick={handleSubmit}
            disabled={isPending}
            className="w-full py-4 rounded-2xl bg-ford hover:bg-ford text-white font-bold uppercase tracking-widest text-sm hover:shadow-xl transition-all transform hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-2 mt-4 disabled:opacity-70"
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Confirm Inspection
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
