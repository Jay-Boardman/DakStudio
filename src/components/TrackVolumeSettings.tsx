import React, { useEffect, useState } from 'react';
import { Track } from '../types';
import { Volume2, VolumeX, Shield, Music, Mic, Film } from 'lucide-react';

interface TrackVolumeSettingsProps {
  tracks: Track[];
  isPlaying: boolean;
  onToggleTrackMute: (trackId: string) => void;
  onToggleTrackSolo: (trackId: string) => void;
  onTrackVolumeChange: (trackId: string, volume: number) => void;
}

export default function TrackVolumeSettings({
  tracks,
  isPlaying,
  onToggleTrackMute,
  onToggleTrackSolo,
  onTrackVolumeChange
}: TrackVolumeSettingsProps) {
  // We'll keep dynamic level meter values in state that bounce during playback
  const [meterLevels, setMeterLevels] = useState<Record<string, number>>({
    'track-composite-vid': 0,
    'track-combined-aud': 0,
    'track-clean-voice': 0
  });

  useEffect(() => {
    if (!isPlaying) {
      setMeterLevels({
        'track-composite-vid': 0,
        'track-combined-aud': 0,
        'track-clean-voice': 0
      });
      return;
    }

    const interval = setInterval(() => {
      setMeterLevels(prev => {
        const nextLevels: Record<string, number> = {};
        tracks.forEach(track => {
          if (track.isMuted) {
            nextLevels[track.id] = 0;
          } else {
            // Base volume influence + randomized bounce
            const base = track.volume;
            const bounce = Math.random() * 0.4 + 0.3;
            // Solo logic simulation: if other tracks are soloed, attenuate this one if it's not soloed
            const anySoloed = tracks.some(t => t.isSoloed);
            const isAttenuated = anySoloed && !track.isSoloed;
            
            nextLevels[track.id] = isAttenuated ? 0 : Math.min(100, Math.floor(base * bounce * 100));
          }
        });
        return nextLevels;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, tracks]);

  const getTrackIcon = (type: string) => {
    switch (type) {
      case 'composite-video':
        return <Film className="w-3.5 h-3.5 text-indigo-400" />;
      case 'combined-audio':
        return <Music className="w-3.5 h-3.5 text-emerald-400" />;
      case 'clean-voice':
        return <Mic className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <Volume2 className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const getDbLabel = (volume: number) => {
    if (volume === 0) return '-∞ dB';
    const db = Math.round(20 * Math.log10(volume));
    return `${db >= 0 ? '+' : ''}${db} dB`;
  };

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-4 h-full flex flex-col justify-between" id="vegas-track-volume-settings">
      <div>
        <div className="flex items-center space-x-2 mb-3">
          <Volume2 className="w-3.5 h-3.5 text-blue-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-tight">Vegas Track Mixer</h3>
        </div>
        
        <p className="text-[11px] text-slate-400 mb-4 leading-normal">
          Adjust output levels, mute (M), or solo (S) audio tracks on the fly. Active meters show signals dynamically during playback.
        </p>

        <div className="space-y-4">
          {tracks.map((track) => {
            const level = meterLevels[track.id] || 0;
            const volPct = Math.round(track.volume * 100);

            return (
              <div key={track.id} className="bg-black border border-[#2B2B2B] p-3 rounded space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 truncate">
                    {getTrackIcon(track.type)}
                    <span className="text-[11px] font-bold text-slate-300 truncate" title={track.label}>
                      {track.id === 'track-composite-vid' ? 'Video 1 (Composite)' : track.id === 'track-combined-aud' ? 'Audio 1 (Combined)' : 'Audio 2 (Clean Mic)'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-blue-400">
                    {getDbLabel(track.volume)}
                  </span>
                </div>

                {/* Meter and Slider Grid */}
                <div className="grid grid-cols-12 gap-2 items-center">
                  {/* Mute / Solo buttons */}
                  <div className="col-span-3 flex space-x-1">
                    <button
                      onClick={() => onToggleTrackMute(track.id)}
                      className={`w-6 h-6 rounded text-[10px] font-black flex items-center justify-center transition border ${
                        track.isMuted
                          ? 'bg-rose-950 border-rose-800 text-rose-400'
                          : 'bg-neutral-900 border-[#333] text-slate-400 hover:bg-neutral-800'
                      }`}
                      title="Mute Track"
                    >
                      M
                    </button>
                    <button
                      onClick={() => onToggleTrackSolo(track.id)}
                      className={`w-6 h-6 rounded text-[10px] font-black flex items-center justify-center transition border ${
                        track.isSoloed
                          ? 'bg-amber-950 border-amber-800 text-amber-400'
                          : 'bg-neutral-900 border-[#333] text-slate-400 hover:bg-neutral-800'
                      }`}
                      title="Solo Track"
                    >
                      S
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="col-span-9">
                    <input
                      type="range"
                      min="0"
                      max="1.5"
                      step="0.05"
                      value={track.volume}
                      onChange={(e) => onTrackVolumeChange(track.id, parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                  </div>
                </div>

                {/* LED Peak Volume Meter */}
                <div className="h-2 bg-neutral-950 rounded overflow-hidden flex items-center px-0.5 border border-[#111]">
                  <div 
                    className="h-1 rounded transition-all duration-75 flex"
                    style={{ width: `${level}%` }}
                  >
                    {/* Multi-stage color gradient */}
                    <div className="h-full bg-emerald-500 flex-1" style={{ maxWidth: '70%' }} />
                    {level > 70 && <div className="h-full bg-yellow-500 flex-1" style={{ maxWidth: '20%' }} />}
                    {level > 90 && <div className="h-full bg-rose-500 flex-1" />}
                  </div>
                  {level === 0 && <div className="text-[8px] font-mono text-slate-700 ml-1 leading-none">INF</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#2A2A2A] text-center">
        <span className="text-[9px] text-slate-500 font-mono tracking-wider">
          MASTER L/R OUT • 48.0 KHz • 24-BIT
        </span>
      </div>
    </div>
  );
}
