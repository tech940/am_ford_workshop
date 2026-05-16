"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { Navbar } from '@/components/navbar';
import { fetchVehicles, updateVehicleStage } from '@/app/actions/vehicle-actions';
import { getWorkflowSettings } from '@/app/actions/settings-actions';
import { Vehicle, WorkflowSetting, UserCredential } from '@/types/vehicle';
import { getCurrentUser } from '@/app/actions/auth-actions';
import { calculateDelay } from '@/lib/helpers';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronUp,
  X,
  AlertTriangle,
  Play,
  Activity,
  Loader2,
  Clock,
  Zap,
  Info
} from 'lucide-react';
import { cn } from '@/lib/utils';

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

// Types
interface VehicleItem extends Vehicle {
  overdueText: string;
  actionText: string;
}

interface PipelineStage {
  id: string;
  label: string;
  units: number;
  planned?: string;
  vehicles?: VehicleItem[];
  color?: 'blue' | 'green';
}

function PipelineContent() {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [settings, setSettings] = useState<WorkflowSetting[]>([]);
  const [user, setUser] = useState<UserCredential | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);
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

  const toggleModal = (name: keyof typeof modals, isOpen: boolean, vehicle?: Vehicle) => {
    if (vehicle) setActiveVehicle(vehicle);
    setModals(prev => ({ ...prev, [name]: isOpen }));
  };

  const getOverdueText = (v: Vehicle): string => {
    // Determine current stage and get its planned time
    const stages = [
      'ro_open_ahmer',
      'approval_sent',
      'approval_completed',
      'work_completed',
      'detail_received',
      'detail_completed',
      'detail_inspection',
      'parked_on_lot'
    ];

    // Find the current active stage (first one without actual completion)
    for (const stage of stages) {
      const actualField = `${stage}_actual` as keyof Vehicle;
      const plannedField = `${stage}_planned` as keyof Vehicle;
      
      if (!v[actualField] && v[plannedField]) {
        // This is the current stage - check if it's delayed
        const delay = calculateDelay(v[plannedField] as string, null);
        if (delay.isDelayed) {
          if (delay.delayHours > 0) {
            return `${delay.delayHours}H ${delay.delayMinutes}M OVERDUE`;
          } else {
            return `${delay.delayMinutes}M OVERDUE`;
          }
        }
        return 'ON TIME';
      }
    }
    
    return 'ON TIME';
  };

  const refreshData = async () => {
    try {
      const liveData = await fetchVehicles();
      if (liveData) {
        const mappedItems: VehicleItem[] = liveData.map((v: Vehicle) => ({
          ...v,
          overdueText: getOverdueText(v),
          actionText: getActionText(v),
        }));
        setVehicles(mappedItems);
      }
    } catch (error) {
      console.error('Refresh error:', error);
    }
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

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      const { user: authUser } = await getCurrentUser();
      if (isMounted) setUser(authUser);

      try {
        const [liveData, settingsData] = await Promise.all([
          fetchVehicles(),
          getWorkflowSettings()
        ]);
        
        if (!isMounted) return;

        if (settingsData.settings) {
          setSettings(settingsData.settings);
        }

        if (liveData) {
          const mappedItems: VehicleItem[] = liveData.map((v: Vehicle) => ({
            ...v,
            overdueText: getOverdueText(v),
            actionText: getActionText(v),
          }));
          setVehicles(mappedItems);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, []);

  // Handle notification deep link - open vehicle details modal when vehicleId is in URL
  useEffect(() => {
    const vehicleId = searchParams.get('vehicleId');
    if (vehicleId && vehicles.length > 0) {
      const vehicle = vehicles.find(v => v.id === vehicleId);
      if (vehicle) {
        setActiveVehicle(vehicle);
        toggleModal('details', true, vehicle);
        // Clear the URL parameter after opening modal
        router.replace('/pipeline', { scroll: false });
      }
    }
  }, [searchParams, vehicles, router]);

  const toggleStage = (id: string) => {
    setExpandedStages(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getPlannedText = (stageName: string) => {
    const setting = settings.find(s => s.stage_name === stageName);
    if (!setting) return '0M';
    
    let unit = 'M';
    if (setting.duration_unit === 'hours') unit = 'H';
    else if (setting.duration_unit === 'days') unit = 'D';
    else if (setting.duration_unit === 'weeks') unit = 'W';
    else if (setting.duration_unit === 'months') unit = 'MO';
    else if (setting.duration_unit === 'years') unit = 'Y';
    
    return `${setting.duration_value}${unit}`;
  };

  const getVehiclesInStage = (stageId: string) => {
    return vehicles.filter(v => {
      // Hide non-detailing vehicles from detailers (role 3)
      const isDetailer = user?.role === 3;
      const isDetailingVehicle = !!v.work_completed_actual;
      if (isDetailer && !isDetailingVehicle) return false;

      if (stageId === 'completed') return !!v.parked_on_lot_actual;
      let currentStage = 'ro_open_ahmer';
      if (v.parked_on_lot_actual) currentStage = 'completed';
      else if (v.detail_inspection_actual) currentStage = 'parked_on_lot';
      else if (v.detail_completed_actual) currentStage = 'detail_inspection';
      else if (v.detail_received_actual) currentStage = 'detail_completed';
      else if (v.work_completed_actual) currentStage = 'detail_received';
      else if (v.approval_completed_actual) currentStage = 'work_completed';
      else if (v.approval_sent_actual) currentStage = 'approval_completed';
      else if (v.ro_open_ahmer_actual) currentStage = 'approval_sent';
      return currentStage === stageId;
    });
  };

  const createStageObj = (id: string, color?: 'blue' | 'green'): PipelineStage => {
    const stageVehicles = getVehiclesInStage(id);
    return {
      id,
      label: getFriendlyLabel(id),
      units: stageVehicles.length,
      planned: `${getPlannedText(id)} PLANNED`,
      vehicles: stageVehicles,
      color
    };
  };

  const getFriendlyLabel = (name: string) => {
    const labels: Record<string, string> = {
      'ro_open_ahmer': 'Ro open',
      'approval_sent': 'Send approval',
      'approval_completed': 'Finalise Approval',
      'work_completed': 'Work completed',
      'detail_received': 'Detail received',
      'detail_completed': 'Detail completed',
      'detail_inspection': 'Detail inspection',
      'parked_on_lot': 'Parked on lot',
      'completed': 'Completed'
    };
    return labels[name] || name;
  };

  const serviceStages = [
    createStageObj('ro_open_ahmer'),
    createStageObj('approval_sent'),
    createStageObj('approval_completed'),
  ];

  const workshopStages = [
    createStageObj('work_completed'),
    createStageObj('detail_received'),
    createStageObj('detail_completed'),
    createStageObj('detail_inspection'),
    createStageObj('parked_on_lot'),
  ];

  const completedStages = [
    createStageObj('completed', 'green'),
  ];

  return (
    <main className="relative min-h-screen pt-24 pb-20 bg-[#f8fafc]">
      <Navbar isLoggedIn={true} />

      <div className="max-w-7xl mx-auto px-6">
        {loading ? (
          <div className="space-y-12 animate-in fade-in duration-700">
             {[1, 2].map(section => (
               <div key={section} className="space-y-8">
                 <div className="h-4 w-48 bg-slate-100 rounded-full mx-auto" />
                 <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-full h-24 bg-white rounded-[2rem] border border-slate-100 animate-pulse" />
                    ))}
                 </div>
               </div>
             ))}
          </div>
        ) : (
          <>
            {/* Service Tracking Section */}
            <div className="mb-12">
              <h3 className="text-[0.65rem] font-black text-[#64748b] uppercase tracking-[0.4em] text-center mb-8 opacity-60">Service Tracking</h3>
              <div className="space-y-4">
                {serviceStages.map(stage => (
                  <PipelineStageCard 
                    key={stage.id} 
                    stage={stage} 
                    isExpanded={expandedStages[stage.id]} 
                    onToggle={() => toggleStage(stage.id)}
                    onAction={(v) => {
                      const modal = getTargetModal(v);
                      if (modal) toggleModal(modal, true, v);
                    }}
                    onDetails={(v) => toggleModal('details', true, v)}
                  />
                ))}
              </div>
            </div>

            {/* Workshop Pipeline Section */}
            <div className="mb-12">
              <h3 className="text-[0.65rem] font-black text-[#64748b] uppercase tracking-[0.4em] text-center mb-8 opacity-60">Workshop Pipeline</h3>
              <div className="space-y-4">
                {workshopStages.map(stage => (
                  <PipelineStageCard 
                    key={stage.id} 
                    stage={stage} 
                    isExpanded={expandedStages[stage.id]} 
                    onToggle={() => toggleStage(stage.id)}
                    onAction={(v) => {
                      const modal = getTargetModal(v);
                      if (modal) toggleModal(modal, true, v);
                    }}
                    onDetails={(v) => toggleModal('details', true, v)}
                  />
                ))}
              </div>
            </div>

            {/* Completed Vehicles Section */}
            <div className="mb-12">
              <h3 className="text-[0.65rem] font-black text-[#10b981] uppercase tracking-[0.4em] text-center mb-8 opacity-60">Completed Vehicles</h3>
              <div className="space-y-4">
                {completedStages.map(stage => (
                  <PipelineStageCard 
                    key={stage.id} 
                    stage={stage} 
                    isExpanded={expandedStages[stage.id]} 
                    onToggle={() => toggleStage(stage.id)}
                    onAction={() => {}}
                    onDetails={(v) => toggleModal('details', true, v)}
                  />
                ))}
              </div>
            </div>
          </>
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

export default function PipelinePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-ford"></div>
          <p className="mt-4 text-sm font-bold text-slate-600">Loading Pipeline...</p>
        </div>
      </div>
    }>
      <PipelineContent />
    </Suspense>
  );
}

function PipelineStageCard({
  stage, 
  isExpanded, 
  onToggle, 
  onAction,
  onDetails 
}: { 
  stage: PipelineStage, 
  isExpanded: boolean, 
  onToggle: () => void,
  onAction: (v: VehicleItem) => void,
  onDetails: (v: VehicleItem) => void
}) {
  const isGreen = stage.color === 'green';
  
  return (
    <div className={cn(
      "w-full transition-all duration-300 rounded-[2rem] border overflow-hidden",
      isExpanded ? "bg-white shadow-xl border-slate-100" : "bg-white border-slate-100 hover:border-slate-200 shadow-sm",
      isGreen && "border-emerald-100"
    )}>
      <div 
        onClick={onToggle}
        className={cn(
          "px-10 py-7 cursor-pointer flex items-center justify-between transition-colors",
          isExpanded ? "bg-white" : isGreen ? "bg-emerald-50/30" : "bg-white hover:bg-slate-50/50"
        )}
      >
        <div className="flex-1">
          <h4 className={cn(
            "text-[0.7rem] font-black tracking-[0.15em] uppercase transition-colors",
            isGreen ? "text-[#10b981]" : "text-[#004b6a]"
          )}>
            {stage.label}
          </h4>
        </div>

        <div className="flex-1 flex justify-center">
          <div className={cn(
            "px-4 py-1.5 rounded-xl text-[0.6rem] font-black uppercase tracking-widest flex items-center gap-2 border transition-all",
            stage.units > 0 
              ? (isGreen ? "bg-emerald-500 text-white border-emerald-400" : "bg-[#004b6a] text-white border-[#003a54]")
              : "bg-slate-50 text-slate-300 border-slate-100"
          )}>
            <span className="text-xs font-black">{stage.units}</span>
            <span className="opacity-60">UNITS</span>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-end gap-5 text-right">
          <div className="flex items-center gap-2">
            <Clock className="w-3 h-3 text-slate-300" />
            <p className="text-[0.65rem] font-black text-[#94a3b8] uppercase tracking-widest">
              {stage.planned}
            </p>
          </div>
          <ChevronDown className={cn(
            "w-5 h-5 text-slate-300 transition-transform duration-500",
            isExpanded && "rotate-180"
          )} />
        </div>
      </div>

      {isExpanded && (
        <div className="px-8 pb-8 space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
          {stage.vehicles && stage.vehicles.length > 0 ? (
            stage.vehicles.map(v => (
              <div key={v.id} className="bg-[#f8fafc] border border-slate-100 rounded-[1.5rem] p-6 shadow-sm hover:shadow-md transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-5">
                    <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#004b6a] border border-slate-100 mt-1">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#1e293b] tracking-tight uppercase">{v.year} {v.make} {v.model}</h4>
                      <div className="flex items-center gap-3 text-[0.6rem] text-[#94a3b8] font-black uppercase tracking-widest mt-1.5">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-white rounded-md border border-slate-100">
                          <Activity className="w-3 h-3" />
                          STOCK: {v.stock}
                        </div>
                        <div className={cn(
                          "flex items-center gap-1.5",
                          v.overdueText.includes('OVERDUE') ? "text-rose-600 font-black" : "text-[#004b6a]"
                        )}>
                           <Clock className="w-3 h-3" />
                           <span>{v.overdueText}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => onDetails(v)}
                    className="text-[0.6rem] font-black text-[#004b6a] uppercase tracking-widest border-b-2 border-slate-200 hover:border-[#004b6a] transition-all pb-1 h-fit"
                  >
                    VIEW DETAILS
                  </button>
                </div>
                
                {!isGreen && (
                  <button 
                    onClick={() => onAction(v)}
                    className="w-full bg-[#004b6a] hover:bg-[#003a54] text-white rounded-xl py-3.5 text-[0.65rem] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all shadow-lg shadow-blue-900/10 active:scale-95"
                  >
                    <Play className="w-3 h-3 fill-white" />
                    {v.actionText || 'START WORK'}
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="py-12 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-[0.6rem] text-slate-400 font-black uppercase tracking-widest">No active units in this stage.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
