"use client";

import React, { useTransition } from 'react';
import { X, CheckCircle2, Hammer, Loader2 } from 'lucide-react';
import { Vehicle } from '@/types/vehicle';
import { updateVehicleStage } from '@/app/actions/vehicle-actions';

interface WorkDoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  userName?: string;
}

export function WorkDoneModal({ isOpen, onClose, vehicle, userName }: WorkDoneModalProps) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async () => {
    startTransition(async () => {
      const result = await updateVehicleStage(vehicle.id, 'work_completed_actual', {}, userName || 'System User');
      if (result.success) {
        onClose();
      } else {
        alert(result.error || 'Failed to complete work');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-md p-10 relative rounded-[2.5rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-12 duration-500">
        <button onClick={onClose} className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-50 transition-colors">
          <X className="w-6 h-6 text-slate-400" />
        </button>

        <div className="mb-8 text-center">
          <div className="w-20 h-20 bg-green-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-sm">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h4 className="text-2xl font-black text-ford uppercase tracking-tighter">Work Completed</h4>
          <p className="text-sm text-slate-500 mt-4 leading-relaxed font-medium">
            Has all service work and mechanical tasks been finished for <br/>
            <span className="font-bold text-ford text-lg">{vehicle.vehicle_display}</span>?
          </p>
        </div>

        <div className="space-y-4">
          <button 
            onClick={handleSubmit}
            disabled={isPending}
            className="w-full py-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-bold uppercase tracking-widest text-sm hover:shadow-xl transition-all transform hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Hammer className="w-5 h-5" />
                Confirm Work Done
              </>
            )}
          </button>
          <button onClick={onClose} disabled={isPending} className="w-full py-3 text-slate-400 font-bold uppercase tracking-widest text-[0.65rem] hover:text-slate-600 transition-colors">
            Cancel & Return
          </button>
        </div>
      </div>
    </div>
  );
}
