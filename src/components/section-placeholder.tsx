"use client";

import React from 'react';
import { Navbar } from '@/components/navbar';
import { LucideIcon, Sparkles } from 'lucide-react';

interface SectionPlaceholderProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export function SectionPlaceholder({ title, subtitle, icon: Icon }: SectionPlaceholderProps) {
  return (
    <main className="relative min-h-screen pt-24 pb-12 px-6 md:px-12 bg-slate-50" style={{ background: 'radial-gradient(circle at top right, #f8fafc, #e2e8f0)' }}>
      <Navbar isLoggedIn={true} />

      {/* Background Accents */}
      <div className="absolute top-[-10%] right-[-5%] w-[40rem] h-[40rem] bg-ford/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[30rem] h-[30rem] bg-ford/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-1.5 h-8 bg-ford rounded-full"></div>
          <h2 className="text-3xl font-black tracking-tight text-ford">
            {title} <span className="text-ford/30">Module</span>
          </h2>
        </div>

        <div className="premium-card flex flex-col items-center justify-center py-32 text-center">
          <div className="w-24 h-24 rounded-[2rem] bg-ford/5 flex items-center justify-center mb-8 animate-pulse">
            <Icon className="w-12 h-12 text-ford/40" />
          </div>
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-ford/5 rounded-full mb-6 border border-ford/10">
            <Sparkles className="w-4 h-4 text-ford" />
            <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-ford">Migration in Progress</span>
          </div>

          <h3 className="text-2xl font-bold text-ford mb-4">{subtitle}</h3>
          <p className="text-slate-500 max-w-md mx-auto leading-relaxed">
            We are currently migrating this module from the legacy Apps Script system to Next.js. 
            The design and data connectivity will be restored shortly.
          </p>
        </div>
      </div>
    </main>
  );
}
