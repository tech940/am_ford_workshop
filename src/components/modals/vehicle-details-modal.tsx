"use client";

import React, { useState } from 'react';
import {
  X,
  Info,
  Database,
  Activity,
  PlusCircle,
  MessageSquare,
  Send,
  ChevronUp,
  ChevronDown,
  Calendar,
  Wrench,
  Key,
  CheckCircle2,
  Sparkles,
  Box,
  ShieldCheck,
  MapPin,
  Hammer,
  User,
  LucideIcon,
  Clock,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Vehicle } from '@/types/vehicle';
import { calculateDelay } from '@/lib/helpers';
import { RemarksModal } from './remarks-modal';
import { getCurrentUser } from '@/app/actions/auth-actions';

interface Remark {
  user: string;
  comment: string;
  timestamp: string;
}

interface VehicleDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
}

interface TimelineStage {
  key: keyof Vehicle;
  label: string;
  icon: LucideIcon;
  desc: string;
  byKey: keyof Vehicle;
}

export function VehicleDetailsModal({ isOpen, onClose, vehicle }: VehicleDetailsModalProps) {
  const [isAddingRemark, setIsAddingRemark] = useState(false);
  const [selectedStage, setSelectedStage] = useState<TimelineStage | null>(null);
  const [currentUserName, setCurrentUserName] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      getCurrentUser().then(({ user }) => {
        setCurrentUserName(user?.name || 'Unknown User');
      });
    }
  }, [isOpen]);

  if (!isOpen || !vehicle) return null;

  // Parse services from JSON
  const getServices = () => {
    if (!vehicle.services_json) {
      console.log('[VehicleDetails] No services_json found for vehicle:', vehicle.id);
      return [];
    }
    try {
      const services = typeof vehicle.services_json === 'string'
        ? JSON.parse(vehicle.services_json)
        : vehicle.services_json;
      console.log('[VehicleDetails] Parsed services:', services);
      return Array.isArray(services) ? services : [];
    } catch (e) {
      console.error('[VehicleDetails] Error parsing services_json:', e);
      return [];
    }
  };

  const getStageDetails = (stage: TimelineStage) => {
    const actualValue = vehicle[stage.key];
    const plannedKey = stage.key.toString().replace('_actual', '_planned') as keyof Vehicle;
    const plannedValue = vehicle[plannedKey];
    
    // Check if this is an approval stage to show services
    // Only show services for approval_completed_actual (Approval Finalized) since that's when decisions are made
    const isApprovalCompletedStage = stage.key === 'approval_completed_actual';
    const services = isApprovalCompletedStage ? getServices() : [];
    
    if (isApprovalCompletedStage) {
      console.log('[VehicleDetails] Approval Finalized stage - services:', services);
    }
    
    if (!actualValue && !plannedValue) {
      return {
        status: 'Not Started',
        statusColor: 'text-slate-400',
        bgColor: 'bg-slate-50',
        borderColor: 'border-slate-200',
        details: 'This stage has not been initiated yet.',
        services: []
      };
    }

    if (actualValue) {
      const actualDate = new Date(actualValue as string);
      const plannedDate = plannedValue ? new Date(plannedValue as string) : null;
      
      let delayInfo = '';
      let statusColor = 'text-emerald-600';
      let bgColor = 'bg-emerald-50';
      let borderColor = 'border-emerald-200';
      
      if (plannedDate) {
        const delay = calculateDelay(plannedValue as string, actualValue as string);
        if (delay.isDelayed) {
          statusColor = 'text-rose-600';
          bgColor = 'bg-rose-50';
          borderColor = 'border-rose-200';
          delayInfo = `Completed ${delay.delayHours}h ${delay.delayMinutes}m late`;
        } else {
          delayInfo = 'Completed on time';
        }
      }

      return {
        status: 'Completed',
        statusColor,
        bgColor,
        borderColor,
        details: `Completed on ${actualDate.toLocaleDateString()} at ${actualDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        delayInfo,
        completedBy: vehicle[stage.byKey] as string,
        services
      };
    }

    // Stage is planned but not completed
    const plannedDate = new Date(plannedValue as string);
    const delay = calculateDelay(plannedValue as string, null);
    
    if (delay.isDelayed) {
      return {
        status: 'Overdue',
        statusColor: 'text-rose-600',
        bgColor: 'bg-rose-50',
        borderColor: 'border-rose-200',
        details: `Due: ${plannedDate.toLocaleDateString()} at ${plannedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        delayInfo: `${delay.delayHours}h ${delay.delayMinutes}m overdue`,
        services
      };
    }

    return {
      status: 'In Progress',
      statusColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      details: `Due: ${plannedDate.toLocaleDateString()} at ${plannedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      delayInfo: 'On schedule',
      services
    };
  };

  // Replicating original stages for timeline
  const TIMELINE_STAGES: TimelineStage[] = [
    { key: 'timestamp', label: 'Vehicle Intake', icon: PlusCircle, desc: 'Added to Master Inventory', byKey: 'intake_by' },
    { key: 'ro_open_ahmer_actual', label: 'RO Opened', icon: Wrench, desc: 'Repair Order created and staged', byKey: 'ro_open_by' },
    { key: 'approval_sent_actual', label: 'Approval Sent', icon: Send, desc: 'Estimates sent to management', byKey: 'approval_sent_by' },
    { key: 'approval_completed_actual', label: 'Approval Finalized', icon: CheckCircle2, desc: 'Cost and items authorized', byKey: 'approval_completed_by' },
    { key: 'work_completed_actual', label: 'Work Finished', icon: Hammer, desc: 'Mechanical work completed', byKey: 'work_completed_by' },
    { key: 'detail_received_actual', label: 'Detail Started', icon: Box, desc: 'Vehicle received by detailing dept', byKey: 'detail_received_by' },
    { key: 'detail_completed_actual', label: 'Detail Finished', icon: Sparkles, desc: 'Interior and exterior detailing done', byKey: 'detail_completed_by' },
    { key: 'detail_inspection_actual', label: 'Inspected', icon: ShieldCheck, desc: 'Final quality inspection passed', byKey: 'detail_inspection_by' },
    { key: 'parked_on_lot_actual', label: 'Ready for Lot', icon: MapPin, desc: 'Vehicle parked and flow closed', byKey: 'parked_on_lot_by' }
  ];

  // Remarks are now handled by a separate modal

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 transition-all duration-500 bg-ford/60 backdrop-blur-md animate-in fade-in">
      <div className="auth-card w-full max-w-5xl p-0 relative overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-12 duration-500">
        
        <div className="p-6 md:p-8 border-b border-slate-100 flex items-center justify-between bg-white/50 sticky top-0 z-10 backdrop-blur-xl">
          <div>
            <h4 className="text-xl md:text-3xl font-black text-ford tracking-tight">{vehicle.vehicle_display || 'Vehicle Details'}</h4>
            <p className="text-[0.65rem] md:text-sm text-slate-500 mt-1 font-medium">Stock #{vehicle.stock || 'N/A'} | {vehicle.source || 'Unknown Source'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddingRemark(true)}
              className="p-3 rounded-2xl bg-ford/5 text-ford hover:bg-ford hover:text-white transition-all"
              title="Add Remark"
            >
              <MessageSquare className="w-6 h-6" />
            </button>
            <button onClick={onClose} className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-ford hover:bg-ford/5 transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 no-scrollbar bg-slate-50/30">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            <div className="lg:col-span-4 space-y-6">
              <div className="premium-card p-6 border-none shadow-sm">
                <h5 className="text-[0.65rem] uppercase tracking-[0.2em] font-black text-slate-400 mb-6 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5" /> Specifications
                </h5>
                <div className="space-y-4">
                  <SpecRow label="Year" value={vehicle.year} />
                  <SpecRow label="Make" value={vehicle.make} />
                  <SpecRow label="Model" value={vehicle.model} />
                  <SpecRow label="Stock #" value={vehicle.stock} />
                  <SpecRow label="Mileage" value={vehicle.mileage || '15,000'} />
                </div>
              </div>

              <div className="premium-card p-6 border-none shadow-sm">
                <h5 className="text-[0.65rem] uppercase tracking-[0.2em] font-black text-slate-400 mb-6 flex items-center gap-2">
                  <Database className="w-3.5 h-3.5" /> Captured Data
                </h5>
                <div className="space-y-4">
                  <DataRow icon={Calendar} label="Intake Date" value={vehicle.timestamp ? new Date(vehicle.timestamp).toLocaleString() : 'N/A'} />
                  <DataRow icon={Wrench} label="RO Number" value={vehicle.ro_number || 'Pending'} />
                  <DataRow icon={Key} label="Key Tag" value={vehicle.key_tag || 'Pending'} />
                  <DataRow icon={MessageSquare} label="Comments" value={vehicle.comments || 'Initial intake comments recorded here.'} isItalic />
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-8">
              {/* Workflow Timeline Section */}

              <div className="premium-card p-8 border-none shadow-sm min-h-full">
                <h5 className="text-[0.65rem] uppercase tracking-[0.2em] font-black text-slate-400 mb-10 flex items-center justify-between">
                  <span className="flex items-center gap-2"><Activity className="w-3.5 h-3.5" /> Workflow Timeline</span>
                  <span className="text-ford font-bold tracking-normal">Active Flow</span>
                </h5>
                
                <div className="relative">
                  <div className="absolute left-6 top-2 bottom-2 w-[2px] bg-slate-100"></div>
                  <div className="space-y-10 relative">
                    {TIMELINE_STAGES.map((stage, i) => {
                      const dateValue = vehicle[stage.key];
                      const isDone = !!dateValue;
                      const Icon = stage.icon;
                      const stageDetails = getStageDetails(stage);
                      
                      return (
                        <div key={i} className="flex gap-6 relative group">
                          <button
                            onClick={() => setSelectedStage(selectedStage?.key === stage.key ? null : stage)}
                            className={cn(
                              "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 z-10 transition-all duration-300 cursor-pointer hover:scale-110",
                              isDone ? "bg-ford text-white shadow-lg shadow-ford/20 hover:shadow-xl" : "bg-slate-100 text-slate-300 hover:bg-slate-200"
                            )}
                          >
                            <Icon className="w-5 h-5" />
                          </button>
                          <div className="flex-1 pt-1">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h6 className={cn("text-sm font-black", isDone ? "text-ford" : "text-slate-300")}>{stage.label}</h6>
                                <p className={cn("text-xs font-medium mt-0.5", isDone ? "text-slate-500" : "text-slate-300")}>{stage.desc}</p>
                              </div>
                              {isDone && typeof dateValue === 'string' && (
                                <div className="text-right shrink-0">
                                  <span className="block text-[0.65rem] font-bold text-slate-400">
                                    {new Date(dateValue).toLocaleDateString()} at {new Date(dateValue).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                  {vehicle[stage.byKey] && (
                                    <div className="flex justify-end">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-ford/5 rounded text-[0.55rem] font-black text-ford uppercase tracking-widest mt-1.5 border border-ford/10 shadow-sm">
                                        <User className="w-2.5 h-2.5" />
                                        {String(vehicle[stage.byKey])}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            
                            {/* Expandable Stage Details */}
                            {selectedStage?.key === stage.key && (
                              <div className={cn(
                                "mt-4 p-4 rounded-xl border animate-in slide-in-from-top-2 duration-300",
                                stageDetails.bgColor,
                                stageDetails.borderColor
                              )}>
                                <div className="flex items-start gap-3">
                                  <div className={cn("p-2 rounded-lg bg-white/50")}>
                                    {stageDetails.status === 'Overdue' ? (
                                      <AlertCircle className={cn("w-4 h-4", stageDetails.statusColor)} />
                                    ) : stageDetails.status === 'Completed' ? (
                                      <CheckCircle2 className={cn("w-4 h-4", stageDetails.statusColor)} />
                                    ) : (
                                      <Clock className={cn("w-4 h-4", stageDetails.statusColor)} />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className={cn("text-xs font-black uppercase tracking-widest", stageDetails.statusColor)}>
                                        {stageDetails.status}
                                      </span>
                                    </div>
                                    <p className="text-xs font-bold text-slate-600 mb-1">{stageDetails.details}</p>
                                    {stageDetails.delayInfo && (
                                      <p className={cn("text-[0.65rem] font-bold uppercase tracking-wide", stageDetails.statusColor)}>
                                        {stageDetails.delayInfo}
                                      </p>
                                    )}
                                    {stageDetails.completedBy && (
                                      <p className="text-[0.65rem] font-bold text-slate-500 mt-2">
                                        Completed by: <span className="text-ford">{stageDetails.completedBy}</span>
                                      </p>
                                    )}
                                    
                                    {/* Services List for Approval Stages */}
                                    {stageDetails.services && stageDetails.services.length > 0 && (
                                      <div className="mt-4 pt-4 border-t border-slate-200">
                                        <h6 className="text-xs font-black text-slate-600 uppercase tracking-widest mb-3">Services List</h6>
                                        <div className="space-y-2">
                                          {stageDetails.services.map((service: any, idx: number) => (
                                            <div key={idx} className="flex items-center justify-between p-2 bg-white/50 rounded-lg">
                                              <div className="flex-1">
                                                <p className="text-xs font-bold text-slate-700">{service.description || service.name || 'Service'}</p>
                                                <p className="text-[0.6rem] text-slate-400 uppercase tracking-wide mt-0.5">
                                                  Status: <span className={cn(
                                                    "font-black",
                                                    service.status === 'approved' ? "text-emerald-600" :
                                                    service.status === 'declined' ? "text-rose-600" : "text-amber-600"
                                                  )}>{service.status || 'pending'}</span>
                                                </p>
                                              </div>
                                              <span className="text-sm font-black text-ford ml-3">
                                                ${typeof service.cost === 'string' ? service.cost : service.cost?.toFixed(2) || '0.00'}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                        <div className="mt-3 pt-3 border-t border-slate-200 flex justify-between items-center">
                                          <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Total</span>
                                          <span className="text-lg font-black text-ford">
                                            ${stageDetails.services.reduce((sum: number, s: any) => {
                                              const cost = typeof s.cost === 'string' ? parseFloat(s.cost.replace(/[^0-9.]/g, '')) : s.cost;
                                              return sum + (Number.isNaN(Number(cost)) ? 0 : Number(cost));
                                            }, 0).toFixed(2)}
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Remarks Modal */}
      {isAddingRemark && (
        <RemarksModal
          isOpen={isAddingRemark}
          onClose={() => setIsAddingRemark(false)}
          vehicle={vehicle}
          currentUserName={currentUserName}
        />
      )}
    </div>
  );
}

function SpecRow({ label, value }: { label: string, value: string | number | null | undefined }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-50 last:border-none">
      <span className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
      <span className="text-sm font-black text-ford">{value || 'N/A'}</span>
    </div>
  );
}

function DataRow({ icon: Icon, label, value, isItalic }: { icon: LucideIcon, label: string, value: string | number | null | undefined, isItalic?: boolean }) {
  return (
    <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-400 shadow-sm">
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div>
        <p className="text-[0.55rem] font-bold text-slate-400 uppercase tracking-widest leading-tight">{label}</p>
        <p className={cn("text-xs font-black text-ford leading-tight mt-0.5", isItalic && "italic")}>{value}</p>
      </div>
    </div>
  );
}
