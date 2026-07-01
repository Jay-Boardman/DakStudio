import React, { useState, useEffect, useRef } from 'react';
import { Track, Clip, ProjectSettings, FairUseConfig, MediaSource } from './types';
import {
  INITIAL_TRACKS,
  INITIAL_CLIPS,
  DEFAULT_FAIR_USE,
  DEFAULT_SETTINGS,
  getAccumulatedShowTime
} from './utils/mockData';
import PreviewCanvas from './components/PreviewCanvas';
import Timeline from './components/Timeline';
import MediaPool from './components/MediaPool';
import Inspector from './components/Inspector';
import ExportPanel from './components/ExportPanel';
import TrackVolumeSettings from './components/TrackVolumeSettings';
import FairUseAudit from './components/FairUseAudit';
import { Play, Pause, Square, AlertCircle, RefreshCw, Sparkles, Sliders, Settings, Keyboard, HelpCircle } from 'lucide-react';

// Web Audio API feedback synthesizer
let audioCtx: AudioContext | null = null;

const playSynthTone = (frequency: number, duration: number, volume: number) => {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

    // Exponential decay
    gain.gain.setValueAtTime(volume * 0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Ignore context blocked errors
  }
};

const getClipFadeAmount = (clip: Clip, time: number): number => {
  if (time < clip.startTime || time > clip.startTime + clip.duration) return 0;
  
  const fadeIn = clip.fadeInDuration || 0;
  const fadeOut = clip.fadeOutDuration || 0;
  
  if (fadeIn > 0 && time < clip.startTime + fadeIn) {
    return (time - clip.startTime) / fadeIn;
  } else if (fadeOut > 0 && time > clip.startTime + clip.duration - fadeOut) {
    return (clip.startTime + clip.duration - time) / fadeOut;
  }
  
  return 1.0;
};

export default function App() {
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [fairUse, setFairUse] = useState<FairUseConfig>(DEFAULT_FAIR_USE);
  const [settings, setSettings] = useState<ProjectSettings>(DEFAULT_SETTINGS);
  const [mediaSources, setMediaSources] = useState<MediaSource[]>([]);
  const [additionalSources, setAdditionalSources] = useState<MediaSource[]>([
    { id: 'meme-gta-wasted', name: '🎮 GTA V - Wasted Meme', type: 'video', url: 'mock-wasted', duration: 4.5 },
    { id: 'meme-vine-boom', name: '💥 Vine Boom Sound Effect', type: 'audio', url: 'mock-boom', duration: 2.0 },
    { id: 'meme-metal-pipe', name: '🔔 Metal Pipe Falling SFX', type: 'audio', url: 'mock-pipe', duration: 3.0 },
    { id: 'meme-laughtrack', name: '😂 Sitcom Laughtrack', type: 'audio', url: 'mock-laugh', duration: 5.0 },
    { id: 'meme-shocked', name: '😲 Shocked Reaction Clip', type: 'video', url: 'mock-shocked', duration: 6.0 },
  ]);
  const [voiceSeparatorActive, setVoiceSeparatorActive] = useState<boolean>(false);
  const [eqBass, setEqBass] = useState<number>(10);
  const [eqMid, setEqMid] = useState<number>(90);
  const [activeTab, setActiveTab] = useState<'volume' | 'config' | 'export'>('volume');
  const [activeDrawTarget, setActiveDrawTarget] = useState<'mask' | 'timer'>('mask');
  const [showShortcutsHelp, setShowShortcutsHelp] = useState<boolean>(false);

  // Auto-expanding infinite timeline logic
  useEffect(() => {
    const maxClipEnd = clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);
    const requiredDuration = Math.max(600, maxClipEnd + 300, currentTime + 120);
    if (settings.timelineDuration !== requiredDuration) {
      setSettings(prev => ({ ...prev, timelineDuration: requiredDuration }));
    }
  }, [clips, currentTime, settings.timelineDuration]);

  const requestRef = useRef<number | null>(null);
  const prevTimeRef = useRef<number | null>(null);

  // Playback Loop
  useEffect(() => {
    const playLoop = (time: number) => {
      if (prevTimeRef.current !== null) {
        const delta = (time - prevTimeRef.current) / 1000;
        setCurrentTime((prev) => {
          const next = prev + delta;
          if (next >= settings.timelineDuration) {
            setIsPlaying(false);
            return settings.timelineDuration;
          }
          return next;
        });
      }
      prevTimeRef.current = time;
      requestRef.current = requestAnimationFrame(playLoop);
    };

    if (isPlaying) {
      prevTimeRef.current = null;
      requestRef.current = requestAnimationFrame(playLoop);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, settings.timelineDuration]);

  // Audio Feedback Synthesizer Loop (Triggers simple rhythmic beats based on playback state)
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      // Find whether there is show audio or reactor audio active at this second
      const showAudioMuted = isAudioMutedAtPlayhead;
      const showVideoBlacked = isVideoBlackedAtPlayhead;

      const combinedTrack = tracks.find(t => t.type === 'combined-audio');
      const cleanVoiceTrack = tracks.find(t => t.type === 'clean-voice');

      // Calculate clip-level volume & fade factors for combined audio
      let combinedClipFactor = 1.0;
      let hasCombinedFilter = false;
      if (combinedTrack) {
        const activeCombinedClip = clips.find(c => c.trackId === combinedTrack.id && currentTime >= c.startTime && currentTime <= c.startTime + c.duration);
        if (activeCombinedClip) {
          const fadeAmt = getClipFadeAmount(activeCombinedClip, currentTime);
          const clipVol = activeCombinedClip.volume !== undefined ? activeCombinedClip.volume : 1.0;
          combinedClipFactor = fadeAmt * clipVol;
          if (activeCombinedClip.hasVoiceFilter) {
            hasCombinedFilter = true;
          }
        }
      }

      // Calculate clip-level volume & fade factors for clean voice audio
      let cleanClipFactor = 1.0;
      let hasCleanFilter = false;
      if (cleanVoiceTrack) {
        const activeCleanClip = clips.find(c => c.trackId === cleanVoiceTrack.id && currentTime >= c.startTime && currentTime <= c.startTime + c.duration);
        if (activeCleanClip) {
          const fadeAmt = getClipFadeAmount(activeCleanClip, currentTime);
          const clipVol = activeCleanClip.volume !== undefined ? activeCleanClip.volume : 1.0;
          cleanClipFactor = fadeAmt * clipVol;
          if (activeCleanClip.hasVoiceFilter) {
            hasCleanFilter = true;
          }
        }
      }

      const isFilterActiveNow = voiceSeparatorActive || hasCombinedFilter || hasCleanFilter;

      // 1. Play combined sound if combined track is unmuted and not muted under playhead
      if (combinedTrack && !combinedTrack.isMuted && !showAudioMuted) {
        // If smart voice filter is active (either globally or for this section), remove/mute background music based on eqBass slider!
        const bgMusicMultiplier = isFilterActiveNow ? (100 - eqBass) / 100 : 1.0; 
        
        if (bgMusicMultiplier > 0.01) {
          // Play low sci-fi show drone + some soft background chatter
          playSynthTone(110 + Math.sin(currentTime) * 10, 0.4, combinedTrack.volume * 0.7 * combinedClipFactor * bgMusicMultiplier);
          if (Math.abs(Math.sin(currentTime * 10)) > 0.4) {
            playSynthTone(220 + Math.sin(currentTime * 15) * 40, 0.15, combinedTrack.volume * 0.4 * combinedClipFactor * bgMusicMultiplier);
          }
        }
      }

      // 2. Play clean isolated reactor mic voice
      if (cleanVoiceTrack && !cleanVoiceTrack.isMuted) {
        const speechIntensity = Math.abs(Math.sin(currentTime * 12)) > 0.3;
        if (speechIntensity) {
          // If smart voice filter is active (either globally or for this section), isolate/boost the frequency!
          const baseFreq = isFilterActiveNow ? 350 : 290;
          const boostFactor = isFilterActiveNow ? (eqMid / 90.0) : 1.0;
          playSynthTone(baseFreq + Math.sin(currentTime * 15) * 50, 0.15, cleanVoiceTrack.volume * 0.8 * cleanClipFactor * boostFactor);
        }
      }

    }, 200);

    return () => clearInterval(interval);
  }, [isPlaying, currentTime, tracks, clips, voiceSeparatorActive, eqBass, eqMid]);

  // Global Keyboard Shortcuts (Space for Play/Pause, "S" for Cut)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT' || activeEl.tagName === 'TEXTAREA')) {
        return; // Bypass inside text boxes
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        handleSplitClip();
      } else if (e.code === 'Delete' || e.code === 'Backspace') {
        if (selectedClipId) {
          e.preventDefault();
          handleDeleteClip(selectedClipId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedClipId, currentTime, clips]);

  // Check if current playhead is in a blackout/mute segment
  const checkIsBlackedAtPlayhead = (): boolean => {
    const compositeVideoClips = clips.filter(c => c.trackId === 'track-composite-vid');
    const activeClip = compositeVideoClips.find(c => currentTime >= c.startTime && currentTime <= c.startTime + c.duration);
    return activeClip ? !!activeClip.isBlackout : false;
  };

  const checkIsMutedAtPlayhead = (): boolean => {
    const combinedAudioClips = clips.filter(c => c.trackId === 'track-combined-aud');
    const activeClip = combinedAudioClips.find(c => currentTime >= c.startTime && currentTime <= c.startTime + c.duration);
    return activeClip ? !!activeClip.isMutedSegment : false;
  };

  const isVideoBlackedAtPlayhead = checkIsBlackedAtPlayhead();
  const isAudioMutedAtPlayhead = checkIsMutedAtPlayhead();

  // Deterministic calculation of accumulated copyright time up to playhead
  const accumulatedTime = getAccumulatedShowTime(currentTime, clips);

  // Split (Cut) all 3 tracks simultaneously at the playhead position
  const handleSplitClip = () => {
    let splitOccurred = false;
    let nextSelectedClipId = selectedClipId;

    setClips(prev => {
      const updatedClips: Clip[] = [];
      prev.forEach(clip => {
        // Check if playhead actually intersects the clip (with a small buffer to avoid tiny clips)
        if (currentTime > clip.startTime + 0.1 && currentTime < clip.startTime + clip.duration - 0.1) {
          const durationLeft = currentTime - clip.startTime;
          const durationRight = clip.startTime + clip.duration - currentTime;

          const clipLeft: Clip = {
            ...clip,
            id: `${clip.id}_L_${Math.floor(Math.random() * 10000)}`,
            duration: durationLeft,
            name: clip.name.includes("(Part") ? clip.name : clip.name + " (Part A)"
          };

          const clipRight: Clip = {
            ...clip,
            id: `${clip.id}_R_${Math.floor(Math.random() * 10000)}`,
            startTime: currentTime,
            duration: durationRight,
            sourceStart: clip.sourceStart + durationLeft,
            name: clip.name.includes("(Part") ? clip.name : clip.name + " (Part B)"
          };

          updatedClips.push(clipLeft, clipRight);
          splitOccurred = true;

          // If this was the selected clip, select the right segment so they can keep editing/navigating
          if (clip.id === selectedClipId) {
            nextSelectedClipId = clipRight.id;
          }
        } else {
          updatedClips.push(clip);
        }
      });
      return updatedClips;
    });

    if (splitOccurred) {
      setSelectedClipId(nextSelectedClipId);
      playSynthTone(440, 0.1, 0.6); // Feedback beep
    }
  };

  // Delete clip segment and ripple delete across all tracks, magneting remaining clips
  const handleDeleteClip = (clipId: string) => {
    const targetClip = clips.find(c => c.id === clipId);
    if (!targetClip) return;

    const t_start = targetClip.startTime;
    const t_end = targetClip.startTime + targetClip.duration;
    const gap = targetClip.duration;

    setClips(prev => {
      const updatedClips: Clip[] = [];
      prev.forEach(clip => {
        // If the clip lies completely to the left of the deleted range, keep it as-is
        if (clip.startTime + clip.duration <= t_start + 0.01) {
          updatedClips.push(clip);
        }
        // If the clip lies completely to the right of the deleted range, shift it left by 'gap'
        else if (clip.startTime >= t_end - 0.01) {
          updatedClips.push({
            ...clip,
            startTime: clip.startTime - gap
          });
        }
        // If the clip lies completely inside the deleted range, delete it (do nothing)
        else if (clip.startTime >= t_start - 0.01 && clip.startTime + clip.duration <= t_end + 0.01) {
          // deleted!
        }
        // If the clip spans across the entire deleted range, split it and close the gap
        else if (clip.startTime < t_start - 0.01 && clip.startTime + clip.duration > t_end + 0.01) {
          const durationLeft = t_start - clip.startTime;
          const durationRight = (clip.startTime + clip.duration) - t_end;

          // Left part
          updatedClips.push({
            ...clip,
            id: `${clip.id}_L_${Math.floor(Math.random() * 10000)}`,
            duration: durationLeft
          });

          // Right part shifted left by gap
          updatedClips.push({
            ...clip,
            id: `${clip.id}_R_${Math.floor(Math.random() * 10000)}`,
            startTime: t_start, // starts exactly where left part ended
            duration: durationRight,
            sourceStart: clip.sourceStart + durationLeft + gap
          });
        }
        // If the clip overlaps the start of the deleted range (starts before t_start, ends inside)
        else if (clip.startTime < t_start - 0.01 && clip.startTime + clip.duration > t_start + 0.01) {
          updatedClips.push({
            ...clip,
            duration: t_start - clip.startTime
          });
        }
        // If the clip overlaps the end of the deleted range (starts inside, ends after t_end)
        else if (clip.startTime >= t_start - 0.01 && clip.startTime < t_end - 0.01) {
          const overlapRight = (clip.startTime + clip.duration) - t_end;
          updatedClips.push({
            ...clip,
            startTime: t_start, // shifted all the way to t_start
            duration: overlapRight,
            sourceStart: clip.sourceStart + (t_end - clip.startTime)
          });
        }
      });
      return updatedClips;
    });

    setSelectedClipId(null);
    playSynthTone(300, 0.15, 0.4); // Feedback bleep for deleting
  };

  // Close all empty spaces (gaps) on each track independently so clips pack tightly to the left
  const handleRippleGaps = () => {
    if (clips.length === 0) return;

    setClips(prev => {
      const clipsByTrack: { [trackId: string]: typeof prev } = {};
      prev.forEach(c => {
        if (!clipsByTrack[c.trackId]) {
          clipsByTrack[c.trackId] = [];
        }
        clipsByTrack[c.trackId].push(c);
      });

      const updatedClips: typeof prev = [];

      Object.keys(clipsByTrack).forEach(trackId => {
        const trackClips = [...clipsByTrack[trackId]];
        trackClips.sort((a, b) => a.startTime - b.startTime);

        let currentStart = 0;
        trackClips.forEach(clip => {
          updatedClips.push({
            ...clip,
            startTime: currentStart
          });
          currentStart += clip.duration;
        });
      });

      return updatedClips;
    });

    playSynthTone(600, 0.2, 0.5); // Success chime
  };

  // Move or slide a clip segment in time (synchronizing overlapping clips)
  const handleClipMove = (clipId: string, newStartTime: number) => {
    setClips(prev => {
      const targetClip = prev.find(c => c.id === clipId);
      if (!targetClip) return prev;
      
      const delta = newStartTime - targetClip.startTime;
      if (Math.abs(delta) < 0.01) return prev; // No actual change

      // If we slide a clip that has corresponding clips at the exact same start/duration on other tracks, move them together
      const syncClips = prev.filter(c => 
        Math.abs(c.startTime - targetClip.startTime) < 0.05 && 
        Math.abs(c.duration - targetClip.duration) < 0.05
      );

      const isSyncMove = syncClips.length > 1;

      const movedIds = new Set(isSyncMove ? syncClips.map(s => s.id) : [clipId]);
      const originalStartTime = targetClip.startTime;

      return prev.map(c => {
        if (movedIds.has(c.id)) {
          const clamped = Math.max(0, c.startTime + delta);
          return { ...c, startTime: clamped };
        } else if (settings.autoRippleEnabled && c.startTime >= originalStartTime - 0.01) {
          const clamped = Math.max(0, c.startTime + delta);
          return { ...c, startTime: clamped };
        }
        return c;
      });
    });
  };

  const handleUpdateClip = (clipId: string, updates: Partial<Clip>) => {
    if (updates.hasVoiceFilter !== undefined) {
      playSynthTone(587.33, 0.15, 0.5); // Success chime for toggling filter
    }
    setClips(prev => prev.map(c => c.id === clipId ? { ...c, ...updates } : c));
  };

  // Toggle clip blackout/mute status simultaneously (Sync composite video blackout & Audio 1 mute)
  const handleToggleClipSpecial = (clipId: string) => {
    const targetClip = clips.find(c => c.id === clipId);
    if (!targetClip) return;

    const targetStart = targetClip.startTime;
    const targetDuration = targetClip.duration;
    
    // We want both the video blackout and the audio 1 mute to be in sync.
    // If the video clip is currently unblacked, or the audio clip is unmuted, we turn both ON.
    // If both are already ON, we turn both OFF.
    const correspondingClips = clips.filter(c => 
      Math.abs(c.startTime - targetStart) < 0.05 && 
      Math.abs(c.duration - targetDuration) < 0.05 &&
      (c.trackId === 'track-composite-vid' || c.trackId === 'track-combined-aud')
    );

    const isAnyActive = correspondingClips.some(c => c.isBlackout || c.isMutedSegment);
    const nextState = !isAnyActive; // Turn both ON if neither or only one is active, else turn both OFF.

    setClips(prev => prev.map(clip => {
      if (Math.abs(clip.startTime - targetStart) < 0.05 && Math.abs(clip.duration - targetDuration) < 0.05) {
        if (clip.trackId === 'track-composite-vid') {
          return {
            ...clip,
            isBlackout: nextState,
            name: nextState ? `[Blackout Mask] ${clip.name.replace(/\[.*?\]\s*/g, '')}` : clip.name.replace(/\[.*?\]\s*/g, '')
          };
        } else if (clip.trackId === 'track-combined-aud') {
          return {
            ...clip,
            isMutedSegment: nextState,
            name: nextState ? `[Muted] ${clip.name.replace(/\[.*?\]\s*/g, '')}` : clip.name.replace(/\[.*?\]\s*/g, '')
          };
        }
      }
      return clip;
    }));
  };

  // Add a clip segment (blank canvas/slot)
  const handleAddClipSegment = (trackId: string) => {
    // Generate an empty clip at current playhead position
    const duration = 15;
    const newClip: Clip = {
      id: `clip-custom-${Date.now()}`,
      trackId,
      startTime: currentTime,
      duration,
      sourceStart: 0,
      name: `Insert Segment`
    };
    setClips(prev => [...prev, newClip]);
    setSelectedClipId(newClip.id);
  };

  // Upload local media file
  const handleUploadMedia = (type: 'composite-video' | 'combined-audio' | 'clean-voice', file: File) => {
    const objectUrl = URL.createObjectURL(file);
    const newSource: MediaSource = {
      id: `${type}-src`,
      name: file.name,
      type: type.includes('video') ? 'video' : 'audio',
      url: objectUrl,
      duration: 180, // Default duration estimation
      file
    };

    setMediaSources(prev => [...prev.filter(s => s.id !== newSource.id), newSource]);

    // Auto-create clips on corresponding tracks when primary files are uploaded so the user gets them on the timeline instantly!
    if (type === 'composite-video') {
      const newClipVid: Clip = {
        id: `clip-composite-vid-${Date.now()}`,
        trackId: 'track-composite-vid',
        startTime: 0,
        duration: 180,
        sourceStart: 0,
        name: file.name + ' (Video)',
        fadeInDuration: 0,
        fadeOutDuration: 0,
        volume: 1.0
      };
      const newClipAud: Clip = {
        id: `clip-combined-aud-${Date.now()}`,
        trackId: 'track-combined-aud',
        startTime: 0,
        duration: 180,
        sourceStart: 0,
        name: file.name + ' (Audio Track 1)',
        fadeInDuration: 0,
        fadeOutDuration: 0,
        volume: 1.0
      };
      setClips(prev => [...prev.filter(c => c.trackId !== 'track-composite-vid' && c.trackId !== 'track-combined-aud'), newClipVid, newClipAud]);
    } else if (type === 'clean-voice') {
      const newClipClean: Clip = {
        id: `clip-clean-voice-${Date.now()}`,
        trackId: 'track-clean-voice',
        startTime: 0,
        duration: 180,
        sourceStart: 0,
        name: file.name + ' (Audio Track 2)',
        fadeInDuration: 0,
        fadeOutDuration: 0,
        volume: 1.0
      };
      setClips(prev => [...prev.filter(c => c.trackId !== 'track-clean-voice'), newClipClean]);
    }

    // Inform user of file registration
    playSynthTone(520, 0.15, 0.8);
  };

  // Insert custom meme/additional clip onto timeline at playhead
  const handleInsertMemeClip = (meme: MediaSource, trackId: string) => {
    const newClip: Clip = {
      id: `clip-meme-${Date.now()}`,
      trackId: trackId,
      startTime: currentTime,
      duration: meme.duration,
      sourceStart: 0,
      name: meme.name,
      volume: 1.0
    };
    setClips(prev => [...prev, newClip]);
    setSelectedClipId(newClip.id);
    playSynthTone(587.33, 0.25, 0.6); // D5 success chime
  };

  // Upload additional custom media files (such as custom memes or clips)
  const handleUploadAdditionalMedia = (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    const newSource: MediaSource = {
      id: `meme-custom-${Date.now()}`,
      name: `📂 ${file.name}`,
      type: file.type.startsWith('video') ? 'video' : 'audio',
      url: objectUrl,
      duration: file.type.startsWith('video') ? 5.0 : 3.0, // default estimation
      file
    };
    setAdditionalSources(prev => [...prev, newSource]);
    playSynthTone(659.25, 0.15, 0.6); // E5 upload chime
  };

  const handleDeleteMemeSource = (id: string) => {
    setAdditionalSources(prev => prev.filter(s => s.id !== id));
  };

  const handleUpdateMemeSourceDuration = (id: string, newDuration: number) => {
    setAdditionalSources(prev => prev.map(s => s.id === id ? { ...s, duration: Math.max(0.1, newDuration) } : s));
  };

  const handleResetTimeline = () => {
    setClips([]);
    setTracks(INITIAL_TRACKS);
    setCurrentTime(0);
    setIsPlaying(false);
    setSelectedClipId(null);
  };

  const selectedClip = clips.find(c => c.id === selectedClipId);
  const selectedTrackClips = selectedClip ? clips.filter(c => c.trackId === selectedClip.trackId) : [];
  const selectedTrackLength = selectedTrackClips.length > 0 
    ? Math.max(...selectedTrackClips.map(c => c.startTime + c.duration)) 
    : 0;

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#E0E0E0] flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* HEADER BAR */}
      <header className="bg-[#1A1A1A] border-b border-black px-6 py-2.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* Logo - Professional Purple Neon "D" */}
          <div className="relative w-8 h-8 flex items-center justify-center bg-black/60 rounded-lg p-1 border border-purple-950/40 shadow-[0_0_15px_rgba(168,85,247,0.15)] overflow-hidden">
            <svg className="w-full h-full drop-shadow-[0_0_4px_rgba(208,0,255,0.7)]" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Outer Stylized "D" Double Border */}
              <path 
                d="M 15 15 L 75 15 A 15 15 0 0 1 90 30 L 90 70 A 25 25 0 0 1 65 95 L 15 95" 
                stroke="#d000ff" 
                strokeWidth="6" 
                strokeLinecap="round" 
                filter="url(#neon-glow)" 
              />
              <path 
                d="M 15 15 L 75 15 A 15 15 0 0 1 90 30 L 90 70 A 25 25 0 0 1 65 95 L 15 95" 
                stroke="#f5d3ff" 
                strokeWidth="2" 
                strokeLinecap="round" 
              />
              {/* Inner Glowing "D" Inner Loop */}
              <path 
                d="M 32 30 L 58 30 A 12 12 0 0 1 70 42 L 70 58 A 12 12 0 0 1 58 70 L 32 70 Z" 
                stroke="#d000ff" 
                strokeWidth="5" 
                strokeLinecap="round" 
                filter="url(#neon-glow)" 
              />
              <path 
                d="M 32 30 L 58 30 A 12 12 0 0 1 70 42 L 70 58 A 12 12 0 0 1 58 70 L 32 70 Z" 
                stroke="#f5d3ff" 
                strokeWidth="1.5" 
                strokeLinecap="round" 
              />
            </svg>
          </div>
          <div className="flex flex-col justify-center">
            <h1 className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center space-x-1 leading-none">
              <span>DakStudio</span>
              <span className="bg-purple-950 text-purple-400 font-normal border border-purple-900/60 px-1 rounded text-[8px] lowercase">pro</span>
            </h1>
          </div>
        </div>

        {/* Global Monitor Status & Warnings */}
        <div className="hidden lg:flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-black/40 px-2.5 py-1 rounded border border-[#2A2A2A]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-mono text-[#888]">ENGINE: ACTIVE</span>
          </div>

          <button
            onClick={() => setShowShortcutsHelp(prev => !prev)}
            className="text-slate-400 hover:text-slate-200 transition text-[11px] flex items-center space-x-1 bg-black/20 hover:bg-black/40 px-2.5 py-1 rounded border border-[#2A2A2A]"
          >
            <Keyboard className="w-3.5 h-3.5 text-[#3b82f6]" />
            <span>Shortcuts</span>
          </button>
        </div>
      </header>

      {/* DASHBOARD WORKSPACE */}
      <main className="flex-1 p-3 flex flex-col space-y-4 max-w-[1700px] w-full mx-auto min-h-0">
        
        {/* TOP ROW: THREE COLUMNS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
          
          {/* COLUMN 1: MEDIA POOL (Left - width 3) */}
          <div className="lg:col-span-3 flex flex-col h-full min-h-[460px]">
            <MediaPool
              mediaSources={mediaSources}
              onUploadMedia={handleUploadMedia}
              voiceSeparatorActive={voiceSeparatorActive}
              onToggleVoiceSeparator={() => setVoiceSeparatorActive(prev => !prev)}
              additionalSources={additionalSources}
              onUploadAdditionalMedia={handleUploadAdditionalMedia}
              onDeleteMemeSource={handleDeleteMemeSource}
              onInsertMemeClip={handleInsertMemeClip}
              onUpdateMemeSourceDuration={handleUpdateMemeSourceDuration}
              currentTime={currentTime}
              tracks={tracks}
              eqBass={eqBass}
              onEqBassChange={setEqBass}
              eqMid={eqMid}
              onEqMidChange={setEqMid}
            />
          </div>

          {/* COLUMN 2: PREVIEW MONITOR (Center - width 6) */}
          <div className="lg:col-span-6 flex flex-col space-y-2 h-full min-h-[460px]">
            <PreviewCanvas
              currentTime={currentTime}
              tracks={tracks}
              clips={clips}
              settings={settings}
              fairUse={fairUse}
              accumulatedTime={accumulatedTime}
              isAudioMutedAtPlayhead={isAudioMutedAtPlayhead}
              isVideoBlackedAtPlayhead={isVideoBlackedAtPlayhead}
              onUpdateSettings={(s) => setSettings(prev => ({ ...prev, ...s }))}
              isMaskEditable={activeTab === 'config'}
              activeDrawTarget={activeDrawTarget}
            />

            {/* Quick Playback controls */}
            <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-2 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsPlaying(prev => !prev)}
                  className={`p-2 rounded transition cursor-pointer ${
                    isPlaying ? 'bg-amber-600 text-white hover:bg-amber-500' : 'bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                  }`}
                  title="Toggle Play/Pause (Space)"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                </button>

                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                  }}
                  className="p-2 rounded bg-[#252525] hover:bg-[#303030] text-[#E0E0E0] border border-[#3A3A3A] transition cursor-pointer"
                  title="Stop & Rewind"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>

                {/* Playhead Time */}
                <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-black/45 rounded border border-[#2A2A2A] h-[34px] select-none">
                  <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">PLAYHEAD:</span>
                  <span className="text-blue-400 font-mono font-bold text-[11px]">{currentTime.toFixed(2)}s</span>
                </div>
              </div>

              {/* Editable Project Name Box */}
              <div className="flex-1 mx-4 max-w-[280px]">
                <div className="flex items-center space-x-2 bg-black/40 border border-[#2A2A2A] rounded-md px-2.5 py-1 focus-within:border-purple-500 focus-within:shadow-[0_0_8px_rgba(168,85,247,0.15)] transition h-[34px]">
                  <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wider select-none whitespace-nowrap">PROJECT:</span>
                  <input
                    type="text"
                    value={settings.name}
                    onChange={(e) => setSettings(prev => ({ ...prev, name: e.target.value }))}
                    className="bg-transparent text-xs text-slate-200 border-none outline-none font-semibold w-full p-0 focus:ring-0 focus:text-purple-300"
                    placeholder="Enter project name..."
                  />
                </div>
              </div>

              {/* Live compliance mini-badge */}
              <div className="flex items-center space-x-1.5">
                <div className={`px-2 py-1 rounded border flex items-center space-x-1.5 text-[9px] font-bold uppercase tracking-wider h-[34px] ${
                  isVideoBlackedAtPlayhead
                    ? 'bg-rose-950/40 border-rose-800 text-rose-400'
                    : 'bg-blue-950/40 border-blue-800 text-blue-400'
                }`}>
                  <div className={`h-1.5 w-1.5 rounded-full ${isVideoBlackedAtPlayhead ? 'bg-[#FF4444] animate-pulse' : 'bg-blue-400'}`} />
                  <span>{isVideoBlackedAtPlayhead ? 'BLACKOUT ENGAGED' : 'ORIGINAL PREVIEW'}</span>
                </div>

                <button
                  onClick={handleResetTimeline}
                  className="p-2 bg-[#252525] hover:bg-[#303030] text-[#888] hover:text-white transition rounded border border-[#3A3A3A] cursor-pointer h-[34px]"
                  title="Reset Timeline clips to default"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* COLUMN 3: UTILITY TABS / MIXER (Right - width 3) */}
          <div className="lg:col-span-3 flex flex-col space-y-3 h-full min-h-[460px]">
            {/* Tabs header */}
            <div className="flex border-b border-[#2A2A2A] bg-[#141414] rounded-t p-1">
              <button
                onClick={() => setActiveTab('volume')}
                className={`pb-2 pt-1 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition cursor-pointer flex-1 text-center ${
                  activeTab === 'volume'
                    ? 'border-blue-500 text-blue-400 font-extrabold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Track Volume
              </button>
              <button
                onClick={() => setActiveTab('config')}
                className={`pb-2 pt-1 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition cursor-pointer flex-1 text-center ${
                  activeTab === 'config'
                    ? 'border-blue-500 text-blue-400 font-extrabold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Config
              </button>
              <button
                onClick={() => setActiveTab('export')}
                className={`pb-2 pt-1 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition cursor-pointer flex-1 text-center ${
                  activeTab === 'export'
                    ? 'border-blue-500 text-blue-400 font-extrabold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Render
              </button>
            </div>

            {/* Active Tab Panel */}
            <div className="flex-1 min-h-0 h-full">
              {activeTab === 'volume' && (
                <TrackVolumeSettings
                  tracks={tracks}
                  isPlaying={isPlaying}
                  onToggleTrackMute={(trackId) => {
                    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, isMuted: !t.isMuted } : t));
                  }}
                  onToggleTrackSolo={(trackId) => {
                    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, isSoloed: !t.isSoloed } : t));
                  }}
                  onTrackVolumeChange={(trackId, vol) => {
                    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, volume: vol } : t));
                  }}
                />
              )}

              {activeTab === 'config' && (
                <Inspector
                  settings={settings}
                  fairUse={fairUse}
                  onUpdateSettings={(s) => setSettings(prev => ({ ...prev, ...s }))}
                  onUpdateFairUse={(f) => setFairUse(prev => ({ ...prev, ...f }))}
                  activeDrawTarget={activeDrawTarget}
                  onUpdateActiveDrawTarget={setActiveDrawTarget}
                />
              )}

              {activeTab === 'export' && (
                <ExportPanel
                  settings={settings}
                  fairUse={fairUse}
                  tracks={tracks}
                  clips={clips}
                  currentTime={currentTime}
                />
              )}
            </div>
          </div>

        </div>

        {/* MIDDLE ROW: TIMELINE (100% WIDTH) */}
        <div className="w-full select-none">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight flex items-center space-x-2">
              <span>Workspace Timeline (100% Width)</span>
              {selectedClipId && (
                <span className="bg-blue-950/50 border border-blue-800 text-blue-300 font-mono px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider">
                  selected: {selectedClip?.name} (Track: {selectedTrackLength.toFixed(1)}s)
                </span>
              )}
            </span>
            <div className="text-[10px] text-slate-500 font-mono">
              💡 TIP: CLICK CLIP + PRESS <kbd className="bg-[#1A1A1A] border border-[#2A2A2A] text-[#E0E0E0] px-1 py-0.5 rounded">S</kbd> TO SPLIT AT PLAYHEAD
            </div>
          </div>

          <Timeline
            currentTime={currentTime}
            tracks={tracks}
            clips={clips}
            selectedClipId={selectedClipId}
            timelineDuration={settings.timelineDuration}
            onScrub={(time) => setCurrentTime(time)}
            onSelectClip={(clipId) => setSelectedClipId(clipId)}
            onToggleTrackMute={(trackId) => {
              setTracks(prev => prev.map(t => t.id === trackId ? { ...t, isMuted: !t.isMuted } : t));
            }}
            onToggleTrackSolo={(trackId) => {
              setTracks(prev => prev.map(t => t.id === trackId ? { ...t, isSoloed: !t.isSoloed } : t));
            }}
            onTrackVolumeChange={(trackId, vol) => {
              setTracks(prev => prev.map(t => t.id === trackId ? { ...t, volume: vol } : t));
            }}
            onSplitClip={handleSplitClip}
            onDeleteClip={handleDeleteClip}
            onToggleClipSpecial={handleToggleClipSpecial}
            onAddClipSegment={handleAddClipSegment}
            onClipMove={handleClipMove}
            onUpdateClip={handleUpdateClip}
            settings={settings}
            onUpdateSettings={(s) => setSettings(prev => ({ ...prev, ...s }))}
            onRippleGaps={handleRippleGaps}
          />
        </div>

        {/* BOTTOM ROW: FAIR USE AUDIT PANEL (100% WIDTH) */}
        <div className="w-full">
          <FairUseAudit
            settings={settings}
            fairUse={fairUse}
            clips={clips}
            accumulatedTime={accumulatedTime}
            onScrub={(time) => setCurrentTime(time)}
          />
        </div>

      </main>

      {/* SHORTCUTS MODAL HELP */}
      {showShortcutsHelp && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 max-w-sm w-full rounded-xl p-6 relative">
            <button
              onClick={() => setShowShortcutsHelp(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-300 text-sm font-bold font-mono"
            >
              ✕
            </button>
            <h4 className="text-sm font-bold text-slate-200 uppercase tracking-widest mb-4 flex items-center space-x-1.5">
              <Keyboard className="w-4 h-4 text-cyan-400" />
              <span>Sony Vegas Keyboard Shortcuts</span>
            </h4>
            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="font-semibold">Play / Pause:</span>
                <kbd className="bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-cyan-400 font-mono font-bold">Space</kbd>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="font-semibold">Split Clip:</span>
                <kbd className="bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-cyan-400 font-mono font-bold">S</kbd>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="font-semibold">Delete Clip:</span>
                <kbd className="bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-cyan-400 font-mono font-bold">Delete / Backspace</kbd>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal pt-2">
                Make sure you have clicked outside any text input box before using shortcuts.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="h-6 bg-[#1A1A1A] border-t border-black flex items-center px-3 justify-between text-[10px] text-[#666] select-none">
        <div className="flex space-x-4">
          <span>Resolution: 1920x1080x32</span>
          <span>Frame rate: 23.976 (IVTC)</span>
        </div>
        <div className="flex space-x-4 items-center">
          <span className="text-blue-400">Record Mode: Overwrite</span>
          <span className="h-2 w-[1px] bg-neutral-800" />
          <span>Buffer: 84%</span>
          <span className="h-2 w-[1px] bg-neutral-800" />
          <span className="text-white font-mono font-bold">
            00:{Math.floor(currentTime / 60).toString().padStart(2, '0')}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}:{Math.floor((currentTime % 1) * 30).toString().padStart(2, '0')}
          </span>
        </div>
      </div>

    </div>
  );
}
export { App };
