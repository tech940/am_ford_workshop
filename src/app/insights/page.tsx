"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { fetchVehicles } from '@/app/actions/vehicle-actions';
import { getBottleneckData } from '@/app/actions/analytics-actions';
import { Vehicle } from '@/types/vehicle';
import { Navbar } from '@/components/navbar';
import { useCurrentUser } from '@/hooks/use-current-user';
import {
  TrendingUp,
  DollarSign,
  Activity,
  Search,
  RefreshCw,
  ArrowUpRight,
  BarChart3,
  AlertTriangle,
  Clock,
  Car,
  Zap,
  Target,
  TrendingDown,
  CheckCircle2,
  XCircle,
  Calendar,
  Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line
} from 'recharts';

const COLORS = ['#014568', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

interface BottleneckVehicle {
  id: string;
  stock: string;
  vehicle_display: string;
  delayHours: number;
  delayMinutes: number;
}

interface Bottleneck {
  stage: string;
  delayedCount: number;
  avgDelayHours: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  vehicles: BottleneckVehicle[];
}

export default function InsightsPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bottlenecks, setBottlenecks] = useState<Bottleneck[]>([]);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | '7days' | '30days' | 'custom'>('all');

  // Redirect to login if no user
  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login');
    }
  }, [user, userLoading, router]);

  const loadData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [vehicleData, bottleneckData] = await Promise.all([
        fetchVehicles(),
        getBottleneckData()
      ]);
      
      setVehicles(vehicleData || []);
      setBottlenecks(bottleneckData?.bottlenecks || []);
    } catch (err) {
      console.error('Insights loadData error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && user) {
      loadData();
    }
  }, [mounted, user, loadData]);

  // Show loading while checking auth
  if (userLoading || !user) {
    return <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100" />;
  }

  if (!mounted) {
    return <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100" />;
  }

  // Apply date filter
  const getFilteredVehicles = () => {
    let filtered = vehicles;
    
    if (dateFilter === '7days') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      filtered = vehicles.filter(v => {
        const intakeDate = v.timestamp ? new Date(v.timestamp) : null;
        return intakeDate && intakeDate >= sevenDaysAgo;
      });
    } else if (dateFilter === '30days') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      filtered = vehicles.filter(v => {
        const intakeDate = v.timestamp ? new Date(v.timestamp) : null;
        return intakeDate && intakeDate >= thirtyDaysAgo;
      });
    } else if (dateFilter === 'custom' && startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // Include the entire end date
      filtered = vehicles.filter(v => {
        const intakeDate = v.timestamp ? new Date(v.timestamp) : null;
        return intakeDate && intakeDate >= start && intakeDate <= end;
      });
    }
    
    return filtered;
  };

  const filteredVehicles = getFilteredVehicles();

  // Helper for parsing cost
  const getAuthorizedTotal = (v: Vehicle) => {
    if (!v.services_json) return 0;
    try {
      const services = typeof v.services_json === 'string' ? JSON.parse(v.services_json) : v.services_json;
      if (!Array.isArray(services)) return 0;
      return services.reduce((sum: number, s: any) => {
        const status = s.status || 'approved'; 
        if (status === 'approved') {
          const cost = typeof s.cost === 'string' ? parseFloat(s.cost.replace(/[^0-9.]/g, '')) : s.cost;
          return sum + (Number.isNaN(Number(cost)) ? 0 : Number(cost));
        }
        return sum;
      }, 0);
    } catch (e) {
      return 0;
    }
  };

  // Calculate stats using filtered vehicles
  const completedVehicles = filteredVehicles.filter(v => !!v.parked_on_lot_actual);
  const totalRevenue = completedVehicles.reduce((sum, v) => sum + getAuthorizedTotal(v), 0);
  const activeVehicles = filteredVehicles.filter(v => !!v.ro_open_ahmer_actual && !v.parked_on_lot_actual);
  const projectedRevenue = activeVehicles.reduce((sum, v) => sum + getAuthorizedTotal(v), 0);

  // Efficiency calculation
  let totalStages = 0;
  let delayedStages = 0;
  const now = new Date();
  filteredVehicles.forEach(v => {
    const stages = ['ro_open_ahmer', 'approval_sent', 'approval_completed', 'work_completed', 'detail_received', 'detail_completed', 'detail_inspection', 'parked_on_lot'];
    stages.forEach(s => {
      const actual = v[`${s}_actual` as keyof Vehicle];
      const planned = v[`${s}_planned` as keyof Vehicle];
      if (planned) {
        totalStages++;
        const finishTime = actual ? new Date(actual as string) : now;
        if (finishTime > new Date(planned as string)) {
          delayedStages++;
        }
      }
    });
  });
  const efficiencyRate = totalStages > 0 ? Math.round(((totalStages - delayedStages) / totalStages) * 100) : 100;

  // Revenue trend data
  const revenueTrendData = filteredVehicles
    .filter(v => !!v.parked_on_lot_actual)
    .reduce((acc: any[], v) => {
      const date = v.parked_on_lot_actual?.split('T')[0] || 'N/A';
      const revenue = getAuthorizedTotal(v);
      const existing = acc.find(i => i.date === date);
      if (existing) existing.revenue += revenue;
      else acc.push({ date, revenue });
      return acc;
    }, [])
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  const totalBottlenecks = bottlenecks.reduce((s, b) => s + b.delayedCount, 0);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 pt-28 pb-16">
      <Navbar isLoggedIn={true} />

      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 mt-6">
        {/* Modern Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#014568] to-[#003a54] flex items-center justify-center shadow-lg shadow-[#014568]/25">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900">Performance Insights</h1>
                <p className="text-sm text-slate-500 mt-1">Real-time operational analytics</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 flex-wrap">
            {/* Date Filter Buttons */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
              <button
                onClick={() => setDateFilter('all')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                  dateFilter === 'all' ? "bg-[#014568] text-white" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                All Time
              </button>
              <button
                onClick={() => setDateFilter('7days')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                  dateFilter === '7days' ? "bg-[#014568] text-white" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                7 Days
              </button>
              <button
                onClick={() => setDateFilter('30days')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                  dateFilter === '30days' ? "bg-[#014568] text-white" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                30 Days
              </button>
              <button
                onClick={() => setDateFilter('custom')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1",
                  dateFilter === 'custom' ? "bg-[#014568] text-white" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <Calendar className="w-3 h-3" />
                Custom
              </button>
            </div>

            {/* Custom Date Range Inputs */}
            {dateFilter === 'custom' && (
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2 shadow-sm">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#014568]"
                />
                <span className="text-slate-400 text-xs">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#014568]"
                />
              </div>
            )}

            <button
              onClick={loadData}
              className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-[#014568] hover:border-[#014568] transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw className={cn("w-5 h-5", isLoading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {isLoading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse">
                  <div className="w-12 h-12 bg-slate-200 rounded-xl mb-4"></div>
                  <div className="h-3 bg-slate-200 rounded w-24 mb-2"></div>
                  <div className="h-8 bg-slate-200 rounded w-32 mb-2"></div>
                  <div className="h-3 bg-slate-200 rounded w-20"></div>
                </div>
              ))}
            </>
          ) : (
            <>
              <KPICard
                icon={DollarSign}
                label="Total Revenue"
                value={`$${totalRevenue.toLocaleString()}`}
                change="+12.5%"
                trend="up"
                color="emerald"
              />
              <KPICard
                icon={Target}
                label="Projected Revenue"
                value={`$${projectedRevenue.toLocaleString()}`}
                change="In Pipeline"
                trend="neutral"
                color="blue"
              />
              <KPICard
                icon={Zap}
                label="Efficiency Rate"
                value={`${efficiencyRate}%`}
                change={efficiencyRate >= 85 ? "Excellent" : "Needs Attention"}
                trend={efficiencyRate >= 85 ? "up" : "down"}
                color="amber"
              />
              <KPICard
                icon={AlertTriangle}
                label="Active Bottlenecks"
                value={totalBottlenecks.toString()}
                change={totalBottlenecks > 0 ? "Requires Action" : "All Clear"}
                trend={totalBottlenecks > 0 ? "down" : "up"}
                color="rose"
              />
            </>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 card-shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Revenue Trend</h3>
                <p className="text-sm text-slate-500 mt-1">Last 7 days performance</p>
              </div>
              <Activity className="w-5 h-5 text-slate-400" />
            </div>
            
            <div className="h-[300px] min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%" minHeight={300}>
                <AreaChart data={revenueTrendData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#014568" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#014568" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickFormatter={(val) => val.split('-').slice(1).join('/')}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#014568"
                    strokeWidth={3}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Efficiency Gauge */}
          <div className="bg-gradient-to-br from-[#014568] to-[#003a54] rounded-2xl p-6 text-white card-shadow-xl">
            <h3 className="text-lg font-semibold mb-6">System Efficiency</h3>
            
            <div className="flex flex-col items-center justify-center py-8">
              <div className="relative w-40 h-40">
                <svg className="w-full h-full -rotate-90">
                  <circle 
                    cx="80" cy="80" r="70" 
                    fill="transparent" 
                    stroke="rgba(255,255,255,0.2)" 
                    strokeWidth="12" 
                  />
                  <circle 
                    cx="80" cy="80" r="70" 
                    fill="transparent" 
                    stroke="white" 
                    strokeWidth="12" 
                    strokeDasharray={439.8} 
                    strokeDashoffset={439.8 * (1 - efficiencyRate / 100)} 
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold">{efficiencyRate}%</span>
                  <span className="text-xs opacity-80 mt-1">Efficient</span>
                </div>
              </div>
              
              <div className="mt-8 w-full space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="opacity-80">On-Time</span>
                  <span className="font-semibold">{totalStages - delayedStages}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="opacity-80">Delayed</span>
                  <span className="font-semibold">{delayedStages}</span>
                </div>
                <div className="h-px bg-white/20 my-2"></div>
                <div className="flex items-center justify-between text-sm">
                  <span className="opacity-80">Total Stages</span>
                  <span className="font-semibold">{totalStages}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottleneck Analysis */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 card-shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Bottleneck Analysis</h3>
              <p className="text-sm text-slate-500 mt-1">Identify and resolve workflow delays</p>
            </div>
            <AlertTriangle className="w-5 h-5 text-rose-500" />
          </div>

          {bottlenecks.length === 0 ? (
            <div className="text-center py-16">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
              <p className="text-slate-600 font-medium">No active bottlenecks detected</p>
              <p className="text-sm text-slate-400 mt-1">All workflows are running smoothly</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bottlenecks.map((b, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedStage(b.stage === selectedStage ? null : b.stage)}
                  className={cn(
                    "p-5 rounded-xl border-2 transition-all text-left cursor-pointer",
                    selectedStage === b.stage
                      ? "border-[#014568] bg-[#014568]/5 shadow-md"
                      : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center",
                      b.severity === 'critical' ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
                    )}>
                      <Clock className="w-5 h-5" />
                    </div>
                    <span className="text-2xl font-bold text-slate-900">{b.delayedCount}</span>
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-1">{b.stage}</h4>
                  <p className="text-sm text-slate-500">Avg delay: {b.avgDelayHours}h</p>
                </button>
              ))}
            </div>
          )}

          {/* Selected Stage Details */}
          {selectedStage && (
            <div className="mt-6 pt-6 border-t border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-4">Affected Vehicles - {selectedStage}</h4>
              <div className="space-y-3">
                {bottlenecks.find(b => b.stage === selectedStage)?.vehicles.map((v, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <Car className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="font-medium text-slate-900">{v.vehicle_display}</p>
                        <p className="text-sm text-slate-500">Stock: {v.stock}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-rose-600">{v.delayHours}h {v.delayMinutes}m</p>
                      <p className="text-xs text-slate-500">Delay time</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function KPICard({ icon: Icon, label, value, change, trend, color }: {
  icon: any;
  label: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  color: 'emerald' | 'blue' | 'amber' | 'rose';
}) {
  const colorClasses = {
    emerald: 'from-emerald-500 to-emerald-600 shadow-emerald-500/25',
    blue: 'from-[#014568] to-[#003a54] shadow-[#014568]/25',
    amber: 'from-amber-500 to-amber-600 shadow-amber-500/25',
    rose: 'from-rose-500 to-rose-600 shadow-rose-500/25',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 card-shadow cursor-default">
      <div className="flex items-start justify-between mb-4">
        <div className={cn(
          "w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg",
          colorClasses[color]
        )}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {trend !== 'neutral' && (
          trend === 'up' ? 
            <ArrowUpRight className="w-5 h-5 text-emerald-500" /> : 
            <TrendingDown className="w-5 h-5 text-rose-500" />
        )}
      </div>
      <p className="text-sm text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mb-2">{value}</p>
      <p className={cn(
        "text-xs font-medium",
        trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-rose-600' : 'text-slate-500'
      )}>
        {change}
      </p>
    </div>
  );
}

// Made with Bob
