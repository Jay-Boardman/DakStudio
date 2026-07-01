import React, { useState, useEffect } from 'react';
import { ProjectSettings, FairUseConfig } from '../types';
import { Clock, ShieldAlert, Save, Trash2, FolderOpen, Video, Smartphone, Tv, ChevronDown, ChevronRight } from 'lucide-react';

interface BlackoutPreset {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDefault?: boolean;
}

const defaultPresets: BlackoutPreset[] = [
  { id: 'full', name: 'Full Screen', x: 0, y: 0, width: 100, height: 100, isDefault: true }
];

interface TimerPreset {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDefault?: boolean;
}

const defaultTimerPresets: TimerPreset[] = [
  { id: 'default-footer', name: 'Default Footer Position', x: 10, y: 88, width: 80, height: 8, isDefault: true }
];

interface InspectorProps {
  settings: ProjectSettings;
  fairUse: FairUseConfig;
  onUpdateSettings: (settings: Partial<ProjectSettings>) => void;
  onUpdateFairUse: (fairUse: Partial<FairUseConfig>) => void;
  activeDrawTarget: 'mask' | 'timer';
  onUpdateActiveDrawTarget: (target: 'mask' | 'timer') => void;
}

export default function Inspector({
  settings,
  fairUse,
  onUpdateSettings,
  onUpdateFairUse,
  activeDrawTarget,
  onUpdateActiveDrawTarget,
}: InspectorProps) {

  const [presets, setPresets] = useState<BlackoutPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');

  const [isMaskExpanded, setIsMaskExpanded] = useState(activeDrawTarget === 'mask');
  const [isTimerExpanded, setIsTimerExpanded] = useState(activeDrawTarget === 'timer');

  useEffect(() => {
    if (activeDrawTarget === 'mask') {
      setIsMaskExpanded(true);
      setIsTimerExpanded(false);
    } else if (activeDrawTarget === 'timer') {
      setIsTimerExpanded(true);
      setIsMaskExpanded(false);
    }
  }, [activeDrawTarget]);

  useEffect(() => {
    const saved = localStorage.getItem('blackout_box_presets');
    if (saved) {
      try {
        setPresets(JSON.parse(saved));
      } catch (e) {
        setPresets(defaultPresets);
      }
    } else {
      setPresets(defaultPresets);
    }
  }, []);

  const savePreset = () => {
    const box = settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 };
    const nameToSave = newPresetName.trim() || `Mask (${box.x}%, ${box.y}%)`;
    const newPreset: BlackoutPreset = {
      id: Date.now().toString(),
      name: nameToSave,
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height
    };
    const updated = [...presets, newPreset];
    setPresets(updated);
    localStorage.setItem('blackout_box_presets', JSON.stringify(updated));
    setNewPresetName('');
  };

  const deletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = presets.filter(p => p.id !== id);
    setPresets(updated);
    localStorage.setItem('blackout_box_presets', JSON.stringify(updated));
  };

  const [timerPresets, setTimerPresets] = useState<TimerPreset[]>([]);
  const [newTimerPresetName, setNewTimerPresetName] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('timer_box_presets');
    if (saved) {
      try {
        setTimerPresets(JSON.parse(saved));
      } catch (e) {
        setTimerPresets(defaultTimerPresets);
      }
    } else {
      setTimerPresets(defaultTimerPresets);
    }
  }, []);

  const saveTimerPreset = () => {
    const box = settings.timerBox ?? { x: 10, y: 88, width: 80, height: 8 };
    const nameToSave = newTimerPresetName.trim() || `Timer (${box.x}%, ${box.y}%)`;
    const newPreset: TimerPreset = {
      id: Date.now().toString(),
      name: nameToSave,
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height
    };
    const updated = [...timerPresets, newPreset];
    setTimerPresets(updated);
    localStorage.setItem('timer_box_presets', JSON.stringify(updated));
    setNewTimerPresetName('');
  };

  const deleteTimerPreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = timerPresets.filter(p => p.id !== id);
    setTimerPresets(updated);
    localStorage.setItem('timer_box_presets', JSON.stringify(updated));
  };

  const handlePlatformChange = (platform: 'youtube' | 'tiktok') => {
    if (platform === 'tiktok') {
      onUpdateSettings({
        aspectRatio: 'tiktok',
        targetResolution: '1080p',
        blackoutBox: { x: 5, y: 5, width: 90, height: 35 },
        timerBox: undefined // Reset custom timer overlays when switching templates
      });
    } else {
      onUpdateSettings({
        aspectRatio: 'youtube',
        targetResolution: '1080p',
        blackoutBox: { x: 65, y: 15, width: 30, height: 25 },
        timerBox: undefined
      });
    }
  };

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-4 h-full flex flex-col space-y-4 overflow-y-auto" id="vegas-inspector">
      
      {/* SECTION 0: TARGET PLATFORM & RESOLUTION */}
      <div className="bg-[#121212] border border-[#2D2D2D] p-3 rounded-md space-y-3">
        <div className="flex items-center space-x-1.5 border-b border-[#2D2D2D] pb-1.5">
          <Tv className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-[10px] font-bold text-slate-200 uppercase tracking-wider">Video Format Config</span>
        </div>

        {/* Platform selection (YouTube vs TikTok) */}
        <div className="space-y-1.5">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Target Platform</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => handlePlatformChange('youtube')}
              className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center space-x-1 border transition cursor-pointer ${
                settings.aspectRatio !== 'tiktok'
                  ? 'bg-red-950/30 border-red-800 text-red-300 font-bold animate-pulse'
                  : 'bg-[#1a1a1a] border-neutral-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-red-500" />
              <span>YouTube (16:9)</span>
            </button>
            <button
              onClick={() => handlePlatformChange('tiktok')}
              className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center space-x-1 border transition cursor-pointer ${
                settings.aspectRatio === 'tiktok'
                  ? 'bg-blue-950/30 border-blue-800 text-blue-300 font-bold animate-pulse'
                  : 'bg-[#1a1a1a] border-neutral-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-blue-400" />
              <span>TikTok (9:16)</span>
            </button>
          </div>
        </div>

        {/* Export Resolution */}
        <div className="space-y-1.5">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Target Export Resolution</label>
          <div className="grid grid-cols-4 gap-1">
            {settings.aspectRatio === 'tiktok' ? (
              <>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '1080p' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '1080p' || !settings.targetResolution
                      ? 'bg-blue-950/40 border-blue-600 text-blue-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Vertical 1080x1920 Full HD"
                >
                  1080p
                </button>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '720p' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '720p'
                      ? 'bg-blue-950/40 border-blue-600 text-blue-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Vertical 720x1280 HD"
                >
                  720p
                </button>
                <div className="py-1 rounded text-[10px] font-mono border border-dashed border-neutral-800 text-neutral-600 text-center select-none cursor-not-allowed">
                  -
                </div>
                <div className="py-1 rounded text-[10px] font-mono border border-dashed border-neutral-800 text-neutral-600 text-center select-none cursor-not-allowed">
                  -
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '720p' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '720p'
                      ? 'bg-red-950/40 border-red-800 text-red-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Landscape 1280x720 HD"
                >
                  720p
                </button>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '1080p' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '1080p' || !settings.targetResolution
                      ? 'bg-red-950/40 border-red-800 text-red-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Landscape 1920x1080 Full HD"
                >
                  1080p
                </button>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '2k' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '2k'
                      ? 'bg-red-950/40 border-red-800 text-red-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Landscape 2560x1440 2K"
                >
                  2K
                </button>
                <button
                  onClick={() => onUpdateSettings({ targetResolution: '4k' })}
                  className={`py-1 rounded text-[10px] font-mono border text-center transition cursor-pointer ${
                    settings.targetResolution === '4k'
                      ? 'bg-red-950/40 border-red-800 text-red-300 font-bold'
                      : 'bg-[#1a1a1a] border-neutral-800 text-slate-500 hover:text-slate-300'
                  }`}
                  title="Landscape 3840x2160 Ultra HD 4K"
                >
                  4K
                </button>
              </>
            )}
          </div>
          <span className="text-[9px] text-slate-500 block leading-tight pt-1">
            {settings.aspectRatio === 'tiktok'
              ? `Selected: Vertical Portrait format (${settings.targetResolution === '720p' ? '720x1280' : '1080x1920'})`
              : `Selected: Landscape 16:9 format (${
                  settings.targetResolution === '720p'
                    ? '1280x720'
                    : settings.targetResolution === '2k'
                    ? '2560x1440'
                    : settings.targetResolution === '4k'
                    ? '3840x2160'
                    : '1920x1080'
                })`}
          </span>
        </div>
      </div>

      {/* SECTION 2: CUSTOM BLACKOUT MASK */}
      <div className="border-t border-[#2A2A2A] pt-3.5">
        <button
          onClick={() => {
            if (isMaskExpanded) {
              setIsMaskExpanded(false);
            } else {
              setIsMaskExpanded(true);
              setIsTimerExpanded(false);
              onUpdateActiveDrawTarget('mask');
            }
          }}
          className="w-full flex items-center justify-between text-left p-1 rounded hover:bg-[#252525] transition cursor-pointer mb-2 group"
          id="toggle-mask-expand"
        >
          <div className="flex items-center space-x-1.5">
            <ShieldAlert className={`w-3.5 h-3.5 transition-colors ${isMaskExpanded ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
            <h3 className={`text-xs font-bold uppercase tracking-tight transition-colors ${isMaskExpanded ? 'text-slate-200' : 'text-slate-400 group-hover:text-slate-200'}`}>
              Blackout Mask Box
            </h3>
          </div>
          {isMaskExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400" />
          )}
        </button>

        {isMaskExpanded && (
          <div className="space-y-2 mt-1">
            <p className="text-[10px] text-slate-500 mb-2 leading-tight">
              Adjust the coordinates or drag-to-draw on the monitor to define the blackout mask area overlaying the TV show window.
            </p>

            <div className="space-y-3 bg-black border border-[#2D2D2D] p-3 rounded">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">X Offset (%)</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.blackoutBox?.x ?? 65}
                    onChange={(e) => onUpdateSettings({ blackoutBox: { ...(settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 }), x: parseInt(e.target.value) } })}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.blackoutBox?.x ?? 65}%</span>
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Y Offset (%)</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.blackoutBox?.y ?? 15}
                    onChange={(e) => onUpdateSettings({ blackoutBox: { ...(settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 }), y: parseInt(e.target.value) } })}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.blackoutBox?.y ?? 15}%</span>
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Width (%)</label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={settings.blackoutBox?.width ?? 30}
                    onChange={(e) => onUpdateSettings({ blackoutBox: { ...(settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 }), width: parseInt(e.target.value) } })}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.blackoutBox?.width ?? 30}%</span>
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Height (%)</label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={settings.blackoutBox?.height ?? 25}
                    onChange={(e) => onUpdateSettings({ blackoutBox: { ...(settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 }), height: parseInt(e.target.value) } })}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.blackoutBox?.height ?? 25}%</span>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-900 space-y-3">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Manage Presets</span>
                
                {/* Save current preset */}
                <div className="flex space-x-1">
                  <input
                    type="text"
                    placeholder="New preset name..."
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    className="flex-1 bg-neutral-900 border border-[#3A3A3A] rounded px-2 py-1 text-[11px] text-[#E0E0E0] focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={savePreset}
                    className="bg-blue-950/80 hover:bg-blue-900 border border-blue-800 text-blue-300 px-2 py-1 rounded text-[11px] font-bold transition flex items-center space-x-1 cursor-pointer"
                    title="Save current coordinates as a preset"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>

                {/* Load presets */}
                <div className="space-y-1 max-h-[140px] overflow-y-auto pr-1 select-none">
                  {presets.length === 0 ? (
                    <div className="text-[10px] text-slate-500 italic py-1 text-center">No presets saved</div>
                  ) : (
                    presets.map((p) => {
                      const box = settings.blackoutBox ?? { x: 65, y: 15, width: 30, height: 25 };
                      const isActive = box.x === p.x && box.y === p.y && box.width === p.width && box.height === p.height;
                      return (
                        <div
                          key={p.id}
                          onClick={() => onUpdateSettings({ blackoutBox: { x: p.x, y: p.y, width: p.width, height: p.height } })}
                          className={`flex items-center justify-between p-1.5 rounded text-[11px] font-medium border transition cursor-pointer group ${
                            isActive
                              ? 'bg-blue-950/40 border-blue-800/80 text-blue-300'
                              : 'bg-neutral-950 hover:bg-[#1C1C1C] border-neutral-900 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center space-x-1.5 truncate">
                            <FolderOpen className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                            <span className="truncate" title={p.name}>{p.name}</span>
                            <span className="text-[9px] font-mono text-slate-500">
                              ({p.x},{p.y},{p.width},{p.height})
                            </span>
                          </div>
                          
                          <button
                            onClick={(e) => deletePreset(p.id, e)}
                            className="opacity-0 group-hover:opacity-100 hover:text-red-400 text-slate-500 p-0.5 transition cursor-pointer"
                            title="Delete preset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 3: FAIR USE TIMER CONFIG */}
      <div className="border-t border-[#2A2A2A] pt-3.5">
        <button
          onClick={() => {
            if (isTimerExpanded) {
              setIsTimerExpanded(false);
            } else {
              setIsTimerExpanded(true);
              setIsMaskExpanded(false);
              onUpdateActiveDrawTarget('timer');
            }
          }}
          className="w-full flex items-center justify-between text-left p-1 rounded hover:bg-[#252525] transition cursor-pointer mb-2 group"
          id="toggle-timer-expand"
        >
          <div className="flex items-center space-x-1.5">
            <Clock className={`w-3.5 h-3.5 transition-colors ${isTimerExpanded ? 'text-amber-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
            <h3 className={`text-xs font-bold uppercase tracking-tight transition-colors ${isTimerExpanded ? 'text-slate-200' : 'text-slate-400 group-hover:text-slate-200'}`}>
              Fair Use Timer Config
            </h3>
          </div>
          {isTimerExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400" />
          )}
        </button>

        {isTimerExpanded && (
          <div className="space-y-2 mt-1">
            <div className="space-y-3 bg-black border border-[#2D2D2D] p-3 rounded">
              {/* Enable toggle */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Enable Overlay Timer</span>
                <button
                  onClick={() => onUpdateFairUse({ timerEnabled: !fairUse.timerEnabled })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
                    fairUse.timerEnabled ? 'bg-blue-600' : 'bg-[#252525]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      fairUse.timerEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Time format */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Timer Format</span>
                <select
                  value={fairUse.timerFormat}
                  onChange={(e) => onUpdateFairUse({ timerFormat: e.target.value as any })}
                  className="bg-[#1A1A1A] text-xs border border-[#2D2D2D] rounded px-1.5 py-1 text-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="MM:SS:CC">MM:SS:CC (Vegas Default)</option>
                  <option value="HH:MM:SS">HH:MM:SS</option>
                </select>
              </div>

              {/* Smart Pause toggle */}
              <div className="flex items-start justify-between space-x-2 pt-1.5 border-t border-neutral-900 pb-2">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-300">Smart Count Rule</span>
                  <span className="text-[9px] text-slate-500 leading-tight">
                    Pause timer automatically when the video is blacked out or show sound is muted.
                  </span>
                </div>
                <button
                  onClick={() => onUpdateFairUse({ onlyCountWhenShowActive: !fairUse.onlyCountWhenShowActive })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none mt-0.5 cursor-pointer ${
                    fairUse.onlyCountWhenShowActive ? 'bg-blue-600' : 'bg-[#252525]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      fairUse.onlyCountWhenShowActive ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Custom timer box coordinates */}
              <div className="pt-2.5 border-t border-neutral-900 space-y-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-slate-300">Timer Coordinates</span>
                  {settings.timerBox ? (
                    <button
                      onClick={() => onUpdateSettings({ timerBox: undefined })}
                      className="text-[9px] font-bold text-red-400 hover:text-red-300 transition uppercase tracking-wider bg-red-950/25 border border-red-900/40 px-1.5 py-0.5 rounded cursor-pointer"
                      title="Reset timer position to default bottom footer"
                    >
                      Reset position
                    </button>
                  ) : (
                    <span className="text-[9px] text-slate-500 italic">Default position (Footer)</span>
                  )}
                </div>

                {settings.timerBox ? (
                  <div className="grid grid-cols-2 gap-2 bg-[#121212] p-2 rounded border border-neutral-900">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 block uppercase">X Offset (%)</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={settings.timerBox.x}
                        onChange={(e) => onUpdateSettings({ timerBox: { ...settings.timerBox!, x: parseInt(e.target.value) } })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.timerBox.x}%</span>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 block uppercase">Y Offset (%)</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={settings.timerBox.y}
                        onChange={(e) => onUpdateSettings({ timerBox: { ...settings.timerBox!, y: parseInt(e.target.value) } })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.timerBox.y}%</span>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 block uppercase">Width (%)</label>
                      <input
                        type="range"
                        min="1"
                        max="100"
                        value={settings.timerBox.width}
                        onChange={(e) => onUpdateSettings({ timerBox: { ...settings.timerBox!, width: parseInt(e.target.value) } })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.timerBox.width}%</span>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 block uppercase">Height (%)</label>
                      <input
                        type="range"
                        min="1"
                        max="100"
                        value={settings.timerBox.height}
                        onChange={(e) => onUpdateSettings({ timerBox: { ...settings.timerBox!, height: parseInt(e.target.value) } })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[9px] font-mono text-slate-500 block text-right">{settings.timerBox.height}%</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-500 leading-normal bg-[#121212] p-2 rounded border border-neutral-900 italic">
                    Click and drag on the monitor to draw a custom box for the timer!
                  </p>
                )}

                <div className="pt-3 border-t border-neutral-900 space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Manage Presets</span>
                  
                  {/* Save current preset */}
                  <div className="flex space-x-1">
                    <input
                      type="text"
                      placeholder="New preset name..."
                      value={newTimerPresetName}
                      onChange={(e) => setNewTimerPresetName(e.target.value)}
                      className="flex-1 bg-neutral-900 border border-[#3A3A3A] rounded px-2 py-1 text-[11px] text-[#E0E0E0] focus:outline-none focus:border-amber-500"
                    />
                    <button
                      onClick={saveTimerPreset}
                      className="bg-amber-950/80 hover:bg-amber-900 border border-amber-800 text-amber-300 px-2 py-1 rounded text-[11px] font-bold transition flex items-center space-x-1 cursor-pointer"
                      title="Save current coordinates as a preset"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>

                  {/* Load presets */}
                  <div className="space-y-1 max-h-[140px] overflow-y-auto pr-1 select-none">
                    {timerPresets.length === 0 ? (
                      <div className="text-[10px] text-slate-500 italic py-1 text-center">No presets saved</div>
                    ) : (
                      timerPresets.map((p) => {
                        const box = settings.timerBox ?? { x: 10, y: 88, width: 80, height: 8 };
                        const isActive = box.x === p.x && box.y === p.y && box.width === p.width && box.height === p.height;
                        return (
                          <div
                            key={p.id}
                            onClick={() => onUpdateSettings({ timerBox: { x: p.x, y: p.y, width: p.width, height: p.height } })}
                            className={`flex items-center justify-between p-1.5 rounded text-[11px] font-medium border transition cursor-pointer group ${
                              isActive
                                ? 'bg-amber-950/40 border-amber-800/80 text-amber-300'
                                : 'bg-neutral-950 hover:bg-[#1C1C1C] border-neutral-900 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center space-x-1.5 truncate">
                              <FolderOpen className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                              <span className="truncate" title={p.name}>{p.name}</span>
                              <span className="text-[9px] font-mono text-slate-500">
                                ({p.x},{p.y},{p.width},{p.height})
                              </span>
                            </div>
                            
                            <button
                              onClick={(e) => deleteTimerPreset(p.id, e)}
                              className="opacity-0 group-hover:opacity-100 hover:text-red-400 text-slate-500 p-0.5 transition cursor-pointer"
                              title="Delete preset"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
