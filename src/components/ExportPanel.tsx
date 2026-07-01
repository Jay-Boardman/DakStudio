import React, { useState, useEffect, useRef } from 'react';
import { Track, Clip, ProjectSettings, FairUseConfig } from '../types';
import { 
  Download, 
  FileCode, 
  Film, 
  Sparkles, 
  Check, 
  AlertCircle, 
  HardDrive, 
  FolderOpen, 
  Settings, 
  Smartphone, 
  Tv, 
  Terminal, 
  Cpu, 
  FileVideo, 
  Play,
  RotateCcw,
  Crop
} from 'lucide-react';

interface ExportPanelProps {
  settings: ProjectSettings;
  fairUse: FairUseConfig;
  tracks: Track[];
  clips: Clip[];
  currentTime: number;
}

export default function ExportPanel({
  settings,
  fairUse,
  tracks,
  clips,
  currentTime
}: ExportPanelProps) {
  const isTikTok = settings.aspectRatio === 'tiktok';

  // Target Location Select Options
  const [saveDirectory, setSaveDirectory] = useState<string>('Downloads');
  const [customDirectory, setCustomDirectory] = useState<string>('C:/Users/Creator/Videos/Reactions');
  
  // Format Profiles
  const youtubeFormats = [
    { id: 'yt-1080p', label: 'MP4 (H.264) - YouTube Full HD 1080p (1920x1080) @ 30fps', ext: 'mp4', resolution: '1920x1080', bitrate: '12 Mbps' },
    { id: 'yt-4k', label: 'MP4 (H.264) - YouTube Ultra HD 4K (3840x2160) @ 30fps', ext: 'mp4', resolution: '3840x2160', bitrate: '45 Mbps' },
    { id: 'yt-mov', label: 'MOV (ProRes 422) - YouTube Master High-Quality (1920x1080) @ 30fps', ext: 'mov', resolution: '1920x1080', bitrate: 'High Bitrate Master' },
    { id: 'yt-webm', label: 'WebM (VP9) - Web-optimized Landscape (1920x1080) @ 30fps', ext: 'webm', resolution: '1920x1080', bitrate: '8 Mbps' },
  ];

  const tiktokFormats = [
    { id: 'tt-1080p', label: 'MP4 (H.264) - TikTok Vertical 1080p (1080x1920) @ 30fps', ext: 'mp4', resolution: '1080x1920', bitrate: '10 Mbps' },
    { id: 'tt-720p', label: 'MP4 (H.264) - TikTok Vertical Lite 720p (720x1280) @ 30fps', ext: 'mp4', resolution: '720x1280', bitrate: '6 Mbps' },
    { id: 'tt-webm', label: 'WebM (VP9) - Mobile Optimized Portrait (1080x1920) @ 30fps', ext: 'webm', resolution: '1080x1920', bitrate: '5 Mbps' },
  ];

  const formats = isTikTok ? tiktokFormats : youtubeFormats;
  const [selectedFormatId, setSelectedFormatId] = useState<string>(formats[0].id);
  const selectedFormat = formats.find(f => f.id === selectedFormatId) || formats[0];

  // Dynamic default filename based on title
  const [filenameInput, setFilenameInput] = useState<string>('');
  
  // Set default filename on project load/change
  useEffect(() => {
    const cleanName = settings.name.toLowerCase().replace(/[^a-z0-9_\- ]/g, '').replace(/\s+/g, '_');
    setFilenameInput(cleanName || 'reaction_video');
  }, [settings.name]);

  // Adjust chosen format if platform transitions
  useEffect(() => {
    setSelectedFormatId(formats[0].id);
  }, [isTikTok]);

  const finalFilename = `${filenameInput || 'reaction_video'}.${selectedFormat.ext}`;

  // Rendering Simulator State
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderLogs, setRenderLogs] = useState<string[]>([]);
  const [renderStats, setRenderStats] = useState({
    currentFrame: 0,
    totalFrames: 5400, // 3 mins * 30fps = 5400 frames
    fps: 0,
    estTime: '00:00',
    phase: 'Idle'
  });

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Helper to trigger text download
  const downloadFile = (name: string, text: string, mimeType: string = 'text/plain') => {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Log auto-scroll
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [renderLogs]);

  // Simulate rendering process with dynamic log updates and frame analysis
  const handleRenderVideo = () => {
    if (rendering) return;
    
    setRendering(true);
    setRenderProgress(0);
    setRenderLogs([]);
    
    const isRegion = settings.renderRegionEnabled;
    const startSec = isRegion ? (settings.renderRegionStart ?? 15) : 0;
    const endSec = isRegion ? (settings.renderRegionEnd ?? 120) : settings.timelineDuration;
    const activeDuration = Math.max(1, endSec - startSec);
    const totalFrames = Math.round(activeDuration * 30); // 30fps
    const startTimestamp = Date.now();

    const addLog = (msg: string) => {
      const timeStr = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setRenderLogs(prev => [...prev, `[${timeStr}] ${msg}`]);
    };

    addLog(`🎬 Starting composition export pipeline...`);
    if (isRegion) {
      addLog(`🎯 Render Region Mode: ON (Rendering isolated timeline segment)`);
      addLog(`⏳ Render Range: ${startSec.toFixed(1)}s to ${endSec.toFixed(1)}s (Total Segment: ${activeDuration.toFixed(1)} seconds)`);
    } else {
      addLog(`🎯 Render Region Mode: OFF (Rendering complete timeline: 0.0s to ${settings.timelineDuration.toFixed(1)}s)`);
    }
    addLog(`📌 Target Platform: ${isTikTok ? 'TikTok (9:16 Portrait)' : 'YouTube (16:9 Landscape)'}`);
    addLog(`📌 Preset Profile: ${selectedFormat.label}`);
    addLog(`📌 Output Destination: ${saveDirectory === 'Custom' ? customDirectory : `Local System://${saveDirectory}`}/${finalFilename}`);
    addLog(`⚙️ CPU Thread pool initialized. Allocating hardware canvas encoders...`);

    let currentFrame = 0;
    const interval = setInterval(() => {
      currentFrame += Math.ceil(totalFrames / 15);
      if (currentFrame >= totalFrames) {
        currentFrame = totalFrames;
      }

      const progress = Math.floor((currentFrame / totalFrames) * 100);
      const elapsedMs = Date.now() - startTimestamp;
      const fps = Math.floor(80 + Math.random() * 40); // 80-120 fps mock encode speed
      const remainingSec = Math.max(0, Math.ceil(((totalFrames - currentFrame) / fps)));
      const minutes = Math.floor(remainingSec / 60);
      const seconds = remainingSec % 60;
      const estTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

      setRenderProgress(progress);
      setRenderStats({
        currentFrame,
        totalFrames,
        fps,
        estTime,
        phase: progress < 20 ? 'Initializing Encoders' :
               progress < 45 ? 'Compositing Video Layers' :
               progress < 70 ? 'Applying Copyright Mask Protections' :
               progress < 90 ? 'Multiplexing Audio Streams' : 'Writing File Headers'
      });

      // Insert smart context logs
      if (progress === 13) {
        if (isRegion) {
          addLog(`[PASS 1] Restricting frame search viewport to range: [${startSec.toFixed(1)}s - ${endSec.toFixed(1)}s].`);
        }
        addLog(`[PASS 1] Parsing tracks. Found Video Track 1 (Show) and Video Track 2 (Reactor Webcam).`);
      } else if (progress === 27) {
        addLog(`[PASS 1] Analyzing active clip timing filters inside active bounds...`);
        const relevantClips = clips.filter(c => c.startTime < endSec && (c.startTime + c.duration) > startSec);
        const fadeIns = relevantClips.filter(c => (c.fadeInDuration || 0) > 0).length;
        const fadeOuts = relevantClips.filter(c => (c.fadeOutDuration || 0) > 0).length;
        addLog(`💡 Detected ${relevantClips.length} clips in target region, including ${fadeIns} Clip Fade-Ins and ${fadeOuts} Clip Fade-Outs.`);
      } else if (progress === 40) {
        const relevantClips = clips.filter(c => c.startTime < endSec && (c.startTime + c.duration) > startSec);
        const blackoutClips = relevantClips.filter(c => c.isBlackout).length;
        addLog(`🛡️ Found ${blackoutClips} Blackout protection blocks in target viewport. Encoding solid overlays...`);
      } else if (progress === 53) {
        addLog(`[PASS 2] Canvas frame grabber active at ${fps} FPS. Dynamic resolution set to: ${selectedFormat.resolution}.`);
      } else if (progress === 67) {
        const relevantClips = clips.filter(c => c.startTime < endSec && (c.startTime + c.duration) > startSec);
        const mutedSegments = relevantClips.filter(c => c.isMutedSegment).length;
        addLog(`🔊 Audio Multiplexer: Overlaying Reactor Clean Mic with Show Audio. Safe-harbor mute active at ${mutedSegments} regions in slice.`);
      } else if (progress === 80) {
        addLog(`📦 Video/Audio container assembly: Wrapping stream in ${selectedFormat.ext.toUpperCase()} wrapper.`);
        addLog(`📊 Target encoding average bitrate: ${selectedFormat.bitrate}.`);
      } else if (progress === 93) {
        addLog(`⚡ Finishing file system buffer allocation. Preparing output file stream...`);
      }

      if (progress >= 100) {
        clearInterval(interval);
        addLog(`✅ SUCCESS: Render engine complete. All frames compiled without loss.`);
        
        // Save simulated binary
        const virtualContent = `Composited reaction video output file container\nFormat: ${selectedFormat.label}\nLocation: ${saveDirectory === 'Custom' ? customDirectory : saveDirectory}/${finalFilename}\nSelected Range: ${isRegion ? `${startSec.toFixed(1)}s to ${endSec.toFixed(1)}s` : 'Entire Timeline'}\nDuration: ${activeDuration.toFixed(1)} seconds\nTotal Frames: ${totalFrames}`;
        downloadFile(finalFilename, virtualContent, "video/mp4");
        
        setRendering(false);
        setSuccessMsg(`"${finalFilename}" saved to computer (${saveDirectory === 'Custom' ? 'Custom Directory' : saveDirectory} location) successfully!`);
        setTimeout(() => setSuccessMsg(null), 6000);
      }
    }, 400);
  };

  // Handle Export EDL (advanced)
  const [exportingEDL, setExportingEDL] = useState(false);
  const handleExportEDL = () => {
    setExportingEDL(true);
    let edlContent = `TITLE: ${settings.name.toUpperCase()}\nFCM: NON-DROP FRAME\n\n`;

    const showClips = clips.filter(c => c.trackId === 'track-composite-vid');
    const sortedShow = [...showClips].sort((a, b) => a.startTime - b.startTime);

    const toTimecode = (totalSec: number) => {
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = Math.floor(totalSec % 60);
      const f = Math.floor((totalSec % 1) * 30);
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
    };

    sortedShow.forEach((clip, index) => {
      const clipIndex = (index + 1).toString().padStart(3, '0');
      const startTc = toTimecode(clip.startTime);
      const endTc = toTimecode(clip.startTime + clip.duration);

      edlContent += `${clipIndex}  AX       V     C        ${startTc} ${endTc} ${startTc} ${endTc}\n`;
      if (clip.isBlackout) {
        edlContent += `* FROM CLIP: SHOW_BLACKOUT_REPRESENTATION\n`;
        edlContent += `* EFFECT: PICTURE BLACKOUT (FAIR USE PROTECTION)\n\n`;
      } else {
        edlContent += `* FROM CLIP: SHOW_UNMASKED_ACTIVE\n\n`;
      }
    });

    const showAudio = clips.filter(c => c.trackId === 'track-combined-aud');
    const sortedAudio = [...showAudio].sort((a, b) => a.startTime - b.startTime);

    sortedAudio.forEach((clip, index) => {
      const clipIndex = (sortedShow.length + index + 1).toString().padStart(3, '0');
      const startTc = toTimecode(clip.startTime);
      const endTc = toTimecode(clip.startTime + clip.duration);

      edlContent += `${clipIndex}  AX       A     C        ${startTc} ${endTc} ${startTc} ${endTc}\n`;
      if (clip.isMutedSegment) {
        edlContent += `* FROM CLIP: SHOW_AUDIO_MUTED\n`;
        edlContent += `* EFFECT: AUDIO ENVELOPE ZERO (FAIR USE PROTECTION)\n\n`;
      } else {
        edlContent += `* FROM CLIP: SHOW_AUDIO_ACTIVE\n\n`;
      }
    });

    const safeFilename = settings.name.toLowerCase().replace(/[^a-z0-9]/g, '_') + "_vegas.edl";
    downloadFile(safeFilename, edlContent);

    setTimeout(() => {
      setExportingEDL(false);
      setSuccessMsg("Vegas EDL Exported Successfully!");
      setTimeout(() => setSuccessMsg(null), 3000);
    }, 500);
  };

  // Handle Export Backup JSON (advanced)
  const [exportingJSON, setExportingJSON] = useState(false);
  const handleExportJSON = () => {
    setExportingJSON(true);
    const projectState = {
      version: "1.0.0",
      settings,
      fairUse,
      tracks,
      clips,
      exportedAt: new Date().toISOString()
    };

    const projectString = JSON.stringify(projectState, null, 2);
    const safeFilename = settings.name.toLowerCase().replace(/[^a-z0-9]/g, '_') + "_project.json";
    downloadFile(safeFilename, projectString, 'application/json');

    setTimeout(() => {
      setExportingJSON(false);
      setSuccessMsg("JSON Project Exported Successfully!");
      setTimeout(() => setSuccessMsg(null), 3000);
    }, 500);
  };

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded p-4 h-full flex flex-col justify-between" id="vegas-export-panel">
      
      {/* Top Header Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-2">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Video Render & Encoding Suite</h3>
          </div>
          <div className="flex items-center space-x-1.5 bg-[#121212] px-2 py-0.5 rounded border border-[#2D2D2D] text-[9px] font-mono">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span className="text-slate-400 uppercase">GPU Acceleration: ON</span>
          </div>
        </div>

        {/* Project Layout Detection Alert Card */}
        <div className={`p-3 rounded border text-[11px] flex items-start space-x-2.5 leading-relaxed ${
          isTikTok 
            ? 'bg-blue-950/20 border-blue-900/40 text-blue-300' 
            : 'bg-red-950/20 border-red-900/40 text-red-300'
        }`}>
          {isTikTok ? (
            <>
              <Smartphone className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold block text-slate-100">Format Detected: TikTok Portrait (9:16)</span>
                Timeline has vertical stacking configured. Video will render centered at full mobile portrait resolution.
              </div>
            </>
          ) : (
            <>
              <Tv className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold block text-slate-100">Format Detected: YouTube Landscape (16:9)</span>
                Classic picture-in-picture layout. Optimized for widescreen televisions, laptops, and desktop streams.
              </div>
            </>
          )}
        </div>

        {settings.renderRegionEnabled && (
          <div className="bg-amber-950/20 border border-amber-900/40 p-3 rounded text-[11px] flex items-start space-x-2.5 leading-relaxed text-amber-300">
            <Crop className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <span className="font-bold block text-slate-100">Render Region Active</span>
              Only exporting a targeted slice from <strong className="text-amber-200">{(settings.renderRegionStart ?? 15).toFixed(1)}s</strong> to <strong className="text-amber-200">{(settings.renderRegionEnd ?? 120).toFixed(1)}s</strong> (total <strong className="text-amber-200">{Math.round((settings.renderRegionEnd ?? 120) - (settings.renderRegionStart ?? 15))}s</strong>). Complete timeline is ignored.
            </div>
          </div>
        )}

        {/* Render Settings Form */}
        <div className="space-y-3.5 bg-[#121212] p-3 rounded-md border border-[#2D2D2D]">
          
          {/* Filename Input */}
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Output Filename</span>
              <span className="text-slate-500 text-[8px] font-mono font-normal">Saves as .{selectedFormat.ext}</span>
            </label>
            <div className="flex rounded bg-[#1C1C1C] border border-[#2D2D2D] focus-within:border-blue-500 overflow-hidden">
              <input
                type="text"
                value={filenameInput}
                onChange={(e) => setFilenameInput(e.target.value.replace(/[^a-zA-Z0-9_\-]/g, ''))}
                className="bg-transparent border-0 outline-none text-xs text-slate-200 px-2.5 py-1.5 flex-1 font-mono"
                placeholder="reaction_output"
                disabled={rendering}
              />
              <span className="bg-[#262626] border-l border-[#2D2D2D] text-slate-400 text-xs font-mono px-3 py-1.5 flex items-center justify-center select-none">
                .{selectedFormat.ext}
              </span>
            </div>
          </div>

          {/* Destination Path Selector (Dropdown with Select box) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <FolderOpen className="w-3 h-3 text-slate-400" />
                <span>Save Location (Computer)</span>
              </label>
              <select
                value={saveDirectory}
                onChange={(e) => setSaveDirectory(e.target.value)}
                className="w-full bg-[#1C1C1C] border border-[#2D2D2D] rounded text-xs text-slate-200 px-2 py-1.5 outline-none cursor-pointer focus:border-blue-500"
                disabled={rendering}
              >
                <option value="Downloads">Downloads folder (C:/Users/User/Downloads)</option>
                <option value="Desktop">Desktop folder (C:/Users/User/Desktop/Drafts)</option>
                <option value="Videos_YouTube">Videos / YouTube Production Workspace</option>
                <option value="Videos_TikTok">Videos / TikTok Clips & Verticals</option>
                <option value="Custom">Custom Directory Path...</option>
              </select>
            </div>

            {/* Quality / Codec Format Selector */}
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <Settings className="w-3 h-3 text-slate-400" />
                <span>Format Profile & Bitrate</span>
              </label>
              <select
                value={selectedFormatId}
                onChange={(e) => setSelectedFormatId(e.target.value)}
                className="w-full bg-[#1C1C1C] border border-[#2D2D2D] rounded text-xs text-slate-200 px-2 py-1.5 outline-none cursor-pointer focus:border-blue-500"
                disabled={rendering}
              >
                {formats.map(f => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>

          </div>

          {/* Custom Directory Input if chosen */}
          {saveDirectory === 'Custom' && (
            <div className="space-y-1 animate-fade-in">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Absolute Local Path</label>
              <div className="flex items-center space-x-2 bg-[#1C1C1C] border border-[#2D2D2D] rounded px-2.5 py-1">
                <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  value={customDirectory}
                  onChange={(e) => setCustomDirectory(e.target.value)}
                  className="bg-transparent border-none outline-none text-xs text-slate-200 font-mono w-full"
                  placeholder="e.g. D:/Videos/ReactionOutput"
                  disabled={rendering}
                />
              </div>
            </div>
          )}

          {/* Active Preset Summary info */}
          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#222] text-center font-mono">
            <div className="bg-[#181818] p-1.5 rounded border border-[#222]">
              <span className="text-[8px] text-slate-500 block uppercase">Resolution</span>
              <span className="text-[10px] text-slate-300 font-semibold">{selectedFormat.resolution}</span>
            </div>
            <div className="bg-[#181818] p-1.5 rounded border border-[#222]">
              <span className="text-[8px] text-slate-500 block uppercase">Target Frame Rate</span>
              <span className="text-[10px] text-slate-300 font-semibold">30.00 fps</span>
            </div>
            <div className="bg-[#181818] p-1.5 rounded border border-[#222]">
              <span className="text-[8px] text-slate-500 block uppercase">Bandwidth / Bitrate</span>
              <span className="text-[10px] text-amber-400 font-semibold">{selectedFormat.bitrate}</span>
            </div>
          </div>

        </div>

        {/* Primary Render Button */}
        {!rendering ? (
          <button
            onClick={handleRenderVideo}
            disabled={exportingEDL || exportingJSON}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-slate-100 py-3 rounded font-bold text-xs flex items-center justify-center space-x-2 shadow-lg transition active:translate-y-[1px] cursor-pointer"
          >
            <Film className="w-4 h-4 text-slate-100" />
            <span>RENDER VIDEO TO {saveDirectory.toUpperCase()} LOCATION</span>
          </button>
        ) : (
          <div className="bg-black p-3.5 rounded-lg border border-emerald-900/60 space-y-3">
            
            {/* Header info */}
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center space-x-1.5 text-emerald-400 font-bold">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>RENDERING WORKSPACE [{renderStats.phase}]</span>
              </span>
              <span className="text-slate-200 font-bold">{renderProgress}%</span>
            </div>

            {/* Slider bar */}
            <div className="w-full bg-[#181818] h-2 rounded-full overflow-hidden border border-[#2D2D2D]">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${renderProgress}%` }}
              ></div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[9px] bg-[#121212] p-2 rounded border border-[#222]">
              <div>
                <span className="text-slate-500 block uppercase">Frame</span>
                <span className="text-slate-300 font-bold">{renderStats.currentFrame} / {renderStats.totalFrames}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase">Speed</span>
                <span className="text-emerald-400 font-bold">{renderStats.fps} FPS</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase">Time Left</span>
                <span className="text-amber-400 font-bold">{renderStats.estTime}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase">Mode</span>
                <span className="text-blue-400 font-bold">GPU-NVENC</span>
              </div>
            </div>

            {/* Live Scrollable Terminal */}
            <div className="bg-black border border-neutral-900 rounded p-2.5 h-28 overflow-y-auto flex flex-col space-y-1 select-text scrollbar-thin">
              <div className="flex items-center space-x-1.5 text-[9px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-950 pb-1">
                <Terminal className="w-3 h-3 text-neutral-400" />
                <span>Local GPU Rendering Logs</span>
              </div>
              <div className="font-mono text-[9px] text-emerald-500/80 space-y-0.5">
                {renderLogs.map((log, i) => (
                  <div key={i} className="leading-tight break-all">{log}</div>
                ))}
                <div ref={terminalEndRef} />
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Advanced Alternate Options (Expandable or Small Actions) */}
      <div className="mt-5 border-t border-[#222] pt-3 space-y-2">
        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Advanced Alternative Exports</span>
        
        <div className="grid grid-cols-2 gap-2">
          
          <button
            onClick={handleExportEDL}
            disabled={rendering || exportingEDL}
            className="flex items-center justify-center space-x-1.5 py-2 px-3 bg-[#121212] border border-[#2D2D2D] rounded text-[10px] font-bold text-slate-400 hover:text-slate-200 hover:border-blue-500 transition cursor-pointer"
            title="Export Sony Vegas cut timelines as a standard EDL file"
          >
            <FileCode className="w-3.5 h-3.5 text-blue-400" />
            <span>{exportingEDL ? 'Exporting...' : 'Export Vegas EDL'}</span>
          </button>

          <button
            onClick={handleExportJSON}
            disabled={rendering || exportingJSON}
            className="flex items-center justify-center space-x-1.5 py-2 px-3 bg-[#121212] border border-[#2D2D2D] rounded text-[10px] font-bold text-slate-400 hover:text-slate-200 hover:border-blue-500 transition cursor-pointer"
            title="Backup current reaction workspace details as project file"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>{exportingJSON ? 'Saving...' : 'Save Backup JSON'}</span>
          </button>

        </div>
      </div>

      {/* SUCCESS MESSAGE BANNER */}
      {successMsg && (
        <div className="mt-4 p-3 bg-emerald-950/40 border border-emerald-900/50 text-emerald-300 rounded text-[11px] flex items-start space-x-2 animate-fade-in leading-relaxed">
          <Check className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

    </div>
  );
}
