"use client";

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import {
  Wrench,
  Search,
  ExternalLink,
  MessageSquare,
  Info,
  Filter,
  Zap,
  Play,
  FileText,
  GripVertical,
  Clock,
  Pause,
  PlayCircle,
  CheckCircle,
  Lock,
  MapPin,
  ShieldCheck,
  Box,
  Send,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchVehicles, logDetailingAction, getDetailingStats, updateVehiclePriorities } from '@/app/actions/vehicle-actions';
import { Vehicle, UserCredential } from '@/types/vehicle';
import { getCurrentUser } from '@/app/actions/auth-actions';

// DND Kit Imports
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Import Modals
import { VehicleDetailsModal } from '@/components/modals/vehicle-details-modal';
import { RoOpenModal } from '@/components/modals/ro-open-modal';
import { ApprovalSentModal } from '@/components/modals/approval-sent-modal';
import { ApprovalCompletedModal } from '@/components/modals/approval-completed-modal';
import { WorkDoneModal } from '@/components/modals/work-done-modal';
import { DetailRecModal } from '@/components/modals/detail-rec-modal';
import { DetailCompModal } from '@/components/modals/detail-comp-modal';
import { DetailInsModal } from '@/components/modals/detail-ins-modal';
import { LotModal } from '@/components/modals/lot-modal';

type QueueFilter = 'all' | 'detailing' | 'mechanical';

// Sortable Item Component
function SortableVehicleCard({
  v,
  index,
  status,
  actionText,
  targetModal,
  toggleModal,
  user,
  detailingStats,
  refreshData
}: {
  v: Vehicle;
  index: number;
  status: { label: string; color: string };
  actionText: string;
  targetModal: string | null;
  toggleModal: (name: any, isOpen: boolean, vehicle?: Vehicle) => void;
  user: UserCredential | null;
  detailingStats: Record<string, { totalActiveMinutes: number; currentStatus: string }>;
  refreshData: () => Promise<void>;
}) {
  const isDetailingVehicle = !!v.work_completed_actual;
  const isDetailer = user?.role === 3;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: v.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.6 : 1,
  };

  const getStageIcon = (v: Vehicle) => {
    if (v.parked_on_lot_actual) return null;
    if (v.detail_inspection_actual) return <MapPin className="w-5 h-5" />;
    if (v.detail_completed_actual) return <ShieldCheck className="w-5 h-5" />;
    if (v.detail_received_actual) return <Sparkles className="w-5 h-5" />;
    if (v.work_completed_actual) return <Box className="w-5 h-5" />;
    if (v.approval_completed_actual) return <Wrench className="w-5 h-5" />;
    if (v.approval_sent_actual) return <CheckCircle2 className="w-5 h-5" />;
    if (v.ro_open_ahmer_actual) return <Send className="w-5 h-5" />;
    return <Play className="w-5 h-5" />;
  };

  const nextStageIcon = getStageIcon(v);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] shadow-xl shadow-slate-200/40 dark:shadow-black/20 border border-white dark:border-white/5 overflow-hidden flex flex-col group transition-all relative",
        !isDragging && "hover:translate-y-[-5px] hover:shadow-2xl hover:shadow-slate-200/60 dark:hover:shadow-black/40"
      )}
    >

      {/* Card Header */}
      <div className="p-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              {...attributes}
              {...listeners}
              className="w-7 h-7 rounded-xl flex items-center justify-center transition-colors bg-slate-100 text-slate-400 cursor-grab active:cursor-grabbing hover:bg-ford hover:text-white"
            >
              <GripVertical className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.6rem] text-slate-400 font-black uppercase tracking-widest">{v.stock}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Mobile Quick Action Button */}
            {targetModal && nextStageIcon && (
              <button
                onClick={() => toggleModal(targetModal, true, v)}
                className="md:hidden w-10 h-10 rounded-xl bg-ford text-white flex items-center justify-center shadow-lg shadow-ford/20 animate-pulse"
                title={actionText}
              >
                {nextStageIcon}
              </button>
            )}

            {v.service_pdf_url && (
              <a
                href={v.service_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-ford/10 text-ford flex items-center justify-center hover:bg-ford hover:text-white transition-all shadow-sm"
                title="View Service PDF"
              >
                <FileText className="w-5 h-5" />
              </a>
            )}
            <button
              onClick={() => toggleModal('details', true, v)}
              className="w-10 h-10 rounded-xl bg-slate-50 text-slate-300 flex items-center justify-center hover:bg-ford/5 hover:text-ford transition-all"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>
        </div>
        <h3 className="text-lg font-black text-ford tracking-tight leading-tight mb-2">{v.vehicle_display}</h3>
        <div className={cn(
          "inline-flex px-3 py-1 rounded-lg text-[0.55rem] font-black uppercase tracking-widest border",
          status.color
        )}>
          {status.label}
        </div>
      </div>

      {/* Comments */}
      <div className="px-6 pb-6 flex-1">
        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100/50">
          <p className="text-[0.55rem] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
            <MessageSquare className="w-3 h-3" /> Latest Remarks
          </p>
          <p className="text-[0.7rem] text-slate-600 font-bold leading-relaxed line-clamp-3">
            {v.comments || 'No operational remarks logged for this unit.'}
          </p>
        </div>
      </div>

      {/* Detailer Control Panel */}
      {user?.role === 3 && v.work_completed_actual && !v.detail_completed_actual && (
        <div className="px-6 pb-6 space-y-4">
          <div className="flex items-center justify-between bg-ford/5 border border-ford/10 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-ford" />
              <span className="text-[0.65rem] font-black text-ford uppercase tracking-widest">Work Time</span>
            </div>
            <span className="text-sm font-black text-ford">
              {detailingStats[v.id]?.totalActiveMinutes || 0}m
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(!detailingStats[v.id] || detailingStats[v.id]?.currentStatus === 'QUEUED') && (
              <button
                onClick={async () => {
                  await logDetailingAction(v.id, 'START', user.name || 'Detailer');
                  refreshData();
                }}
                className="col-span-2 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[0.6rem] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Start Detail
              </button>
            )}

            {detailingStats[v.id]?.currentStatus === 'ACTIVE' && (
              <>
                <button
                  onClick={async () => {
                    await logDetailingAction(v.id, 'PAUSE', user.name || 'Detailer');
                    refreshData();
                  }}
                  className="py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[0.6rem] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-amber-500/20"
                >
                  <Pause className="w-3.5 h-3.5 fill-white" /> Pause
                </button>
                <button
                  onClick={async () => {
                    if (confirm('Complete detailing for this unit?')) {
                      await logDetailingAction(v.id, 'COMPLETE', user.name || 'Detailer');
                      refreshData();
                    }
                  }}
                  className="py-3 bg-ford hover:bg-[#003a54] text-white rounded-xl text-[0.6rem] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-blue-900/20"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Finish
                </button>
              </>
            )}

            {detailingStats[v.id]?.currentStatus === 'PAUSED' && (
              <button
                onClick={async () => {
                  await logDetailingAction(v.id, 'RESUME', user.name || 'Detailer');
                  refreshData();
                }}
                className="col-span-2 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-[0.6rem] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-blue-500/20"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Resume Work
              </button>
            )}
          </div>
        </div>
      )}

      {/* Standard Action Button (Hidden on Mobile) */}
      {!(user?.role === 3 && v.work_completed_actual && !v.detail_completed_actual) && (
        <div className="hidden md:block px-6 pb-6 mt-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={() => targetModal && toggleModal(targetModal, true, v)}
              className={cn(
                "flex-1 py-4 rounded-2xl text-white text-[0.6rem] font-black uppercase tracking-[0.15em] flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95",
                targetModal ? "bg-ford hover:bg-[#003a54] shadow-blue-900/10" : "bg-slate-100 text-slate-300 shadow-none cursor-default"
              )}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              {actionText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WorkshopPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);
  const [draggedVehicle, setDraggedVehicle] = useState<Vehicle | null>(null);
  const [user, setUser] = useState<UserCredential | null>(null);
  const [detailingStats, setDetailingStats] = useState<Record<string, { totalActiveMinutes: number; currentStatus: string }>>({});

  const [modals, setModals] = useState({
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

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const toggleModal = (name: keyof typeof modals, isOpen: boolean, vehicle?: Vehicle) => {
    if (vehicle) setActiveVehicle(vehicle);
    setModals(prev => ({ ...prev, [name]: isOpen }));
  };

  const handleDragStart = (event: DragStartEvent) => {
    const vehicle = vehicles.find(v => v.id === event.active.id);
    if (vehicle) setDraggedVehicle(vehicle);
  };

  const refreshData = React.useCallback(async () => {
    try {
      const [liveData, { user: authUser }] = await Promise.all([
        fetchVehicles(),
        getCurrentUser()
      ]);

      setVehicles(liveData || []);
      setUser(authUser);

      if (liveData) {
        const detVehicles = liveData.filter(v => v.work_completed_actual && !v.parked_on_lot_actual);
        const statsMap: any = {};
        for (const v of detVehicles) {
          const stats = await getDetailingStats(v.id);
          if (stats.success) {
            statsMap[v.id] = { totalActiveMinutes: stats.totalActiveMinutes, currentStatus: stats.currentStatus };
          }
        }
        setDetailingStats(statsMap);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setVehicles([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initLoad = async () => {
      if (isMounted) await refreshData();
    };

    initLoad();

    const interval = setInterval(() => {
      if (isMounted) refreshData();
    }, 60000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [refreshData]);

  const handleDragEnd = async (event: DragEndEvent) => {
    setDraggedVehicle(null);
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = vehicles.findIndex(v => v.id === active.id);
      const newIndex = vehicles.findIndex(v => v.id === over.id);

      const newOrder = arrayMove(vehicles, oldIndex, newIndex);
      setVehicles(newOrder);

      // Prepare updates for priority persistence
      const updates = newOrder.map((v, i) => ({
        id: v.id,
        priority: i + 1
      }));

      await updateVehiclePriorities(updates);
    }
  };

  const getStatusInfo = (v: Vehicle) => {
    if (v.parked_on_lot_actual) return { label: 'COMPLETED', color: 'bg-green-50 text-green-600 border-green-200' };
    if (v.detail_inspection_actual) return { label: 'DETAIL_INS', color: 'bg-red-50 text-red-600 border-red-200' };
    if (v.detail_completed_actual) return { label: 'DETAIL_COMP', color: 'bg-green-50 text-green-600 border-green-200' };
    if (v.detail_received_actual) return { label: 'DETAILING', color: 'bg-blue-50 text-blue-600 border-blue-200' };
    if (v.work_completed_actual) return { label: 'WORK_COMP', color: 'bg-green-50 text-green-600 border-green-200' };
    if (v.approval_completed_actual) return { label: 'MECHANICAL', color: 'bg-amber-50 text-amber-600 border-amber-200' };
    return { label: 'PENDING', color: 'bg-slate-50 text-slate-400 border-slate-200' };
  };

  const getActionText = (v: Vehicle) => {
    if (v.parked_on_lot_actual) return 'COMPLETED';
    if (v.detail_inspection_actual) return 'PARK ON LOT';
    if (v.detail_completed_actual) return 'INSPECT DETAIL';
    if (v.detail_received_actual) return 'COMPLETE DETAIL';
    if (v.work_completed_actual) return 'RECEIVE FOR DETAIL';
    if (v.approval_completed_actual) return 'COMPLETE WORK';
    if (v.approval_sent_actual) return 'FINALIZE APPROVAL';
    if (v.ro_open_ahmer_actual) return 'SEND APPROVAL';
    return 'OPEN REPAIR ORDER';
  };

  const getTargetModal = (v: Vehicle): keyof typeof modals | null => {
    if (v.parked_on_lot_actual) return null;
    if (v.detail_inspection_actual) return 'lot';
    if (v.detail_completed_actual) return 'detIns';
    if (v.detail_received_actual) return 'detComp';
    if (v.work_completed_actual) return 'detRec';
    if (v.approval_completed_actual) return 'workDone';
    if (v.approval_sent_actual) return 'appComp';
    if (v.ro_open_ahmer_actual) return 'appSent';
    return 'ro';
  };

  const filtered = vehicles.filter(v => {
    if (v.parked_on_lot_actual) return false;
    
    // Hide locked vehicles from detailers (role 3) instead of showing them with lock overlay
    const isDetailer = user?.role === 3;
    const isDetailingVehicle = !!v.work_completed_actual;
    if (isDetailer && !isDetailingVehicle) return false;
    
    if (filter === 'all') return true;
    if (filter === 'mechanical') return !!v.approval_completed_actual && !v.work_completed_actual;
    if (filter === 'detailing') return !!v.work_completed_actual && !v.parked_on_lot_actual;
    return true;
  });

  return (
    <main className="relative min-h-screen pt-24 pb-12 px-6 md:px-12 bg-slate-50 dark:bg-[#020617] transition-colors duration-500" style={{ background: 'var(--bg-main)' }}>
      <Navbar isLoggedIn={true} />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8 md:mb-12">
          <div>
            <div className="flex items-center gap-1 mb-1">
              <div className="w-1.5 h-8 md:h-10 bg-ford rounded-full shadow-[0_0_15px_rgba(0,75,106,0.3)]"></div>
              <h2 className="text-2xl md:text-3xl font-black text-ford dark:text-white tracking-tighter ml-3">Workshop <span className="text-slate-300 dark:text-slate-600">Command Center</span></h2>
            </div>
            <div className="flex items-center gap-3 pl-5 mt-2">
              <div className="flex items-center gap-2 px-2 py-0.5 bg-rose-500 rounded text-white text-[0.55rem] font-black uppercase tracking-[0.2em] shadow-lg shadow-rose-900/10 animate-pulse shrink-0">
                <Zap className="w-2.5 h-2.5" /> Live
              </div>
              <span className="text-[0.65rem] md:text-xs text-slate-400 font-bold uppercase tracking-wider line-clamp-1">Drag cards to reorder your workflow</span>
            </div>
          </div>

          {/* Filter Tabs - Scrollable on mobile */}
          <div className="w-full lg:w-auto overflow-x-auto pb-2 md:pb-0 no-scrollbar">
            <div className="flex items-center bg-white/70 backdrop-blur-md rounded-2xl p-1.5 shadow-xl shadow-slate-200/50 border border-white min-w-max">
              <button
                onClick={() => setFilter('mechanical')}
                className={cn(
                  "px-4 md:px-6 py-2.5 md:py-3 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap",
                  filter === 'mechanical' ? "bg-ford text-white shadow-lg" : "text-slate-400 hover:text-ford dark:hover:text-ford-accent hover:bg-slate-50 dark:hover:bg-slate-800/50"
                )}
              >
                <Wrench className="w-3.5 h-3.5" /> Mechanical
              </button>
              <button
                onClick={() => setFilter('detailing')}
                className={cn(
                  "px-4 md:px-6 py-2.5 md:py-3 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap",
                  filter === 'detailing' ? "bg-ford text-white shadow-lg" : "text-slate-400 hover:text-ford dark:hover:text-ford-accent hover:bg-slate-50 dark:hover:bg-slate-800/50"
                )}
              >
                <Zap className="w-3.5 h-3.5" /> Detailing
              </button>
              <button
                onClick={() => setFilter('all')}
                className={cn(
                  "px-4 md:px-6 py-2.5 md:py-3 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                  filter === 'all' ? "bg-ford text-white shadow-lg" : "text-slate-400 hover:text-ford dark:hover:text-ford-accent hover:bg-slate-50 dark:hover:bg-slate-800/50"
                )}
              >
                All Active
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="h-64 bg-white/50 rounded-[2rem] border border-white animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-32 bg-white/50 backdrop-blur-sm rounded-[3rem] border border-white border-dashed text-center">
            <div className="w-20 h-20 bg-white rounded-3xl mx-auto flex items-center justify-center text-slate-200 mb-6 shadow-sm">
              <Search className="w-10 h-10" />
            </div>
            <p className="text-sm font-black text-slate-300 uppercase tracking-[0.4em]">Queue Empty</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filtered.map(v => v.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filtered.map((v, index) => (
                  <SortableVehicleCard
                    key={v.id}
                    v={v}
                    index={index}
                    status={getStatusInfo(v)}
                    actionText={getActionText(v)}
                    targetModal={getTargetModal(v)}
                    toggleModal={toggleModal}
                    user={user}
                    detailingStats={detailingStats}
                    refreshData={refreshData}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay adjustScale={true}>
              {draggedVehicle ? (
                <div className="w-[300px] pointer-events-none opacity-80 scale-105 rotate-2 transition-transform">
                  <SortableVehicleCard
                    v={draggedVehicle}
                    index={0}
                    status={getStatusInfo(draggedVehicle)}
                    actionText={getActionText(draggedVehicle)}
                    targetModal={null}
                    toggleModal={() => { }}
                    user={user}
                    detailingStats={detailingStats}
                    refreshData={refreshData}
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* Modals */}
      {activeVehicle && (
        <>
          <VehicleDetailsModal isOpen={modals.details} vehicle={activeVehicle} onClose={() => toggleModal('details', false)} />
          <RoOpenModal isOpen={modals.ro} vehicle={activeVehicle} onClose={() => { toggleModal('ro', false); refreshData(); }} />
          <ApprovalSentModal isOpen={modals.appSent} vehicle={activeVehicle} onClose={() => { toggleModal('appSent', false); refreshData(); }} />
          <ApprovalCompletedModal isOpen={modals.appComp} vehicle={activeVehicle} onClose={() => { toggleModal('appComp', false); refreshData(); }} />
          <WorkDoneModal isOpen={modals.workDone} vehicle={activeVehicle} onClose={() => { toggleModal('workDone', false); refreshData(); }} />
          <DetailRecModal isOpen={modals.detRec} vehicle={activeVehicle} onClose={() => { toggleModal('detRec', false); refreshData(); }} />
          <DetailCompModal isOpen={modals.detComp} vehicle={activeVehicle} onClose={() => { toggleModal('detComp', false); refreshData(); }} />
          <DetailInsModal isOpen={modals.detIns} vehicle={activeVehicle} onClose={() => { toggleModal('detIns', false); refreshData(); }} />
          <LotModal isOpen={modals.lot} vehicle={activeVehicle} onClose={() => { toggleModal('lot', false); refreshData(); }} />
        </>
      )}
    </main>
  );
}
