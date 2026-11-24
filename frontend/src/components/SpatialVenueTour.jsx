import React, { useState, useRef } from 'react';
import {
  Compass, Eye, Sparkles, Volume2, Users,
  Maximize2, ChevronRight, Layers, Radio, Info
} from 'lucide-react';

const SPATIAL_SPACES = [
  {
    id: 'ballroom',
    name: 'The Grand Majestic Ballroom',
    subtitle: 'Tier 1 Gala & Royal Banquet Space (Up to 1,200 Guests)',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=85',
    hotspots: [
      {
        id: 1,
        x: 48,
        y: 42,
        title: 'Center Stage & 4K LED Backdrop',
        desc: '60-ft acoustic proscenium stage with motorized rigging and line-array 7.1 surround sound.',
        tag: 'Stage & Rig',
        spec: 'Sound: 120dB Clear | Lighting: DMX 512',
        badge: 'Main Feature'
      },
      {
        id: 2,
        x: 25,
        y: 65,
        title: 'Banquet Floor & Round Table Quad',
        desc: 'Spacious hardwood floor arrangement accommodating 80 round tables with 6-ft spacing.',
        tag: 'Seating Quad',
        spec: 'Capacity: 800 Seated | Floor: Italian Marble',
        badge: 'Banquet'
      },
      {
        id: 3,
        x: 82,
        y: 35,
        title: 'Mezzanine VIP & Cocktail Bar',
        desc: 'Elevated VIP balcony overlooking the main ballroom with dedicated mixology counter.',
        tag: 'VIP Lounge',
        spec: 'Private Access | Capacity: 150 VIPs',
        badge: 'Exclusive'
      },
      {
        id: 4,
        x: 50,
        y: 18,
        title: 'Crystal Chandelier & Sky Grid',
        desc: 'Motorized Italian crystal chandeliers with synchronized RGBW atmospheric wash lighting.',
        tag: 'Lighting',
        spec: 'Full Dimming | 16M Colors',
        badge: 'Atmosphere'
      }
    ]
  },
  {
    id: 'rooftop',
    name: 'Starlight Pavilion & Glasshouse',
    subtitle: 'Panoramic Skyline Terrace & Botanical Solarium (Up to 600 Guests)',
    image: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=85',
    hotspots: [
      {
        id: 1,
        x: 50,
        y: 30,
        title: 'Glasshouse Retractable Dome',
        desc: 'Motorized UV-filtering all-weather glass ceiling offering 360-degree sunset and night sky views.',
        tag: 'Sky Architecture',
        spec: 'All-Weather Heated | 100% Rainproof',
        badge: 'Iconic Dome'
      },
      {
        id: 2,
        x: 22,
        y: 55,
        title: 'Lush Botanical Perimeter & Water Wall',
        desc: 'Living vertical garden walls with whisper-quiet illuminated cascading fountain backdrop.',
        tag: 'Botanical',
        spec: 'Natural Flora | Acoustic Baffling',
        badge: 'Aesthetics'
      },
      {
        id: 3,
        x: 75,
        y: 68,
        title: 'Open-Air Sunset Terrace Deck',
        desc: 'Teakwood decking with fire pits and direct cityscape vistas for cocktail receptions.',
        tag: 'Terrace Bar',
        spec: 'Capacity: 350 | Fire Features Included',
        badge: 'Cocktails'
      }
    ]
  },
  {
    id: 'auditorium',
    name: 'Sapphire Imperial Auditorium',
    subtitle: 'Tier-1 Keynote & Plenary Conference Arena (Up to 1,500 Delegates)',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1600&q=85',
    hotspots: [
      {
        id: 1,
        x: 50,
        y: 65,
        title: 'Keynote Stage & Teleprompter Rig',
        desc: 'Dual broadcast cameras, multi-point lapel mics, and live streaming high-throughput fiber.',
        tag: 'Tech Hub',
        spec: '1 Gbps Dedicated Fiber | 8K Video Switcher',
        badge: 'Broadcast Ready'
      },
      {
        id: 2,
        x: 30,
        y: 38,
        title: 'Tiered Ergonomic Amphitheater',
        desc: 'Sightline-optimized plush seating with individual power sockets and fold-out writing tablets.',
        tag: 'Audience Seating',
        spec: 'Acoustic Rating: NC-25 | Power at every seat',
        badge: '1,500 Seats'
      },
      {
        id: 3,
        x: 80,
        y: 28,
        title: 'Simultaneous Translation Booths',
        desc: 'Sound-isolated multilingual interpretation booths with multichannel wireless infrared headsets.',
        tag: 'Global Access',
        spec: 'Supports 6 Simultaneous Languages',
        badge: 'UN Standard'
      }
    ]
  }
];

const SpatialVenueTour = () => {
  const [activeSpaceIndex, setActiveSpaceIndex] = useState(0);
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [panOffset, setPanOffset] = useState(0);
  const isDragging = useRef(false);
  const startX = useRef(0);

  const currentSpace = SPATIAL_SPACES[activeSpaceIndex];

  // Mouse pan handlers for interactive 360 feel
  const handleMouseDown = (e) => {
    isDragging.current = true;
    startX.current = e.clientX - panOffset;
  };

  const handleMouseMove = (e) => {
    if (!isDragging.current) return;
    const newOffset = e.clientX - startX.current;
    // Bound pan between -100px and 100px
    if (newOffset > -120 && newOffset < 120) {
      setPanOffset(newOffset);
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  return (
    <section className="mt-28 relative">
      {/* Section Headline */}
      <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
        <div className="inline-flex items-center space-x-2 bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 px-4 py-1.5 rounded-full text-xs font-semibold shadow-lg">
          <Compass className="w-3.5 h-3.5 text-emerald-400 animate-spin" style={{ animationDuration: '10s' }} />
          <span>Interactive Spatial Venue Explorer</span>
          <span className="text-emerald-500">&bull;</span>
          <span className="text-emerald-200">Tap Hotspots to Inspect</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight">
          Explore Venues From the Inside Out
        </h2>
        <p className="text-sm sm:text-base text-slate-600 font-light leading-relaxed">
          Hover over the glowing spatial nodes or drag across the panoramic view to inspect acoustic staging, lighting grids, and seating capacities.
        </p>
      </div>

      {/* Space Selector Navigation Tabs */}
      <div className="flex justify-center mb-6 px-4">
        <div className="bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-xl flex flex-wrap gap-1">
          {SPATIAL_SPACES.map((space, idx) => (
            <button
              key={space.id}
              onClick={() => {
                setActiveSpaceIndex(idx);
                setSelectedHotspot(null);
                setPanOffset(0);
              }}
              className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 ${
                activeSpaceIndex === idx
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-700/30 font-bold scale-[1.02]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {space.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Panoramic Canvas Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div
          className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200/90 bg-slate-950 h-[450px] sm:h-[540px] cursor-grab active:cursor-grabbing select-none group"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Panoramic Image with Transform Pan */}
          <div
            className="absolute inset-0 w-[110%] h-full -left-[5%] transition-transform duration-150 ease-out"
            style={{
              transform: `translateX(${panOffset}px) scale(1.05)`,
            }}
          >
            <img
              src={currentSpace.image}
              alt={currentSpace.name}
              className="w-full h-full object-cover pointer-events-none brightness-90 contrast-[1.05]"
            />
            {/* Cinematic Gradient Vignette Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40 pointer-events-none" />
          </div>

          {/* Top Left Title Bar Overlay */}
          <div className="absolute top-5 left-5 z-20 bg-slate-950/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-white shadow-xl pointer-events-none">
            <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
              Spatial Walkthrough
            </span>
            <div className="font-serif text-lg font-bold text-white">
              {currentSpace.name}
            </div>
            <span className="text-[11px] text-slate-300 font-light block">
              {currentSpace.subtitle}
            </span>
          </div>

          {/* Top Right 360 / Drag Hint */}
          <div className="absolute top-5 right-5 z-20 flex items-center space-x-2">
            <div className="bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-white text-xs font-semibold flex items-center space-x-2 shadow-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Drag to Pan 360°</span>
            </div>
          </div>

          {/* INTERACTIVE HOTSPOTS PINS */}
          {currentSpace.hotspots.map((spot) => {
            const isSelected = selectedHotspot?.id === spot.id;
            return (
              <div
                key={spot.id}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                style={{
                  left: `${spot.x}%`,
                  top: `${spot.y}%`,
                  transform: `translate(${panOffset * 0.4}px, 0)`,
                }}
              >
                {/* Hotspot Pulsing Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedHotspot(isSelected ? null : spot);
                  }}
                  onMouseEnter={() => setSelectedHotspot(spot)}
                  className={`group/btn relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform duration-300 ${
                    isSelected ? 'scale-125' : 'hover:scale-110'
                  }`}
                  aria-label={spot.title}
                >
                  {/* Outer Pulsing Radar Rings */}
                  <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping" />
                  <span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 opacity-80 blur-xs" />

                  {/* Core Inner Circle */}
                  <span className="relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/90 border-2 border-emerald-400 text-white flex items-center justify-center text-xs font-bold shadow-lg">
                    <Radio className="w-4 h-4 text-emerald-400" />
                  </span>

                  {/* Micro Title Tag below hotspot */}
                  <span className="absolute top-full mt-1.5 bg-slate-900/90 backdrop-blur-md text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30 whitespace-nowrap shadow-md pointer-events-none">
                    {spot.tag}
                  </span>
                </button>

                {/* POPUP INFO CARD FOR THIS HOTSPOT */}
                {isSelected && (
                  <div
                    className="absolute z-30 bottom-full mb-4 left-1/2 -translate-x-1/2 w-64 sm:w-72 bg-slate-950/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl p-4 text-white shadow-2xl animate-fadeUp"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                        {spot.badge}
                      </span>
                      <span className="text-[10px] text-slate-400">Node #{spot.id}</span>
                    </div>

                    <h4 className="font-serif text-sm font-bold text-white mt-2">
                      {spot.title}
                    </h4>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed font-light">
                      {spot.desc}
                    </p>

                    <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-300 font-mono">
                      <span>{spot.spec}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Floating Spatial Bar */}
          <div className="absolute bottom-5 left-5 right-5 z-20 flex flex-col sm:flex-row items-center justify-between bg-slate-950/80 backdrop-blur-md border border-white/10 rounded-2xl p-3 sm:px-5 text-white gap-2 pointer-events-none">
            <div className="flex items-center space-x-3 text-xs">
              <span className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Active 3D Nodes: {currentSpace.hotspots.length}</span>
              </span>
              <span className="text-slate-600 hidden sm:inline">&bull;</span>
              <span className="text-slate-400 text-[11px] hidden sm:inline">
                Acoustics & Lighting Certified
              </span>
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <span className="text-slate-400 text-[11px]">Click nodes to reveal architectural specs</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SpatialVenueTour;
