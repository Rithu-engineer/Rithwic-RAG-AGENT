
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GeminiService } from './services/geminiService';
import { Document, Message, UserSubscription } from './types';
import { SubscriptionModal } from './components/SubscriptionModal';
import { DocumentList } from './components/DocumentList';
import { Walkthrough } from './components/Walkthrough';

const extractTextFromPDF = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  // @ts-ignore
  const pdfjsLib = window['pdfjs-dist/build/pdf'] || window.pdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item: any) => item.str).join(' ') + '\n';
  }
  return text.trim();
};

const MeshBackground: React.FC<{ offset: { x: number; y: number } }> = ({ offset }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: { x: number; y: number; vx: number; vy: number }[] = [];
    const particleCount = 60;

    const resize = () => {
      canvas.width = window.innerWidth * 2;
      canvas.height = window.innerHeight * 2;
    };

    const init = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(0, 242, 255, 0.15)';
      ctx.fillStyle = 'rgba(0, 242, 255, 0.5)';

      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 200) {
            ctx.lineWidth = 1 - dist / 200;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    resize();
    init();
    draw();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="bg-mesh"
      style={{
        transform: `translate(${offset.x * 0.2}px, ${offset.y * 0.2}px)`
      }}
    />
  );
};

const App: React.FC = () => {
  const [view, setView] = useState<'landing' | 'chat'>('landing');
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [subscription, setSubscription] = useState<UserSubscription>({
    isActive: false, expiresAt: null, plan: 'daily'
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const gemini = useRef(new GeminiService());

  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('form') || (e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.walkthrough-box')) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setDragOffset({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const onMouseUp = () => setIsDragging(false);

  useEffect(() => {
    if (view === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, view, isTyping]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!subscription.isActive && documents.length >= 1) {
      setShowPayModal(true);
      return;
    }
    setIsProcessingFile(true);
    try {
      const content = file.type === 'application/pdf' ? await extractTextFromPDF(file) : await file.text();
      const newDoc: Document = { id: Math.random().toString(36).substr(2, 9), name: file.name, size: file.size, type: file.type, content };
      setDocuments(prev => [...prev, newDoc]);
      
      const summary = await gemini.current.summarizeDocument(content);
      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        role: 'assistant', 
        content: `### Document Processed: ${file.name}\n\n${summary}`, 
        timestamp: Date.now() 
      }]);
      
      if (view === 'landing') setView('chat');
    } catch (err) {
      alert("Error processing file.");
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isTyping) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: inputText, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    const context = documents.map(d => `Document: ${d.name}\nContent: ${d.content}`).join('\n\n---\n\n');
    const history = messages.slice(-6).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const response = await gemini.current.generateResponse(inputText, context, history);
    setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'assistant', content: response, timestamp: Date.now() }]);
    setIsTyping(false);
  };

  const startJourney = () => {
    setView('chat');
    setDragOffset({ x: 0, y: 0 });
    // Small delay to ensure view has rendered before walkthrough starts
    setTimeout(() => setShowWalkthrough(true), 100);
  };

  return (
    <div 
      id="world-container" 
      className="relative w-screen h-screen overflow-hidden bg-[#050505]"
      onMouseDown={onMouseDown} 
      onMouseMove={onMouseMove} 
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <MeshBackground offset={dragOffset} />
      
      {/* Fixed Navbar */}
      <nav className="fixed top-0 left-0 w-full z-50 glass-panel border-b border-white/5 px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setView('landing'); setDragOffset({x:0, y:0}); }}>
             <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center text-black font-black">R</div>
             <span className="font-extrabold tracking-tighter text-xl">Rithwic's RAG</span>
          </div>
          <div className="hidden lg:flex items-center gap-6">
            <button className={`nav-link ${view === 'landing' ? 'active' : ''}`} onClick={() => setView('landing')}>Home</button>
            <button id="nav-agent" className={`nav-link ${view === 'chat' ? 'active' : ''}`} onClick={() => setView('chat')}>Agent</button>
            <button className="nav-link">Academy</button>
            <button className="nav-link">Deployment</button>
            <button className="nav-link">Blog</button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button id="btn-subscribe" onClick={() => setShowPayModal(true)} className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[10px] md:text-xs px-4 py-2 rounded-full transition-colors whitespace-nowrap">
            SUBSCRIBE ₹1
          </button>
        </div>
      </nav>

      <div 
        id="movable-content" 
        className="absolute inset-0 flex flex-col pt-20"
        style={{ 
          transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` 
        }}
      >
        {view === 'landing' ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <div className="max-w-4xl animate-in fade-in zoom-in duration-700">
              <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tighter leading-none glow-text">
                Rithwic's RAG
              </h1>
              <h2 className="text-xl md:text-3xl font-medium text-slate-400 mb-12 tracking-tight">
                Master Applied AI, One Step at a Time
              </h2>
              <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
                <button 
                  id="btn-start-journey"
                  onClick={startJourney}
                  className="group relative px-10 py-5 bg-transparent border border-cyan-500/50 rounded-xl overflow-hidden hover:border-cyan-400 transition-all active:scale-95"
                >
                  <div className="absolute inset-0 bg-cyan-500/5 group-hover:bg-cyan-500/20 transition-colors"></div>
                  <span className="relative z-10 text-xl font-bold tracking-tight">Start Your Journey</span>
                </button>
                <label className="px-10 py-5 border border-white/20 rounded-xl cursor-pointer hover:bg-white/5 transition-colors font-bold flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                  Upload Knowledge
                  <input type="file" className="hidden" accept=".pdf,.txt" onChange={handleFileUpload} />
                </label>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 max-w-6xl w-full mx-auto px-4 pb-8 flex flex-col min-h-0">
            <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
              {/* Sidebar Panel */}
              <div className="hidden lg:flex w-72 flex-col gap-6 shrink-0">
                <div id="sidebar-panel" className="glass-panel rounded-3xl p-6 flex flex-col h-full border border-white/5">
                  <h3 className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest mb-6">Knowledge Base</h3>
                  <label id="sidebar-upload" className="mb-6 flex items-center justify-center gap-2 p-4 border border-dashed border-white/20 rounded-2xl cursor-pointer hover:bg-white/5 hover:border-cyan-500/50 transition-colors group">
                    <svg className="w-5 h-5 text-cyan-500 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                    <span className="text-sm font-bold">Upload Knowledge</span>
                    <input type="file" className="hidden" accept=".pdf,.txt" onChange={handleFileUpload} />
                  </label>
                  <div id="sidebar-docs" className="flex-1 overflow-y-auto no-scrollbar space-y-4">
                    {isProcessingFile && (
                      <div className="p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl animate-pulse text-xs text-cyan-500 font-bold text-center">
                        Processing...
                      </div>
                    )}
                    <DocumentList documents={documents} onRemove={(id) => setDocuments(prev => prev.filter(d => d.id !== id))} />
                    {documents.length === 0 && !isProcessingFile && (
                      <div className="text-center py-10 opacity-20">
                         <p className="text-xs font-bold uppercase tracking-widest">Empty</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Chat Panel */}
              <div id="chat-panel" className="flex-1 glass-panel rounded-3xl flex flex-col min-h-0 overflow-hidden relative border border-white/5 shadow-2xl">
                <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 no-scrollbar scroll-smooth">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8">
                      <div className="w-24 h-24 border border-cyan-500/30 rounded-[2rem] flex items-center justify-center mb-6 rotate-3">
                        <svg className="w-10 h-10 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                      </div>
                      <h3 className="text-3xl font-black mb-4 tracking-tighter">Ready for Analysis</h3>
                      <p className="text-slate-400 max-w-sm mx-auto mb-10 text-sm leading-relaxed">
                        {documents.length > 0 
                          ? `I've analyzed ${documents.length} document(s). Ask me anything about them.` 
                          : "Upload a document to start your AI-powered research journey."}
                      </p>
                      {documents.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-md">
                          <button onClick={() => setInputText("What are the core arguments in these documents?")} className="text-left p-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-bold hover:bg-white/10 transition-colors">Summarize findings</button>
                          <button onClick={() => setInputText("Extract a list of all names and dates mentioned.")} className="text-left p-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-bold hover:bg-white/10 transition-colors">Extract entities</button>
                        </div>
                      )}
                    </div>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                        <div className={`max-w-[90%] md:max-w-[80%] p-5 rounded-[2rem] ${
                          m.role === 'user' 
                            ? 'bg-cyan-500 text-black font-semibold rounded-tr-none' 
                            : 'bg-white/5 border border-white/10 text-white rounded-tl-none'
                        }`}>
                          <div 
                            className={`prose prose-invert prose-sm max-w-none leading-relaxed ${m.role === 'user' ? 'prose-headings:text-black text-black' : ''}`}
                            // @ts-ignore
                            dangerouslySetInnerHTML={{ __html: window.marked.parse(m.content) }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-white/5 border border-white/10 p-4 rounded-3xl rounded-tl-none animate-pulse">
                        <div className="flex gap-1.5">
                          <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                          <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} className="h-4" />
                </div>

                <div id="chat-input-area" className="p-4 md:p-6 bg-black/40 border-t border-white/5 backdrop-blur-sm">
                  <form onSubmit={handleSendMessage} className="relative flex items-center gap-3 glass-panel rounded-3xl px-2 py-2 glow-border">
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                      placeholder={documents.length > 0 ? "Message Rithwic's Agent..." : "Upload a PDF to begin..."}
                      disabled={documents.length === 0}
                      className="flex-1 bg-transparent border-none focus:ring-0 px-4 py-3 max-h-32 resize-none text-[15px] placeholder-slate-500"
                      rows={1}
                    />
                    <button 
                      type="submit"
                      disabled={!inputText.trim() || isTyping || documents.length === 0}
                      className="p-3.5 bg-cyan-500 text-black rounded-2xl hover:bg-cyan-400 disabled:opacity-20 transition-all active:scale-95 shrink-0 shadow-lg shadow-cyan-500/20"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {showPayModal && (
        <SubscriptionModal 
          onSuccess={() => { setSubscription({ isActive: true, expiresAt: Date.now() + 86400000, plan: 'daily' }); setShowPayModal(false); }}
          onClose={() => setShowPayModal(false)}
        />
      )}

      {showWalkthrough && (
        <Walkthrough onComplete={() => setShowWalkthrough(false)} />
      )}
    </div>
  );
};

export default App;
