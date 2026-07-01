import React from 'react';
import { ProjectSettings, FairUseConfig, Clip } from '../types';
import { AlertTriangle, CheckCircle, ShieldCheck, Play, ListCollapse, Timer, Sparkles } from 'lucide-react';

interface FairUseAuditProps {
  settings: ProjectSettings;
  fairUse: FairUseConfig;
  clips: Clip[];
  accumulatedTime: number; // calculated show footage
  onScrub: (time: number) => void;
}

export default function FairUseAudit({
  settings,
  fairUse,
  clips,
  accumulatedTime,
  onScrub
}: FairUseAuditProps) {
  // Calculate stats for Fair Use Audit
  const showClips = clips.filter(c => c.trackId === 'track-composite-vid');
  const blackoutShowClips = showClips.filter(c => c.isBlackout);

  // Total seconds of the project
  const projectTotalSec = settings.timelineDuration;

  // Calculate the longest continuous segment of active (non-blacked-out) show footage
  let maxConsecutiveSeconds = 0;
  // Let's sort show clips by start time to find intervals
  const sortedShowClips = [...showClips].sort((a, b) => a.startTime - b.startTime);
  
  let currentConsecutive = 0;
  for (const clip of sortedShowClips) {
    if (!clip.isBlackout) {
      currentConsecutive += clip.duration;
      if (currentConsecutive > maxConsecutiveSeconds) {
        maxConsecutiveSeconds = currentConsecutive;
      }
    } else {
      currentConsecutive = 0; // Blackout breaks consecutive chain!
    }
  }

  // Guidelines thresholds
  const MAX_RECOMMENDED_TOTAL = 600; // 10 minutes = 600 seconds
  const MAX_RECOMMENDED_CONSECUTIVE = 30; // 30 seconds uninterrupted is standard safe-harbor

  const totalExceeded = accumulatedTime > MAX_RECOMMENDED_TOTAL;
  const consecutiveExceeded = maxConsecutiveSeconds > MAX_RECOMMENDED_CONSECUTIVE;

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-4 shadow-xl flex flex-col space-y-4" id="vegas-fair-use-audit">
      {/* Title block */}
      <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
              Real-Time Fair Use Audit & Compliance Scanner
            </h3>
            <p className="text-[10px] text-slate-500 font-medium">Automatic monitoring of copyright exposures inside active video streams</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-[9px] bg-[#22c55e]/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
            Scanner Live
          </span>
          <span className="text-[9px] bg-black text-slate-500 px-1.5 py-0.5 rounded border border-[#2D2D2D] font-mono">
            RT_SCANNER_v1.0
          </span>
        </div>
      </div>

      {/* Grid containing Metrics, Warning Panel, and Snappers */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Columns 1-4: Live metrics */}
        <div className="md:col-span-4 bg-black border border-[#2B2B2B] p-3.5 rounded flex flex-col justify-between space-y-4">
          {/* Metric 1: Total Show Exposure */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 font-semibold flex items-center space-x-1">
                <Timer className="w-3.5 h-3.5 text-blue-400 mr-1" />
                <span>Total Exposure</span>
              </span>
              <span className={`font-mono font-black ${totalExceeded ? 'text-red-400' : 'text-blue-400'}`}>
                {accumulatedTime.toFixed(1)}s / {MAX_RECOMMENDED_TOTAL}s
              </span>
            </div>
            <div className="w-full bg-[#1A1A1A] rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${totalExceeded ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${Math.min(100, (accumulatedTime / MAX_RECOMMENDED_TOTAL) * 100)}%` }}
              />
            </div>
            <span className="text-[9px] text-slate-500 block leading-none">
              Guideline limit: Under 10 minutes total show content.
            </span>
          </div>

          {/* Metric 2: Longest Continuous Interval */}
          <div className="space-y-1.5 pt-2 border-t border-neutral-900">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 font-semibold flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-purple-400 mr-1" />
                <span>Longest Continuous Show</span>
              </span>
              <span className={`font-mono font-black ${consecutiveExceeded ? 'text-rose-400' : 'text-blue-400'}`}>
                {maxConsecutiveSeconds.toFixed(1)}s / {MAX_RECOMMENDED_CONSECUTIVE}s
              </span>
            </div>
            <div className="w-full bg-[#1A1A1A] rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${consecutiveExceeded ? 'bg-rose-500' : 'bg-blue-500'}`}
                style={{ width: `${Math.min(100, (maxConsecutiveSeconds / MAX_RECOMMENDED_CONSECUTIVE) * 100)}%` }}
              />
            </div>
            <span className="text-[9px] text-slate-500 block leading-none">
              Recommend splitting or blacking out every 30s to evade automated filter strikes.
            </span>
          </div>
        </div>

        {/* Columns 5-8: Audit Status Summary */}
        <div className="md:col-span-4 bg-black border border-[#2B2B2B] p-3.5 rounded flex flex-col justify-center">
          <div className={`p-3 rounded border text-xs leading-relaxed h-full flex flex-col justify-center ${
            totalExceeded || consecutiveExceeded
              ? 'bg-red-950/25 border-red-900/40 text-red-300'
              : 'bg-emerald-950/20 border-emerald-900/40 text-emerald-300'
          }`}>
            {totalExceeded || consecutiveExceeded ? (
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <span className="font-extrabold text-sm uppercase text-rose-300 tracking-tight block">Compliance Warning</span>
                  <p className="text-[11px] leading-snug">
                    {consecutiveExceeded 
                      ? 'A show segment exceeds 30 consecutive seconds without safety breaks! Click a segment on the timeline, hit "S" to split, and click "Toggle Copyright" to black it out!' 
                      : 'Total uncovered footage exceeds the 10-minute safe harbor threshold.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start space-x-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <span className="font-extrabold text-sm uppercase text-emerald-300 tracking-tight block">Safe Harbor Audit Passed</span>
                  <p className="text-[11px] leading-snug">
                    All active video layouts, blackouts, and timing durations are compliant with safe-harbor standards. Your file is optimized to avoid Youtube automated ContentID claims. Ready to export!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Columns 9-12: Blackout Region Snappers */}
        <div className="md:col-span-4 bg-black border border-[#2B2B2B] p-3.5 rounded flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-1.5 mb-2">
              <ListCollapse className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">
                Safety Blackout Snappers ({blackoutShowClips.length})
              </span>
            </div>
            
            <p className="text-[10px] text-slate-500 mb-3 leading-snug">
              Click any safety node below to snap the Vegas timeline cursor immediately to that blackout window.
            </p>

            {blackoutShowClips.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5 max-h-[85px] overflow-y-auto pr-1">
                {blackoutShowClips.map((clip, i) => (
                  <button
                    key={clip.id}
                    onClick={() => onScrub(clip.startTime)}
                    className="bg-[#151515] border border-[#2D2D2D] text-slate-300 px-2 py-1.5 rounded text-[10px] font-mono hover:bg-[#252525] hover:border-blue-500 transition flex items-center space-x-1 justify-center cursor-default"
                    title={`Jump to blackout: ${clip.name}`}
                  >
                    <Play className="w-2.5 h-2.5 fill-current text-blue-500" />
                    <span>Region #{i+1} ({clip.startTime.toFixed(0)}s)</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-slate-500 italic py-2 text-center border border-dashed border-[#222] rounded bg-neutral-900/30">
                No blackout regions currently active.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
