
import React, { useState } from 'react';

interface SubscriptionModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ onSuccess, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const upiId = "120036909122@cnrb";
  const payeeName = "Rithwic's RAG Agent";
  const amount = "1";
  const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&tn=Daily%20Subscription&am=${amount}&cu=INR`;

  const handleOpenUPI = () => {
    // Attempt to open the UPI deep link (works on mobile devices with UPI apps)
    window.location.href = upiUrl;
    setShowConfirmation(true);
  };

  const handleConfirmManual = () => {
    setLoading(true);
    // Simulate payment verification delay
    setTimeout(() => {
      setLoading(false);
      onSuccess();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-[#0f0f15] border border-white/10 rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-purple-600"></div>
        
        <div className="p-8 md:p-10 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-cyan-500/10 border border-cyan-500/20 rounded-3xl rotate-3">
            <svg className="w-10 h-10 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          
          <h2 className="text-3xl font-black mb-2 tracking-tighter">Daily Premium Access</h2>
          <p className="text-slate-400 mb-8 text-sm leading-relaxed">
            Unlock full agent capabilities for 24 hours for just <span className="text-cyan-500 font-bold">₹1</span>.
          </p>

          {!showConfirmation ? (
            <div className="space-y-6">
              <div className="p-5 border-2 border-cyan-500/50 bg-cyan-500/5 rounded-2xl text-left flex justify-between items-center">
                <div>
                  <p className="font-bold text-lg tracking-tight">Daily Pass</p>
                  <p className="text-[11px] text-slate-500">Instant Activation via UPI</p>
                </div>
                <p className="text-2xl font-black text-cyan-500">₹1</p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleOpenUPI}
                  className="w-full py-4 rounded-2xl font-black tracking-tight text-black bg-cyan-500 hover:bg-cyan-400 shadow-xl shadow-cyan-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                  </svg>
                  OPEN UPI APP
                </button>
                
                <div className="py-2 flex items-center gap-4">
                  <div className="flex-1 h-px bg-white/5"></div>
                  <span className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">or pay manually</span>
                  <div className="flex-1 h-px bg-white/5"></div>
                </div>

                <div className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-mono">{upiId}</span>
                  <button 
                    onClick={() => { navigator.clipboard.writeText(upiId); alert("UPI ID copied!"); }}
                    className="text-[10px] font-bold text-cyan-500 hover:text-white"
                  >
                    COPY ID
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="p-5 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-left">
                <p className="text-xs text-cyan-500 font-bold uppercase tracking-widest mb-1">Step 2</p>
                <p className="text-sm font-medium text-slate-200">Once you've completed the payment in your UPI app, click below to confirm.</p>
              </div>

              <button
                onClick={handleConfirmManual}
                disabled={loading}
                className="w-full py-4 rounded-2xl font-black tracking-tight text-black bg-white hover:bg-slate-200 transition-all active:scale-95 disabled:opacity-50"
              >
                {loading ? 'VERIFYING...' : "I'VE MADE THE PAYMENT"}
              </button>

              <button 
                onClick={() => setShowConfirmation(false)}
                className="text-xs font-bold text-slate-500 hover:text-white"
              >
                GO BACK
              </button>
            </div>
          )}

          {!showConfirmation && (
            <button 
              onClick={onClose}
              className="mt-6 text-xs font-bold text-slate-500 hover:text-white transition-colors"
            >
              MAYBE LATER
            </button>
          )}
        </div>

        <div className="p-4 bg-white/5 border-t border-white/5 text-[9px] text-slate-500 text-center uppercase tracking-[0.3em] font-bold">
          Direct UPI Transfer • 100% Secure
        </div>
      </div>
    </div>
  );
};
