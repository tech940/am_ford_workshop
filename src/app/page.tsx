import React from 'react';
import { Navbar } from '@/components/navbar';
import Image from 'next/image';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-ford">
      <Navbar isLoggedIn={false} />
      
      <section id="heroSection" className="relative h-screen w-full flex items-center justify-center text-center overflow-hidden">
        {/* Background Image with double layered overlay for rich contrast */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-ford/80 via-ford/60 to-ford/90 z-10"></div>
          <Image 
            src="https://assets.cai-media-management.com/dealership/05076097-38b3-4497-a549-3bbf97cacc06.jpg"
            alt="Ford Dealership Background" 
            fill
            className="object-cover animate-zoom-slow"
            priority
          />
        </div>

        {/* Content Container */}
        <div className="relative z-20 max-w-5xl px-6 flex flex-col items-center justify-center">
          {/* Subtle top indicator bar */}
          <div className="flex items-center justify-center gap-4 mb-8 animate-fade-in-down">
            <div className="h-[1px] w-8 md:w-12 bg-ford-accent"></div>
            <p className="uppercase tracking-[0.4em] text-xs md:text-sm font-black text-ford-accent">
              The Future of AM Trade
            </p>
            <div className="h-[1px] w-8 md:w-12 bg-ford-accent"></div>
          </div>

          {/* Main Headline matching Apps Script exact string */}
          <h1 className="text-5xl sm:text-6xl md:text-8xl font-black uppercase leading-none tracking-tight mb-8 text-white animate-fade-in-up [animation-delay:200ms]">
            AM TRADE,<br />
            <span className="text-white/80">REDEFINED.</span>
          </h1>

          {/* Subtitle description */}
          <p className="text-base sm:text-lg md:text-xl font-medium text-slate-300 max-w-2xl mx-auto mb-12 leading-relaxed animate-fade-in-up [animation-delay:400ms]">
            Experience a premium way to manage your vehicle services. Precision, reliability, and professional
            excellence at AM Ford Jefferson.
          </p>

          {/* Live Interactive Tracking Access Button */}
          <div id="liveFeedContainer" className="mt-4 md:mt-8 animate-fade-in-up [animation-delay:600ms]">
            <Link 
              href="/dashboard"
              className="inline-flex items-center gap-3 px-8 py-4 bg-ford/80 hover:bg-ford backdrop-blur-xl rounded-full border border-white/10 hover:border-ford-accent/40 shadow-2xl transition-all group duration-300 hover:scale-105"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_12px_rgba(34,197,94,0.8)]"></span>
              <span className="text-xs uppercase tracking-[0.3em] font-black text-white group-hover:text-ford-accent transition-colors">
                AM TRADE TRACKING
              </span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
