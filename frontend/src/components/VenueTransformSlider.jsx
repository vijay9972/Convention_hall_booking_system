import React, { useState, useRef, useCallback } from 'react';
import { Sparkles, SlidersHorizontal, Sun, Moon, ArrowLeftRight } from 'lucide-react';

const VenueTransformSlider = () => {
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 to 100
  const isDragging = useRef(false);
  const containerRef = useRef(null);

  const handleMove = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(percentage);
  }, []);

  const handleTouchMove = (e) => {
    handleMove(e.touches[0].clientX);
  };

  const handleMouseMove = (e) => {
    if (!isDragging.current) return;
    handleMove(e.clientX);
  };

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  return (
    <section className="mt-28 relative">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
        <div className="inline-flex items-center space-x-2 bg-amber-950/80 text-amber-300 border border-amber-500/30 px-4 py-1.5 rounded-full text-xs font-semibold shadow-lg">
          <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
          <span>Interactive Staging Transformation</span>
          <span className="text-amber-500">&bull;</span>
          <span className="text-amber-200">Drag the Slider</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight">
          From Blank Canvas to Grand Gala
        </h2>
        <p className="text-sm sm:text-base text-slate-600 font-light leading-relaxed">
          Slide horizontally to witness how our pristine convention spaces transform from daylight architectural canvases into fully illuminated royal celebrations.
        </p>
      </div>

      {/* Main Interactive Comparison Card */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchMove={handleTouchMove}
          className="relative h-[380px] sm:h-[480px] rounded-3xl overflow-hidden shadow-2xl border border-slate-200 select-none bg-slate-950 cursor-ew-resize group"
        >
          {/* BACKGROUND LAYER (Image B: Gala Midnight) */}
          <div className="absolute inset-0 w-full h-full">
            <img
              src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=85"
              alt="Illuminated Grand Gala"
              className="w-full h-full object-cover brightness-105 contrast-[1.05]"
            />
            {/* Label Badge Right */}
            <div className="absolute top-5 right-5 z-10 bg-slate-950/85 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center space-x-1.5 shadow-xl">
              <Moon className="w-3.5 h-3.5" />
              <span>Midnight Gala & Lighting</span>
            </div>
          </div>

          {/* FOREGROUND LAYER (Image A: Clean Daylight Canvas) - Clipped by width percentage */}
          <div
            className="absolute inset-0 w-full h-full overflow-hidden transition-all duration-75"
            style={{ width: `${sliderPos}%` }}
          >
            <div className="absolute inset-0 w-[100vw] max-w-[1024px] h-full">
              <img
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85"
                alt="Daylight Architectural Space"
                className="w-full h-full object-cover brightness-95"
              />
            </div>
            {/* Label Badge Left */}
            <div className="absolute top-5 left-5 z-10 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-1.5 shadow-xl">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span>Daylight Architectural Canvas</span>
            </div>
          </div>

          {/* SLIDER HANDLE LINE & THUMB */}
          <div
            className="absolute top-0 bottom-0 z-30 w-1 bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)] cursor-ew-resize flex items-center justify-center -translate-x-1/2"
            style={{ left: `${sliderPos}%` }}
            onMouseDown={handleMouseDown}
          >
            {/* Circular Handle Knob */}
            <div className="w-10 h-10 rounded-full bg-white text-slate-900 shadow-2xl flex items-center justify-center border-2 border-emerald-500 transform hover:scale-110 active:scale-95 transition-transform">
              <ArrowLeftRight className="w-4 h-4 text-emerald-700" />
            </div>
          </div>

          {/* Bottom Floating Hint */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 bg-slate-950/80 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 text-white text-[11px] font-medium shadow-xl pointer-events-none flex items-center space-x-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Drag slider handle left or right to reveal transformation</span>
          </div>
        </div>

        {/* Quick Position Preset Buttons */}
        <div className="flex justify-center items-center space-x-2 mt-4 text-xs font-semibold">
          <span className="text-slate-400 text-[11px] uppercase mr-2">Quick Presets:</span>
          <button
            type="button"
            onClick={() => setSliderPos(20)}
            className={`px-3 py-1 rounded-full border transition ${
              sliderPos === 20 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Daylight Canvas (20%)
          </button>
          <button
            type="button"
            onClick={() => setSliderPos(50)}
            className={`px-3 py-1 rounded-full border transition ${
              sliderPos === 50 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Balanced View (50%)
          </button>
          <button
            type="button"
            onClick={() => setSliderPos(80)}
            className={`px-3 py-1 rounded-full border transition ${
              sliderPos === 80 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Gala Midnight (80%)
          </button>
        </div>
      </div>
    </section>
  );
};

export default VenueTransformSlider;
