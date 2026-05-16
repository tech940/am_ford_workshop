"use client";

import React, { useState, useTransition } from 'react';
import { X, Tag, Loader2 } from 'lucide-react';
import { createVehicleIntake } from '@/app/actions/vehicle-actions';

export function IntakeModal({ isOpen, onClose, userName }: { isOpen: boolean, onClose: () => void, userName?: string }) {
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState({
    stock: '',
    year: new Date().getFullYear().toString(),
    make: 'Ford',
    model: '',
    source: 'Trade',
    mileage: '',
    tradePicturesUploaded: 'Yes',
    comments: ''
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await createVehicleIntake({
        stock: formData.stock,
        year: parseInt(formData.year),
        make: formData.make,
        model: formData.model,
        source: formData.source,
        mileage: formData.mileage,
        tradePicturesUploaded: formData.tradePicturesUploaded,
        comments: formData.comments,
        sales_person_name: userName || 'Sales Department'
      });
      if (result.success) {
        setFormData({
          stock: '',
          year: new Date().getFullYear().toString(),
          make: 'Ford',
          model: '',
          source: 'Trade',
          mileage: '',
          tradePicturesUploaded: 'Yes',
          comments: ''
        });
        onClose();
      } else {
        alert(result.error || 'Failed to submit intake');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-6 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-xl p-10 relative rounded-[2.5rem] shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar">
        <button onClick={onClose} className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-50 transition-colors">
          <X className="w-6 h-6 text-slate-400" />
        </button>

        <h4 className="text-3xl font-black mb-8 text-ford">Vehicle Intake Form</h4>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6 items-end">
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Stock Number</label>
            <input 
              type="text" 
              required
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              placeholder="e.g. A25182" 
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800" 
            />
          </div>
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Year</label>
            <input 
              type="number" 
              required
              value={formData.year}
              onChange={(e) => setFormData({ ...formData, year: e.target.value })}
              placeholder="2024" 
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800" 
            />
          </div>
          <div>
            <label className="block text-[0.65rem] uppercase tracking-widest text-slate-400 font-black mb-2 flex items-center gap-2">
              <Tag className="w-3 h-3 text-ford" />
              Make
            </label>
            <select
              required
              value={formData.make}
              onChange={(e) => setFormData({ ...formData, make: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-black text-slate-800 cursor-pointer"
            >
              <option value="Ford">Ford</option>
              <option value="Chevrolet">Chevrolet</option>
              <option value="GMC">GMC</option>
              <option value="Ram">Ram</option>
              <option value="Toyota">Toyota</option>
              <option value="Honda">Honda</option>
              <option value="Nissan">Nissan</option>
              <option value="Jeep">Jeep</option>
              <option value="Dodge">Dodge</option>
              <option value="Chrysler">Chrysler</option>
              <option value="Mazda">Mazda</option>
              <option value="Subaru">Subaru</option>
              <option value="Hyundai">Hyundai</option>
              <option value="Kia">Kia</option>
              <option value="Volkswagen">Volkswagen</option>
              <option value="BMW">BMW</option>
              <option value="Mercedes-Benz">Mercedes-Benz</option>
              <option value="Audi">Audi</option>
              <option value="Lexus">Lexus</option>
              <option value="Acura">Acura</option>
              <option value="Infiniti">Infiniti</option>
              <option value="Cadillac">Cadillac</option>
              <option value="Lincoln">Lincoln</option>
              <option value="Buick">Buick</option>
              <option value="Volvo">Volvo</option>
              <option value="Tesla">Tesla</option>
              <option value="Rivian">Rivian</option>
              <option value="Lucid">Lucid</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Model</label>
            <input 
              type="text" 
              required
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              placeholder="e.g. F-150 Lariat" 
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800" 
            />
          </div>
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Source</label>
            <select 
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-black text-slate-800 cursor-pointer"
            >
              <option value="Trade">Trade</option>
              <option value="Auction">Auction</option>
              <option value="Purchase">Purchase</option>
            </select>
          </div>
          <div>
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Mileage</label>
            <input
              type="text"
              value={formData.mileage}
              onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
              placeholder="Current Mileage"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Trade Pictures Uploaded?</label>
            <select
              value={formData.tradePicturesUploaded}
              onChange={(e) => setFormData({ ...formData, tradePicturesUploaded: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-black text-slate-800 cursor-pointer"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-[0.7rem] uppercase tracking-widest text-slate-600 mb-2 font-bold">Comments</label>
            <textarea 
              value={formData.comments}
              onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
              placeholder="Enter any additional notes..." 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-ford focus:ring-2 focus:ring-ford/10 transition-all font-medium text-slate-800 h-24 resize-none"
            ></textarea>
          </div>
          <div className="col-span-2 pt-4">
            <button 
              type="submit"
              disabled={isPending}
              className="w-full py-4 rounded-xl bg-ford hover:bg-ford text-white font-black uppercase tracking-widest text-xs transition-all shadow-xl disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Intake"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
