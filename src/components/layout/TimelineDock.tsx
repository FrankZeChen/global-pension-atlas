import React, { useEffect, useState } from 'react';
import { Play, Pause, Clock } from 'lucide-react';
import { YEARS } from '../../utils/analytics';

interface TimelineDockProps {
  currentYear: number;
  onChangeYear: (year: number) => void;
  floating?: boolean;
}

const COMPACT_MILESTONE_YEARS = [2015, 2017, 2019, 2021, 2023, 2025];

export const TimelineDock: React.FC<TimelineDockProps> = ({
  currentYear,
  onChangeYear,
  floating = true,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<900 | 500>(900);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      onChangeYear(currentYear >= 2025 ? 2015 : currentYear + 1);
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, currentYear, speedMs, onChangeYear]);

  return (
    <div
      className={
        floating
          ? 'glass-panel rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 flex items-center gap-2.5 sm:gap-4 shadow-2xl'
          : 'glass-card rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 flex items-center gap-2.5 sm:gap-4'
      }
    >
      {/* Play / Pause Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium transition cursor-pointer ${
            isPlaying
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
              : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/30'
          }`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="sm:hidden">{isPlaying ? '暂停' : '播放'}</span>
          <span className="hidden sm:inline">{isPlaying ? '暂停演进' : '演进播放'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSpeedMs((s) => (s === 900 ? 500 : 900))}
          title="切换播放速度"
          className="px-1.5 sm:px-2 py-1.5 rounded-lg text-[10px] sm:text-[11px] tabular-nums bg-slate-800/80 text-slate-300 border border-slate-700/70 hover:text-cyan-300 cursor-pointer"
        >
          {speedMs === 900 ? '1x' : '2x'}
        </button>
      </div>

      {/* Year Slider + Clickable Ticks */}
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <input
          type="range"
          min={2015}
          max={2025}
          step={1}
          value={currentYear}
          aria-label="选择年份"
          onChange={(e) => {
            setIsPlaying(false);
            onChangeYear(Number(e.target.value));
          }}
          className="timeline-slider w-full"
        />
        {/* Full ticks on sm+ screens */}
        <div className="hidden sm:flex items-center justify-between gap-0.5 px-0.5 overflow-hidden">
          {YEARS.map((y) => {
            const active = y === currentYear;
            return (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  onChangeYear(y);
                }}
                className={`text-[10px] tabular-nums transition cursor-pointer px-0.5 rounded shrink-0 ${
                  active
                    ? 'text-cyan-300 font-bold bg-cyan-500/15'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {floating ? y : `'${String(y).slice(2)}`}
              </button>
            );
          })}
        </div>
        {/* Compact milestone ticks on phones (< 640px) */}
        <div className="flex sm:hidden items-center justify-between px-0.5 overflow-hidden">
          {COMPACT_MILESTONE_YEARS.map((y) => {
            const active = y === currentYear;
            return (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  onChangeYear(y);
                }}
                className={`text-[10px] tabular-nums transition cursor-pointer px-1 rounded shrink-0 ${
                  active
                    ? 'text-cyan-300 font-bold bg-cyan-500/15'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {y}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Year Display */}
      <div className="flex items-center gap-1 sm:gap-1.5 pl-2 border-l border-slate-800 shrink-0">
        <Clock className="hidden sm:block w-3.5 h-3.5 text-cyan-400" />
        <span className="text-sm sm:text-lg font-bold tabular-nums text-cyan-300">
          {currentYear}
        </span>
      </div>
    </div>
  );
};
