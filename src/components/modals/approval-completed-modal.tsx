"use client";

import React, { useState, useTransition } from 'react';
import { X, CheckSquare, MessageSquare, ShieldCheck, ThumbsUp, ThumbsDown, Loader2, FileText, ExternalLink } from 'lucide-react';
import { Vehicle, ServiceItem } from '@/types/vehicle';
import { cn } from '@/lib/utils';
import { updateVehicleStage } from '@/app/actions/vehicle-actions';

interface ApprovalCompletedModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  userName?: string;
}

interface ServiceDecision {
  id: number | string;
  name: string;
  code?: string;
  cost: string;
  pay: string;
  status: string;
  remarks: string;
}

export function ApprovalCompletedModal({ isOpen, onClose, vehicle, userName }: ApprovalCompletedModalProps) {
  const [status, setStatus] = useState('Approved');
  const [comments, setComments] = useState('All mechanical safety items cleared for work. Detailing approved as internal.');
  const [isPending, startTransition] = useTransition();

  const [services, setServices] = useState<ServiceDecision[]>([]);

  // Sync state with props when modal opens or vehicle data changes
  React.useEffect(() => {
    if (isOpen && vehicle) {
      const rawServices = vehicle.services_json;
      if (rawServices) {
        try {
          const parsed = typeof rawServices === 'string' ? JSON.parse(rawServices) : rawServices;
          const serviceArray = Array.isArray(parsed) ? parsed :
            (parsed && typeof parsed === 'object' ? Object.values(parsed) : []);

          if (serviceArray.length > 0) {
            interface IncomingService {
              id?: string | number;
              description?: string;
              name?: string;
              ServiceDescription?: string;
              code?: string;
              ServiceCode?: string;
              cost?: string | number;
              ServiceCost?: string | number;
              payType?: string;
              pay?: string;
              status?: string;
              remarks?: string;
            }

            const mapped = (serviceArray as IncomingService[]).map((s, idx) => ({
              id: s.id || idx,
              name: s.description || s.name || s.ServiceDescription || 'Service Item',
              code: s.code || s.ServiceCode || 'MISC',
              cost: String(s.cost || s.ServiceCost || '0.00'),
              pay: s.payType || s.pay || 'Internal Pay',
              status: s.status || 'approved',
              remarks: s.remarks || ''
            }));
            setServices(mapped);
          } else {
            setServices([]);
          }
        } catch (e) {
          console.error('ApprovalCompletedModal: Failed to parse services_json', e);
          setServices([]);
        }
      } else {
        setServices([]);
      }
    }
  }, [isOpen, vehicle]);

  const updateServiceRemarks = (id: number | string, remarks: string) => {
    setServices(services.map((s: ServiceDecision) => s.id === id ? { ...s, remarks } : s));
  };

  const toggleService = (id: number | string, newStatus: string) => {
    setServices(services.map((s: ServiceDecision) => s.id === id ? { ...s, status: newStatus } : s));
  };

  const handleSubmit = async () => {
    const getSafeSum = (items: ServiceDecision[]) => {
      return items
        .filter((s: ServiceDecision) => s.status === 'approved')
        .reduce((sum: number, s: ServiceDecision) => {
          const val = typeof s.cost === 'string' ? s.cost.replace(/[^0-9.]/g, '') : String(s.cost || '0');
          const parsed = parseFloat(val);
          return sum + (isNaN(parsed) ? 0 : parsed);
        }, 0);
    };

    startTransition(async () => {
      const totalNum = getSafeSum(services);
      const authorizedSum = totalNum.toFixed(2);
      const result = await updateVehicleStage(vehicle.id, 'approval_completed_actual', {
        comments: `${vehicle.comments ? vehicle.comments + '\n' : ''}APPROVAL COMPLETED: ${status}. Total Auth: $${authorizedSum}. Notes: ${comments}`,
        services_json: JSON.stringify(services.map((s: ServiceDecision) => ({
          code: s.code || 'MISC',
          description: s.name,
          cost: s.cost,
          status: s.status,
          remarks: s.remarks
        })))
      }, userName || 'System User');
      if (result.success) {
        setStatus('Approved');
        setComments('All mechanical safety items cleared for work. Detailing approved as internal.');
        setServices([]);
        onClose();
      } else {
        alert(result.error || 'Failed to finalize approval');
      }
    });
  };

  const totalAuthorized = services
    .filter((s: ServiceDecision) => s.status === 'approved')
    .reduce((sum: number, s: ServiceDecision) => {
      const val = typeof s.cost === 'string' ? s.cost.replace(/[^0-9.]/g, '') : String(s.cost || '0');
      const parsed = parseFloat(val);
      return sum + (isNaN(parsed) ? 0 : parsed);
    }, 0)
    .toFixed(2);

  if (!isOpen || !vehicle) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      {/* Modal container - flex column with fixed max height */}
      <div className="bg-white w-full max-w-5xl relative rounded-[3rem] shadow-2xl flex flex-col max-h-[90vh] min-h-0 animate-in slide-in-from-bottom-12 duration-500 border border-white overflow-hidden">

        {/* Header - fixed, never scrolls */}
        <div className="px-10 py-8 flex items-center justify-between border-b border-slate-100 bg-white/50 backdrop-blur-md flex-shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-3xl bg-ford flex items-center justify-center text-white shadow-xl shadow-blue-900/20">
              <FileText className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-2xl font-black text-[#004b6a] tracking-tight uppercase">Finalize Approval</h4>
              <p className="text-[0.7rem] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">{vehicle.vehicle_display}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-2xl hover:bg-slate-50 flex items-center justify-center transition-all group active:scale-95">
            <X className="w-6 h-6 text-slate-300 group-hover:text-slate-600" />
          </button>
        </div>

        {/* Scrollable body - takes all remaining space */}
        <div className="flex-1 min-h-0 overflow-y-auto px-10 py-6 space-y-6 no-scrollbar">

          {/* Compact PDF Banner */}
          {vehicle.service_pdf_url && (
            <div className="bg-ford rounded-3xl p-5 text-white relative overflow-hidden group shadow-lg shadow-blue-900/10">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
                <FileText className="w-20 h-20" />
              </div>
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-black uppercase tracking-tight">Authorization PDF</h5>
                    <p className="text-white/60 text-[0.6rem] font-bold uppercase tracking-widest">Document Available</p>
                  </div>
                </div>
                <a
                  href={vehicle.service_pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-white text-ford rounded-xl text-[0.6rem] font-black uppercase tracking-[0.2em] shadow-lg hover:bg-slate-50 transition-all flex items-center gap-2 active:scale-95"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View PDF
                </a>
              </div>
            </div>
          )}

          {/* Decision Status + Comments */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div>
              <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold px-1">Decision Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none font-black text-ford uppercase tracking-widest"
              >
                <option value="Approved">Approved</option>
                <option value="Declined">Declined</option>
                <option value="PARTIAL APPROVED">Partial Approved</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold px-1">Final Comments</label>
              <div className="relative group">
                <MessageSquare className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input
                  value={comments}
                  onChange={e => setComments(e.target.value)}
                  placeholder="Enter final decision notes..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-12 pr-6 py-4 text-sm font-bold outline-none focus:border-ford transition-all"
                />
              </div>
            </div>
          </div>

          {/* Individual Service Decisions */}
          {services.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h5 className="text-[0.6rem] uppercase tracking-[0.2em] font-black text-slate-400 flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-ford" />
                  Service Decisions
                </h5>
                <div className="flex gap-4">
                  <button
                    onClick={() => setServices(services.map((s: ServiceDecision) => ({ ...s, status: 'approved' })))}
                    className="px-6 py-2.5 rounded-xl bg-emerald-50 text-emerald-600 text-[0.6rem] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-sm active:scale-95"
                  >
                    Approve All
                  </button>
                  <button
                    onClick={() => setServices(services.map((s: ServiceDecision) => ({ ...s, status: 'declined' })))}
                    className="px-6 py-2.5 rounded-xl bg-rose-50 text-rose-600 text-[0.6rem] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all shadow-sm active:scale-95"
                  >
                    Decline All
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {services.map(svc => (
                  <div key={svc.id} className={cn(
                    "p-3 bg-white rounded-2xl border transition-all hover:shadow-md",
                    svc.status === 'approved' ? "border-emerald-200 bg-emerald-50/10" :
                      svc.status === 'declined' ? "border-rose-200 bg-rose-50/10" : "border-slate-100"
                  )}>
                    <div className="grid grid-cols-[auto_1fr_2.5fr_auto] items-center gap-6">
                      {/* Status Icon */}
                      <div className={cn(
                        "w-11 h-11 rounded-2xl flex items-center justify-center font-black text-[0.7rem] shrink-0 shadow-sm",
                        svc.status === 'approved' ? "bg-emerald-500 text-white" :
                          svc.status === 'declined' ? "bg-rose-500 text-white" : "bg-white text-ford border border-slate-100"
                      )}>
                        {svc.code}
                      </div>

                      {/* Service Info */}
                      <div className="min-w-[180px]">
                        <h6 className="text-[0.75rem] font-black text-[#004b6a] uppercase tracking-tight line-clamp-1">{svc.name}</h6>
                        <p className="text-[0.6rem] text-slate-400 font-bold uppercase tracking-widest mt-1">${svc.cost} • {svc.pay}</p>
                      </div>

                      {/* Remarks Input */}
                      <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-ford transition-colors">
                          <MessageSquare className="w-3.5 h-3.5" />
                        </div>
                        <input
                          value={svc.remarks}
                          onChange={(e) => updateServiceRemarks(svc.id, e.target.value)}
                          placeholder="Additional remarks (optional)..."
                          className="w-full bg-slate-50/50 border border-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-[0.7rem] font-medium outline-none focus:border-ford focus:bg-white focus:shadow-sm transition-all"
                        />
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => toggleService(svc.id, 'approved')}
                          className={cn(
                            "w-11 h-11 rounded-2xl flex items-center justify-center transition-all shadow-sm active:scale-95",
                            svc.status === 'approved' ? "bg-emerald-500 text-white shadow-emerald-200" : "bg-white text-slate-300 hover:bg-emerald-50 hover:text-emerald-500"
                          )}
                        >
                          <ThumbsUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleService(svc.id, 'declined')}
                          className={cn(
                            "w-11 h-11 rounded-2xl flex items-center justify-center transition-all shadow-sm active:scale-95",
                            svc.status === 'declined' ? "bg-rose-500 text-white shadow-rose-200" : "bg-white text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                          )}
                        >
                          <ThumbsDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
        {/* End scrollable body */}

        {/* Footer - pinned to bottom, never scrolls */}
        <div className="flex-shrink-0 px-10 py-8 bg-white border-t border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-[0.6rem] font-black text-slate-400 uppercase tracking-widest mb-1">Final Approval Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[0.7rem] font-black text-[#004b6a] uppercase tracking-widest">Ready for Final Submission</span>
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isPending}
            className="px-12 py-5 rounded-[2rem] bg-ford hover:bg-[#003a54] text-white text-[0.75rem] font-black uppercase tracking-[0.25em] transition-all shadow-2xl shadow-blue-900/20 active:scale-95 disabled:opacity-50 flex items-center gap-4"
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckSquare className="w-5 h-5" />
                Confirm Final Approval
              </>
            )}
          </button>
        </div>

      </div>
      {/* End modal container */}

    </div>
    // End overlay
  );
}