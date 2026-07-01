import React, { useState } from 'react';
import { MediaSource, Track } from '../types';
import { FolderOpen, Film, Music, Mic, CheckCircle, Radio, Sparkles, Plus, Trash2, Volume2, Upload, Settings } from 'lucide-react';

interface MediaPoolProps {
  mediaSources: MediaSource[];
  onUploadMedia: (type: 'composite-video' | 'clean-voice', file: File) => void;
  voiceSeparatorActive: boolean;
  onToggleVoiceSeparator: () => void;
  additionalSources: MediaSource[];
  onUploadAdditionalMedia: (file: File) => void;
  onDeleteMemeSource: (id: string) => void;
  onInsertMemeClip: (meme: MediaSource, trackId: string) => void;
  onUpdateMemeSourceDuration: (id: string, duration: number) => void;
  currentTime: number;
  tracks: Track[];
  eqBass: number;
  onEqBassChange: (val: number) => void;
  eqMid: number;
  onEqMidChange: (val: number) => void;
}

export default function MediaPool({
  mediaSources,
  onUploadMedia,
  voiceSeparatorActive,
  onToggleVoiceSeparator,
  additionalSources,
  onUploadAdditionalMedia,
  onDeleteMemeSource,
  onInsertMemeClip,
  onUpdateMemeSourceDuration,
  currentTime,
  tracks,
  eqBass,
  onEqBassChange,
  eqMid,
  onEqMidChange
}: MediaPoolProps) {
  const [dragActive, setDragActive] = useState<Record<string, boolean>>({});
  const [mediaTab, setMediaTab] = useState<'main' | 'memes'>('main');
  const [eqTreble, setEqTreble] = useState<number>(40);

  const handleDrag = (e: React.DragEvent, key: string, active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [key]: active }));
  };

  const handleDropMain = (e: React.DragEvent, type: 'composite-video' | 'clean-voice') => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [type]: false }));

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onUploadMedia(type, e.dataTransfer.files[0]);
    }
  };

  const handleDropAdditional = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, 'additional': false }));

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onUploadAdditionalMedia(e.dataTransfer.files[0]);
    }
  };

  const handleFileChangeMain = (e: React.ChangeEvent<HTMLInputElement>, type: 'composite-video' | 'clean-voice') => {
    if (e.target.files && e.target.files[0]) {
      onUploadMedia(type, e.target.files[0]);
    }
  };

  const handleFileChangeAdditional = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadAdditionalMedia(e.target.files[0]);
    }
  };

  const getSourceForType = (type: 'composite-video' | 'clean-voice') => {
    return mediaSources.find(s => s.id === `${type}-src`);
  };

  const compositeSource = getSourceForType('composite-video');
  const voiceSource = getSourceForType('clean-voice');

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-4 h-full flex flex-col justify-between" id="vegas-media-pool">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Header Title Section */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-tight">Vegas Project Media</h3>
          </div>
        </div>

        {/* Sony Vegas Style Tab Strip */}
        <div className="flex border-b border-neutral-800 mb-3 text-[11px] font-medium select-none">
          <button
            onClick={() => setMediaTab('main')}
            className={`px-3 py-1.5 border-t-2 transition cursor-pointer -mb-[1px] ${
              mediaTab === 'main'
                ? 'bg-[#141414] border-blue-500 text-blue-400 font-bold border-r border-l border-neutral-800'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            📽️ Primary Streams
          </button>
          <button
            onClick={() => setMediaTab('memes')}
            className={`px-3 py-1.5 border-t-2 transition cursor-pointer -mb-[1px] ${
              mediaTab === 'memes'
                ? 'bg-[#141414] border-blue-500 text-blue-400 font-bold border-r border-l border-neutral-800'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            💥 Memes & SFX Clips
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto pr-1 min-h-[220px]">
          {mediaTab === 'main' ? (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-normal">
                Import your primary stream assets. Dragging composite files onto the timeline maps Video 1 & Audio 1, while isolated reactor mic maps to Audio 2.
              </p>

              {/* 1. Composite Video Clip */}
              <div
                className={`border rounded p-3 transition ${
                  dragActive['composite-video'] ? 'border-indigo-500 bg-indigo-950/20' : 'border-[#2D2D2D] bg-black/60'
                }`}
                onDragOver={(e) => handleDrag(e, 'composite-video', true)}
                onDragLeave={(e) => handleDrag(e, 'composite-video', false)}
                onDrop={(e) => handleDropMain(e, 'composite-video')}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Film className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-xs font-semibold text-slate-300">Composite Reaction Stream File</span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono">Tracks 1 & 2</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                  Merged video containing webcam overlay + PiP TV show, and its combined master sound.
                </p>
                
                {compositeSource ? (
                  <div className="mt-2.5 flex items-center justify-between text-xs bg-[#141414] p-1.5 rounded border border-[#2D2D2D]">
                    <span className="text-slate-300 truncate max-w-[160px] font-mono">{compositeSource.name}</span>
                    <span className="text-[9px] bg-indigo-950/40 text-indigo-400 px-1 rounded flex items-center space-x-0.5">
                      <CheckCircle className="w-2.5 h-2.5" />
                      <span>Imported</span>
                    </span>
                  </div>
                ) : (
                  <label className="mt-2.5 block border border-dashed border-[#2D2D2D] hover:border-[#444] bg-[#141414]/30 text-center py-2.5 rounded cursor-pointer transition">
                    <span className="text-[10px] text-slate-400 block">Drag & Drop Composite MP4 or Click</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleFileChangeMain(e, 'composite-video')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* 2. Reactor Clean Mic Audio */}
              <div
                className={`border rounded p-3 transition ${
                  dragActive['clean-voice'] ? 'border-purple-500 bg-purple-950/20' : 'border-[#2D2D2D] bg-black/60'
                }`}
                onDragOver={(e) => handleDrag(e, 'clean-voice', true)}
                onDragLeave={(e) => handleDrag(e, 'clean-voice', false)}
                onDrop={(e) => handleDropMain(e, 'clean-voice')}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Mic className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-xs font-semibold text-slate-300">Clean Reactor Mic (Isolated)</span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono">Track 3</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                  High-quality clean mic recording of the reactor's voice with 0% show leakage.
                </p>

                {voiceSource ? (
                  <div className="mt-2.5 flex items-center justify-between text-xs bg-[#141414] p-1.5 rounded border border-[#2D2D2D]">
                    <span className="text-slate-300 truncate max-w-[160px] font-mono">{voiceSource.name}</span>
                    <span className="text-[9px] bg-purple-950/40 text-purple-400 px-1 rounded flex items-center space-x-0.5">
                      <CheckCircle className="w-2.5 h-2.5" />
                      <span>Imported</span>
                    </span>
                  </div>
                ) : (
                  <label className="mt-2.5 block border border-dashed border-[#2D2D2D] hover:border-[#444] bg-[#141414]/30 text-center py-2.5 rounded cursor-pointer transition">
                    <span className="text-[10px] text-slate-400 block">Drag & Drop Clean WAV/MP3 or Click</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => handleFileChangeMain(e, 'clean-voice')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-normal">
                Load custom meme videos or sound effect files into your project. Click any track button to insert a clip directly at the playhead (<strong className="text-blue-400">{currentTime.toFixed(2)}s</strong>).
              </p>

              {/* Upload Additional Clip Area */}
              <div
                className={`border border-dashed rounded p-3 text-center transition ${
                  dragActive['additional'] ? 'border-blue-500 bg-blue-950/10' : 'border-[#2D2D2D] bg-[#141414]/30'
                }`}
                onDragOver={(e) => handleDrag(e, 'additional', true)}
                onDragLeave={(e) => handleDrag(e, 'additional', false)}
                onDrop={handleDropAdditional}
              >
                <label className="cursor-pointer block">
                  <Upload className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                  <span className="text-[10px] text-slate-300 block font-semibold">Import Custom Meme / Clip file</span>
                  <span className="text-[9px] text-slate-500 block mt-0.5">Supports MP4, MP3, WAV, etc.</span>
                  <input
                    type="file"
                    accept="video/*,audio/*"
                    onChange={handleFileChangeAdditional}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Additional Clips Pool List */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Clip Asset Pool</span>
                {additionalSources.length === 0 ? (
                  <p className="text-[10px] text-slate-500 italic py-2 text-center bg-black/20 rounded border border-[#232323]">No additional assets imported</p>
                ) : (
                  additionalSources.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#0D0D0D] border border-[#222222] hover:border-[#333333] rounded p-2 text-xs flex flex-col space-y-2 transition shadow-inner group/item"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-1.5 truncate max-w-[80%]">
                          {item.type === 'video' ? (
                            <Film className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                          ) : (
                            <Music className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          )}
                          <span className="text-[11px] font-medium text-slate-300 truncate" title={item.name}>{item.name}</span>
                        </div>
                        <button
                          onClick={() => onDeleteMemeSource(item.id)}
                          className="text-slate-500 hover:text-red-400 transition p-0.5 cursor-pointer opacity-0 group-hover/item:opacity-100"
                          title="Remove asset from pool"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Customize clip duration and Insert Triggers */}
                      <div className="flex items-center justify-between border-t border-[#1C1C1C] pt-2 text-[10px]">
                        <div className="flex items-center space-x-1.5 text-slate-400">
                          <span>Length:</span>
                          <input
                            type="number"
                            min="0.1"
                            step="0.5"
                            value={item.duration}
                            onChange={(e) => onUpdateMemeSourceDuration(item.id, parseFloat(e.target.value) || 1)}
                            className="bg-black text-slate-200 border border-[#333] rounded px-1.5 py-0.5 w-12 text-center font-mono focus:outline-none focus:border-blue-500"
                          />
                          <span>s</span>
                        </div>

                        {/* Tracks insert shortcuts */}
                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500 text-[9px] mr-1">Insert to:</span>
                          <button
                            onClick={() => onInsertMemeClip(item, 'track-composite-vid')}
                            className="bg-indigo-950/40 hover:bg-indigo-900 border border-indigo-800 text-indigo-300 px-1.5 py-0.5 rounded text-[9px] font-semibold transition cursor-pointer"
                            title="Add to Video Track 1"
                          >
                            Vid 1
                          </button>
                          <button
                            onClick={() => onInsertMemeClip(item, 'track-combined-aud')}
                            className="bg-green-950/40 hover:bg-[#1f3b1f] border border-green-800 text-green-300 px-1.5 py-0.5 rounded text-[9px] font-semibold transition cursor-pointer"
                            title="Add to Audio Track 1"
                          >
                            Aud 1
                          </button>
                          <button
                            onClick={() => onInsertMemeClip(item, 'track-clean-voice')}
                            className="bg-purple-950/40 hover:bg-purple-900 border border-purple-800 text-purple-300 px-1.5 py-0.5 rounded text-[9px] font-semibold transition cursor-pointer"
                            title="Add to Audio Track 2"
                          >
                            Aud 2
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI VOCAL EXTRACTOR / MUSIC REMOVER */}
      <div className="mt-4 border-t border-[#2A2A2A] pt-4 bg-black/40 p-3 rounded border border-[#2D2D2D]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-bold text-slate-300 uppercase tracking-tight">Smart Voice Filter</span>
          </div>

          {/* Toggle Switch */}
          <button
            onClick={onToggleVoiceSeparator}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
              voiceSeparatorActive ? 'bg-blue-600' : 'bg-[#252525]'
            }`}
            title="Toggle Global Background Music Removal Filter"
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                voiceSeparatorActive ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <p className="text-[10px] text-slate-400 leading-normal mb-3">
          {voiceSeparatorActive 
            ? "Muting show background music frequencies globally across the entire timeline."
            : "Drag the filter below onto an audio clip on the timeline to isolate vocals in that section only!"}
        </p>

        {/* Draggable filter badge */}
        <div 
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', 'smart-voice-filter');
            e.dataTransfer.effectAllowed = 'copy';
          }}
          className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white font-bold text-center py-2 px-3 rounded shadow-md border border-teal-400/40 cursor-grab active:cursor-grabbing flex items-center justify-center space-x-2 select-none mb-3 text-[11px] transition-all duration-200 hover:scale-[1.02] active:scale-95"
          title="Drag and drop onto a timeline section to remove background music!"
        >
          <Sparkles className="w-3.5 h-3.5 animate-pulse text-yellow-300" />
          <span>🎚️ Drag Filter onto Section</span>
        </div>

        <div className="space-y-2">
          {/* EQ Slider 1 */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span className="w-16 text-slate-400">Music Mute:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={eqBass}
              onChange={(e) => onEqBassChange(parseInt(e.target.value))}
              className="flex-1 mx-2 accent-blue-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
            <span className="w-6 text-right text-blue-400 font-bold">{eqBass}%</span>
          </div>

          {/* EQ Slider 2 */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span className="w-16 text-slate-400">Voice Gain:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={eqMid}
              onChange={(e) => onEqMidChange(parseInt(e.target.value))}
              className="flex-1 mx-2 accent-blue-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
            <span className="w-6 text-right text-blue-400 font-bold">{eqMid}%</span>
          </div>

          {/* Visual Equalizer Graph Simulation */}
          <div className="flex items-end h-6 bg-black rounded p-1 overflow-hidden border border-[#2D2D2D] mt-2">
            {Array.from({ length: 24 }).map((_, i) => {
              const isMidSpeech = i >= 8 && i <= 16;
              const baseHeight = isMidSpeech ? eqMid : 100 - eqBass;
              const bounce = Math.abs(Math.sin((i * 0.3) + (Date.now() * 0.015))) * 15;
              const heightPercentage = Math.max(5, (baseHeight / 100) * (30 + bounce));

              return (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-blue-500 transition-all duration-75"
                  style={{ height: `${heightPercentage}%`, opacity: 0.3 + (heightPercentage / 100) }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
