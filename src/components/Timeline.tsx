import React, { useState, useRef } from 'react';
import { Track, Clip, ProjectSettings } from '../types';
import { Film, Volume2, Video, Scissors, Plus, Trash2, Shield, Magnet, Crop, ArrowRight } from 'lucide-react';

interface TimelineProps {
  currentTime: number;
  tracks: Track[];
  clips: Clip[];
  selectedClipId: string | null;
  timelineDuration: number; // in seconds
  onScrub: (time: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onToggleTrackMute: (trackId: string) => void;
  onToggleTrackSolo: (trackId: string) => void;
  onTrackVolumeChange: (trackId: string, volume: number) => void;
  onSplitClip: () => void;
  onDeleteClip: (clipId: string) => void;
  onToggleClipSpecial: (clipId: string) => void; // Blackout for video, Mute for audio
  onAddClipSegment: (trackId: string) => void; // Adds a blank segment
  onClipMove: (clipId: string, newStartTime: number) => void; // Added for sliding sections
  onUpdateClip: (clipId: string, updates: Partial<Clip>) => void;
  settings: ProjectSettings;
  onUpdateSettings: (settings: Partial<ProjectSettings>) => void;
  onRippleGaps: () => void;
}

export default function Timeline({
  currentTime,
  tracks,
  clips,
  selectedClipId,
  timelineDuration,
  onScrub,
  onSelectClip,
  onToggleTrackMute,
  onToggleTrackSolo,
  onTrackVolumeChange,
  onSplitClip,
  onDeleteClip,
  onToggleClipSpecial,
  onAddClipSegment,
  onClipMove,
  onUpdateClip,
  settings,
  onUpdateSettings,
  onRippleGaps
}: TimelineProps) {
  const [zoom, setZoom] = useState<number>(1.2); // Pixels per second scaler (1.0 = 4px per sec, 2.0 = 8px, etc.)
  const [activeSnapLine, setActiveSnapLine] = useState<number | null>(null);
  const [draggedOverClipId, setDraggedOverClipId] = useState<string | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Helper to translate seconds to pixel width/offset
  const secToPx = (sec: number) => sec * 5 * zoom;
  const pxToSec = (px: number) => px / (5 * zoom);

  const handleFadeDrag = (
    e: React.MouseEvent,
    clip: Clip,
    type: 'in' | 'out'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const initialFade = type === 'in' ? (clip.fadeInDuration || 0) : (clip.fadeOutDuration || 0);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaSec = pxToSec(deltaX);

      if (type === 'in') {
        const newFade = Math.max(0, Math.min(clip.duration, initialFade + deltaSec));
        onUpdateClip(clip.id, { fadeInDuration: Math.round(newFade * 10) / 10 });
      } else {
        // Dragging the right handle leftwards increases fade out duration, so we invert deltaSec
        const newFade = Math.max(0, Math.min(clip.duration, initialFade - deltaSec));
        onUpdateClip(clip.id, { fadeOutDuration: Math.round(newFade * 10) / 10 });
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleVolumeDrag = (
    e: React.MouseEvent,
    clip: Clip
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const initialVol = clip.volume !== undefined ? clip.volume : 1.0;
    const clipHeight = 56; // matching timeline clip height of h-14

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - startY;
      // Moving mouse down increases Y, which decreases volume!
      const deltaVol = -deltaY / clipHeight;
      const newVol = Math.max(0, Math.min(1.0, initialVol + deltaVol));
      onUpdateClip(clip.id, { volume: Math.round(newVol * 100) / 100 });
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleTimelineHeaderClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    let clickSec = pxToSec(clickX);
    clickSec = Math.max(0, Math.min(timelineDuration, clickSec));
    onScrub(clickSec);
  };

  const formatRulerTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Generate ruler tick marks
  const renderRulerTicks = () => {
    const ticks = [];
    const interval = zoom > 1.5 ? 5 : zoom > 0.8 ? 10 : 30; // interval in seconds
    for (let s = 0; s <= timelineDuration; s += interval) {
      ticks.push(
        <div
          key={`tick-${s}`}
          className="absolute h-full text-[10px] text-slate-300 font-mono select-none flex items-center"
          style={{ left: `${secToPx(s)}px` }}
        >
          <div className="absolute top-0 left-0 h-2.5 border-l border-slate-600" />
          <span className="ml-2 font-bold select-none">{formatRulerTime(s)}</span>
        </div>
      );
    }
    return ticks;
  };

  const getTrackColor = (type: string, isSpecial?: boolean) => {
    if (isSpecial) return 'bg-red-950/40 border-red-500/50 text-red-200 hover:bg-red-900/40'; // Blackout/Muted
    switch (type) {
      case 'composite-video':
        return 'bg-indigo-900/90 border-indigo-500/50 text-indigo-200 hover:bg-indigo-800/90';
      case 'combined-audio':
        return 'bg-[#1B321B]/90 border-green-800/50 text-green-200 hover:bg-[#254525]/90';
      case 'clean-voice':
        return 'bg-purple-900/20 border-purple-500/30 text-purple-200 hover:bg-purple-800/20';
      default:
        return 'bg-slate-700 border-slate-500 text-[#E0E0E0]';
    }
  };

  const handleTrackScroll = (e: React.UIEvent<HTMLDivElement>) => {
    // Synchronize horizontal scrolling of header and content if needed
  };

  return (
    <div className="flex flex-col border border-[#2A2A2A] bg-[#141414] rounded overflow-hidden shadow-xl" id="vegas-timeline">
      {/* Timeline Controls / Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-1.5 border-b border-black bg-[#1E1E1E] text-xs">
        <div className="flex items-center space-x-2.5">
          <button
            onClick={onSplitClip}
            disabled={!selectedClipId}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              selectedClipId
                ? 'bg-[#252525] hover:bg-[#303030] text-[#E0E0E0] border-[#3A3A3A] active:bg-[#151515]'
                : 'bg-[#151515]/50 text-slate-600 border-transparent cursor-not-allowed'
            }`}
            title="Split selected clip at playhead (Sony Vegas S Key)"
          >
            <Scissors className="w-3 h-3 text-blue-400" />
            <span>Split (S)</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          <button
            onClick={() => selectedClipId && onToggleClipSpecial(selectedClipId)}
            disabled={!selectedClipId}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              selectedClipId
                ? 'bg-red-950/40 text-red-400 border-red-900/60 hover:bg-[#FF4444] hover:text-white active:bg-red-950/60'
                : 'bg-[#151515]/50 text-slate-600 border-transparent cursor-not-allowed'
            }`}
            title="Toggle Blackout (for Video) or Mute (for Audio) on selected clip"
          >
            <Shield className="w-3 h-3" />
            <span>Copyright Seal</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          <button
            onClick={() => selectedClipId && onDeleteClip(selectedClipId)}
            disabled={!selectedClipId}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              selectedClipId
                ? 'bg-[#252525] hover:bg-[#303030] text-rose-400/80 border-[#3A3A3A] hover:border-red-900/60 hover:text-red-400'
                : 'bg-[#151515]/50 text-slate-600 border-transparent cursor-not-allowed'
            }`}
            title="Delete selected clip segment & Ripple across all 3 tracks"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          <button
            onClick={onRippleGaps}
            className="flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold bg-[#252525] hover:bg-[#303030] border border-[#3A3A3A] hover:border-emerald-900/50 hover:text-emerald-400 text-slate-200 transition cursor-pointer"
            title="Close all empty silent spaces (gaps) on the timeline across all tracks simultaneously"
          >
            <Plus className="w-3 h-3 text-emerald-400 rotate-45" />
            <span>Ripple Gaps</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          {/* Snapping/Magnet Toggle */}
          <button
            onClick={() => onUpdateSettings({ snappingEnabled: !settings.snappingEnabled })}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              settings.snappingEnabled
                ? 'bg-blue-950/60 text-blue-400 border-blue-800 hover:bg-blue-900/40'
                : 'bg-[#252525] text-slate-400 border-[#3A3A3A] hover:bg-[#303030] hover:text-[#E0E0E0]'
            }`}
            title="Toggle Magnet Snapping (auto snap clips to other clips, playhead, or timeline start/end)"
          >
            <Magnet className={`w-3 h-3 ${settings.snappingEnabled ? 'text-blue-400 animate-pulse' : 'text-slate-400'}`} />
            <span>Snapping: {settings.snappingEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          {/* Auto Ripple Toggle */}
          <button
            onClick={() => onUpdateSettings({ autoRippleEnabled: !settings.autoRippleEnabled })}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              settings.autoRippleEnabled
                ? 'bg-purple-950/60 text-purple-400 border-purple-800 hover:bg-purple-900/40'
                : 'bg-[#252525] text-slate-400 border-[#3A3A3A] hover:bg-[#303030] hover:text-[#E0E0E0]'
            }`}
            title="Toggle Auto Ripple (when ON, moving a section slides all sections to its right along with it)"
          >
            <ArrowRight className={`w-3 h-3 ${settings.autoRippleEnabled ? 'text-purple-400 animate-pulse' : 'text-slate-400'}`} />
            <span>Auto Ripple: {settings.autoRippleEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <div className="h-4 w-[1px] bg-neutral-800" />

          {/* Render Region Toggle Button */}
          <button
            onClick={() => {
              onUpdateSettings({ 
                renderRegionEnabled: !settings.renderRegionEnabled,
                renderRegionStart: settings.renderRegionStart ?? 15,
                renderRegionEnd: settings.renderRegionEnd ?? 120
              });
            }}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold transition border cursor-pointer ${
              settings.renderRegionEnabled
                ? 'bg-amber-950/60 text-amber-400 border-amber-800 hover:bg-amber-900/40'
                : 'bg-[#252525] text-slate-400 border-[#3A3A3A] hover:bg-[#303030] hover:text-[#E0E0E0]'
            }`}
            title="Toggle Render Region (define a specific slice of the timeline to render and export)"
          >
            <Crop className={`w-3 h-3 ${settings.renderRegionEnabled ? 'text-amber-400 animate-pulse' : 'text-slate-400'}`} />
            <span>Render Region: {settings.renderRegionEnabled ? 'ACTIVE' : 'OFF'}</span>
          </button>

          {settings.renderRegionEnabled && (
            <div className="flex items-center space-x-1.5 bg-[#251e14] border border-amber-900/50 rounded px-2 py-1 text-[10px] text-amber-300 font-mono">
              <span className="text-amber-500 font-bold uppercase text-[8px]">Region:</span>
              <input
                type="number"
                min={0}
                max={Math.max(0, (settings.renderRegionEnd ?? 120) - 1)}
                value={Math.round(settings.renderRegionStart ?? 15)}
                onChange={(e) => {
                  const val = Math.max(0, Math.min((settings.renderRegionEnd ?? 120) - 1, Number(e.target.value)));
                  onUpdateSettings({ renderRegionStart: val });
                }}
                className="bg-[#14100b] text-amber-200 border border-amber-800/40 w-9 text-center rounded text-[10px] outline-none focus:border-amber-500"
                title="Render Region Start Time (seconds)"
              />
              <span className="text-amber-600/60">s to</span>
              <input
                type="number"
                min={(settings.renderRegionStart ?? 15) + 1}
                max={timelineDuration}
                value={Math.round(settings.renderRegionEnd ?? 120)}
                onChange={(e) => {
                  const val = Math.max((settings.renderRegionStart ?? 15) + 1, Math.min(timelineDuration, Number(e.target.value)));
                  onUpdateSettings({ renderRegionEnd: val });
                }}
                className="bg-[#14100b] text-amber-200 border border-amber-800/40 w-9 text-center rounded text-[10px] outline-none focus:border-amber-500"
                title="Render Region End Time (seconds)"
              />
              <span className="text-amber-600/60">s</span>
              <span className="text-amber-400/80 font-bold">({Math.round((settings.renderRegionEnd ?? 120) - (settings.renderRegionStart ?? 15))}s total)</span>
            </div>
          )}
        </div>

        {/* Timeline Zoom Slider */}
        <div className="flex items-center space-x-2 mt-1 sm:mt-0">
          <span className="text-slate-500 font-mono text-[10px]">ZOOM:</span>
          <input
            type="range"
            min="0.3"
            max="4.0"
            step="0.1"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-24 accent-blue-500 bg-[#141414] rounded cursor-pointer h-1 border border-black"
          />
          <span className="text-slate-400 font-mono text-[10px] w-8 text-right">{Math.round(zoom * 100)}%</span>
        </div>
      </div>

      {/* Timeline Editor Body */}
      <div className="flex flex-row overflow-x-auto" onScroll={handleTrackScroll}>
        
        {/* LEFT COLUMN: TRACK HEADERS */}
        <div className="w-64 flex-shrink-0 bg-[#1E1E1E] border-r border-black select-none">
          {/* Header Spacer (aligned with ruler) */}
          <div className="h-8 bg-[#1A1A1A] border-b border-black flex items-center px-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
            Track Name / Mixing
          </div>

          {/* Track Headers */}
          {tracks.map((track, idx) => (
            <div
              key={track.id}
              className={`h-[72px] border-b border-black px-3 py-1.5 flex flex-col justify-between transition-opacity ${
                track.isSoloed ? 'bg-indigo-950/30' : track.isMuted ? 'opacity-40 bg-[#1A1A1A]' : 'bg-[#2A2A2A]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 truncate">
                  <span className="text-[10px] font-mono text-slate-400 font-bold w-4">{(idx + 1).toString().padStart(2, '0')}</span>
                  {track.type.includes('video') ? (
                    <Video className="w-3 h-3 text-indigo-400" />
                  ) : (
                    <Volume2 className={`w-3 h-3 ${track.type === 'combined-audio' ? 'text-green-400' : 'text-purple-400'}`} />
                  )}
                  <span className="text-[11px] font-bold text-slate-200 truncate" title={track.label}>{track.label}</span>
                </div>

                {/* Track Add Action */}
                <button
                  onClick={() => onAddClipSegment(track.id)}
                  className="text-slate-500 hover:text-blue-400 transition cursor-pointer"
                  title="Insert blank media clip segment here"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Vegas Track Controls: Mute, Solo, Volume */}
              <div className="flex items-center justify-between space-x-2 mt-1">
                <div className="flex items-center space-x-1">
                  {/* Mute (M) Button */}
                  <button
                    onClick={() => onToggleTrackMute(track.id)}
                    className={`w-5 h-4.5 rounded-[3px] flex items-center justify-center font-bold text-[9px] border transition cursor-pointer ${
                      track.isMuted
                        ? 'bg-rose-600 border-rose-500 text-white font-black'
                        : 'bg-[#1E1E1E] border-[#3A3A3A] text-slate-400 hover:bg-[#252525] hover:text-white'
                    }`}
                    title="Mute Track"
                  >
                    M
                  </button>

                  {/* Solo (S) Button */}
                  <button
                    onClick={() => onToggleTrackSolo(track.id)}
                    className={`w-5 h-4.5 rounded-[3px] flex items-center justify-center font-bold text-[9px] border transition cursor-pointer ${
                      track.isSoloed
                        ? 'bg-amber-600 border-amber-500 text-white font-black'
                        : 'bg-[#1E1E1E] border-[#3A3A3A] text-slate-400 hover:bg-[#252525] hover:text-white'
                    }`}
                    title="Solo Track"
                  >
                    S
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex flex-1 items-center space-x-1">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={track.volume}
                    onChange={(e) => onTrackVolumeChange(track.id, parseFloat(e.target.value))}
                    className="w-full accent-blue-500 h-1 bg-[#141414] rounded cursor-pointer border border-black"
                    title={`Volume: ${Math.round(track.volume * 100)}%`}
                  />
                  <span className="text-[9px] font-mono text-slate-400 w-6 text-right">
                    {Math.round(track.volume * 100)}%
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* RIGHT COLUMN: RULER + CLIPS TRACKS */}
        <div
          ref={timelineRef}
          className="flex-1 min-w-[500px] relative bg-[#141414] select-none overflow-x-visible pb-4"
          style={{ width: `${secToPx(timelineDuration) + 100}px` }}
        >
          {/* Time Ruler (Ticks Header) */}
          <div
            className="h-8 bg-[#1A1A1A] border-b border-black relative cursor-col-resize overflow-hidden"
            onClick={handleTimelineHeaderClick}
            onMouseDown={(e) => {
              const handleMouseMove = (moveEvent: MouseEvent) => {
                if (!timelineRef.current) return;
                const rect = timelineRef.current.getBoundingClientRect();
                const relativeX = moveEvent.clientX - rect.left;
                let calculatedSec = pxToSec(relativeX);
                calculatedSec = Math.max(0, Math.min(timelineDuration, calculatedSec));
                onScrub(calculatedSec);
              };
              const handleMouseUp = () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
              };
              window.addEventListener('mousemove', handleMouseMove);
              window.addEventListener('mouseup', handleMouseUp);
            }}
          >
            {renderRulerTicks()}
          </div>

          {/* Tracks Channels */}
          {tracks.map((track) => {
            const trackClips = clips.filter((c) => c.trackId === track.id);
            return (
              <div
                key={`lane-${track.id}`}
                className={`h-[72px] border-b border-black relative overflow-hidden ${
                  track.isSoloed ? 'bg-indigo-950/10' : track.isMuted ? 'bg-[#0F0F0F]/30 opacity-40' : 'bg-transparent'
                }`}
                id={`track-lane-${track.id}`}
              >
                {/* Visual grid ticks for the lane background */}
                <div className="absolute inset-0 flex pointer-events-none">
                  {Array.from({ length: Math.ceil(timelineDuration / 10) }).map((_, i) => (
                    <div
                      key={`grid-${i}`}
                      className="absolute border-l border-neutral-900/40 h-full"
                      style={{ left: `${secToPx(i * 10)}px` }}
                    />
                  ))}
                </div>

                {/* Render Clips inside this track */}
                {trackClips.map((clip) => {
                  const clipWidthPx = secToPx(clip.duration);
                  const clipOffsetPx = secToPx(clip.startTime);
                  const isSelected = selectedClipId === clip.id;
                  const isSpecial = clip.isBlackout || clip.isMutedSegment;
                  const clipHeight = 56;
                  const volY = (1 - (clip.volume !== undefined ? clip.volume : 1.0)) * clipHeight;
                  const fadeInWidthPx = secToPx(clip.fadeInDuration || 0);
                  const fadeOutWidthPx = secToPx(clip.fadeOutDuration || 0);

                  return (
                    <div
                      key={clip.id}
                      onMouseDown={(mouseDownEvent) => {
                        // Only handle primary (left) click dragging
                        if (mouseDownEvent.button !== 0) return;
                        mouseDownEvent.stopPropagation();
                        onSelectClip(clip.id);

                        const startX = mouseDownEvent.clientX;
                        const initialStartTime = clip.startTime;

                        const handleMouseMove = (mouseMoveEvent: MouseEvent) => {
                          const deltaX = mouseMoveEvent.clientX - startX;
                          const deltaSec = pxToSec(deltaX);
                          let newStartTime = initialStartTime + deltaSec;
                          
                          // Clamp start time between 0 and total timeline range minus clip duration
                          newStartTime = Math.max(0, Math.min(timelineDuration - clip.duration, newStartTime));

                          let snappedTime = newStartTime;
                          let snapLine: number | null = null;

                          if (settings.snappingEnabled) {
                            const snapThreshold = 0.5; // seconds
                            let closestDiff = snapThreshold;

                            // 1. Get moving group (synchronized clips that move together)
                            const syncClips = clips.filter(c => 
                              Math.abs(c.startTime - clip.startTime) < 0.05 && 
                              Math.abs(c.duration - clip.duration) < 0.05
                            );
                            const syncClipIds = new Set(syncClips.map(c => c.id));

                            // 2. Candidates are ends of other sections (c.startTime + c.duration)
                            const candidates: number[] = [];
                            clips.forEach(c => {
                              if (!syncClipIds.has(c.id)) {
                                candidates.push(c.startTime + c.duration);
                              }
                            });

                            // Only unique candidates
                            const uniqueCandidates = Array.from(new Set(candidates));

                            uniqueCandidates.forEach(T => {
                              // Snap start of dragged clip to end of other sections (candidate T)
                              const diffStart = Math.abs(newStartTime - T);
                              if (diffStart < closestDiff) {
                                closestDiff = diffStart;
                                snappedTime = T;
                                snapLine = T;
                              }
                            });
                          }

                          setActiveSnapLine(snapLine);
                          onClipMove(clip.id, snappedTime);
                        };

                        const handleMouseUp = () => {
                          setActiveSnapLine(null);
                          window.removeEventListener('mousemove', handleMouseMove);
                          window.removeEventListener('mouseup', handleMouseUp);
                        };

                        window.addEventListener('mousemove', handleMouseMove);
                        window.addEventListener('mouseup', handleMouseUp);
                      }}
                      className={`absolute top-2 h-14 rounded border flex flex-col justify-between p-1.5 cursor-grab active:cursor-grabbing select-none transition-[border-color,background-color,shadow,transform] shadow-md group overflow-hidden ${getTrackColor(
                        track.type,
                        isSpecial
                      )} ${
                        draggedOverClipId === clip.id
                          ? 'border-teal-400 bg-teal-950/40 ring-4 ring-teal-400/40 scale-[1.03] z-20 shadow-xl'
                          : isSelected
                          ? 'border-blue-400 ring-2 ring-blue-500/40 scale-[1.01] z-10 shadow-lg shadow-blue-500/10'
                          : 'border-slate-800'
                      }`}
                      onDragOver={(e) => {
                        if (e.dataTransfer.types.includes('text/plain')) {
                          e.preventDefault();
                          if (draggedOverClipId !== clip.id) {
                            setDraggedOverClipId(clip.id);
                          }
                        }
                      }}
                      onDragLeave={() => {
                        if (draggedOverClipId === clip.id) {
                          setDraggedOverClipId(null);
                        }
                      }}
                      onDrop={(e) => {
                        const data = e.dataTransfer.getData('text/plain');
                        if (data === 'smart-voice-filter') {
                          e.preventDefault();
                          e.stopPropagation();
                          setDraggedOverClipId(null);
                          onUpdateClip(clip.id, { hasVoiceFilter: !clip.hasVoiceFilter });
                        }
                      }}
                      style={{
                        left: `${clipOffsetPx}px`,
                        width: `${clipWidthPx}px`,
                      }}
                      id={`clip-card-${clip.id}`}
                    >
                      {/* Background volume / fade envelope representation */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0">
                        {/* Shaded area under the envelope curve */}
                        <polygon
                          points={`0,${clipHeight} ${fadeInWidthPx},${volY} ${clipWidthPx - fadeOutWidthPx},${volY} ${clipWidthPx},${clipHeight}`}
                          fill={track.type.includes('audio') ? "rgba(52, 211, 153, 0.08)" : "rgba(129, 140, 248, 0.08)"}
                        />
                        {/* Solid line representing the actual curve */}
                        <polyline
                          points={`0,${clipHeight} ${fadeInWidthPx},${volY} ${clipWidthPx - fadeOutWidthPx},${volY} ${clipWidthPx},${clipHeight}`}
                          fill="none"
                          stroke={track.type.includes('audio') ? "rgba(52, 211, 153, 0.55)" : "rgba(129, 140, 248, 0.55)"}
                          strokeWidth="2"
                          strokeDasharray={track.type.includes('audio') ? undefined : "3,2"}
                        />
                      </svg>

                      {/* Interactive Left Fade Handle (Triangle) */}
                      <svg
                        className="absolute top-0 left-0 w-2.5 h-2.5 cursor-ew-resize z-20 opacity-45 hover:opacity-100 hover:scale-110 transition duration-150 text-amber-500 hover:text-amber-400 filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]"
                        viewBox="0 0 10 10"
                        onMouseDown={(e) => handleFadeDrag(e, clip, 'in')}
                        title={`Fade In: ${(clip.fadeInDuration || 0).toFixed(1)}s`}
                      >
                        <polygon points="0,0 10,0 0,10" fill="currentColor" />
                      </svg>

                      {/* Interactive Right Fade Handle (Triangle) */}
                      <svg
                        className="absolute top-0 right-0 w-2.5 h-2.5 cursor-ew-resize z-20 opacity-45 hover:opacity-100 hover:scale-110 transition duration-150 text-amber-500 hover:text-amber-400 filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]"
                        viewBox="0 0 10 10"
                        onMouseDown={(e) => handleFadeDrag(e, clip, 'out')}
                        title={`Fade Out: ${(clip.fadeOutDuration || 0).toFixed(1)}s`}
                      >
                        <polygon points="0,0 10,0 10,10" fill="currentColor" />
                      </svg>

                      {/* Interactive Section Volume Handle (Little square at top of clip volume level) */}
                      {track.type.includes('audio') && (
                        <div
                          className="absolute left-1/2 w-3 h-3 bg-emerald-400 border border-slate-900 rounded-[2px] shadow-[0_2px_5px_rgba(0,0,0,0.6)] cursor-ns-resize hover:bg-emerald-300 hover:scale-125 z-25 -translate-x-1/2 transition-transform"
                          style={{ top: `${volY}px`, marginTop: '-6px' }}
                          onMouseDown={(e) => handleVolumeDrag(e, clip)}
                          title={`Clip Gain: ${Math.round((clip.volume !== undefined ? clip.volume : 1.0) * 100)}%`}
                        />
                      )}

                      {/* Clip Title Row */}
                      <div className="flex items-center justify-between space-x-1.5 overflow-hidden z-10 relative">
                        <div className="flex items-center space-x-1 overflow-hidden min-w-0 flex-1">
                          {isSpecial ? (
                            <span className="bg-rose-500 text-black px-1 rounded text-[8px] uppercase tracking-wide flex-shrink-0">
                              {clip.isBlackout ? 'Blackout' : 'Muted'}
                            </span>
                          ) : null}
                          
                          {clip.hasVoiceFilter ? (
                            <span 
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateClip(clip.id, { hasVoiceFilter: false });
                              }}
                              className="bg-teal-600 hover:bg-rose-600 text-white font-bold px-1 py-0.5 rounded text-[8px] uppercase tracking-wide flex items-center space-x-0.5 cursor-pointer transition flex-shrink-0 select-none"
                              title="Click to remove Smart Voice Filter"
                            >
                              <span>✨ Isolate</span>
                              <span className="ml-0.5 text-[8px] font-bold opacity-75">×</span>
                            </span>
                          ) : null}
                          
                          <span className="text-[10px] font-bold truncate block select-none">
                            {clip.name}
                          </span>
                        </div>

                        {isSpecial ? (
                          <Shield className="w-3 h-3 text-rose-400 flex-shrink-0" />
                        ) : null}
                      </div>

                      {/* Waveform / Thumbnail Pseudo-Graphic */}
                      <div className="flex items-end h-5 space-x-0.5 opacity-40 overflow-hidden w-full pointer-events-none z-10 relative">
                        {/* Audio track shows sound bars, Video shows movie strips */}
                        {track.type.includes('audio') ? (
                          Array.from({ length: Math.ceil(clipWidthPx / 4) }).map((_, bIdx) => {
                            // Generate safe random height based on coordinates for stable rendering
                            const uniqueValue = (bIdx * 7 + clip.startTime * 13) % 15;
                            const heightPercentage = isSpecial ? 5 : 20 + uniqueValue * 5;
                            return (
                              <div
                                key={bIdx}
                                className={`w-[2px] rounded-t ${
                                  track.type === 'combined-audio' ? 'bg-emerald-400' : 'bg-purple-400'
                                }`}
                                style={{ height: `${heightPercentage}%` }}
                              />
                            );
                          })
                        ) : (
                          // Video Strip thumbnails
                          <div className="flex justify-around w-full h-full items-center opacity-60">
                            {Array.from({ length: Math.ceil(clipWidthPx / 40) }).map((_, fIdx) => (
                              <div key={fIdx} className="w-6 h-4 border border-slate-600/30 rounded bg-slate-950/40 flex items-center justify-center">
                                <Film className="w-2.5 h-2.5 opacity-50" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Duration Tag */}
                      <div className="flex justify-between text-[8px] font-mono opacity-70 z-10 relative">
                        <span>{clip.startTime.toFixed(1)}s</span>
                        {(clip.fadeInDuration || clip.fadeOutDuration || (clip.volume !== undefined && clip.volume < 1.0)) ? (
                          <span className="text-amber-400 text-[7px] font-bold">
                            {clip.fadeInDuration ? `F-In: ${clip.fadeInDuration}s ` : ''}
                            {clip.fadeOutDuration ? `F-Out: ${clip.fadeOutDuration}s ` : ''}
                            {clip.volume !== undefined && clip.volume < 1.0 ? `Vol: ${Math.round(clip.volume * 100)}%` : ''}
                          </span>
                        ) : null}
                        <span>{clip.duration.toFixed(1)}s</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* RENDER REGION OVERLAYS & DRAGGABLE HANDLES */}
          {settings.renderRegionEnabled && (
            <>
              {/* Dimmed Out-of-Region Left Overlap */}
              <div
                className="absolute top-0 bottom-0 bg-black/50 pointer-events-none z-10"
                style={{
                  left: 0,
                  width: `${secToPx(settings.renderRegionStart ?? 15)}px`
                }}
              />

              {/* Dimmed Out-of-Region Right Overlap */}
              <div
                className="absolute top-0 bottom-0 bg-black/50 pointer-events-none z-10"
                style={{
                  left: `${secToPx(settings.renderRegionEnd ?? 120)}px`,
                  right: 0
                }}
              />

              {/* Highlighted Render Region range block */}
              <div
                className="absolute top-0 h-8 bg-amber-500/10 border-x border-amber-500/50 z-20 pointer-events-none"
                style={{
                  left: `${secToPx(settings.renderRegionStart ?? 15)}px`,
                  width: `${secToPx((settings.renderRegionEnd ?? 120) - (settings.renderRegionStart ?? 15))}px`
                }}
              />

              {/* IN Point Draggable Handle */}
              <div
                className="absolute top-0 bottom-0 w-3 cursor-ew-resize z-25 group flex flex-col justify-between"
                style={{
                  left: `${secToPx(settings.renderRegionStart ?? 15) - 6}px`
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  const startX = e.clientX;
                  const initialStart = settings.renderRegionStart ?? 15;
                  const handleMouseMove = (moveEvent: MouseEvent) => {
                    if (!timelineRef.current) return;
                    const deltaX = moveEvent.clientX - startX;
                    const deltaSec = pxToSec(deltaX);
                    let newStart = Math.max(0, Math.min((settings.renderRegionEnd ?? 120) - 1, initialStart + deltaSec));
                    
                    // Magnet Snapping
                    if (settings.snappingEnabled) {
                      const snapThreshold = 1.5;
                      let snapped = newStart;
                      let minDiff = snapThreshold;
                      if (Math.abs(newStart) < minDiff) snapped = 0;
                      clips.forEach(clip => {
                        if (Math.abs(newStart - clip.startTime) < minDiff) {
                          snapped = clip.startTime;
                          minDiff = Math.abs(newStart - clip.startTime);
                        }
                        if (Math.abs(newStart - (clip.startTime + clip.duration)) < minDiff) {
                          snapped = clip.startTime + clip.duration;
                          minDiff = Math.abs(newStart - (clip.startTime + clip.duration));
                        }
                      });
                      newStart = snapped;
                    }
                    onUpdateSettings({ renderRegionStart: Number(newStart.toFixed(2)) });
                  };
                  const handleMouseUp = () => {
                    window.removeEventListener('mousemove', handleMouseMove);
                    window.removeEventListener('mouseup', handleMouseUp);
                  };
                  window.addEventListener('mousemove', handleMouseMove);
                  window.addEventListener('mouseup', handleMouseUp);
                }}
              >
                <div className="bg-amber-500 text-[8px] font-mono font-extrabold text-black rounded-b px-1 py-0.5 shadow-lg select-none text-center select-none cursor-pointer">
                  IN
                </div>
                <div className="w-[1.5px] h-full bg-amber-500/60 group-hover:bg-amber-400 mx-auto transition-colors" />
                <div className="w-2 h-2 bg-amber-500 rounded-full mx-auto shadow-md" />
              </div>

              {/* OUT Point Draggable Handle */}
              <div
                className="absolute top-0 bottom-0 w-3 cursor-ew-resize z-25 group flex flex-col justify-between"
                style={{
                  left: `${secToPx(settings.renderRegionEnd ?? 120) - 6}px`
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  const startX = e.clientX;
                  const initialEnd = settings.renderRegionEnd ?? 120;
                  const handleMouseMove = (moveEvent: MouseEvent) => {
                    if (!timelineRef.current) return;
                    const deltaX = moveEvent.clientX - startX;
                    const deltaSec = pxToSec(deltaX);
                    let newEnd = Math.max((settings.renderRegionStart ?? 15) + 1, Math.min(timelineDuration, initialEnd + deltaSec));
                    
                    // Magnet Snapping
                    if (settings.snappingEnabled) {
                      const snapThreshold = 1.5;
                      let snapped = newEnd;
                      let minDiff = snapThreshold;
                      if (Math.abs(newEnd - timelineDuration) < minDiff) snapped = timelineDuration;
                      clips.forEach(clip => {
                        if (Math.abs(newEnd - clip.startTime) < minDiff) {
                          snapped = clip.startTime;
                          minDiff = Math.abs(newEnd - clip.startTime);
                        }
                        if (Math.abs(newEnd - (clip.startTime + clip.duration)) < minDiff) {
                          snapped = clip.startTime + clip.duration;
                          minDiff = Math.abs(newEnd - (clip.startTime + clip.duration));
                        }
                      });
                      newEnd = snapped;
                    }
                    onUpdateSettings({ renderRegionEnd: Number(newEnd.toFixed(2)) });
                  };
                  const handleMouseUp = () => {
                    window.removeEventListener('mousemove', handleMouseMove);
                    window.removeEventListener('mouseup', handleMouseUp);
                  };
                  window.addEventListener('mousemove', handleMouseMove);
                  window.addEventListener('mouseup', handleMouseUp);
                }}
              >
                <div className="bg-amber-500 text-[8px] font-mono font-extrabold text-black rounded-b px-1 py-0.5 shadow-lg select-none text-center select-none cursor-pointer">
                  OUT
                </div>
                <div className="w-[1.5px] h-full bg-amber-500/60 group-hover:bg-amber-400 mx-auto transition-colors" />
                <div className="w-2 h-2 bg-amber-500 rounded-full mx-auto shadow-md" />
              </div>
            </>
          )}

          {/* PLAYHEAD INDICATOR (Vertical Red Slicing Line) */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none shadow-[0_0_8px_rgba(239,68,68,0.8)]"
            style={{ left: `${secToPx(currentTime)}px` }}
          >
            {/* Playhead Handle banner */}
            <div className="absolute -top-1 -translate-x-1/2 w-3 h-4 bg-red-500 rounded-b cursor-col-resize flex items-center justify-center">
              <div className="w-[1px] h-2 bg-white/60" />
            </div>
          </div>

          {/* SNAP GUIDE LINE (Vertical Emerald Slicing Line) */}
          {activeSnapLine !== null && (
            <div
              className="absolute top-0 bottom-0 w-[1.5px] bg-emerald-500 z-35 pointer-events-none shadow-[0_0_8px_rgba(16,185,129,0.9)]"
              style={{ left: `${secToPx(activeSnapLine)}px` }}
            >
              <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-emerald-600 border border-emerald-400/30 text-white font-mono text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap">
                🧲 Snap: {activeSnapLine.toFixed(1)}s
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Quick instructions footer */}
      <div className="bg-slate-950 px-4 py-1 border-t border-slate-800 text-[10px] text-slate-500 flex justify-between">
        <span>🖱️ Drag Clips to Slide • Click & Drag Ruler to Scrub playhead • Click Clip to Select</span>
        <span className="font-mono">Timeline Range: 0.0s - {timelineDuration.toFixed(1)}s</span>
      </div>
    </div>
  );
}
