
import React from 'react';
import { Download, Heart, Trash2, Maximize2, Shirt } from 'lucide-react';
import { Design, TShirtColor, T_SHIRT_COLORS } from '../types';

interface DesignCardProps {
  design: Design;
  tshirtColor: TShirtColor;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenMockup: (design: Design) => void;
}

const DesignCard: React.FC<DesignCardProps> = ({ 
  design, 
  tshirtColor, 
  onToggleFavorite, 
  onDelete,
  onOpenMockup
}) => {
  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = design.url;
    link.download = `threadstudio-asset-${design.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const colorMeta = T_SHIRT_COLORS[tshirtColor];

  // Logic to determine blend mode:
  // We only multiply if the design was meant to be transparent (generated on white).
  // If the user specifically chose a black/red/blue background, we show it normally.
  const isDarkShirt = ['black', 'navy', 'forest', 'purple', 'red'].includes(tshirtColor);
  const shouldBlend = design.bgColor === 'transparent' && tshirtColor !== 'white';

  return (
    <div 
      onClick={() => onOpenMockup(design)}
      className="group relative flex flex-col bg-[#161618] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden border border-white/5 transition-all duration-500 hover:border-indigo-500/30 hover:-translate-y-1 cursor-pointer"
    >
      {/* 3D T-Shirt Preview Container */}
      <div 
        className="aspect-[4/5] relative flex items-center justify-center overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: colorMeta.hex }}
      >
        {/* Fabric Texture (Fine grain) */}
        <div className="absolute inset-0 opacity-[0.12] mix-blend-soft-light pointer-events-none z-10 bg-[url('https://www.transparenttextures.com/patterns/fabric-of-squares.png')]" />
        
        {/* Realistic 3D Shading & Highlights */}
        <div className="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/20 pointer-events-none z-20" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/40 pointer-events-none z-20" />
        
        {/* 3D T-Shirt Silhouette with Volume */}
        <div className="absolute inset-0 flex items-center justify-center p-6 z-10 pointer-events-none">
          <svg 
            viewBox="0 0 100 100" 
            className="w-full h-full drop-shadow-[0_25px_50px_rgba(0,0,0,0.6)]"
            fill="currentColor"
          >
            <defs>
              <filter id="inner-shadow">
                <feOffset dx="0" dy="2" />
                <feGaussianBlur stdDeviation="2" result="offset-blur" />
                <feComposite operator="out" in="SourceGraphic" in2="offset-blur" result="inverse" />
                <feFlood floodColor="black" floodOpacity="0.45" result="color" />
                <feComposite operator="in" in="color" in2="inverse" result="shadow" />
                <feComposite operator="over" in="shadow" in2="SourceGraphic" />
              </filter>
            </defs>
            {/* The Main 3D Shape */}
            <path 
              d="M20,15 C20,15 28,12 35,10 C40,20 60,20 65,10 C72,12 80,15 80,15 L92,40 L78,46 L78,92 L22,92 L22,46 L8,40 L20,15 Z" 
              filter="url(#inner-shadow)"
            />
            {/* Folds and Perspective Lines */}
            <path d="M35,10 Q50,16 65,10" fill="none" stroke="black" strokeWidth="0.8" opacity="0.35" />
            <path d="M22,92 L22,46 L8,40" fill="none" stroke="black" strokeWidth="0.5" opacity="0.15" />
            <path d="M78,92 L78,46 L92,40" fill="none" stroke="black" strokeWidth="0.5" opacity="0.15" />
            {/* Shoulder shadows */}
            <path d="M20,15 L35,10" fill="none" stroke="black" strokeWidth="0.6" opacity="0.25" />
            <path d="M80,15 L65,10" fill="none" stroke="black" strokeWidth="0.6" opacity="0.25" />
          </svg>
        </div>

        {/* Status Badge */}
        <div className="absolute top-4 left-4 z-40 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-lg border border-white/10 flex items-center gap-1.5 shadow-xl group-hover:bg-indigo-600 transition-colors duration-300">
           <Shirt className="w-2.5 h-2.5 text-white" />
           <span className="text-[8px] font-bold text-white uppercase tracking-widest">3D Mockup</span>
        </div>

        {/* Printed Design Layer */}
        <div className="relative z-30 w-full h-full flex flex-col items-center justify-start pt-[32%] px-12 group-hover:pt-[30%] transition-all duration-700">
          <img 
            src={design.url} 
            alt={design.prompt}
            className={`max-w-[70%] max-h-[70%] object-contain transition-all duration-700 ease-out drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)] 
              ${shouldBlend ? 'mix-blend-multiply' : 'mix-blend-normal'}`}
            loading="lazy"
            style={{ 
               // Dark shirts need a bit more brightness for multiplied images to stay visible
               filter: (shouldBlend && isDarkShirt) ? 'brightness(1.4) contrast(1.1)' : 'none',
            }}
          />
        </div>
        
        {/* Interaction Layer */}
        <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-400 z-40">
           <div className="flex gap-2">
             <button 
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(design.id); }}
                className={`w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-2xl border transition-all ${design.isFavorite ? 'bg-red-500 border-red-400 text-white' : 'bg-black/60 border-white/10 text-white/70 hover:bg-black/80 hover:text-white'}`}
             >
                <Heart className={`w-4 h-4 ${design.isFavorite ? 'fill-current' : ''}`} />
             </button>
             <button 
                onClick={handleDownload}
                className="w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-2xl border border-white/10 bg-black/60 text-white/70 hover:bg-black/80 hover:text-white transition-all"
             >
                <Download className="w-4 h-4" />
             </button>
           </div>
           
           <button 
              onClick={(e) => { e.stopPropagation(); onDelete(design.id); }}
              className="w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-2xl border border-white/10 bg-black/60 text-white/70 hover:bg-red-500 hover:text-white transition-all"
           >
              <Trash2 className="w-4 h-4" />
           </button>
        </div>

        {/* Perspective Zoom Detail */}
        <div className="absolute top-4 right-4 p-2 bg-black/40 backdrop-blur-md rounded-xl opacity-0 group-hover:opacity-100 transition-all z-40 border border-white/10 scale-90 group-hover:scale-100">
           <Maximize2 className="w-4 h-4 text-white" />
        </div>
      </div>

      {/* Info Section */}
      <div className="p-6 space-y-3 bg-gradient-to-b from-transparent to-black/30 border-t border-white/5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
            {design.style}
          </span>
          <span className="text-[10px] font-mono text-white/15">#{design.id}</span>
        </div>
        <p className="text-xs text-white/40 line-clamp-2 italic font-medium leading-relaxed group-hover:text-white/80 transition-colors">
          "{design.prompt}"
        </p>
      </div>
    </div>
  );
};

export default DesignCard;
