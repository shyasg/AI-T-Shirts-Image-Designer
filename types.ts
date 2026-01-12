
export interface Design {
  id: string;
  url: string;
  prompt: string;
  style: string;
  timestamp: number;
  isFavorite: boolean;
  bgColor: DesignBgColor;
}

export interface SynthesisHistoryEntry {
  id: string;
  prompt: string;
  style: string;
  status: 'success' | 'error' | 'partial';
  timestamp: number;
  count: number;
}

export interface GenerationState {
  isGenerating: boolean;
  progress: number;
  total: number;
  error: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
}

export type TShirtColor = 'white' | 'black' | 'gray' | 'navy' | 'red' | 'purple' | 'forest';

export interface ColorMeta {
  hex: string;
  name: string;
}

export const T_SHIRT_COLORS: Record<TShirtColor, ColorMeta> = {
  white: { hex: '#ffffff', name: 'Cloud White' },
  black: { hex: '#0f0f11', name: 'Obsidian' },
  gray: { hex: '#4b5563', name: 'Heather Gray' },
  navy: { hex: '#1e3a8a', name: 'Midnight Navy' },
  red: { hex: '#7f1d1d', name: 'Crimson' },
  purple: { hex: '#581c87', name: 'Deep Royal' },
  forest: { hex: '#064e3b', name: 'Forest Green' }
};

export type DesignBgColor = 'transparent' | 'white' | 'black' | 'red' | 'blue' | 'custom';

export interface StylePreset {
  id: string;
  name: string;
  description: string;
  promptSuffix: string;
  color: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  { id: 'none', name: 'Raw', description: 'No specific style', promptSuffix: '', color: 'bg-zinc-800' },
  { id: 'minimal', name: 'Minimalist', description: 'Clean & Simple', promptSuffix: 'Ultra-clean, minimalist vector art, plenty of white space, subtle geometric details, professional branding style.', color: 'bg-blue-400' },
  { id: 'cyber', name: 'Cyberpunk', description: 'Neon & Future', promptSuffix: 'Cyberpunk aesthetic, neon glow, high-tech glitch details, futuristic composition, dark contrast, synthwave colors.', color: 'bg-fuchsia-600' },
  { id: 'vintage', name: 'Retro 70s', description: 'Classic & Faded', promptSuffix: 'Vintage 1970s aesthetic, distressed texture, faded retro colors, grainy film look, classic typography, organic shapes.', color: 'bg-orange-600' },
  { id: 'street', name: 'Streetwear', description: 'Bold & Edgy', promptSuffix: 'Modern streetwear graphic, bold contrast, edgy urban aesthetic, graffiti elements, high-fashion print style, hypebeast vibe.', color: 'bg-yellow-500' },
  { id: 'anime', name: 'Anime', description: 'Vibrant Art', promptSuffix: 'Modern high-quality anime style art, cel-shaded, vibrant colors, expressive composition, clean line-art, studio Ghibli inspiration.', color: 'bg-green-500' },
  { id: 'synth', name: 'Synthwave', description: '80s Electronic', promptSuffix: '1980s synthwave style, retro-futuristic grid, chrome textures, sunset gradients in pink and purple, neon laser lines.', color: 'bg-indigo-400' },
  { id: 'bauhaus', name: 'Bauhaus', description: 'Modernist', promptSuffix: 'Bauhaus art style, primary colors (red, blue, yellow), geometric abstraction, heavy emphasis on circles and squares, modernist design.', color: 'bg-red-500' },
  { id: 'gothic', name: 'Dark Gothic', description: 'Ornate & Moody', promptSuffix: 'Dark gothic aesthetic, ornate Victorian details, intricate line work, high contrast black and white, moody and mysterious atmosphere.', color: 'bg-zinc-950' },
  { id: 'watercolor', name: 'Watercolor', description: 'Soft & Flowing', promptSuffix: 'Delicate watercolor painting, soft pigment bleeds, hand-painted texture, artistic splashes, ethereal and flowing composition.', color: 'bg-teal-300' },
  { id: 'artdeco', name: 'Art Deco', description: 'Glamorous', promptSuffix: '1920s Art Deco style, symmetrical geometric patterns, luxurious gold and black palette, elegant linework, Great Gatsby aesthetic.', color: 'bg-yellow-700' },
  { id: 'y2k', name: 'Y2K Aero', description: 'Bubble & Gloss', promptSuffix: 'Early 2000s Y2K aesthetic, glossy textures, translucent plastics, bubble fonts, metallic silver, iridescent highlights.', color: 'bg-blue-200' },
  { id: 'scifi', name: 'Sci-Fi', description: 'Galactic Tech', promptSuffix: 'Advanced science fiction aesthetic, space technology, sleek metallic surfaces, holographic interfaces, cosmic lighting, interstellar motifs.', color: 'bg-cyan-500' },
  { id: 'fantasy', name: 'Fantasy', description: 'Magic & Myth', promptSuffix: 'High fantasy art style, mythical creatures, magical aura, ethereal lighting, ornate medieval patterns, epic adventure vibe.', color: 'bg-emerald-600' },
  { id: 'abstract', name: 'Abstract', description: 'Non-Objective', promptSuffix: 'Contemporary abstract expressionism, bold non-objective forms, dynamic composition, emotional use of color and texture, fluid shapes.', color: 'bg-pink-500' },
  { id: 'sketchy', name: 'Sketchy', description: 'Rough Ink', promptSuffix: 'Rough ink sketch style, visible hatch marks, raw artistic energy, hand-drawn imperfections, charcoal texture, expressive linework.', color: 'bg-stone-500' },
  { id: 'doodle', name: 'Doodle', description: 'Playful Hand-drawn', promptSuffix: 'Playful hand-drawn doodle style, simple whimsical characters, organic ink lines, childlike artistic expression, fun and casual vibe.', color: 'bg-amber-400' },
  { id: 'psychedelic', name: 'Psychedelic', description: 'Trippy', promptSuffix: 'Psychedelic art, kaleidoscopic patterns, melting shapes, vibrant neon rainbow colors, intricate surreal details.', color: 'bg-purple-400' },
  { id: 'pixel', name: 'Pixel Art', description: '8-Bit Retro', promptSuffix: 'Charming 8-bit pixel art, vibrant game console colors, blocky shapes, retro gaming aesthetic, clean sprite design.', color: 'bg-lime-600' }
];
