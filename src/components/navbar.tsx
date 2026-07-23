"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  LogOut,
  LayoutDashboard,
  Home,
  PieChart,
  Clock,
  Sparkles,
  Monitor,
  Layers,
  Users,
  Mail,
  Settings,
  Bell,
  Trash2,
  CheckCircle2,
  MessageSquare,
  FileDown,
  LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { logout } from '@/app/actions/auth-actions';
import { createClient } from '@/lib/supabase/client';
import { fetchNotifications, deleteNotification, fetchVehicles } from '@/app/actions/vehicle-actions';
import { Vehicle } from '@/types/vehicle';

export function Navbar({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [hasNew, setHasNew] = useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [currentUserName, setCurrentUserName] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const userRef = React.useRef<string>('');
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  // Close menu/notifications when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      // Handle Menu
      if (isMenuOpen && !target.closest('.menu-dropdown') && !target.closest('.menu-button')) {
        setIsMenuOpen(false);
      }

      // Handle Notifications
      if (isNotifOpen && !target.closest('.notif-dropdown') && !target.closest('.notif-button')) {
        setIsNotifOpen(false);
      }
    };

    if (isMenuOpen || isNotifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, isNotifOpen]);

  // Handle notifications
  React.useEffect(() => {
    if (!isLoggedIn) return;

    const loadUserData = async () => {
      try {
        // Get current user profile for role and name
        const { data: userData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;

        const authUser = userData?.user;
        if (authUser) {
          // Fetch full profile from credentials for the role
          const { data: profile, error: profileError } = await supabase
            .from('credentials')
            .select('*')
            .eq('id', authUser.id)
            .single();

          if (profileError) throw profileError;

          if (profile) {
            setCurrentUser(profile);
            setCurrentUserName(profile.name || '');
            userRef.current = profile.name || '';
          }
        }

        const data = await fetchNotifications();
        setNotifications(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('[NAVBAR] Data load failed:', err);
      }
    };

    loadUserData();

    // Subscribe to new notifications
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          try {
            // SKIP if it's our own notification
            if (payload.new.user_name === userRef.current) return;

            console.log('New notification received!', payload);
            setNotifications(prev => [payload.new, ...prev]);
            setHasNew(true);

            // Browser Notification (Foreground)
            if (Notification.permission === 'granted') {
              new Notification(payload.new.title, {
                body: payload.new.message,
                icon: '/favicon.ico'
              });
            }
          } catch (e) {
            console.error('Notification handling error:', e);
          }
        }
      )
      .subscribe();

    // Request notification permission
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'default') {
          Notification.requestPermission();
        }
      }
    } catch (e) { }

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isLoggedIn, supabase]);

  const handleDeleteNotif = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const success = await deleteNotification(id);
      if (success) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const handleNotifClick = async (notification: any) => {
    setIsNotifOpen(false);
    
    // If notification has a vehicle_id, pass it as a query parameter to open the modal
    if (notification.vehicle_id) {
      const targetPath = pathname === '/pipeline' ? '/pipeline' : '/dashboard';
      router.push(`${targetPath}?vehicleId=${notification.vehicle_id}`);
    } else {
      // Fallback to just navigating to the page
      const targetPath = pathname === '/pipeline' ? '/pipeline' : '/dashboard';
      router.push(targetPath);
    }
  };


  const handlePrint = () => {
    window.print();
  };

  return (
    <nav className="fixed top-0 left-0 right-0 w-full px-6 md:px-12 py-5 flex justify-between items-center z-[100] glass-nav font-sans no-print">
      <div className="logo relative h-8 md:h-11 w-32 md:w-44">
        <Image
          src="/brand/am-ford-logo.png"
          alt="AM Ford Logo"
          fill
          className="object-contain transition-transform duration-500 hover:scale-105"
          priority
        />
      </div>
      <div className="relative flex items-center gap-3">
        {/* Export Button (Insights Page Only) */}
        {pathname === '/insights' && (
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-3 bg-[#004b6a] text-white rounded-2xl text-[0.6rem] font-black uppercase tracking-widest hover:bg-[#003a54] transition-all shadow-lg shadow-blue-900/10 active:scale-95 group shrink-0"
          >
            <FileDown className="w-4 h-4 transition-transform group-hover:-translate-y-0.5" />
            <span className="hidden sm:inline">Download Report</span>
          </button>
        )}

        {isLoggedIn && (
          <Link
            href="/dashboard"
            className="nav-link text-ford dark:text-ford-accent flex items-center gap-2 transition-all"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">Home</span>
          </Link>
        )}

        {!isLoggedIn ? (
          <Link
            href="/login"
            className="nav-link text-ford dark:text-ford-accent border-2 border-ford/10 dark:border-white/10 hover:border-ford dark:hover:border-ford-accent transition-all"
          >
            Login
          </Link>
        ) : (
          <div className="relative">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="nav-link text-ford dark:text-ford-accent flex items-center gap-2 menu-button transition-all"
            >
              MENU
              <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isMenuOpen && "rotate-180")} />
            </button>

            {/* Dropdown Menu - Side by Side Layout */}
            <div className={cn(
              "menu-dropdown fixed md:absolute top-20 md:top-auto right-4 md:right-0 md:mt-4 w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/5 overflow-hidden transition-all duration-300 origin-top-right z-50 max-h-[calc(100vh-6rem)] flex flex-col",
              currentUser?.role === 0 ? "md:w-[32rem]" : "md:w-[20rem]",
              isMenuOpen ? "scale-100 opacity-100 pointer-events-auto" : "scale-95 opacity-0 pointer-events-none"
            )}>
              <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                {/* Operations and Management Side by Side */}
                <div className={cn(
                  "grid gap-6 mb-6",
                  currentUser?.role === 0 ? "grid-cols-2" : "grid-cols-1"
                )}>
                  {/* Operations Section */}
                  <div>
                    <p className="text-[0.65rem] text-slate-400 font-bold px-2 mb-3 uppercase tracking-[0.15em]">Operations</p>
                    <div className="space-y-1">
                      <MenuListItem icon={PieChart} label="Performance Insights" href="/insights" active={pathname === '/insights'} onClick={() => setIsMenuOpen(false)} />
                      <MenuListItem icon={Clock} label="Delay Analytics" href="/analytics" active={pathname === '/analytics'} onClick={() => setIsMenuOpen(false)} />
                      <MenuListItem icon={Sparkles} label="AI Insights" href="/ai" active={pathname === '/ai'} onClick={() => setIsMenuOpen(false)} />
                      <MenuListItem icon={Monitor} label="Workshop Board" href="/workshop" active={pathname === '/workshop'} onClick={() => setIsMenuOpen(false)} />
                      <MenuListItem icon={Layers} label="Pipeline Tracking" href="/pipeline" active={pathname === '/pipeline'} onClick={() => setIsMenuOpen(false)} />
                    </div>
                  </div>

                  {/* Management Section - Admin Only */}
                  {currentUser?.role === 0 && (
                    <div>
                      <p className="text-[0.65rem] text-slate-400 font-bold px-2 mb-3 uppercase tracking-[0.15em]">Management</p>
                      <div className="space-y-1">
                        <MenuListItem icon={Users} label="User Management" href="/users" active={pathname === '/users'} onClick={() => setIsMenuOpen(false)} />
                        <MenuListItem icon={Settings} label="Workflow Settings" href="/settings" active={pathname === '/settings'} onClick={() => setIsMenuOpen(false)} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Logout Button at Bottom */}
                <div className="pt-4 border-t border-slate-200 dark:border-white/5">
                  <p className="text-[0.65rem] text-slate-400 font-bold px-2 mb-3 uppercase tracking-[0.15em]">System</p>
                  <button
                    onClick={() => {
                      startTransition(async () => {
                        await logout();
                        setIsMenuOpen(false);
                      });
                    }}
                    disabled={isPending}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all disabled:opacity-50"
                  >
                    <LogOut className="w-5 h-5 text-red-500" />
                    <span>{isPending ? "Logging out..." : "Logout Session"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {isLoggedIn && (
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  setHasNew(false);
                  setIsMenuOpen(false);
                }}
                className={cn(
                  "p-3 rounded-2xl transition-all relative notif-button",
                  hasNew ? "bg-ford text-white shadow-lg shadow-ford/20 animate-pulse" : "bg-white/50 dark:bg-slate-800/50 backdrop-blur-md border border-white dark:border-white/5 text-slate-400 hover:text-ford"
                )}
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[1.25rem] h-5 px-1 bg-red-500 text-white text-[0.65rem] font-black rounded-full flex items-center justify-center border-2 border-white shadow-md">
                    {notifications.length > 99 ? '99+' : notifications.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              <div className={cn(
                "absolute top-16 right-0 w-80 md:w-96 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-white/5 overflow-hidden transition-all duration-300 origin-top-right z-[100] notif-dropdown",
                isNotifOpen ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"
              )}>
                <div className="p-6 bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                  <h5 className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-ford" />
                    Live Notifications
                  </h5>
                  <span className="text-[0.6rem] font-black bg-ford/10 text-ford px-2 py-0.5 rounded-full">{notifications.length} Active</span>
                </div>

                <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="py-12 text-center">
                      <CheckCircle2 className="w-8 h-8 text-slate-100 mx-auto mb-3" />
                      <p className="text-[0.65rem] font-black text-slate-300 uppercase tracking-widest">All caught up</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotifClick(n)}
                          className="p-5 hover:bg-rose-50/30 transition-colors group relative cursor-pointer"
                        >
                          <div className="flex items-start gap-4">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                              n.type === 'lifecycle' ? "bg-ford/10" : "bg-rose-500/10"
                            )}>
                              {n.type === 'lifecycle' ? (
                                <LayoutDashboard className="w-5 h-5 text-ford" />
                              ) : (
                                <MessageSquare className="w-5 h-5 text-rose-500" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className={cn(
                                  "text-xs font-black uppercase tracking-tight truncate",
                                  n.type === 'lifecycle' ? "text-ford" : "text-rose-600"
                                )}>
                                  {n.title || 'System Alert'}
                                </p>
                                <span className={cn(
                                  "w-1.5 h-1.5 rounded-full animate-pulse",
                                  n.type === 'lifecycle' ? "bg-ford" : "bg-rose-500"
                                )}></span>
                              </div>
                              <p className="text-[0.75rem] text-slate-800 font-bold leading-relaxed mt-1">{n.message}</p>
                              <p className="text-[0.55rem] text-slate-400 font-bold uppercase tracking-widest mt-2 flex items-center gap-2">
                                <span>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                <span className={cn("font-black", n.type === 'lifecycle' ? "text-ford" : "text-rose-400")}>• VIEW UPDATES</span>
                              </p>
                            </div>
                            <button
                              onClick={(e) => handleDeleteNotif(n.id, e)}
                              className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 text-center">
                  <button onClick={() => setIsNotifOpen(false)} className="text-[0.6rem] font-black text-slate-400 uppercase tracking-widest hover:text-ford transition-colors">Dismiss Panel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Remark Modal Removed - Chat System Preferred */}
      </div>
    </nav>
  );
}

function MenuListItem({
  icon: Icon,
  label,
  href,
  active,
  onClick
}: {
  icon: LucideIcon;
  label: string;
  href: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
        active
          ? "bg-ford/5 text-ford"
          : "text-slate-700 hover:bg-slate-50"
      )}
    >
      <Icon className={cn("w-5 h-5", active ? "text-ford" : "text-slate-400")} />
      <span>{label}</span>
    </Link>
  );
}