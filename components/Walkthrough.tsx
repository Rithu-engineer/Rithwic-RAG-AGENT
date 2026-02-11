
import React, { useState, useEffect, useRef } from 'react';

interface WalkthroughProps {
  onComplete: () => void;
}

interface Step {
  targetId: string;
  title: string;
  description: string;
  position: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

const steps: Step[] = [
  {
    targetId: 'nav-agent',
    title: 'A. Welcome to the Agent',
    description: "You've successfully entered the Rithwic RAG workspace. This is where the magic happens!",
    position: 'bottom'
  },
  {
    targetId: 'sidebar-upload',
    title: 'B. Upload Your Knowledge',
    description: 'Start by uploading PDFs or Text files here. I will instantly read and analyze them for you.',
    position: 'right'
  },
  {
    targetId: 'sidebar-docs',
    title: 'C. Document Library',
    description: 'All your analyzed documents will appear here. You can manage and remove them at any time.',
    position: 'right'
  },
  {
    targetId: 'chat-input-area',
    title: 'D. Interactive Chat',
    description: 'Ask any question! I use the uploaded context to give you precise, sourced answers.',
    position: 'top'
  },
  {
    targetId: 'btn-subscribe',
    title: 'E. Premium Access',
    description: 'Unlock unlimited processing for just ₹1 per day. Support the growth of AI Engineering!',
    position: 'bottom'
  }
];

export const Walkthrough: React.FC<WalkthroughProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const boxRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    const step = steps[currentStep];
    const target = document.getElementById(step.targetId);
    
    if (!target) {
      setStyle({
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      });
      return;
    }

    const rect = target.getBoundingClientRect();
    const padding = 20;
    let newStyle: React.CSSProperties = {};

    switch (step.position) {
      case 'bottom':
        newStyle = {
          top: `${rect.bottom + padding}px`,
          left: `${rect.left + rect.width / 2}px`,
          transform: 'translateX(-50%)',
        };
        break;
      case 'top':
        newStyle = {
          bottom: `${window.innerHeight - rect.top + padding}px`,
          left: `${rect.left + rect.width / 2}px`,
          transform: 'translateX(-50%)',
        };
        break;
      case 'right':
        newStyle = {
          top: `${rect.top + rect.height / 2}px`,
          left: `${rect.right + padding}px`,
          transform: 'translateY(-50%)',
        };
        break;
      case 'left':
        newStyle = {
          top: `${rect.top + rect.height / 2}px`,
          right: `${window.innerWidth - rect.left + padding}px`,
          transform: 'translateY(-50%)',
        };
        break;
      default:
        newStyle = {
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        };
    }

    setStyle(newStyle);
  };

  useEffect(() => {
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [currentStep]);

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
      {/* Dimmed Background with Hole */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto" onClick={onComplete}></div>
      
      {/* Walkthrough Box */}
      <div 
        ref={boxRef}
        className="walkthrough-box absolute z-[101] pointer-events-auto w-[320px] glass-panel p-6 rounded-3xl shadow-2xl border border-cyan-500/30 transition-all duration-500 ease-in-out"
        style={style}
      >
        {/* Animated Arrow */}
        <div className={`absolute w-4 h-4 bg-[#0f0f15] border-t border-l border-cyan-500/30 rotate-45 transition-all duration-500 ${
          step.position === 'bottom' ? '-top-2 left-1/2 -ml-2 rotate-[45deg]' :
          step.position === 'top' ? '-bottom-2 left-1/2 -ml-2 rotate-[225deg]' :
          step.position === 'right' ? '-left-2 top-1/2 -mt-2 rotate-[315deg]' :
          step.position === 'left' ? '-right-2 top-1/2 -mt-2 rotate-[135deg]' : 'hidden'
        }`}></div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 bg-cyan-500/10 text-cyan-500 text-[10px] font-black uppercase tracking-widest rounded-md">
              Step {currentStep + 1} of {steps.length}
            </span>
            <button onClick={onComplete} className="text-slate-500 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l18 18"/></svg>
            </button>
          </div>

          <h4 className="text-lg font-black tracking-tighter text-white">{step.title}</h4>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            {step.description}
          </p>

          <div className="flex items-center gap-2 pt-2">
            {currentStep > 0 && (
              <button 
                onClick={prevStep}
                className="flex-1 py-2.5 bg-white/5 border border-white/10 text-white rounded-xl text-xs font-bold hover:bg-white/10 transition-colors"
              >
                BACK
              </button>
            )}
            <button 
              onClick={nextStep}
              className="flex-[2] py-2.5 bg-cyan-500 text-black rounded-xl text-xs font-black tracking-tight hover:bg-cyan-400 transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
            >
              {currentStep === steps.length - 1 ? 'FINISH EXPLORING' : 'NEXT STEP'}
            </button>
          </div>
        </div>
      </div>
      
      {/* Visual Indicator of Target */}
      <div 
        className="absolute z-[100] border-2 border-cyan-500 rounded-2xl animate-pulse pointer-events-none transition-all duration-500"
        style={{
          ...(() => {
            const target = document.getElementById(step.targetId);
            if (!target) return { display: 'none' };
            const rect = target.getBoundingClientRect();
            return {
              top: `${rect.top - 4}px`,
              left: `${rect.left - 4}px`,
              width: `${rect.width + 8}px`,
              height: `${rect.height + 8}px`,
              boxShadow: '0 0 30px rgba(0, 242, 255, 0.4)'
            };
          })()
        }}
      ></div>
    </div>
  );
};
