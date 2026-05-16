"use client";

import React, { useState, useTransition, useRef } from 'react';
import { X, Send, Plus, FileText, Upload, Loader2, Sparkles, Shield, List } from 'lucide-react';
import { Vehicle } from '@/types/vehicle';
import { updateVehicleStage, uploadServiceDocument } from '@/app/actions/vehicle-actions';
import { analyzePDF } from '@/app/actions/ai-actions';

interface ServiceItem {
  code: string;
  description: string;
  payType: string;
  cost: string;
}

interface ApprovalSentModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle;
  userName?: string;
}

export function ApprovalSentModal({ isOpen, onClose, vehicle, userName }: ApprovalSentModalProps) {
  const [items, setItems] = useState<ServiceItem[]>([]);

  // Sync state with props when modal opens or vehicle data changes
  React.useEffect(() => {
    if (isOpen && vehicle) {
      const raw = vehicle.services_json;
      if (raw) {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (Array.isArray(parsed)) {
            setItems(parsed);
          } else {
            setItems([]);
          }
        } catch (e) {
          console.error('Failed to parse existing services:', e);
          setItems([]);
        }
      } else {
        setItems([]);
      }
    }
  }, [isOpen, vehicle]);
  const [authRequired, setAuthRequired] = useState<'yes' | 'no'>('yes');
  const [itemsRequired, setItemsRequired] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPayType, setNewPayType] = useState('Internal Pay');
  const [newCost, setNewCost] = useState('');
  const [manualTotal, setManualTotal] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pdfFileName, setPdfFileName] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addService = () => {
    if (!newCode || !newDesc) return;
    setItems([...items, { code: newCode, description: newDesc, payType: newPayType, cost: newCost || '0.00' }]);
    setNewCode('');
    setNewDesc('');
    setNewCost('');
  };

  const removeService = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  React.useEffect(() => {
    if (items.length > 0) {
      const summary = items.map(it => `${it.code}: ${it.description} (${it.payType})`).join('\n');
      setItemsRequired(summary);
      
      // Auto-calculate total from items
      const sum = items.reduce((sum, s) => sum + parseFloat(s.cost || '0'), 0);
      setManualTotal(sum.toFixed(2));
    } else {
      setItemsRequired('');
    }
  }, [items]);

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file');
      return;
    }

    setPdfFileName(file.name);
    setUploadedFile(file); // CRITICAL: Save the file so it can be uploaded on submit
    setIsAnalyzing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const { parseServicePDF } = await import('@/app/actions/ai-actions');
      const result = await parseServicePDF(formData);
      
      if (result.success && result.services) {
        setItems([...items, ...result.services]);
        alert(`Successfully extracted ${result.services.length} service(s) from PDF!`);
      } else {
        alert(result.message || 'Failed to extract services from PDF');
      }
      
      setIsAnalyzing(false);
    } catch (error) {
      console.error('PDF Upload Error:', error);
      alert('An error occurred while processing the PDF');
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (items.length === 0 && !manualTotal) {
      alert('Please add at least one service item or enter a total cost.');
      return;
    }

    startTransition(async () => {
      let pdfUrl = '';
      
      // 1. Upload PDF if it was uploaded
      if (uploadedFile) {
        // Convert File to base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(uploadedFile);
        });
        const base64 = await base64Promise;

        const uploadResult = await uploadServiceDocument(
          vehicle.id,
          base64,
          uploadedFile.name
        );
        if (uploadResult.success) {
          pdfUrl = uploadResult.publicUrl || '';
        } else {
          console.error('PDF Upload Failed:', uploadResult.error);
          alert('Warning: PDF upload failed. The approval data will be saved without the document link. Error: ' + (uploadResult.error || 'Unknown error'));
        }
      }

      // 2. Prepare summary and data
      const itemsSummary = items.length > 0 
        ? items.map(it => `${it.code}: ${it.description} ($${it.cost})`).join(' | ')
        : `Manual Total: $${manualTotal}`;
      
      const result = await updateVehicleStage(vehicle.id, 'approval_sent_actual', {
        comments: `${vehicle.comments ? vehicle.comments + '\n' : ''}APPROVAL SENT: ${itemsRequired || 'Items specified in summary'} | COST: ${itemsSummary}`,
        services_json: items.length > 0 ? JSON.stringify(items) : JSON.stringify([{ code: 'MANUAL', description: itemsRequired, cost: manualTotal }]),
        service_pdf_url: pdfUrl || undefined
      }, userName || 'System User');

      if (result.success) {
        setItems([]);
        setPdfFileName('');
        setUploadedFile(null);
        onClose();
      } else {
        alert(result.error || 'Failed to submit approval');
      }
    });
  };

  if (!isOpen || !vehicle) return null;

  const totalCost = items.reduce((sum, s) => sum + parseFloat(s.cost || '0'), 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-50 w-full max-w-4xl p-0 relative rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-12 duration-500">
        
        {/* Header */}
        <div className="p-6 bg-white flex items-center justify-between border-b border-slate-200">
          <div>
            <h4 className="text-xl font-bold text-slate-800">Send for Approval</h4>
            <p className="text-sm text-slate-500 mt-0.5">{vehicle.vehicle_display}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Authorization Required */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-ford" />
              <h5 className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest">Authorization Required?</h5>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="auth"
                  checked={authRequired === 'yes'}
                  onChange={() => setAuthRequired('yes')}
                  className="w-4 h-4 text-ford focus:ring-ford"
                />
                <span className="text-sm text-slate-700">Yes, requires manager sign-off</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="auth"
                  checked={authRequired === 'no'}
                  onChange={() => setAuthRequired('no')}
                  className="w-4 h-4 text-ford focus:ring-ford"
                />
                <span className="text-sm text-slate-700">No, additional approval not needed</span>
              </label>
            </div>
          </div>

          {/* Items Required & Total Cost */}
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <label className="block text-[0.65rem] font-black text-slate-400 uppercase tracking-widest mb-2">Items Required</label>
              <textarea
                value={itemsRequired}
                onChange={(e) => setItemsRequired(e.target.value)}
                placeholder="What needs approval?"
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 resize-none"
              />
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <label className="block text-[0.65rem] font-black text-slate-400 uppercase tracking-widest mb-2">Total Cost ($)</label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 h-24 flex items-center">
                <input
                  type="text"
                  value={manualTotal}
                  onChange={(e) => setManualTotal(e.target.value)}
                  placeholder="0.00"
                  className="bg-transparent text-3xl font-bold text-ford outline-none w-full"
                />
              </div>
            </div>
          </div>

          {/* Service Authorization PDF - Only show if authorization required */}
          {authRequired === 'yes' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-ford" />
              <h5 className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest">Service Authorization PDF (Optional)</h5>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={handlePdfUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isAnalyzing}
              className="w-full bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl px-6 py-4 text-sm font-bold text-ford hover:border-ford hover:bg-ford/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 overflow-hidden"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing PDF...</span>
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5 shrink-0" />
                  <span className="truncate max-w-[500px]">{pdfFileName || 'SELECT AUTHORIZATION PDF'}</span>
                </>
              )}
            </button>
            {pdfFileName && !isAnalyzing && (
              <p className="text-[0.6rem] text-slate-400 mt-2 italic break-all leading-tight">Document ready: {pdfFileName}</p>
            )}
          </div>
          )}

          {/* Services & Line Items - Only show if authorization required */}
          {authRequired === 'yes' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <List className="w-4 h-4 text-ford" />
              <h5 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Services & Line Items</h5>
            </div>
            
            {/* Add Service Row */}
            <div className="grid grid-cols-12 gap-2 mb-6">
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="Code"
                className="col-span-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-[0.7rem] font-bold outline-none focus:border-ford"
              />
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Service description"
                className="col-span-5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-ford"
              />
              <select
                value={newPayType}
                onChange={(e) => setNewPayType(e.target.value)}
                className="col-span-3 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-[0.7rem] font-bold outline-none focus:border-ford"
              >
                <option>Internal Pay</option>
                <option>Warranty</option>
                <option>Customer Pay</option>
              </select>
              <input
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                type="number"
                placeholder="0.00"
                className="col-span-2 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-sm outline-none focus:border-ford"
              />
              <button
                onClick={addService}
                title="Add Service Item"
                className="col-span-1 bg-ford text-white rounded-lg flex items-center justify-center hover:bg-ford/90 transition-all shadow-sm active:scale-95"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Services Table */}
            {items.length > 0 && (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Code</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Description</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Pay Type</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-slate-600 uppercase">Cost</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-slate-600 uppercase w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 group">
                        <td className="px-4 py-3 text-sm font-medium text-slate-700">{item.code}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{item.description}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{item.payType}</td>
                        <td className="px-4 py-3 text-sm font-bold text-right text-ford">{parseFloat(item.cost).toFixed(2)}</td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => removeService(idx)}
                            className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-all opacity-0 group-hover:opacity-100"
                            title="Remove Item"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="p-6 bg-white border-t border-slate-200">
          <button
            onClick={handleSubmit}
            disabled={isPending}
            className="w-full py-4 rounded-xl bg-ford hover:bg-ford/90 text-white font-bold uppercase tracking-wider text-sm transition-all disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Send className="w-5 h-5" />
                Submit Approval Data
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
