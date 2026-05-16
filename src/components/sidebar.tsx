"use client";

import React from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Clock, 
  BarChart3, 
  Settings, 
  LogOut,
  Car
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: PlusCircle, label: 'New Intake', href: '/intake' },
  { icon: Clock, label: 'Active Work', href: '/active' },
  { icon: BarChart3, label: 'Analytics', href: '/analytics' },
  { icon: Settings, label: 'Settings', href: '/settings' },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <aside className={cn(
      "w-72 h-screen bg-white border-r border-slate-200 flex flex-col p-6",
      className
    )}>
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
          <Car size={24} />
        </div>
        <span className="text-2xl font-black tracking-tight text-ford">
          AM <span className="text-blue-600">FORD</span>
        </span>
      </div>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              "sidebar-item",
              pathname === item.href && "active"
            )}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="pt-6 border-t border-slate-100">
        <button className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all font-medium">
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
