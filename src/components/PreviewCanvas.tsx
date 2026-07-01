import React, { useRef, useEffect } from 'react';
import { Track, Clip, FairUseConfig, ProjectSettings } from '../types';
import { drawShowVideo, drawReactorVideo, getAccumulatedShowTime } from '../utils/mockData';

interface PreviewCanvasProps {
  currentTime: number;
  tracks: Track[];
  clips: Clip[];
  settings: ProjectSettings;
  fairUse: FairUseConfig;
  accumulatedTime: number; // calculated show footage
  isAudioMutedAtPlayhead: boolean;
  isVideoBlackedAtPlayhead: boolean;
  onUpdateSettings: (settings: Partial<ProjectSettings>) => void;
  isMaskEditable?: boolean;
  activeDrawTarget?: 'mask' | 'timer';
}

export const formatCentiseconds = (seconds: number): string => {
  if (isNaN(seconds) || seconds < 0) return "00:00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const c = Math.floor((seconds % 1) * 100);

  const pad = (num: number) => num.toString().padStart(2, '0');

  return `${pad(m)}:${pad(s)}:${pad(c)}`;
};

export const formatHHMMSS = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (num: number) => num.toString().padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

export default function PreviewCanvas({
  currentTime,
  tracks,
  clips,
  settings,
  fairUse,
  accumulatedTime,
  isAudioMutedAtPlayhead,
  isVideoBlackedAtPlayhead,
  onUpdateSettings,
  isMaskEditable = false,
  activeDrawTarget = 'mask'
}: PreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [startPos, setStartPos] = React.useState({ x: 0, y: 0 });

  const isTikTok = settings.aspectRatio === 'tiktok';
  const canvasWidth = isTikTok ? 405 : 760;
  const canvasHeight = isTikTok ? 720 : 450;
  const aspectClass = isTikTok ? 'aspect-[9/16] max-h-[460px] max-w-[260px]' : 'aspect-[760/450]';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = "#020617"; // very dark slate
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const width = canvas.width;
    const height = canvas.height;

    // Check if there are active clips at current time
    const compositeVideoTrack = tracks.find(t => t.type === 'composite-video');
    const compositeMuted = compositeVideoTrack?.isMuted || false;

    // Both visual feeds are linked since they originate from the same composite file!
    const showVideoMuted = compositeMuted;
    const reactVideoMuted = compositeMuted;

    // Calculate composite video clip fade amount at the current playhead
    const activeVideoClip = clips.find(c => c.trackId === 'track-composite-vid' && currentTime >= c.startTime && currentTime <= c.startTime + c.duration);

    if (!activeVideoClip) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 0, width, height);
      return;
    }

    let videoFadeAmt = 1.0;
    if (activeVideoClip) {
      const fadeIn = activeVideoClip.fadeInDuration || 0;
      const fadeOut = activeVideoClip.fadeOutDuration || 0;
      if (fadeIn > 0 && currentTime < activeVideoClip.startTime + fadeIn) {
        videoFadeAmt = (currentTime - activeVideoClip.startTime) / fadeIn;
      } else if (fadeOut > 0 && currentTime > activeVideoClip.startTime + activeVideoClip.duration - fadeOut) {
        videoFadeAmt = (activeVideoClip.startTime + activeVideoClip.duration - currentTime) / fadeOut;
      }
    }
    videoFadeAmt = Math.max(0, Math.min(1, videoFadeAmt));

    const isTikTok = settings.aspectRatio === 'tiktok';

    const isMeme = activeVideoClip && (
      activeVideoClip.id.startsWith('clip-meme') || 
      activeVideoClip.name.toLowerCase().includes('meme') ||
      activeVideoClip.name.toLowerCase().includes('boom') ||
      activeVideoClip.name.toLowerCase().includes('sfx') ||
      activeVideoClip.name.toLowerCase().includes('laughtrack') ||
      activeVideoClip.name.toLowerCase().includes('pipe') ||
      activeVideoClip.name.toLowerCase().includes('shocked')
    );

    if (isMeme && activeVideoClip && !showVideoMuted) {
      // Draw meme visual over the ENTIRE canvas screen!
      drawMemeVisual(ctx, activeVideoClip.name, currentTime - activeVideoClip.startTime, width, height);
      if (videoFadeAmt < 1.0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${1 - videoFadeAmt})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw active project notifications/warnings on top of canvas (non-destructive)
      const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
      if (isNearingThreshold && Math.floor(currentTime) % 2 === 0) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.15)";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, width - 4, height - 4);
      }

      // Draw the fair use timer if enabled, so the user can still see it
      if (fairUse.timerEnabled && !settings.timerBox) {
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(width / 2 - 60, height - 35, 120, 24);
        ctx.strokeStyle = "#334155";
        ctx.strokeRect(width / 2 - 60, height - 35, 120, 24);

        const timerVal = fairUse.timerFormat === 'HH:MM:SS'
          ? formatHHMMSS(accumulatedTime)
          : formatCentiseconds(accumulatedTime);

        ctx.fillStyle = isNearingThreshold ? "#f43f5e" : "#facc15";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(timerVal, width / 2, height - 23);
        ctx.restore();
      }

      // Draw outer canvas frame border
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, width, height);

    } else {
      if (isTikTok) {
      // Stacked Vertical Layout for TikTok Portrait
      const halfHeight = Math.floor(height * 0.5);

      // 1. Draw Reactor Webcam (Bottom Half)
      ctx.save();
      ctx.translate(0, halfHeight);
      if (!reactVideoMuted) {
        drawReactorVideo(ctx, currentTime, width, halfHeight, !isVideoBlackedAtPlayhead);
        if (videoFadeAmt < 1.0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${1 - videoFadeAmt})`;
          ctx.fillRect(0, 0, width, halfHeight);
        }
      } else {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, width, halfHeight);
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Composite Track Muted/Hidden", width / 2, halfHeight / 2);
      }
      ctx.restore();

      // Divider/Separator line
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, halfHeight - 2, width, 4);

      // 2. Draw TV Show (Top Half)
      const showVideoHeight = Math.floor(width * (9 / 16));
      const showVideoWidth = width;
      const showVideoY = Math.max(0, Math.floor((halfHeight - showVideoHeight) / 2));
      const showVideoX = 0;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, halfHeight);

      ctx.save();
      ctx.translate(showVideoX, showVideoY);
      if (!showVideoMuted) {
        const isMeme = activeVideoClip && (
          activeVideoClip.id.startsWith('clip-meme') || 
          activeVideoClip.name.toLowerCase().includes('meme') ||
          activeVideoClip.name.toLowerCase().includes('boom') ||
          activeVideoClip.name.toLowerCase().includes('sfx') ||
          activeVideoClip.name.toLowerCase().includes('laughtrack') ||
          activeVideoClip.name.toLowerCase().includes('pipe') ||
          activeVideoClip.name.toLowerCase().includes('shocked')
        );

        if (isMeme && activeVideoClip) {
          drawMemeVisual(ctx, activeVideoClip.name, currentTime - activeVideoClip.startTime, showVideoWidth, showVideoHeight);
        } else {
          drawShowVideo(ctx, currentTime, showVideoWidth, showVideoHeight, isVideoBlackedAtPlayhead);
        }
        if (videoFadeAmt < 1.0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${1 - videoFadeAmt})`;
          ctx.fillRect(0, 0, showVideoWidth, showVideoHeight);
        }
      } else {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, showVideoWidth, showVideoHeight);
        ctx.fillStyle = "#ef4444";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Composite Track Muted/Hidden", showVideoWidth / 2, showVideoHeight / 2);
      }
      ctx.restore();

      // Overlays
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, width, height);

      // Title Banner in the center
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(0, halfHeight - 16, width, 32);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(-1, halfHeight - 17, width + 2, 34);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(settings.showTitle.toUpperCase() + " REACTION", width / 2, halfHeight);

      // Render Fair Use Timer centered in footer overlay
      if (fairUse.timerEnabled && !settings.timerBox) {
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(width / 2 - 60, height - 35, 120, 24);
        ctx.strokeStyle = "#334155";
        ctx.strokeRect(width / 2 - 60, height - 35, 120, 24);

        const timerVal = fairUse.timerFormat === 'HH:MM:SS'
          ? formatHHMMSS(accumulatedTime)
          : formatCentiseconds(accumulatedTime);

        const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
        ctx.fillStyle = isNearingThreshold ? "#f43f5e" : "#facc15";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(timerVal, width / 2, height - 23);
      }

      // Draw red border warning if nearing threshold
      const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
      if (isNearingThreshold && Math.floor(currentTime) % 2 === 0) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.15)";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, width - 4, height - 4);
      }

    } else {
      // YouTube Landscape Side-by-Side (Original)
      // Left Panel: Reactor (takes about 44% of width)
      const rWidth = Math.floor(width * 0.44);
      const rHeight = height;

      ctx.save();
      if (!reactVideoMuted) {
        drawReactorVideo(ctx, currentTime, rWidth, rHeight, !isVideoBlackedAtPlayhead);
        if (videoFadeAmt < 1.0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${1 - videoFadeAmt})`;
          ctx.fillRect(0, 0, rWidth, rHeight);
        }
      } else {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, rWidth, rHeight);
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Composite Track Muted/Hidden", rWidth / 2, rHeight / 2);
      }
      ctx.restore();

      // Right Panel: Dark container for Show + Title + Footer Timer
      const sPanelX = rWidth + 4;
      const sPanelWidth = width - sPanelX;

      // Draw separator bar
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(rWidth, 0, 4, height);

      // Title Banner Area at the top
      const headerHeight = 85;
      ctx.fillStyle = "#000000";
      ctx.fillRect(sPanelX, 0, sPanelWidth, headerHeight);

      // Draw seahorse logo on left of header
      ctx.strokeStyle = "#22d3ee"; // Neon cyan
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sPanelX + 30, 25);
      ctx.bezierCurveTo(sPanelX + 15, 30, sPanelX + 25, 45, sPanelX + 35, 45);
      ctx.bezierCurveTo(sPanelX + 45, 45, sPanelX + 35, 60, sPanelX + 20, 60);
      ctx.bezierCurveTo(sPanelX + 10, 60, sPanelX + 15, 75, sPanelX + 30, 75);
      ctx.stroke();

      // Show Title text
      ctx.fillStyle = "#ffffff";
      ctx.font = "tracking-widest font-sans font-medium text-2xl";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(settings.showTitle.toUpperCase(), sPanelX + 65, 42);

      // Subtitle or season meta
      ctx.fillStyle = "#64748b";
      ctx.font = "10px monospace";
      ctx.fillText("WALTER'S BEACON ACTIVATION • SEASON 5", sPanelX + 65, 64);

      // Header bottom border
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sPanelX, headerHeight);
      ctx.lineTo(width, headerHeight);
      ctx.stroke();

      // Bottom Timer Banner Area
      const footerHeight = 45;
      const footerY = height - footerHeight;
      ctx.fillStyle = "#000000";
      ctx.fillRect(sPanelX, footerY, sPanelWidth, footerHeight);

      // Footer top border
      ctx.beginPath();
      ctx.moveTo(sPanelX, footerY);
      ctx.lineTo(width, footerY);
      ctx.stroke();

      // Render Fair Use Timer Text
      if (fairUse.timerEnabled) {
        if (settings.timerBox) {
          // Render small label in the footer explaining it was relocated
          ctx.fillStyle = "#475569";
          ctx.font = "italic 11px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("⏱️ Fair Use Timer relocated to custom screen overlay", sPanelX + sPanelWidth / 2, footerY + footerHeight / 2);
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.font = "italic 15px serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("FAIR USE TIMER", sPanelX + sPanelWidth / 2 - 50, footerY + footerHeight / 2);

          // Timer Value (Mono font, yellow/red highlight if nearing threshold)
          const timerVal = fairUse.timerFormat === 'HH:MM:SS'
            ? formatHHMMSS(accumulatedTime)
            : formatCentiseconds(accumulatedTime);

          const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
          ctx.fillStyle = isNearingThreshold ? "#f43f5e" : "#facc15"; // Rose or Yellow
          ctx.font = "bold 15px monospace";
          ctx.textAlign = "left";
          ctx.fillText(timerVal, sPanelX + sPanelWidth / 2 + 35, footerY + footerHeight / 2);

          // Flash indicator if warning
          if (isNearingThreshold && Math.floor(currentTime * 2) % 2 === 0) {
            ctx.fillStyle = "#f43f5e";
            ctx.beginPath();
            ctx.arc(sPanelX + sPanelWidth / 2 + 130, footerY + footerHeight / 2, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Middle: Show Video Frame (scaled to fit perfectly)
      const showVideoY = headerHeight + 15;
      const showVideoHeight = footerY - showVideoY - 15;
      const showVideoWidth = Math.floor(showVideoHeight * (16 / 9));

      // Center the TV Show Box horizontally in the right panel
      const showVideoX = sPanelX + Math.floor((sPanelWidth - showVideoWidth) / 2);

      // Draw outer picture box frame
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(showVideoX - 1, showVideoY - 1, showVideoWidth + 2, showVideoHeight + 2);

      ctx.save();
      ctx.translate(showVideoX, showVideoY);
      if (!showVideoMuted) {
        const isMeme = activeVideoClip && (
          activeVideoClip.id.startsWith('clip-meme') || 
          activeVideoClip.name.toLowerCase().includes('meme') ||
          activeVideoClip.name.toLowerCase().includes('boom') ||
          activeVideoClip.name.toLowerCase().includes('sfx') ||
          activeVideoClip.name.toLowerCase().includes('laughtrack') ||
          activeVideoClip.name.toLowerCase().includes('pipe') ||
          activeVideoClip.name.toLowerCase().includes('shocked')
        );

        if (isMeme && activeVideoClip) {
          drawMemeVisual(ctx, activeVideoClip.name, currentTime - activeVideoClip.startTime, showVideoWidth, showVideoHeight);
        } else {
          drawShowVideo(ctx, currentTime, showVideoWidth, showVideoHeight, isVideoBlackedAtPlayhead);
        }
        if (videoFadeAmt < 1.0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${1 - videoFadeAmt})`;
          ctx.fillRect(0, 0, showVideoWidth, showVideoHeight);
        }
      } else {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, showVideoWidth, showVideoHeight);
        ctx.fillStyle = "#ef4444";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Composite Track Muted/Hidden", showVideoWidth / 2, showVideoHeight / 2);
      }
      ctx.restore();

      // Draw active project notifications/warnings on top of canvas (non-destructive)
      const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
      if (isNearingThreshold && Math.floor(currentTime) % 2 === 0) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.15)";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, width - 4, height - 4);
      }
    }
    }

    // Draw pre-selected blackout mask box overlay
    if (settings.blackoutBox) {
      const boxX = (settings.blackoutBox.x / 100) * width;
      const boxY = (settings.blackoutBox.y / 100) * height;
      const boxW = (settings.blackoutBox.width / 100) * width;
      const boxH = (settings.blackoutBox.height / 100) * height;

      if (isVideoBlackedAtPlayhead) {
        // Solid blackout block over the pre-selected area
        ctx.save();
        ctx.fillStyle = "#000000";
        ctx.fillRect(boxX, boxY, boxW, boxH);

        // Red border and hazard hatch inside
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        // Diagonal hazard stripes inside the box
        ctx.save();
        ctx.rect(boxX, boxY, boxW, boxH);
        ctx.clip();
        ctx.strokeStyle = "rgba(244, 63, 94, 0.15)";
        ctx.lineWidth = 2;
        for (let i = boxX - boxH; i < boxX + boxW + boxH; i += 15) {
          ctx.beginPath();
          ctx.moveTo(i, boxY);
          ctx.lineTo(i + boxH, boxY + boxH);
          ctx.stroke();
        }
        ctx.restore();

        // Text Warning centered inside the box
        if (boxW > 60 && boxH > 30) {
          ctx.fillStyle = "#f43f5e";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("⚠️ COPYRIGHT SEAL", boxX + boxW / 2, boxY + boxH / 2 - 6);
          ctx.fillStyle = "#94a3b8";
          ctx.font = "9px sans-serif";
          ctx.fillText("[AUDIO 1 MUTED]", boxX + boxW / 2, boxY + boxH / 2 + 8);
        }
        ctx.restore();
      } else {
        // Subtle dashed blue outline showing the pre-selected mask area
        ctx.save();
        const isMaskActive = isMaskEditable && activeDrawTarget === 'mask';
        ctx.strokeStyle = isMaskActive ? "rgba(59, 130, 246, 0.7)" : "rgba(148, 163, 184, 0.35)"; // blue if active, slate gray if locked
        ctx.lineWidth = 1.5;
        if (isMaskActive) {
          ctx.setLineDash([4, 4]);
        }
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        // Draw small handles and label only if mask is editable and active
        if (isMaskActive) {
          ctx.fillStyle = "rgba(59, 130, 246, 0.9)";
          const handleSize = 5;
          ctx.fillRect(boxX - handleSize/2, boxY - handleSize/2, handleSize, handleSize);
          ctx.fillRect(boxX + boxW - handleSize/2, boxY - handleSize/2, handleSize, handleSize);
          ctx.fillRect(boxX - handleSize/2, boxY + boxH - handleSize/2, handleSize, handleSize);
          ctx.fillRect(boxX + boxW - handleSize/2, boxY + boxH - handleSize/2, handleSize, handleSize);

          if (isDrawing && boxW > 60 && boxH > 20) {
            ctx.fillStyle = "rgba(59, 130, 246, 0.1)";
            ctx.fillRect(boxX, boxY, boxW, boxH);
            ctx.fillStyle = "#3b82f6";
            ctx.font = "10px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("DRAWING MASK", boxX + boxW / 2, boxY + boxH / 2);
          }
        } else {
          // Just a subtle padlock/lock text if hovered, or simply label it locked
          if (boxW > 60 && boxH > 15) {
            ctx.fillStyle = "rgba(148, 163, 184, 0.4)";
            ctx.font = "9px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🔒 MASK LOCKED", boxX + boxW / 2, boxY + boxH / 2);
          }
        }
        ctx.restore();
      }
    }

    // Draw pre-selected custom timer box overlay if enabled
    if (fairUse.timerEnabled && settings.timerBox) {
      const boxX = (settings.timerBox.x / 100) * width;
      const boxY = (settings.timerBox.y / 100) * height;
      const boxW = (settings.timerBox.width / 100) * width;
      const boxH = (settings.timerBox.height / 100) * height;

      // Draw background container
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
      ctx.fillRect(boxX, boxY, boxW, boxH);

      // Border and Dash
      const isTimerEditing = isMaskEditable && activeDrawTarget === 'timer';
      ctx.strokeStyle = isTimerEditing ? "rgba(250, 204, 21, 0.8)" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      if (isTimerEditing) {
        ctx.setLineDash([4, 4]);
      }
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // Handles if editing
      if (isTimerEditing) {
        ctx.fillStyle = "rgba(250, 204, 21, 0.9)";
        const handleSize = 5;
        ctx.fillRect(boxX - handleSize/2, boxY - handleSize/2, handleSize, handleSize);
        ctx.fillRect(boxX + boxW - handleSize/2, boxY - handleSize/2, handleSize, handleSize);
        ctx.fillRect(boxX - handleSize/2, boxY + boxH - handleSize/2, handleSize, handleSize);
        ctx.fillRect(boxX + boxW - handleSize/2, boxY + boxH - handleSize/2, handleSize, handleSize);

        if (isDrawing && boxW > 60 && boxH > 20) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.1)";
          ctx.fillRect(boxX, boxY, boxW, boxH);
          ctx.fillStyle = "#facc15";
          ctx.font = "10px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("DRAWING TIMER", boxX + boxW / 2, boxY + boxH / 2);
        }
      } else {
        if (boxW > 60 && boxH > 15) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.4)";
          ctx.font = "9px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🔒 TIMER LOCKED", boxX + boxW / 2, boxY + boxH / 2);
        }
      }
      ctx.restore();

      // Render actual timer values inside the box
      ctx.save();
      const isNearingThreshold = accumulatedTime >= fairUse.warningThresholdSeconds;
      const titleFontSize = Math.max(8, Math.min(12, Math.floor(boxH * 0.25)));
      const fontSize = Math.max(10, Math.min(18, Math.floor(boxH * 0.38)));

      ctx.fillStyle = "#ffffff";
      ctx.font = `italic ${titleFontSize}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FAIR USE TIMER", boxX + boxW / 2, boxY + boxH * 0.32);

      const timerVal = fairUse.timerFormat === 'HH:MM:SS'
        ? formatHHMMSS(accumulatedTime)
        : formatCentiseconds(accumulatedTime);

      ctx.fillStyle = isNearingThreshold ? "#f43f5e" : "#facc15"; // Rose or Yellow
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(timerVal, boxX + boxW / 2, boxY + boxH * 0.72);

      if (isNearingThreshold && Math.floor(currentTime * 2) % 2 === 0) {
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(boxX + boxW / 2 + (fontSize * 2.8), boxY + boxH * 0.72, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

  }, [currentTime, tracks, clips, settings, fairUse, accumulatedTime, isVideoBlackedAtPlayhead, isAudioMutedAtPlayhead, isDrawing, isMaskEditable, activeDrawTarget]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isMaskEditable) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    setIsDrawing(true);
    setStartPos({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const currentX = (e.clientX - rect.left) * scaleX;
    const currentY = (e.clientY - rect.top) * scaleY;

    const x = Math.min(startPos.x, currentX);
    const y = Math.min(startPos.y, currentY);
    const w = Math.max(10, Math.abs(startPos.x - currentX));
    const h = Math.max(10, Math.abs(startPos.y - currentY));

    const pctX = Math.max(0, Math.min(100, (x / canvas.width) * 100));
    const pctY = Math.max(0, Math.min(100, (y / canvas.height) * 100));
    const pctW = Math.max(1, Math.min(100, (w / canvas.width) * 100));
    const pctH = Math.max(1, Math.min(100, (h / canvas.height) * 100));

    if (activeDrawTarget === 'timer') {
      onUpdateSettings({
        timerBox: {
          x: Math.round(pctX),
          y: Math.round(pctY),
          width: Math.round(pctW),
          height: Math.round(pctH)
        }
      });
    } else {
      onUpdateSettings({
        blackoutBox: {
          x: Math.round(pctX),
          y: Math.round(pctY),
          width: Math.round(pctW),
          height: Math.round(pctH)
        }
      });
    }
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleMouseLeave = () => {
    setIsDrawing(false);
  };

  return (
    <div className={`relative border border-[#2A2A2A] bg-black rounded overflow-hidden shadow-2xl flex justify-center items-center group/canvas transition-all duration-300 mx-auto ${
      isTikTok ? 'aspect-[9/16] h-[480px] w-[270px] max-w-full' : 'aspect-[760/450] w-full'
    }`}>
      <canvas
        id="reactor-vegas-preview-canvas"
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        className={`w-full h-full bg-black block select-none ${
          isMaskEditable ? 'cursor-crosshair' : 'cursor-default'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
      {!isMaskEditable && (settings.blackoutBox || settings.timerBox) && (
        <div className="absolute top-2.5 right-2.5 bg-black/75 border border-neutral-800 text-[10px] text-slate-400 font-mono font-semibold px-2 py-1 rounded shadow-lg pointer-events-none flex items-center space-x-1 opacity-60 group-hover/canvas:opacity-100 transition duration-200">
          <span>🔒 Layout Locked</span>
        </div>
      )}
    </div>
  );
}

const drawMemeVisual = (
  ctx: CanvasRenderingContext2D,
  clipName: string,
  timeInClip: number,
  width: number,
  height: number
) => {
  const name = clipName.toLowerCase();

  // Draw background
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  if (name.includes('wasted')) {
    // GTA V WASTED MEME
    const grad = ctx.createRadialGradient(width / 2, height / 2, 20, width / 2, height / 2, width);
    grad.addColorStop(0, "#4a4a4a");
    grad.addColorStop(1, "#1c1c1c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }

    const barHeight = Math.max(40, Math.floor(height * 0.22));
    const barY = Math.floor((height - barHeight) / 2);
    ctx.fillStyle = "rgba(10, 10, 10, 0.85)";
    ctx.fillRect(0, barY, width, barHeight);

    ctx.strokeStyle = "rgba(153, 27, 27, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, barY); ctx.lineTo(width, barY);
    ctx.moveTo(0, barY + barHeight); ctx.lineTo(width, barY + barHeight);
    ctx.stroke();

    ctx.save();
    const scale = 1.0 + (timeInClip % 4.5) * 0.03;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.font = "bold italic 26px serif";
    ctx.fillText("WASTED", 2, 2);

    ctx.fillStyle = "#b91c1c";
    ctx.fillText("WASTED", 0, 0);
    ctx.restore();

  } else if (name.includes('shocked')) {
    // SHOCKED REACTION CLIP
    const grad = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, width);
    grad.addColorStop(0, "#7c2d12");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(251, 146, 60, 0.12)";
    ctx.lineWidth = 2;
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12) {
      ctx.beginPath();
      ctx.moveTo(width / 2, height / 2);
      ctx.lineTo(
        width / 2 + Math.cos(angle) * width,
        height / 2 + Math.sin(angle) * width
      );
      ctx.stroke();
    }

    ctx.save();
    const pulse = 1.0 + Math.sin(timeInClip * 8) * 0.06;
    ctx.translate(width / 2, height / 2);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-12, -8, 10, 0, Math.PI * 2);
    ctx.arc(12, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(-12, -8, 3, 0, Math.PI * 2);
    ctx.arc(12, -8, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.ellipse(0, 12, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 12, 14, 10, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, 18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(-32, -25);
    ctx.bezierCurveTo(-38, -15, -28, -15, -32, -25);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("WHAT?!", width / 2, height - 15);
    ctx.fillText("WHAT?!", width / 2, height - 15);

  } else if (name.includes('boom')) {
    // VINE BOOM SFX
    const intensity = Math.max(0, 1.0 - timeInClip / 2.0);
    const shakeX = intensity * (Math.random() - 0.5) * 20;
    const shakeY = intensity * (Math.random() - 0.5) * 20;

    const grad = ctx.createRadialGradient(
      width / 2 + shakeX, height / 2 + shakeY, 5,
      width / 2, height / 2, width * 0.8
    );
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.4 * intensity})`);
    grad.addColorStop(1, "#000000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    const size = 28 + intensity * 15;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#000000";
    ctx.fillText("BOOM!", 3, 3);

    ctx.fillStyle = `rgba(251, 146, 60, ${0.4 + 0.6 * intensity})`;
    ctx.fillText("BOOM!", 0, 0);
    ctx.restore();

    ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * intensity})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, timeInClip * 120, 0, Math.PI * 2);
    ctx.stroke();

  } else if (name.includes('pipe')) {
    // METAL PIPE
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let y = 0; y < height; y += 15) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    const t = timeInClip;
    let pipeY = -40 + t * 180;
    let pipeX = width / 3 + t * 40;
    const ground = height - 35;
    let bounceCount = 0;

    if (pipeY > ground) {
      const cycle = Math.floor((pipeY - ground) / 30);
      bounceCount = cycle + 1;
      pipeY = ground - Math.abs(Math.cos(t * 8) * (40 / bounceCount));
    }

    const rotation = t * 4.5;

    ctx.save();
    ctx.translate(pipeX, pipeY);
    ctx.rotate(rotation);

    const pipeGrad = ctx.createLinearGradient(-35, -7, 35, 7);
    pipeGrad.addColorStop(0, "#94a3b8");
    pipeGrad.addColorStop(0.5, "#cbd5e1");
    pipeGrad.addColorStop(1, "#475569");
    ctx.fillStyle = pipeGrad;
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.roundRect(-40, -8, 80, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillRect(-35, -5, 70, 2);

    ctx.restore();

    if (t > 0.6) {
      const clangAlpha = Math.max(0, 1 - (t - 0.6) * 1.5);
      ctx.save();
      ctx.font = "bold italic 22px sans-serif";
      ctx.fillStyle = `rgba(148, 163, 184, ${clangAlpha})`;
      ctx.strokeStyle = `rgba(15, 23, 42, ${clangAlpha})`;
      ctx.lineWidth = 3;
      ctx.textAlign = "center";
      
      const bounceOffset = Math.sin(t * 20) * 4;
      ctx.strokeText("🔊 CLANG!!", width / 2, height / 2 + bounceOffset);
      ctx.fillText("🔊 CLANG!!", width / 2, height / 2 + bounceOffset);
      ctx.restore();
    }

  } else if (name.includes('laugh')) {
    // LAUGHTRACK
    const grad = ctx.createLinearGradient(0, height, 0, 0);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(1, "#020617");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const laughTexts = ["Hahaha!", "LOL!", "Hehehe!", "ROFL", "Hysteria!!", "Pfft-"];
    ctx.font = "bold italic 13px sans-serif";
    ctx.textAlign = "center";

    for (let i = 0; i < 6; i++) {
      const itemTime = (timeInClip + i * 0.8) % 4.0;
      const x = (width * 0.15) + ((i * 37 + 13) % (width * 0.7));
      const y = height - (itemTime * 65);
      const scale = 0.6 + Math.sin(itemTime * 3) * 0.4;
      const alpha = Math.max(0, 1 - itemTime / 3.5);

      if (y > 10) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
        ctx.strokeStyle = `rgba(0,0,0, ${alpha})`;
        ctx.lineWidth = 2.5;
        const txt = laughTexts[i % laughTexts.length];
        ctx.strokeText(txt, 0, 0);
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }
    }

    ctx.strokeStyle = "rgba(168, 85, 247, 0.12)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2 - 10, 25, 0, Math.PI * 2);
    ctx.stroke();

  } else {
    // DEFAULT CLIP OVERLAY
    const grad = ctx.createRadialGradient(width / 2, height / 2, 20, width / 2, height / 2, width);
    grad.addColorStop(0, "#111827");
    grad.addColorStop(1, "#030712");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(236, 72, 153, 0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    ctx.fillStyle = "rgba(236, 72, 153, 0.3)";
    for (let i = 0; i < 5; i++) {
      const px = (width / 2) + Math.cos(timeInClip + i) * (width / 3);
      const py = (height / 2) + Math.sin(timeInClip * 1.5 + i * 2) * (height / 3);
      ctx.beginPath();
      ctx.arc(px, py, 2 + i % 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#db2777";
    ctx.font = "bold italic 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`🎬 ADDITIONAL PROJECT MEDIA`, width / 2, height / 2 - 10);

    ctx.fillStyle = "#9ca3af";
    ctx.font = "10px monospace";
    ctx.fillText(`"${clipName}"`, width / 2, height / 2 + 12);
  }
};
