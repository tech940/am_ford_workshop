
"use client";

import React, { useState, useTransition } from 'react';
import { X, UserPlus, Loader2, CheckCircle2 } from 'lucide-react';
import { createUser } from '@/app/actions/auth-actions';

interface RegisterUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function RegisterUserModal({ isOpen, onClose, onSuccess }: RegisterUserModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('3 (Detailer)');
  const [password, setPassword] = useState('');
  
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRegisterUser = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const roleNumber = parseInt(role.split(' ')[0]);

    startTransition(async () => {
      const result = await createUser(email, password, fullName, roleNumber);
      if (result && !result.success) {
        setErrorMessage(result.message);
      } else {
        setSuccessMessage(result.message);
        setTimeout(() => {
          onSuccess();
          onClose();
          // Reset
          setFullName('');
          setEmail('');
          setPassword('');
          setSuccessMessage(null);
        }, 1500);
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-lg p-0 relative rounded-[2.5rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-12 duration-500">
        
        {/* Header */}
        <div className="p-8 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-ford/5 text-ford flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black text-ford tracking-tight">Register New Identity</h3>
              <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Generate system credentials</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-8 pt-4">
          {errorMessage && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-xs font-bold animate-in slide-in-from-top-2">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-2xl text-xs font-bold flex items-center gap-3 animate-in slide-in-from-top-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleRegisterUser} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-[0.6rem] font-extrabold uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
              <input 
                type="text" 
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Operator Name" 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-sm outline-none focus:border-ford focus:bg-white focus:ring-4 focus:ring-ford/5 transition-all font-medium text-slate-800"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[0.6rem] font-extrabold uppercase tracking-widest text-slate-400 ml-1">Email Profile</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="user@amford.com" 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-sm outline-none focus:border-ford focus:bg-white focus:ring-4 focus:ring-ford/5 transition-all font-medium text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-[0.6rem] font-extrabold uppercase tracking-widest text-slate-400 ml-1">Assigned Role</label>
                <select 
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm outline-none focus:border-ford focus:bg-white focus:ring-4 focus:ring-ford/5 transition-all font-black text-slate-800 cursor-pointer"
                >
                  <option value="0 (Admin)">0 (Admin)</option>
                  <option value="1 (Sales)">1 (Sales)</option>
                  <option value="2 (Service)">2 (Service)</option>
                  <option value="3 (Detailer)">3 (Detailer)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-[0.6rem] font-extrabold uppercase tracking-widest text-slate-400 ml-1">Initial Password</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-sm outline-none focus:border-ford focus:bg-white focus:ring-4 focus:ring-ford/5 transition-all font-medium text-slate-800"
                />
              </div>
            </div>

            <div className="pt-4">
              <button 
                type="submit"
                disabled={isPending || !!successMessage}
                className="w-full py-4 bg-ford hover:bg-ford/90 text-white rounded-2xl text-[0.7rem] font-black uppercase tracking-widest transition-all shadow-lg shadow-ford/10 flex items-center justify-center gap-3 disabled:opacity-70"
              >
                {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    <span>Create Database User Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
