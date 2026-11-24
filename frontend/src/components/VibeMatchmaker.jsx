import React from 'react';
import { Sparkles, Heart, Zap, GlassWater, Sun, Award } from 'lucide-react';

const VIBES = [
  {
    id: 'all',
    label: 'All Vibes',
    icon: Sparkles,
    theme: 'emerald',
    keyword: '',
    tagline: 'Browse complete catalog of 50+ verified spaces'
  },
  {
    id: 'romance',
    label: 'Royal Fairytale Wedding',
    icon: Heart,
    theme: 'rose',
    keyword: 'ballroom',
    tagline: 'Grand chandeliers, bridal suites, and banquet halls'
  },
  {
    id: 'tech',
    label: 'Future Tech Summit',
    icon: Zap,
    theme: 'cyan',
    keyword: 'auditorium',
    tagline: '4K stage backdrops, tiered seating, and fiber internet'
  },
  {
    id: 'rooftop',
    label: 'Sunset Skyline Terrace',
    icon: Sun,
    theme: 'amber',
    keyword: 'rooftop',
    tagline: 'Open-air vistas, fire pits, and cocktail bar lounge'
  },
  {
    id: 'gala',
    label: 'Black-Tie Charity Gala',
    icon: GlassWater,
    theme: 'indigo',
    keyword: 'banquet',
    tagline: 'High-capacity round dining, dance floors, and private valet'
  }
];

const VibeMatchmaker = ({ activeVibeId, onSelectVibe }) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
      <div className="bg-gradient-to-r from-slate-900 via-[#0e1626] to-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-xs text-amber-300 font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Event Mood Explorer</span>
            </div>
            <h3 className="font-serif text-2xl font-bold text-white">
              What Vibe Matches Your Landmark Event?
            </h3>
            <p className="text-xs text-slate-300 mt-0.5 font-light">
              Tap a vibe to immediately configure atmosphere and filter matching venues.
            </p>
          </div>
        </div>

        {/* Vibe Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {VIBES.map((vibe) => {
            const Icon = vibe.icon;
            const isSelected = activeVibeId === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => onSelectVibe(vibe)}
                className={`p-3.5 rounded-2xl border text-left transition-all duration-300 relative group ${
                  isSelected
                    ? 'bg-emerald-950/80 border-emerald-400 text-white shadow-lg shadow-emerald-950/50 scale-[1.02]'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {isSelected && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                )}
                <div className="flex items-center space-x-2 mb-2">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300 group-hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xs font-bold leading-snug">{vibe.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default VibeMatchmaker;
