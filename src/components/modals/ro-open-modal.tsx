"use client";

import React, { useState, useTransition } from 'react';
import { X, Wrench, Hash, CheckCircle2, Loader2 } from 'lucide-react';
import { Vehicle } from '@/types/vehicle';
import { updateVehicleStage } from '@/app/actions/vehicle-actions';

interface RoOpenModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  userName?: string;
}

export function RoOpenModal({ isOpen, onClose, vehicle, userName }: RoOpenModalProps) {
  const [roNumber, setRoNumber] = useState(vehicle?.ro_number || '');
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async () => {
    startTransition(async () => {
      const result = await updateVehicleStage(vehicle.id, 'ro_open_ahmer_actual', {
        ro_number: roNumber
      }, userName || 'System User');
      if (result.success) {
        setRoNumber('');
        onClose();
      } else {
        alert(result.error || 'Failed to open RO');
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
            <Wrench className="w-8 h-8 text-ford" />
          </div>
          <h4 className="text-3xl font-black text-ford tracking-tight uppercase">Open Repair Order</h4>
          <p className="text-sm text-slate-500 mt-2 font-medium">Initiating service workflow for <br/><span className="font-bold text-ford text-lg">{vehicle.vehicle_display}</span></p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold px-1">RO Number</label>
            <div className="relative group">
              <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-ford transition-colors" />
              <input 
                type="text" 
                value={roNumber}
                onChange={(e) => setRoNumber(e.target.value)}
                placeholder="e.g. 88921" 
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-12 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800" 
              />
            </div>
          </div>

          <button 
            onClick={handleSubmit}
            disabled={isPending}
            className="w-full py-4 rounded-2xl bg-ford hover:bg-ford text-white font-bold uppercase tracking-widest text-xs transition-all shadow-xl disabled:opacity-70 flex items-center justify-center gap-2 mt-4"
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Confirm RO Completion
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
