"use client";

import React, { useState } from 'react';
import { X, Lock, Loader2, ShieldCheck } from 'lucide-react';
import { updateUserPassword } from '@/app/actions/auth-actions';
import { cn } from '@/lib/utils';

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: { id: string; name?: string; email: string } | null;
}

export function ResetPasswordModal({ isOpen, onClose, user }: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  if (!isOpen || !user) return null;

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword.length < 6) {
      setStatus({ type: 'error', message: 'Password must be at least 6 characters' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match' });
      return;
    }

    setIsPending(true);
    setStatus(null);

    try {
      const result = await updateUserPassword(user.id, newPassword);
      if (result.success) {
        setStatus({ type: 'success', message: 'Credentials updated successfully' });
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          onClose();
          setStatus(null);
        }, 2000);
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Internal security override failed' });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-white rounded-[3rem] shadow-[0_32px_80px_-15px_rgba(0,0,0,0.3)] border border-white/60 overflow-hidden animate-in zoom-in-95 duration-500 font-sans">
        {/* Header */}
        <div className="bg-slate-900 p-8 flex items-center justify-between relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-indigo-500 to-emerald-400 opacity-80" />
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-400 border border-white/10">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-white text-lg font-black uppercase tracking-widest leading-none">Security Override</h3>
              <p className="text-[0.6rem] text-slate-400 font-bold uppercase tracking-tight mt-1.5 italic">Overriding credentials for {user.name || user.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5 text-white/40" />
          </button>
        </div>

        <form onSubmit={handleReset} className="p-8 space-y-6">
          {status && (
            <div className={cn(
              "p-4 rounded-2xl border flex items-center gap-3 animate-in slide-in-from-top-2 duration-300",
              status.type === 'success' ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-red-50 border-red-100 text-red-700"
            )}>
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <p className="text-[0.7rem] font-black uppercase tracking-tight">{status.message}</p>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">New Access Key</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-2xl text-sm font-bold tracking-tight outline-none focus:bg-white focus:border-slate-100 focus:ring-[6px] focus:ring-slate-400/5 transition-all text-slate-800 placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">Confirm Identity Key</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-2xl text-sm font-bold tracking-tight outline-none focus:bg-white focus:border-slate-100 focus:ring-[6px] focus:ring-slate-400/5 transition-all text-slate-800 placeholder:text-slate-300"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] text-[0.7rem] font-black uppercase tracking-[0.2em] transition-all hover:shadow-2xl hover:shadow-slate-900/30 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-3 mt-4"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Encrypting...
              </>
            ) : (
              'Apply New Credentials'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
