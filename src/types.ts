export type TrackType = 'composite-video' | 'combined-audio' | 'clean-voice';

export interface Track {
  id: string;
  type: TrackType;
  label: string;
  isMuted: boolean;
  isSoloed: boolean;
  volume: number; // 0.0 to 1.0
}

export interface Clip {
  id: string;
  trackId: string;
  startTime: number; // Time in seconds on the timeline
  duration: number; // Duration in seconds
  sourceStart: number; // Offset in source file in seconds
  name: string;
  isBlackout?: boolean; // For show-video clips: represents whether copyright blackout is active
  isMutedSegment?: boolean; // For show-audio: represents whether this segment is muted
  fadeInDuration?: number; // Fade in duration in seconds
  fadeOutDuration?: number; // Fade out duration in seconds
  volume?: number; // Individual clip section volume/gain (0.0 to 1.0)
  hasVoiceFilter?: boolean; // Applied on an individual section to remove background music
}

export interface FairUseConfig {
  timerStartSeconds: number;
  timerEnabled: boolean;
  timerFormat: 'MM:SS:CC' | 'HH:MM:SS' | 'SS:CC'; // CC is centiseconds
  onlyCountWhenShowActive: boolean; // Only count up when the TV show video is NOT blacked out and NOT muted
  warningThresholdSeconds: number; // E.g., 600 seconds (10 minutes)
  maxConsecutiveSeconds: number; // E.g., 30 seconds of continuous show footage before copyright warning
}

export interface ProjectSettings {
  name: string;
  showTitle: string; // e.g. "FRINGE 5x08"
  layout: 'vegas-reactor-side' | 'classic-pip' | 'split-50-50';
  timelineDuration: number; // Total length of timeline in seconds (default e.g. 900 seconds = 15 minutes)
  blackoutBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  timerBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  snappingEnabled?: boolean;
  autoRippleEnabled?: boolean;
  aspectRatio?: 'youtube' | 'tiktok';
  targetResolution?: '1080p' | '720p' | '2k' | '4k';
  renderRegionEnabled?: boolean;
  renderRegionStart?: number;
  renderRegionEnd?: number;
}

export interface MediaSource {
  id: string;
  name: string;
  type: 'video' | 'audio';
  url: string; // Object URL for imported file or "mock" for synthesized media
  duration: number;
  file?: File;
}
