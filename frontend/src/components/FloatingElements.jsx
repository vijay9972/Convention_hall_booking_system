import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';

const FloatingElements = () => {
  // Generate random stable particle data
  const particles = useMemo(() => {
    return Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      size: Math.floor(Math.random() * 8) + 4, // 4px to 12px
      left: `${Math.random() * 95}%`,
      top: `${Math.random() * 90}%`,
      duration: Math.floor(Math.random() * 6) + 6, // 6s to 12s
      delay: Math.floor(Math.random() * 4), // 0s to 4s
      opacity: (Math.random() * 0.4 + 0.2).toFixed(2),
      isSparkle: i % 4 === 0,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute animate-float"
          style={{
            left: p.left,
            top: p.top,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            opacity: p.opacity,
          }}
        >
          {p.isSparkle ? (
            <Sparkles className="w-4 h-4 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
          ) : (
            <div
              className="rounded-full bg-gradient-to-tr from-amber-400 to-emerald-400 blur-[1px] shadow-[0_0_12px_rgba(245,158,11,0.5)]"
              style={{
                width: `${p.size}px`,
                height: `${p.size}px`,
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export default FloatingElements;
