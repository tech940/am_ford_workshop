"use client";

import React, { useState, useTransition } from 'react';
import { Navbar } from '@/components/navbar';
import { login } from '@/app/actions/auth-actions';
import { Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await login(email, password);
      if (result && !result.success) {
        setErrorMessage(result.message);
      }
    });
  };

  return (
    <main className="relative min-h-screen flex flex-col justify-center items-center px-4 font-sans overflow-hidden">
      {/* Dealership background image with brand overlay */}
      <div className="absolute inset-0 z-0 bg-cover bg-center" style={{ backgroundImage: "url('/brand/hero.jpg')" }}>
        <div className="absolute inset-0 bg-gradient-to-b from-ford/70 via-ford/60 to-ford/80"></div>
      </div>
      <Navbar isLoggedIn={false} />

      {/* Center Wrapper matching screenshot precisely */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-[2.5rem] shadow-xl border border-slate-100/80 p-8 sm:p-12 mt-16 transition-all">
        
        {/* Main Title exactly matching screenshot string and font weight */}
        <h1 className="text-3xl sm:text-4xl font-black text-ford tracking-tight mb-8 font-sans">
          Login
        </h1>

        {/* Status Error Display */}
        {errorMessage && (
          <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-bold animate-fade-in">
            {errorMessage}
          </div>
        )}

        {/* Clean Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6 font-sans">
          
          {/* Email field */}
          <div className="space-y-2">
            <label className="block text-[0.65rem] font-black uppercase tracking-widest text-slate-400">
              EMAIL ADDRESS
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800"
            />
          </div>

          {/* Password field */}
          <div className="space-y-2">
            <label className="block text-[0.65rem] font-black uppercase tracking-widest text-slate-400">
              PASSWORD
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="password"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800"
            />
          </div>

          {/* Main Submission Button matching screenshot precisely */}
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3.5 rounded-xl bg-ford hover:bg-ford text-white font-black text-xs uppercase tracking-widest transition-all duration-300 shadow-md flex items-center justify-center gap-2 mt-4 disabled:opacity-70 font-sans"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
              </>
            ) : (
              "SIGN IN"
            )}
          </button>

        </form>

      </div>
    </main>
  );
}
