"use client";

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { Navbar } from '@/components/navbar';
import { fetchVehicles, deleteVehicle, logDetailingAction, getBatchDetailingStats } from '@/app/actions/vehicle-actions';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  Zap,
  CheckCircle2,
  PlusCircle,
  List,
  Wrench,
  Send,
  CheckSquare,
  Box,
  Check,
  Shield,
  MapPin,
  RefreshCw,
  Info,
  LucideIcon,
  AlertTriangle,
  Search,
  Filter,
  Trash2,
  FileText,
  MessageSquare,
  Sparkles,
  Play,
  Pause,
  PlayCircle,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { IntakeModal } from '@/components/modals/intake-modal';
import { Vehicle } from '@/types/vehicle';
import { VehicleDetailsModal } from '@/components/modals/vehicle-details-modal';
import { RoOpenModal } from '@/components/modals/ro-open-modal';
import { ApprovalSentModal } from '@/components/modals/approval-sent-modal';
import { ApprovalCompletedModal } from '@/components/modals/approval-completed-modal';
import { WorkDoneModal } from '@/components/modals/work-done-modal';
import { DetailRecModal } from '@/components/modals/detail-rec-modal';
import { DetailCompModal } from '@/components/modals/detail-comp-modal';
import { DetailInsModal } from '@/components/modals/detail-ins-modal';
import { LotModal } from '@/components/modals/lot-modal';

import { getCurrentUser } from '@/app/actions/auth-actions';
import { UserCredential } from '@/types/vehicle';
import { format, differenceInMinutes, parseISO, isAfter } from 'date-fns';

// Component to handle search params with proper Suspense boundary
function SearchParamsHandler({
  onVehicleIdDetected
}: {
  onVehicleIdDetected: (vehicleId: string | null) => void
}) {
  const searchParams = useSearchParams();
  
  useEffect(() => {
    const vehicleId = searchParams.get('vehicleId');
    onVehicleIdDetected(vehicleId);
  }, [searchParams, onVehicleIdDetected]);
  
  return null; // This component doesn't render anything
}

function DashboardContent({ initialVehicleId }: { initialVehicleId: string | null }) {
  const [vehiclesList, setVehiclesList] = useState<Vehicle[]>([]);
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);
  const [user, setUser] = useState<UserCredential | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [detailingStats, setDetailingStats] = useState<Record<string, { totalActiveMinutes: number; currentStatus: string }>>({});
  const [pendingVehicleId, setPendingVehicleId] = useState<string | null>(initialVehicleId);
  const router = useRouter();

  const refreshData = async () => {
    try {
      const liveData = await fetchVehicles();
      setVehiclesList(liveData);
      
      // Fetch detailing stats for detailing vehicles
      const detailingVehicleIds = liveData
        .filter(v => v.work_completed_actual && !v.detail_completed_actual)
        .map(v => v.id);
      
      if (detailingVehicleIds.length > 0) {
        const stats = await getBatchDetailingStats(detailingVehicleIds);
        setDetailingStats(stats);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      setVehiclesList([]);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const checkAuthAndFetch = async () => {
      try {
        const { user: authUser, error: authError } = await getCurrentUser();
        
        if (authError || !authUser) {
          router.push('/login');
          return;
        }

        if (isMounted) setUser(authUser);

        const liveData = await fetchVehicles();
        if (isMounted) {
          setVehiclesList(liveData);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('[DASHBOARD] Critical initialization error:', error);
        if (isMounted) {
          setIsLoading(false);
          // Redirect to login if we can't verify auth
          router.push('/login');
        }
      }
    };

    checkAuthAndFetch();
    return () => { isMounted = false; };
  }, [router]);

  // Update pending vehicle ID when initialVehicleId changes
  useEffect(() => {
    if (initialVehicleId) {
      setPendingVehicleId(initialVehicleId);
    }
  }, [initialVehicleId]);

  // Handle notification deep link - open vehicle details modal when vehicleId is detected
  useEffect(() => {
    if (pendingVehicleId && vehiclesList.length > 0) {
      const vehicle = vehiclesList.find(v => v.id === pendingVehicleId);
      if (vehicle) {
        setActiveVehicle(vehicle);
        toggleModal('details', true, vehicle);
        // Clear the URL parameter after opening modal
        router.replace('/dashboard', { scroll: false });
        setPendingVehicleId(null); // Clear pending ID
      }
    }
  }, [pendingVehicleId, vehiclesList, router]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterSource, setFilterSource] = useState('All Sources');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [filterStage, setFilterStage] = useState('All Stages');

  // Modal States
  const [modals, setModals] = useState({
    intake: false,
    details: false,
    ro: false,
    appSent: false,
    appComp: false,
    workDone: false,
    detRec: false,
    detComp: false,
    detIns: false,
    lot: false
  });

  const toggleModal = (name: keyof typeof modals, isOpen: boolean, vehicle?: Vehicle) => {
    if (vehicle) setActiveVehicle(vehicle);
    setModals(prev => ({ ...prev, [name]: isOpen }));
  };

  const handleDelete = async (vehicleId: string) => {
    if (!window.confirm('PERMANENT ACTION: Are you sure you want to DELETE this vehicle? This cannot be undone.')) {
      return;
    }

    try {
      const result = await deleteVehicle(vehicleId);
      if (result.success) {
        refreshData();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('An unexpected error occurred during deletion.');
    }
  };

  const getStageAction = (item: Vehicle) => {
    const isDone = !!item.parked_on_lot_actual;
    const needsLot = item.detail_inspection_actual && !item.parked_on_lot_actual;
    const needsDetailIns = item.detail_completed_actual && !item.detail_inspection_actual;
    const needsDetailDone = item.detail_received_actual && !item.detail_completed_actual;
    const needsDetailIntake = item.work_completed_actual && !item.detail_received_actual;
    const needsWorkDone = item.approval_completed_actual && !item.work_completed_actual;
    const needsFinalize = item.approval_sent_actual && !item.approval_completed_actual;
    const needsApproval = item.ro_open_ahmer_actual && !item.approval_sent_actual;

    const action: {
      text: string;
      icon: LucideIcon;
      modal: keyof typeof modals | null;
      clickable: boolean;
    } = { text: 'Open RO', icon: Wrench, modal: 'ro', clickable: true };

    if (isDone) {
      action.text = 'Completed';
      action.icon = CheckCircle2;
      action.modal = null;
      action.clickable = false;
    } else if (needsLot) {
      action.text = 'Park on Lot';
      action.icon = MapPin;
      action.modal = 'lot';
      action.clickable = true;
    } else if (needsDetailIns) {
      action.text = 'Inspect Detail';
      action.icon = Shield;
      action.modal = 'detIns';
      action.clickable = true;
    } else if (needsDetailDone) {
      action.text = 'Complete Detail';
      action.icon = Check;
      action.modal = 'detComp';
      action.clickable = true;
    } else if (needsDetailIntake) {
      action.text = 'Receive for Detail';
      action.icon = Box;
      action.modal = 'detRec';
      action.clickable = true;
    } else if (needsWorkDone) {
      action.text = 'Complete Work';
      action.icon = CheckCircle2;
      action.modal = 'workDone';
      action.clickable = true;
    } else if (needsFinalize) {
      action.text = 'Finalize Approval';
      action.icon = CheckSquare;
      action.modal = 'appComp';
      action.clickable = true;
    } else if (needsApproval) {
      action.text = 'Send Approval';
      action.icon = Send;
      action.modal = 'appSent';
      action.clickable = true;
    } else if (item.ro_open_ahmer_actual) {
      action.text = 'In Progress';
      action.icon = RefreshCw;
      action.modal = null;
      action.clickable = false;
    }

    if (user?.role === 3) {
      const isDetStage = action.modal ? ['detRec', 'detComp', 'detIns'].includes(action.modal) : false;
      if (!isDetStage && action.clickable) {
        return { ...action, text: 'Locked: Access Denied', clickable: false, icon: Shield };
      }
    }

    return action;
  };

  const getDeadlineInfo = (v: Vehicle) => {
    let plannedTime: string | null | undefined = null;

    // Identify current pending stage
    if (!v.ro_open_ahmer_actual) plannedTime = v.ro_open_ahmer_planned;
    else if (!v.approval_sent_actual) plannedTime = v.approval_sent_planned;
    else if (!v.approval_completed_actual) plannedTime = v.approval_completed_planned;
    else if (!v.work_completed_actual) plannedTime = v.work_completed_planned;
    else if (!v.detail_received_actual) plannedTime = v.detail_received_planned;
    else if (!v.detail_completed_actual) plannedTime = v.detail_completed_planned;
    else if (!v.detail_inspection_actual) plannedTime = v.detail_inspection_planned;
    else if (!v.parked_on_lot_actual) plannedTime = v.parked_on_lot_planned;

    if (!plannedTime) return { timeString: '0h 0m', dueDateString: 'N/A', isOverdue: false };

    const now = new Date();
    let plannedDate;
    try {
      plannedDate = parseISO(plannedTime);
      if (isNaN(plannedDate.getTime())) throw new Error('Invalid Date');
    } catch (e) {
      return { timeString: 'N/A', dueDateString: 'Invalid Data', isOverdue: false };
    }
    const isOverdue = isAfter(now, plannedDate);

    if (isOverdue) {
      const totalMins = differenceInMinutes(now, plannedDate);
      const hours = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      return {
        timeString: `${hours}h ${mins}m`,
        dueDateString: format(plannedDate, 'MMM d, HH:mm'),
        isOverdue: true
      };
    } else {
      return {
        timeString: 'On Track',
        dueDateString: format(plannedDate, 'MMM d, HH:mm'),
        isOverdue: false
      };
    }
  };

  const filteredVehicles = vehiclesList
    .filter(v => {
      // Hide completed vehicles from recent activity
      if (v.parked_on_lot_actual) return false;

      // Hide non-detailing vehicles from detailers (role 3)
      const isDetailer = user?.role === 3;
      const isDetailingVehicle = !!v.work_completed_actual;
      if (isDetailer && !isDetailingVehicle) return false;

      // 1. Search Query
      if (searchQuery && !v.stock?.toLowerCase().includes(searchQuery.toLowerCase()) && !v.model?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      // 2. Source Filter
      if (filterSource !== 'All Sources' && v.source?.toUpperCase() !== filterSource.toUpperCase()) {
        return false;
      }

      // 3. Status Filter (On Track vs Delayed)
      if (filterStatus !== 'All Status') {
        const deadline = getDeadlineInfo(v);
        if (filterStatus === 'Delayed' && !deadline.isOverdue) return false;
        if (filterStatus === 'Active' && deadline.isOverdue) return false;
      }

      // 4. Stage Filter
      if (filterStage !== 'All Stages') {
        const isIntake = !v.ro_open_ahmer_actual;
        const isRO = v.ro_open_ahmer_actual && !v.approval_sent_actual;
        const isApproval = v.approval_sent_actual && !v.approval_completed_actual;
        const isMechanical = v.approval_completed_actual && !v.work_completed_actual;
        const isDetailing = v.work_completed_actual && !v.parked_on_lot_actual;

        if (filterStage === 'Intake' && !isIntake) return false;
        if (filterStage === 'RO' && !isRO) return false;
        if (filterStage === 'Approval' && !isApproval) return false;
        if (filterStage === 'Mechanical' && !isMechanical) return false;
        if (filterStage === 'Detailing' && !isDetailing) return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Sort by created_at timestamp, newest first
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return dateB - dateA;
    });

  return (
    <main className="relative min-h-screen pt-24 pb-12 px-6 md:px-12 bg-gradient-to-br from-slate-50 to-slate-100">
      <Navbar isLoggedIn={!!user} />

      <div className="absolute top-[-10%] right-[-5%] w-[40rem] h-[40rem] bg-[#014568]/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[30rem] h-[30rem] bg-[#014568]/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Section - Restored Old High-Fidelity Design (Optimized Size) */}
        <div className="bg-white/80 backdrop-blur-md border border-white shadow-xl shadow-slate-200/50 rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 mb-6 md:mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all hover:shadow-2xl hover:shadow-slate-200/60">
          {/* Left Section: Title */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="relative pl-5 md:pl-6">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 md:h-12 bg-[#014568] rounded-full shadow-[0_0_15px_rgba(1,69,104,0.3)]"></div>
              <div>
                <h1 className="text-2xl md:text-4xl font-black tracking-tighter text-[#014568]">
                  Operations <span className="text-slate-400">Center</span>
                </h1>
                <div className="flex items-center gap-3 md:gap-4 mt-2 md:mt-3">
                  <div className="px-2 md:px-3 py-1 bg-[#014568] rounded-lg text-[0.55rem] md:text-[0.6rem] font-black text-white uppercase tracking-[0.2em] shadow-lg shadow-[#014568]/20">
                    ACTIVE
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[#014568] text-[0.7rem] md:text-[0.75rem] font-black tracking-tight">{user?.name || 'User'}</span>
                    <span className="text-slate-400 text-[0.55rem] md:text-[0.6rem] font-bold uppercase tracking-wider">{user?.role === 0 ? 'Admin' : 'Staff'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Section: Stats */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2 md:pb-0 no-scrollbar flex-1 lg:flex-none lg:justify-end">
            {isLoading ? (
              [1, 2, 3, 4].map(i => <div key={i} className="h-16 w-32 md:w-36 bg-slate-50 rounded-2xl animate-pulse shrink-0" />)
            ) : (
              <>
                <StatCard icon={LayoutGrid} label="Inventory" value={vehiclesList.length.toString()} color="slate" />
                <StatCard icon={Zap} label="Active" value={vehiclesList.filter(v => v.ro_open_ahmer_actual && !v.parked_on_lot_actual).length.toString()} color="amber" />
                <StatCard icon={AlertTriangle} label="Bottlenecks" value={vehiclesList.filter(v => v.ro_open_ahmer_actual && !v.work_completed_actual).length.toString()} color="red" />
                <StatCard icon={CheckCircle2} label="Finalized" value={vehiclesList.filter(v => !!v.parked_on_lot_actual).length.toString()} color="green" />
              </>
            )}
          </div>
        </div>

        {/* Dashboard Content Container */}
        <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 md:p-12">
            <div className="flex flex-col gap-6 md:gap-8 mb-8 md:mb-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl md:rounded-3xl bg-slate-50 flex items-center justify-center text-[#014568] shadow-sm border border-slate-100 shrink-0">
                    <List className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-[#014568] tracking-tight uppercase">Recent Activity</h3>
                    <p className="text-[0.6rem] text-slate-400 font-bold uppercase tracking-widest mt-1">Live Operational Workflow</p>
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative group flex-1 sm:flex-none">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-ford transition-colors" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search Records..."
                      className="bg-slate-50/50 border border-slate-100 rounded-2xl sm:rounded-[1.5rem] pl-14 pr-8 py-4 text-xs font-bold outline-none focus:bg-white focus:border-[#014568] focus:ring-4 focus:ring-[#014568]/5 transition-all w-full sm:w-64 md:w-80 shadow-sm"
                    />
                  </div>
                  {user?.role !== 3 && (
                    <button onClick={() => toggleModal('intake', true)} className="w-full sm:w-auto px-6 md:px-10 py-4 bg-[#014568] hover:bg-[#003a54] text-white rounded-2xl sm:rounded-[1.5rem] text-[0.65rem] md:text-[0.7rem] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-xl shadow-[#014568]/20 active:scale-95 group shrink-0 cursor-pointer">
                      <PlusCircle className="w-4 h-4 text-green-400 group-hover:rotate-90 transition-transform duration-500" /> Intake
                    </button>
                  )}
                </div>
              </div>

              {/* Advanced Filter Row - Scrollable on mobile */}
              <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2 md:pb-0">
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50/50 rounded-2xl border border-slate-100/50 min-w-max">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[0.6rem] font-black text-slate-400 uppercase tracking-widest mr-2 border-r border-slate-100 pr-3">Refine</span>
                  
                  <div className="flex items-center gap-3">
                    <select 
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="bg-transparent text-[0.65rem] font-black text-[#014568] uppercase tracking-wider outline-none cursor-pointer hover:text-[#003a54] transition-colors"
                    >
                      <option value="All Status">All Status</option>
                      <option value="Active">On Track</option>
                      <option value="Delayed">Delayed</option>
                    </select>

                    <div className="w-px h-4 bg-slate-200"></div>

                    <select 
                      value={filterStage}
                      onChange={(e) => setFilterStage(e.target.value)}
                      className="bg-transparent text-[0.65rem] font-black text-[#014568] uppercase tracking-wider outline-none cursor-pointer hover:text-[#003a54] transition-colors"
                    >
                      <option value="All Stages">All Stages</option>
                      <option value="Intake">Intake</option>
                      <option value="RO">RO Opened</option>
                      <option value="Approval">Awaiting Approval</option>
                      <option value="Mechanical">In Mechanical</option>
                      <option value="Detailing">In Detailing</option>
                    </select>

                    <div className="w-px h-4 bg-slate-200"></div>

                    <select 
                      value={filterSource}
                      onChange={(e) => setFilterSource(e.target.value)}
                      className="bg-transparent text-[0.65rem] font-black text-[#004b6a] uppercase tracking-wider outline-none cursor-pointer hover:text-ford transition-colors"
                    >
                      <option value="All Sources">All Sources</option>
                      <option value="Auction">Auction</option>
                      <option value="Trade">Trade-In</option>
                      <option value="Dealer">Dealer</option>
                    </select>
                  </div>
                </div>

                {/* Filter Clear Pill */}
                {(filterStatus !== 'All Status' || filterStage !== 'All Stages' || filterSource !== 'All Sources') && (
                  <button 
                    onClick={() => {
                      setFilterStatus('All Status');
                      setFilterStage('All Stages');
                      setFilterSource('All Sources');
                    }}
                    className="px-5 py-2 bg-rose-50 text-rose-500 rounded-xl text-[0.6rem] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all active:scale-95 border border-rose-100 whitespace-nowrap"
                  >
                    Clear Filters
                  </button>
                )}
                
                <div className="ml-auto px-4 whitespace-nowrap">
                  <p className="text-[0.6rem] font-black text-slate-300 uppercase tracking-widest">
                    {filteredVehicles.length} Records
                  </p>
                </div>
              </div>
            </div>


            {/* Mobile View Card List (Replaces table on small screens) */}
            <div className="lg:hidden flex flex-col gap-4 mb-6">
              {isLoading ? (
                [1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-50 rounded-3xl animate-pulse" />)
              ) : filteredVehicles.length === 0 ? (
                <div className="py-20 text-center text-slate-300 font-black uppercase tracking-widest text-xs italic">No Active Records</div>
              ) : (
                filteredVehicles.map((item) => {
                  const action = getStageAction(item);
                  const ActionIcon = action.icon;
                  const deadline = getDeadlineInfo(item);
                  
                  return (
                    <div key={item.id} className="bg-white rounded-2xl p-4 flex flex-row items-center justify-between gap-6 shadow-sm border border-slate-100">
                      {/* Top Action Row */}
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-black text-[#004b6a]">{item.stock}</span>
                            <span className={cn(
                              "px-2 py-0.5 rounded-lg text-[0.5rem] font-black uppercase tracking-widest",
                              deadline.isOverdue ? "bg-rose-100 text-rose-600" : "bg-blue-100 text-blue-600"
                            )}>
                              {item.source}
                            </span>
                          </div>
                          <h4 className="text-xs font-black text-slate-800">{item.year} {item.make} {item.model}</h4>
                        </div>

                        <div className="flex items-center gap-2">
                          <button onClick={() => toggleModal('details', true, item)} className="p-3 bg-white rounded-xl text-slate-400 shadow-sm border border-slate-100">
                            <Info className="w-4 h-4" />
                          </button>
                          {user?.role === 0 && (
                            <button onClick={() => handleDelete(item.id)} className="p-3 bg-white rounded-xl text-slate-400 shadow-sm border border-slate-100">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            disabled={!action.clickable}
                            onClick={() => action.modal && toggleModal(action.modal, true, item)}
                            className={cn(
                              "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                              action.clickable ? "bg-[#004b6a] text-white shadow-lg shadow-blue-900/10 animate-pulse" : "bg-slate-200 text-slate-400"
                            )}
                          >
                            <ActionIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Bottom Info Row */}
                      <div className="flex items-center justify-between pt-4 border-t border-slate-100/50">
                        <div>
                          <p className={cn("text-[0.65rem] font-black uppercase tracking-tighter", deadline.isOverdue ? "text-rose-500" : "text-slate-500")}>
                            {deadline.timeString} • {deadline.isOverdue ? 'Delayed' : 'On Track'}
                          </p>
                        </div>
                        {item.service_pdf_url && (
                          <a href={item.service_pdf_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[0.55rem] font-black text-ford uppercase tracking-widest">
                            <FileText className="w-3.5 h-3.5" /> View PDF
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop View Table (Hidden on Mobile) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100/50">
                    <th className="pl-6 py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Stock #</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Year</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Make</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Model</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Source</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Operational Timer</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                    <th className="py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em]">Documents</th>
                    <th className="pr-10 py-6 text-[0.65rem] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {isLoading ? (
                    [1, 2, 3, 4, 5].map(i => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={9} className="py-10"><div className="h-4 bg-slate-50 rounded w-full" /></td>
                      </tr>
                    ))
                  ) : filteredVehicles.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-24 text-center text-slate-400 text-sm font-black uppercase tracking-widest opacity-50 italic">No Active Workflow Records</td>
                    </tr>
                  ) : (
                    filteredVehicles.map((item) => {
                      const action = getStageAction(item);
                      const ActionIcon = action.icon;
                      const deadline = getDeadlineInfo(item);
                      
                      // Map icons to stages
                      const getStageIcon = (v: Vehicle) => {
                        if (v.parked_on_lot_actual) return <MapPin className="w-4 h-4 text-emerald-500" />;
                        if (v.detail_inspection_actual) return <Shield className="w-4 h-4 text-rose-500" />;
                        if (v.detail_completed_actual) return <Sparkles className="w-4 h-4 text-amber-500" />;
                        if (v.detail_received_actual) return <Zap className="w-4 h-4 text-blue-500" />;
                        if (v.work_completed_actual) return <CheckCircle2 className="w-4 h-4 text-green-500" />;
                        if (v.approval_completed_actual) return <CheckSquare className="w-4 h-4 text-amber-600" />;
                        if (v.approval_sent_actual) return <Send className="w-4 h-4 text-blue-400" />;
                        if (v.ro_open_ahmer_actual) return <Wrench className="w-4 h-4 text-ford" />;
                        return <PlusCircle className="w-4 h-4 text-slate-300" />;
                      };

                      return (
                        <tr key={item.id} className="group hover:bg-slate-50/50 transition-all">
                          <td className="py-8 font-black text-sm text-[#004b6a] group-hover:translate-x-1 transition-transform">
                            <div className="flex items-center gap-3">
                              {getStageIcon(item)}
                              {item.stock}
                            </div>
                          </td>
                          <td className="py-8 text-sm font-bold text-slate-500">{item.year}</td>
                          <td className="py-8 text-sm font-black text-[#1e293b]">{item.make}</td>
                          <td className="py-8 text-sm font-bold text-slate-600">{item.model}</td>
                          <td className="py-8 text-[0.65rem] font-black text-slate-400 uppercase tracking-widest">{item.source}</td>
                          <td className="py-8">
                            <p className={cn("text-sm font-black tracking-tight", deadline.isOverdue ? "text-rose-500" : "text-slate-800")}>
                              {deadline.timeString}
                            </p>
                            <p className="text-[0.6rem] font-bold text-slate-400 uppercase mt-1 tracking-tighter">Due: {deadline.dueDateString}</p>
                          </td>
                          <td className="py-8">
                            <span className={cn(
                              "px-4 py-1.5 rounded-xl text-[0.6rem] font-black uppercase tracking-widest border shadow-sm",
                              deadline.isOverdue ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-slate-50 text-slate-400 border-slate-100"
                            )}>
                              {deadline.isOverdue ? "Delayed" : "Active"}
                            </span>
                          </td>
                          <td className="py-8">
                            {item.service_pdf_url ? (
                              <a 
                                href={item.service_pdf_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-ford/5 text-ford text-[0.6rem] font-black uppercase tracking-widest rounded-lg border border-ford/10 hover:bg-ford hover:text-white transition-all shadow-sm"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                View PDF
                              </a>
                            ) : (
                              <span className="text-[0.6rem] font-bold text-slate-300 uppercase tracking-widest">N/A</span>
                            )}
                          </td>
                          <td className="py-8 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <button onClick={() => toggleModal('details', true, item)} className="p-3 bg-white border border-slate-100 rounded-xl text-slate-400 hover:text-[#004b6a] hover:border-[#004b6a]/30 transition-all shadow-sm active:scale-95">
                                <Info className="w-5 h-5" />
                              </button>
                              {user?.role === 0 && (
                                <button onClick={() => handleDelete(item.id)} className="p-3 bg-white border border-slate-100 rounded-xl text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-all shadow-sm active:scale-95">
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              )}
                              
                              {/* Detailing Control Buttons for Detailers */}
                              {user?.role === 3 && item.work_completed_actual && !item.detail_completed_actual ? (
                                <div className="flex items-center gap-2">
                                  {/* Work Time Display */}
                                  <div className="flex items-center gap-2 px-3 py-2 bg-ford/5 border border-ford/10 rounded-xl">
                                    <Clock className="w-4 h-4 text-ford" />
                                    <span className="text-xs font-black text-ford">
                                      {detailingStats[item.id]?.totalActiveMinutes || 0}m
                                    </span>
                                  </div>
                                  
                                  {/* Start Button - Only show if QUEUED */}
                                  {(!detailingStats[item.id] || detailingStats[item.id]?.currentStatus === 'QUEUED') && (
                                    <button
                                      onClick={async () => {
                                        await logDetailingAction(item.id, 'START', user.name || 'Detailer');
                                        refreshData();
                                      }}
                                      className="p-3 bg-emerald-500 border border-emerald-600 rounded-xl text-white hover:bg-emerald-600 transition-all shadow-sm active:scale-95"
                                      title="Start Detail"
                                    >
                                      <Play className="w-5 h-5 fill-white" />
                                    </button>
                                  )}
                                  
                                  {/* Pause Button - Only show if ACTIVE */}
                                  {detailingStats[item.id]?.currentStatus === 'ACTIVE' && (
                                    <button
                                      onClick={async () => {
                                        await logDetailingAction(item.id, 'PAUSE', user.name || 'Detailer');
                                        refreshData();
                                      }}
                                      className="p-3 bg-amber-500 border border-amber-600 rounded-xl text-white hover:bg-amber-600 transition-all shadow-sm active:scale-95"
                                      title="Pause Detail"
                                    >
                                      <Pause className="w-5 h-5 fill-white" />
                                    </button>
                                  )}
                                  
                                  {/* Resume Button - Only show if PAUSED */}
                                  {detailingStats[item.id]?.currentStatus === 'PAUSED' && (
                                    <button
                                      onClick={async () => {
                                        await logDetailingAction(item.id, 'RESUME', user.name || 'Detailer');
                                        refreshData();
                                      }}
                                      className="p-3 bg-blue-500 border border-blue-600 rounded-xl text-white hover:bg-blue-600 transition-all shadow-sm active:scale-95"
                                      title="Resume Detail"
                                    >
                                      <PlayCircle className="w-5 h-5" />
                                    </button>
                                  )}
                                  
                                  {/* Finish Button - Show if ACTIVE or PAUSED */}
                                  {(detailingStats[item.id]?.currentStatus === 'ACTIVE' || detailingStats[item.id]?.currentStatus === 'PAUSED') && (
                                    <button
                                      onClick={async () => {
                                        if (confirm('Complete detailing for this unit?')) {
                                          await logDetailingAction(item.id, 'COMPLETE', user.name || 'Detailer');
                                          refreshData();
                                        }
                                      }}
                                      className="p-3 bg-ford border border-ford rounded-xl text-white hover:bg-[#003a54] transition-all shadow-sm active:scale-95"
                                      title="Finish Detail"
                                    >
                                      <CheckCircle className="w-5 h-5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                /* Regular Action Button for Non-Detailers or Non-Detailing Vehicles */
                                <button
                                  disabled={!action.clickable}
                                  onClick={() => action.modal && toggleModal(action.modal, true, item)}
                                  className={cn(
                                    "flex text-[0.6rem] font-black uppercase tracking-[0.15em] items-center justify-center gap-3 w-[180px] h-[52px] rounded-2xl transition-all shrink-0",
                                    action.clickable ? "bg-[#004b6a] text-white hover:bg-[#003a54] shadow-lg shadow-blue-900/10 active:scale-95" : "bg-slate-50 text-slate-300 border border-slate-100 cursor-default"
                                  )}
                                >
                                  <ActionIcon className="w-4 h-4" />
                                  {action.text}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <IntakeModal
        isOpen={modals.intake}
        userName={user?.name || ''}
        onClose={() => { toggleModal('intake', false); refreshData(); }}
      />
      {activeVehicle && (
        <>
          <VehicleDetailsModal isOpen={modals.details} vehicle={activeVehicle} onClose={() => toggleModal('details', false)} />
          <RoOpenModal
            isOpen={modals.ro}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('ro', false); refreshData(); }}
          />
          <ApprovalSentModal
            isOpen={modals.appSent}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('appSent', false); refreshData(); }}
          />
          <ApprovalCompletedModal
            isOpen={modals.appComp}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('appComp', false); refreshData(); }}
          />
          <WorkDoneModal
            isOpen={modals.workDone}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('workDone', false); refreshData(); }}
          />
          <DetailRecModal
            isOpen={modals.detRec}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('detRec', false); refreshData(); }}
          />
          <DetailCompModal
            isOpen={modals.detComp}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('detComp', false); refreshData(); }}
          />
          <DetailInsModal
            isOpen={modals.detIns}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('detIns', false); refreshData(); }}
          />
          <LotModal
            isOpen={modals.lot}
            vehicle={activeVehicle}
            userName={user?.name || ''}
            onClose={() => { toggleModal('lot', false); refreshData(); }}
          />
        </>
      )}
    </main>
  );
}

export default function DashboardPage() {
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  
  const handleVehicleIdDetected = useCallback((id: string | null) => {
    setVehicleId(id);
  }, []);
  
  return (
    <>
      <Suspense fallback={null}>
        <SearchParamsHandler onVehicleIdDetected={handleVehicleIdDetected} />
      </Suspense>
      <Suspense fallback={
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-ford"></div>
            <p className="mt-4 text-sm font-bold text-slate-600">Loading Dashboard...</p>
          </div>
        </div>
      }>
        <DashboardContent initialVehicleId={vehicleId} />
      </Suspense>
    </>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: LucideIcon; label: string; value: string; color: string }) {
  const colorMap: Record<string, { bg: string; iconBg: string; icon: string; text: string; val: string; border: string }> = {
    slate: {
      bg: 'bg-slate-50/40 dark:bg-slate-900/40',
      iconBg: 'bg-slate-100 dark:bg-slate-800',
      icon: 'text-slate-500 dark:text-slate-400',
      text: 'text-slate-400 dark:text-slate-500',
      val: 'text-[#004b6a] dark:text-white',
      border: 'border-slate-100/50 dark:border-white/5'
    },
    amber: {
      bg: 'bg-amber-50/40 dark:bg-amber-900/10',
      iconBg: 'bg-amber-100/60 dark:bg-amber-500/10',
      icon: 'text-amber-600',
      text: 'text-amber-600/70',
      val: 'text-slate-900 dark:text-amber-100',
      border: 'border-amber-100/50 dark:border-amber-500/10'
    },
    red: {
      bg: 'bg-rose-50/40 dark:bg-rose-900/10',
      iconBg: 'bg-rose-100/60 dark:bg-rose-500/10',
      icon: 'text-rose-600',
      text: 'text-rose-500/70 dark:text-rose-400/70',
      val: 'text-rose-700 dark:text-rose-100',
      border: 'border-rose-100/50 dark:border-rose-500/10'
    },
    green: {
      bg: 'bg-emerald-50/40 dark:bg-emerald-900/10',
      iconBg: 'bg-emerald-100/60 dark:bg-emerald-500/10',
      icon: 'text-emerald-600',
      text: 'text-emerald-500/70 dark:text-emerald-400/70',
      val: 'text-emerald-700 dark:text-emerald-100',
      border: 'border-emerald-100/50 dark:border-emerald-500/10'
    }
  };

  const theme = colorMap[color] || colorMap.slate;

  return (
    <div className={cn(
      "flex items-center gap-3 p-3 md:p-4 rounded-2xl border shadow-sm shrink-0 min-w-[140px] md:min-w-[170px] transition-all hover:shadow-md group",
      theme.bg,
      theme.border
    )}>
      <div className={cn(
        "w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:scale-110",
        theme.iconBg
      )}>
        <Icon className={cn("w-4 h-4 md:w-5 md:h-5", theme.icon)} />
      </div>
      <div>
        <p className={cn("text-[0.5rem] md:text-[0.55rem] font-black uppercase tracking-widest mb-0.5", theme.text)}>{label}</p>
        <h3 className={cn("text-xl md:text-2xl font-black leading-none tracking-tight", theme.val)}>{value}</h3>
      </div>
    </div>
  );
}

function HealthBar({ vehicles }: { vehicles: Vehicle[] }) {
  const total = vehicles.length || 1;
  const finalized = vehicles.filter(v => !!v.parked_on_lot_actual).length;
  const healthPercent = Math.round((finalized / total) * 100);
  const isCritical = healthPercent < 20;

  return (
    <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-[2rem] p-7 border border-slate-100 dark:border-white/5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 transition-all">
      <div className="flex items-center gap-4 shrink-0">
        <div className={cn("w-3 h-3 rounded-full animate-pulse shadow-[0_0_10px_rgba(0,0,0,0.1)]", isCritical ? "bg-rose-500 shadow-rose-500/50" : "bg-emerald-500 shadow-emerald-500/50")}></div>
        <span className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-[#004b6a] dark:text-ford-accent">Workshop Throughput Health</span>
      </div>
      <div className="flex-1 max-w-2xl bg-slate-50 dark:bg-slate-800 rounded-full h-3 overflow-hidden relative border border-slate-100/50 dark:border-white/5">
        <div className={cn("h-full rounded-full transition-all duration-1000 ease-out", isCritical ? "bg-rose-500" : "bg-emerald-500")} style={{ width: `${healthPercent}%` }}></div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xl font-black text-[#004b6a] dark:text-white">{healthPercent}%</span>
      </div>
    </div>
  );
}
