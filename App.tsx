
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Sparkles, Trash2, History, Loader2, Palette, Heart, 
  Layers, Zap, Box, Grid, Download, FileText, X, Eraser, 
  Wand2, ChevronDown, Terminal, RotateCcw, Menu
} from 'lucide-react';
import { Design, GenerationState, TShirtColor, T_SHIRT_COLORS, STYLE_PRESETS, StylePreset, DesignBgColor, SynthesisHistoryEntry } from './types';
import { geminiService } from './services/geminiService';
import { pdfService } from './services/pdfService';
import DesignCard from './components/DesignCard';

interface LogEntry {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'batch';
  timestamp: number;
}

const App: React.FC = () => {
  // --- CORE STATE ---
  const [prompt, setPrompt] = useState('');
  const [count, setCount] = useState(1);
  const [selectedStyle, setSelectedStyle] = useState<StylePreset>(STYLE_PRESETS[0]);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [synthesisHistory, setSynthesisHistory] = useState<SynthesisHistoryEntry[]>([]);
  const [selectedColor, setSelectedColor] = useState<TShirtColor>('white');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // --- MOCKUP STATE ---
  const [activeMockup, setActiveMockup] = useState<Design | null>(null);

  // --- BG COLOR STATE ---
  const [designBgMode, setDesignBgMode] = useState<DesignBgColor>('transparent');

  // --- AUTOMATION STATE ---
  const [isArchitecting, setIsArchitecting] = useState(false);
  const [synthesisLog, setSynthesisLog] = useState<LogEntry[]>([]);

  const [genState, setGenState] = useState<GenerationState>({
    isGenerating: false, progress: 0, total: 0, error: null
  });

  // --- LOCAL STORAGE EFFECTS ---
  useEffect(() => {
    const savedDesigns = localStorage.getItem('threadstudio_designs');
    if (savedDesigns) setDesigns(JSON.parse(savedDesigns));
    
    const savedHistory = localStorage.getItem('threadstudio_synthesis_history');
    if (savedHistory) setSynthesisHistory(JSON.parse(savedHistory));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('threadstudio_designs', JSON.stringify(designs));
    } catch (e) {
      console.warn("Storage quota exceeded.");
    }
  }, [designs]);

  useEffect(() => {
    localStorage.setItem('threadstudio_synthesis_history', JSON.stringify(synthesisHistory));
  }, [synthesisHistory]);

  const filteredDesigns = useMemo(() => {
    const list = showFavoritesOnly ? designs.filter(d => d.isFavorite) : designs;
    return [...list].sort((a, b) => b.timestamp - a.timestamp);
  }, [designs, showFavoritesOnly]);

  const isDarkShirtViewer = ['black', 'navy', 'forest', 'purple', 'red'].includes(selectedColor);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const entry: LogEntry = {
      id: Math.random().toString(36).substring(7),
      message, type, timestamp: Date.now()
    };
    setSynthesisLog(prev => [entry, ...prev].slice(0, 30));
  }, []);

  const removeBackground = async (dataUrl: string, bgColor: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let rTarget = 255, gTarget = 255, bTarget = 255;
        if (bgColor === 'transparent' || bgColor === 'white') {
            rTarget = 255; gTarget = 255; bTarget = 255;
        } else if (bgColor === 'black') {
            rTarget = 0; gTarget = 0; bTarget = 0;
        }

        const threshold = 22;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i+1], b = data[i+2];
          const dist = Math.sqrt(Math.pow(r - rTarget, 2) + Math.pow(g - gTarget, 2) + Math.pow(b - bTarget, 2));
          if (dist < threshold) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    });
  };

  const handleMagicArchitect = async () => {
    if (!prompt.trim() || isArchitecting || genState.isGenerating) return;
    setIsArchitecting(true);
    addLog("Architecting visual strategy...", "info");
    try {
      const expanded = await geminiService.generateCreativePrompt(prompt, selectedStyle.name, designBgMode);
      setPrompt(expanded);
      addLog("Concept strategy finalized.", "success");
      await triggerGeneration(expanded);
    } catch (error) {
      addLog("Architect mode error.", "error");
    } finally {
      setIsArchitecting(false);
    }
  };

  const triggerGeneration = async (finalPrompt: string) => {
    if (genState.isGenerating) return;
    if (window.innerWidth < 768) setIsSidebarOpen(false);

    setGenState({ isGenerating: true, progress: 0, total: count, error: null });
    setSynthesisLog([]);
    addLog(`Initiating synthesis for ${count} artifacts.`, 'batch');

    const activeBg = designBgMode;
    const styleName = selectedStyle.name;
    const styleSuffix = selectedStyle.promptSuffix;
    const runTimestamp = Date.now();
    let successfulCount = 0;
    
    const BATCH_SIZE = 2; 
    const totalNeeded = count;

    for (let i = 0; i < totalNeeded; i += BATCH_SIZE) {
      const batchIndices = Array.from({ length: Math.min(BATCH_SIZE, totalNeeded - i) }, (_, k) => i + k);
      
      await Promise.all(batchIndices.map(async (idx) => {
        try {
          addLog(`Materializing ${idx + 1}/${totalNeeded}...`, 'info');
          let url = await geminiService.generateDesign(finalPrompt, styleSuffix, activeBg);
          
          if (activeBg === 'transparent') {
              url = await removeBackground(url, 'transparent');
          }

          const id = Math.random().toString(36).substring(2, 8).toUpperCase();
          const newDesign: Design = {
            id, url, prompt: finalPrompt, style: styleName,
            timestamp: runTimestamp + idx, isFavorite: false, bgColor: activeBg
          };
          
          setDesigns(prev => [newDesign, ...prev]);
          successfulCount++;
          setGenState(prev => ({ ...prev, progress: prev.progress + 1 }));
          addLog(`Artifact ${id} stabilized.`, 'success');
        } catch (err: any) {
          addLog(`Fault on item ${idx + 1}: ${err.message}`, 'error');
        }
      }));
      
      if (i + BATCH_SIZE < totalNeeded) {
        await new Promise(r => setTimeout(r, 800));
      }
    }

    const historyEntry: SynthesisHistoryEntry = {
        id: Math.random().toString(36).substring(2, 8).toUpperCase(),
        prompt: finalPrompt, style: styleName, timestamp: runTimestamp, count: totalNeeded,
        status: successfulCount === totalNeeded ? 'success' : successfulCount === 0 ? 'error' : 'partial'
    };
    
    setSynthesisHistory(prev => [historyEntry, ...prev].slice(0, 50));
    setGenState(prev => ({ ...prev, isGenerating: false }));
    addLog(`Run concluded.`, 'batch');
  };

  const restoreFromHistory = (entry: SynthesisHistoryEntry) => {
    setPrompt(entry.prompt);
    const style = STYLE_PRESETS.find(s => s.name === entry.style) || STYLE_PRESETS[0];
    setSelectedStyle(style);
    setCount(entry.count);
    addLog(`Restored Run ${entry.id} parameters.`, 'info');
    if (window.innerWidth < 768) setIsSidebarOpen(true);
  };

  const bulkDownloadAsPdf = () => {
    if (filteredDesigns.length === 0) return;
    const title = showFavoritesOnly ? 'threadstudio-favorites.pdf' : 'threadstudio-canvas-export.pdf';
    pdfService.exportToPdf(filteredDesigns, title);
    addLog("PDF Manifest exported.", "success");
  };

  const exportRunToPdf = (entry: SynthesisHistoryEntry) => {
    const runDesigns = designs.filter(d => d.timestamp >= entry.timestamp && d.timestamp < entry.timestamp + entry.count + 10000);
    if (runDesigns.length === 0) {
        addLog("Artifacts for this run unavailable.", "error");
        return;
    }
    pdfService.exportToPdf(runDesigns, `threadstudio-run-${entry.id}.pdf`);
    addLog(`Exported Run ${entry.id} as PDF.`, "success");
  };

  return (
    <div className="h-[100dvh] flex flex-col md:flex-row bg-[#0c0c0e] text-[#ececec] font-sans overflow-hidden">
      
      {/* MOBILE HEADER */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#0c0c0e] border-b border-white/5 z-[60] shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-white flex items-center justify-center rounded-lg shadow-xl"><Sparkles className="w-4 h-4 text-black" /></div>
          <h1 className="text-sm font-display font-bold tracking-tight">ThreadStudio</h1>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={handleMagicArchitect} 
             disabled={isArchitecting || !prompt.trim() || genState.isGenerating}
             className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400 active:scale-95 transition-all"
           >
             {isArchitecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
             <span className="text-[10px] font-bold uppercase tracking-tight">Architect</span>
           </button>
           <button 
             onClick={() => setIsSidebarOpen(!isSidebarOpen)}
             className="p-2 bg-white/5 border border-white/10 rounded-lg text-white"
           >
             {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
           </button>
        </div>
      </div>

      {/* MOCKUP VIEWER */}
      {activeMockup && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-2 sm:p-4 lg:p-10 bg-black/95 backdrop-blur-xl animate-in zoom-in-95 duration-300">
           <div className="w-full h-full max-w-6xl flex flex-col lg:flex-row gap-6 lg:gap-12 relative overflow-y-auto lg:overflow-visible custom-scrollbar">
             <button onClick={() => setActiveMockup(null)} className="absolute top-2 right-2 lg:top-0 lg:right-0 p-3 lg:p-4 text-white/40 hover:text-white bg-white/5 rounded-full z-50 transition-all"><X className="w-5 h-5 lg:w-6" /></button>
             
             <div className="flex-1 min-h-[350px] lg:min-h-0 rounded-[1.5rem] lg:rounded-[2.5rem] relative overflow-hidden flex items-center justify-center shadow-2xl transition-all duration-700 shrink-0" style={{ backgroundColor: T_SHIRT_COLORS[selectedColor].hex }}>
               <div className="absolute inset-0 opacity-[0.14] mix-blend-soft-light z-10 bg-[url('https://www.transparenttextures.com/patterns/fabric-of-squares.png')]" />
               <div className="absolute inset-0 bg-gradient-to-tr from-black/35 via-transparent to-white/20 z-20" />
               <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full scale-[1.05] drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]" fill="currentColor">
                  <path d="M20,18 C20,18 28,15 35,12 C40,22 60,22 65,12 C72,15 80,18 80,18 L92,42 L78,48 L78,92 L22,92 L22,48 L8,42 L20,18 Z" />
                </svg>
                <div className="relative z-30 w-full h-full flex items-center justify-center pt-12 lg:pt-24 px-6 lg:px-12">
                  <img 
                    src={activeMockup.url} 
                    className={`w-[60%] lg:w-[45%] max-w-[400px] object-contain transition-all duration-700 drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)] ${activeMockup.bgColor === 'transparent' && selectedColor !== 'white' ? 'mix-blend-multiply' : 'mix-blend-normal'}`} 
                    style={{ filter: (activeMockup.bgColor === 'transparent' && isDarkShirtViewer) ? 'brightness(1.35) contrast(1.1)' : 'none' }} 
                  />
                </div>
             </div>

             <div className="w-full lg:w-[350px] shrink-0 flex flex-col justify-center space-y-6 lg:space-y-8 pb-8 lg:pb-0 px-4 lg:px-0">
               <div className="space-y-1">
                 <h3 className="text-xl lg:text-3xl font-display font-bold tracking-tight text-center lg:text-left">Mockup Lab</h3>
                 <p className="text-white/40 text-[10px] lg:text-sm italic text-center lg:text-left">Artifact: {activeMockup.id}</p>
               </div>
               
               <div className="flex flex-wrap lg:grid lg:grid-cols-4 gap-2 lg:gap-3 justify-center">
                 {Object.entries(T_SHIRT_COLORS).map(([name, meta]) => (
                   <button key={name} onClick={() => setSelectedColor(name as TShirtColor)} className={`p-2 lg:p-3 rounded-xl lg:rounded-2xl border transition-all ${selectedColor === name ? 'bg-white border-white scale-110' : 'bg-white/5 border-white/10'}`}>
                     <div className="w-6 lg:w-8 h-6 lg:h-8 rounded-full border border-black/10 mx-auto" style={{ backgroundColor: meta.hex }} />
                   </button>
                 ))}
               </div>

               <div className="space-y-3 lg:space-y-4 pt-4 border-t border-white/5">
                 <button onClick={() => pdfService.exportToPdf([activeMockup], `artifact-${activeMockup.id}.pdf`)} className="w-full py-3 lg:py-4 bg-white text-black text-sm lg:text-base font-bold rounded-xl lg:rounded-2xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 shadow-xl">
                   <Download className="w-4 h-4" /> Export Single PDF
                 </button>
                 <button onClick={() => setActiveMockup(null)} className="w-full py-3 lg:py-4 bg-white/5 text-white/60 text-sm lg:text-base font-bold rounded-xl lg:rounded-2xl hover:bg-white/10">Back to Studio</button>
               </div>
             </div>
           </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 w-full md:w-[320px] lg:w-[400px] bg-[#0c0c0e] border-r border-white/5 flex flex-col shrink-0 z-50 overflow-y-auto glass custom-scrollbar transition-transform duration-300 md:static md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 lg:p-8 space-y-6 lg:space-y-8">
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-white flex items-center justify-center rounded-xl shadow-xl transition-transform hover:rotate-12 cursor-pointer"><Sparkles className="w-5 h-5 text-black" /></div>
              <div>
                <h1 className="text-lg font-display font-bold tracking-tight">ThreadStudio</h1>
                <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em]">Apparel Laboratory</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2 relative">
                <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Visual Concept</label>
                    <button onClick={handleMagicArchitect} disabled={isArchitecting || !prompt.trim() || genState.isGenerating} className="text-[9px] font-bold uppercase text-indigo-400 flex items-center gap-1.5 hover:text-indigo-300 disabled:opacity-20 transition-all group">
                        {isArchitecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} Architect Mode
                    </button>
                </div>
                <textarea 
                    value={prompt} 
                    onChange={e => setPrompt(e.target.value)} 
                    placeholder="Describe your design vision..." 
                    className="w-full bg-white/[0.02] border border-white/10 rounded-2xl p-4 text-sm outline-none h-[100px] lg:h-[120px] resize-none focus:border-indigo-500/40 transition-all leading-relaxed placeholder:text-white/10 font-medium" 
                    disabled={genState.isGenerating}
                />
            </div>

            <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Art Direction</label>
                <div className="relative group">
                    <select value={selectedStyle.id} onChange={e => setSelectedStyle(STYLE_PRESETS.find(s => s.id === e.target.value) || STYLE_PRESETS[0])} className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 text-xs font-bold appearance-none cursor-pointer outline-none focus:border-indigo-500/50 transition-all hover:border-white/20">
                        {STYLE_PRESETS.map(s => <option key={s.id} value={s.id} className="bg-zinc-900 text-white">{s.name}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 pointer-events-none group-hover:text-white/50 transition-colors" />
                </div>
            </div>

            <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Synthesis scale</label>
                <div className="flex bg-white/[0.03] rounded-xl p-1 border border-white/10 overflow-x-auto custom-scrollbar">
                    {[1, 5, 10, 25, 50, 100].map(n => (
                        <button
                            key={n}
                            onClick={() => setCount(n)}
                            className={`min-w-[44px] flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${count === n ? 'bg-white text-black shadow-lg' : 'text-white/30 hover:text-white'}`}
                        >
                            {n}
                        </button>
                    ))}
                </div>
            </div>

            <button onClick={() => triggerGeneration(prompt)} disabled={genState.isGenerating || isArchitecting || !prompt.trim()} className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-zinc-200 transition-all shadow-xl active:scale-[0.98] disabled:bg-white/5 disabled:text-white/10">
                {genState.isGenerating ? <><Loader2 className="w-4 h-4 animate-spin mr-2 inline" /> Processing...</> : <><Zap className="w-4 h-4 mr-2 inline fill-current" /> Execute Synthesis</>}
            </button>

            {/* SYNTHESIS LOG */}
            {(genState.isGenerating || synthesisLog.length > 0) && (
                <div className="space-y-3 p-4 bg-white/[0.03] border border-white/10 rounded-2xl animate-in fade-in">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-white/40"><Terminal className="w-3 h-3 text-indigo-400" /> Pipeline</div>
                    <div className="h-[80px] lg:h-[120px] overflow-y-auto custom-scrollbar space-y-1 font-mono text-[9px] text-white/30 leading-tight">
                        {synthesisLog.map(log => (
                            <div key={log.id} className="flex gap-2">
                                <span className={log.type === 'success' ? 'text-green-500' : log.type === 'error' ? 'text-red-500' : 'text-white/20'}>
                                  {log.type === 'success' ? '✓' : log.type === 'error' ? '×' : '•'}
                                </span>
                                <span>{log.message}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* PERSISTENT HISTORY */}
            <div className="pt-4 lg:pt-6 border-t border-white/5 space-y-4">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 flex items-center gap-2"><History className="w-3 h-3" /> Archives</label>
                <div className="space-y-3 max-h-[250px] overflow-y-auto custom-scrollbar pr-2 pb-6">
                    {synthesisHistory.length === 0 ? (
                        <p className="text-[10px] text-white/10 uppercase font-bold text-center py-4">No History</p>
                    ) : (
                        synthesisHistory.map(entry => (
                            <div key={entry.id} className="group p-3 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-all relative overflow-hidden">
                                <div className="flex justify-between items-center mb-1.5">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-1 h-1 rounded-full ${entry.status === 'success' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                                        <span className="text-[8px] font-mono text-white/20">RUN-{entry.id}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                                        <button onClick={() => exportRunToPdf(entry)} className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400"><Download className="w-3 h-3" /></button>
                                        <button onClick={() => restoreFromHistory(entry)} className="p-1.5 bg-white/5 rounded-lg text-white/40"><RotateCcw className="w-3 h-3" /></button>
                                    </div>
                                </div>
                                <p className="text-[10px] text-white/50 line-clamp-1 italic">"{entry.prompt}"</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN STUDIO CANVAS */}
      <main className="flex-1 overflow-hidden flex flex-col relative bg-[#08080a] touch-pan-y">
        <header className="px-4 lg:px-10 py-4 lg:py-6 border-b border-white/5 bg-[#08080a]/80 backdrop-blur-md z-40 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
            <div className="hidden sm:block">
              <h2 className="text-xl lg:text-2xl font-display font-bold tracking-tight">Studio Canvas</h2>
              <div className="flex items-center gap-3 text-[10px] font-bold text-white/20 uppercase tracking-widest mt-1">
                  <span className="flex items-center gap-1.5"><Layers className="w-3 h-3" /> {designs.length} Artifacts</span>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-center gap-2 lg:gap-4 w-full sm:w-auto">
                {filteredDesigns.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button 
                          onClick={bulkDownloadAsPdf}
                          className="flex items-center gap-2 px-4 lg:px-5 py-2 bg-indigo-600 text-white text-[10px] lg:text-[11px] font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg active:scale-95"
                      >
                          <FileText className="w-3.5 h-3.5" /> Bulk PDF
                      </button>
                      <button 
                          onClick={() => { if(confirm("Confirm purge?")) setDesigns([]); }}
                          className="p-2 text-white/20 hover:text-red-400 transition-colors bg-white/5 rounded-xl border border-white/10"
                      >
                          <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                )}

                <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-2xl border border-white/10 overflow-x-auto max-w-[150px] sm:max-w-none custom-scrollbar">
                    {(Object.entries(T_SHIRT_COLORS) as [TShirtColor, any][]).map(([name, meta]) => (
                        <button 
                            key={name} 
                            onClick={() => setSelectedColor(name)} 
                            className={`w-4 h-4 lg:w-5 lg:h-5 shrink-0 rounded-full border border-white/20 transition-all ${selectedColor === name ? 'scale-125 ring-2 ring-white/20 shadow-lg' : 'opacity-30'}`} 
                            style={{ backgroundColor: meta.hex }} 
                        />
                    ))}
                </div>
                
                <button 
                    onClick={() => setShowFavoritesOnly(!showFavoritesOnly)} 
                    className={`flex items-center gap-2 px-4 lg:px-5 py-2 lg:py-2.5 rounded-2xl border transition-all font-bold text-[10px] uppercase tracking-widest ${showFavoritesOnly ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-white/5 border-white/10 text-white/40'}`}
                >
                    <Heart className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-current' : ''}`} />
                    <span className="hidden sm:inline">Favorites</span>
                </button>
            </div>
        </header>

        {/* RESULTS GRID - SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-10 custom-scrollbar relative overscroll-contain">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 lg:gap-8 pb-32">
                {genState.isGenerating && Array.from({ length: Math.max(0, genState.total - genState.progress) }).map((_, i) => (
                    <div key={`pending-${i}`} className="aspect-[4/5] bg-white/[0.02] rounded-[1.5rem] lg:rounded-[2rem] border border-white/5 animate-pulse flex flex-col items-center justify-center p-4 lg:p-10 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-500/[0.04] to-transparent animate-scan" />
                        <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full border-2 border-white/5 border-t-indigo-500 animate-spin mb-4" />
                    </div>
                ))}

                {filteredDesigns.map(design => (
                    <DesignCard 
                        key={design.id} 
                        design={design} 
                        tshirtColor={selectedColor} 
                        onToggleFavorite={id => setDesigns(prev => prev.map(d => d.id === id ? {...d, isFavorite: !d.isFavorite} : d))} 
                        onDelete={id => setDesigns(prev => prev.filter(d => d.id !== id))} 
                        onOpenMockup={setActiveMockup} 
                    />
                ))}
            </div>

            {filteredDesigns.length === 0 && !genState.isGenerating && (
                <div className="h-full flex flex-col items-center justify-center text-center py-20 animate-in fade-in duration-1000">
                    <Box className="w-10 h-10 lg:w-12 lg:h-12 text-white/5 mb-6" />
                    <h3 className="text-lg lg:text-xl font-display font-bold text-white/20 uppercase tracking-widest">Laboratory Empty</h3>
                    <p className="text-xs lg:text-sm text-white/10 mt-2 max-w-xs font-medium px-4 leading-relaxed italic">Initiate synthesis to generate apparel artifacts.</p>
                </div>
            )}
        </div>

        {/* PROGRESS OVERLAY */}
        {genState.isGenerating && (
            <div className="absolute bottom-6 left-4 right-4 z-50 animate-in slide-in-from-bottom-6 duration-700 md:bottom-12 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-full md:max-w-md">
                <div className="p-4 glass rounded-[1.5rem] lg:rounded-[2rem] border border-indigo-500/30 shadow-2xl space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                        <span className="text-white/70">Materializing batch</span>
                        <span className="text-indigo-400 font-mono">{genState.progress}/{genState.total}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-indigo-500 transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(99,102,241,0.6)]"
                            style={{ width: `${(genState.progress / genState.total) * 100}%` }}
                        />
                    </div>
                </div>
            </div>
        )}
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 10px; }
        .glass { background: rgba(12, 12, 14, 0.95); backdrop-filter: blur(40px); -webkit-backdrop-filter: blur(40px); }
        @keyframes scan { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
        .animate-scan { animation: scan 3s linear infinite; }
      `}</style>
    </div>
  );
};

export default App;
