import { Track, Clip, FairUseConfig, ProjectSettings } from '../types';

export const INITIAL_TRACKS: Track[] = [
  { id: 'track-composite-vid', type: 'composite-video', label: 'Video 1: Composite Video (Webcam + PiP Show)', isMuted: false, isSoloed: false, volume: 1.0 },
  { id: 'track-combined-aud', type: 'combined-audio', label: 'Audio 1: Combined Sound (Show + Reactor Room)', isMuted: false, isSoloed: false, volume: 0.8 },
  { id: 'track-clean-voice', type: 'clean-voice', label: 'Audio 2: Clean Reactor Mic (Isolated)', isMuted: false, isSoloed: false, volume: 1.0 },
];

export const INITIAL_CLIPS: Clip[] = [
  // Composite Video Clips (which contain both reactor webcam and pip show)
  // Some segments are unmasked (TV Show visible), some are blacked out (masked with blackout/copyright card overlay!)
  { id: 'clip-composite-vid-1', trackId: 'track-composite-vid', startTime: 0, duration: 35, sourceStart: 0, name: 'Composite Intro & Setup', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-composite-vid-2', trackId: 'track-composite-vid', startTime: 35, duration: 30, sourceStart: 35, name: '[Blackout Mask] Fringe Portal Climax', isBlackout: true, fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-composite-vid-3', trackId: 'track-composite-vid', startTime: 65, duration: 55, sourceStart: 65, name: 'Composite Discussion', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-composite-vid-4', trackId: 'track-composite-vid', startTime: 120, duration: 25, sourceStart: 120, name: '[Blackout] Portal Reveal Climax', isBlackout: true, fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-composite-vid-5', trackId: 'track-composite-vid', startTime: 145, duration: 35, sourceStart: 145, name: 'Episode Outro & Final Reaction', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },

  // Combined Sound clips (which contains both show music and reactor room audio). Slices match the video.
  // During copyright sections, the combined sound is muted (or lowered), while the clean reactor mic remains active!
  { id: 'clip-combined-aud-1', trackId: 'track-combined-aud', startTime: 0, duration: 35, sourceStart: 0, name: 'Combined Show & Room Audio', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-combined-aud-2', trackId: 'track-combined-aud', startTime: 35, duration: 30, sourceStart: 35, name: '[Muted] Combined Show Audio (Copyright Mute)', isMutedSegment: true, fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-combined-aud-3', trackId: 'track-combined-aud', startTime: 65, duration: 55, sourceStart: 65, name: 'Combined Show & Room Audio', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-combined-aud-4', trackId: 'track-combined-aud', startTime: 120, duration: 25, sourceStart: 120, name: '[Muted] Combined Show Audio (Copyright Mute)', isMutedSegment: true, fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
  { id: 'clip-combined-aud-5', trackId: 'track-combined-aud', startTime: 145, duration: 35, sourceStart: 145, name: 'Combined Show & Room Audio', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },

  // Clean Reactor Mic Voice Only - Completely safe from copyright, continuous, playing at full volume!
  { id: 'clip-clean-voice-1', trackId: 'track-clean-voice', startTime: 0, duration: 180, sourceStart: 0, name: 'Reactor Clean Mic (Unmuted & Safe)', fadeInDuration: 0, fadeOutDuration: 0, volume: 1.0 },
];

export const DEFAULT_FAIR_USE: FairUseConfig = {
  timerStartSeconds: 0,
  timerEnabled: true,
  timerFormat: 'MM:SS:CC',
  onlyCountWhenShowActive: true, // Awesome feature: Pause timer when blackout/mute protects us!
  warningThresholdSeconds: 15, // Low warning for demo, easily customizable
  maxConsecutiveSeconds: 20, // Continuous un-blacked show footage limit for demo
};

export const DEFAULT_SETTINGS: ProjectSettings = {
  name: "Fringe Reaction Episode 8",
  showTitle: "FRINGE 5x08",
  layout: "vegas-reactor-side",
  timelineDuration: 180, // 3 minutes total
  blackoutBox: {
    x: 65,
    y: 15,
    width: 30,
    height: 25,
  },
  snappingEnabled: true,
  autoRippleEnabled: false,
  aspectRatio: "youtube",
  targetResolution: "1080p",
  renderRegionEnabled: false,
  renderRegionStart: 15,
  renderRegionEnd: 120,
};

// Subtitles for the TV Show based on timestamp
export const SHOW_SUBTITLES = [
  { start: 0, end: 5, text: "I have led you here to this place." },
  { start: 8, end: 12, text: "The universe is collapsing on its own axis." },
  { start: 16, end: 20, text: "We must activate the beacon before the Observers find us." },
  { start: 25, end: 32, text: "If we fail... there will be no tomorrow." },
  { start: 35, end: 40, text: "[Beacon Sound Droning - PORTAL CHARGING]" },
  { start: 42, end: 55, text: "[STRICT COPYRIGHT MATERIAL ACTIVE - HIGH INTENSITY PORTAL ANIMATION]" },
  { start: 58, end: 64, text: "It's working! Walter, the coordinates are holding!" },
  { start: 68, end: 74, text: "But the electromagnetic feedback is too strong!" },
  { start: 80, end: 85, text: "We need another stabilization node." },
  { start: 90, end: 95, text: "I can't lose her again, Peter. Not like this." },
  { start: 102, end: 110, text: "We do what we always do. We solve it together." },
  { start: 115, end: 119, text: "Watch out! They are breaching the perimeter!" },
  { start: 120, end: 135, text: "[CRITICAL SHOW REVEAL - COPYRIGHT PROTECTION ACTIVE]" },
  { start: 140, end: 150, text: "She's safe. It's over... we did it." },
  { start: 155, end: 165, text: "But at what cost? Look at the sky." },
  { start: 170, end: 178, text: "[Fringe Theme Outro Music Plays]" },
];

// Reactor commentary based on timestamp
export const REACTOR_COMMENTARY = [
  { start: 1, end: 4, text: "Oh my god, guys! Fringe 5x08 is finally here!" },
  { start: 5, end: 9, text: "I'm so nervous. The last episode left off on such a cliffhanger." },
  { start: 10, end: 14, text: "Walter looks absolutely terrified, look at his hands." },
  { start: 16, end: 21, text: "Wait, beacon? Are they going back to the machine?!" },
  { start: 26, end: 30, text: "No way! Is he serious right now?!" },
  { start: 35, end: 42, text: "Omg! The visual effects here are amazing! (Screams slightly)" },
  { start: 43, end: 48, text: "Wait, I have to black out this reveal so Youtube doesn't strike me!" },
  { start: 49, end: 54, text: "Look at her face! She is shocked!" },
  { start: 58, end: 62, text: "Phew, okay, we're back. Walter is a genius, I swear." },
  { start: 65, end: 70, text: "Wait, what did he say about electromagnetic feedback?" },
  { start: 72, end: 78, text: "Oh no... the machine is overloading. Please don't let Peter die!" },
  { start: 81, end: 87, text: "Look at the seahorse graphic on the top. I love this show's iconography." },
  { start: 91, end: 97, text: "Walter is being so emotional... his bond with Peter makes me cry." },
  { start: 101, end: 106, text: "Yes! 'Solve it together!' Let's go Team Fringe!" },
  { start: 112, end: 118, text: "Wait, what's that sound? Are the Observers here already?!" },
  { start: 120, end: 128, text: "WHAT IS THAT?! Omg, the portal opened! (Muted show video blackout)" },
  { start: 130, end: 138, text: "This is insane! The portal is completely white! My mind is blown!" },
  { start: 141, end: 146, text: "Omg they survived! Thank goodness!" },
  { start: 148, end: 153, text: "Wait, Olivia is crying? Why is she crying?" },
  { start: 156, end: 164, text: "Look at the sky... is that... a rift? Oh no, the timeline is splitting!" },
  { start: 166, end: 172, text: "What an ending! Next episode is going to be crazy. Let me know in the comments!" },
  { start: 173, end: 180, text: "Don't forget to subscribe! Thanks for watching!" }
];

export function getSubtitleAt(time: number): string {
  const sub = SHOW_SUBTITLES.find(s => time >= s.start && time <= s.end);
  return sub ? sub.text : "";
}

export function getReactorCommentAt(time: number): string {
  const com = REACTOR_COMMENTARY.find(c => time >= c.start && time <= c.end);
  return com ? com.text : "";
}

// Draw the custom TV Show frame
export function drawShowVideo(
  ctx: CanvasRenderingContext2D,
  time: number,
  width: number,
  height: number,
  isBlackout: boolean
) {
  if (isBlackout) {
    // Fill black
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    // Draw blackout border and alert
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, width - 10, height - 10);

    // Hatch pattern
    ctx.fillStyle = "rgba(239, 68, 68, 0.05)";
    for (let i = 0; i < width + height; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - height, height);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.1)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⚠️ COPYRIGHT BLACKOUT ACTIVE", width / 2, height / 2 - 15);

    ctx.fillStyle = "#9ca3af";
    ctx.font = "11px monospace";
    ctx.fillText("[Show Video Muted & Blacked Out]", width / 2, height / 2 + 15);
    return;
  }

  // Draw sci-fi show
  // Background gradient
  const grad = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, width);
  grad.addColorStop(0, "#082f49"); // deep cyan
  grad.addColorStop(1, "#020617"); // very dark slate
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Draw some grids/scanner lines to look futuristic
  ctx.strokeStyle = "rgba(6, 182, 212, 0.15)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw a central glowing portal that spins
  const pulse = Math.sin(time * 3) * 15 + 60;
  const rotation = time * 0.5;

  ctx.save();
  ctx.translate(width / 2, height / 2 - 20);
  ctx.rotate(rotation);

  // Outer ring
  ctx.strokeStyle = "#06b6d4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, pulse, 0, Math.PI * 2);
  ctx.stroke();

  // Innermost core
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(0, 0, pulse * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Spiral arms
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(pulse * 0.5, pulse * 0.2, pulse, 0);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Scanning lines overlay
  ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
  for (let y = 0; y < height; y += 4) {
    if (Math.floor(y + time * 10) % 8 === 0) {
      ctx.fillRect(0, y, width, 2);
    }
  }

  // Sci-fi UI frames
  ctx.strokeStyle = "#0891b2";
  ctx.lineWidth = 1;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Crosshairs
  ctx.beginPath();
  ctx.moveTo(width / 2 - 10, height / 2 - 20);
  ctx.lineTo(width / 2 + 10, height / 2 - 20);
  ctx.moveTo(width / 2, height / 2 - 30);
  ctx.lineTo(width / 2, height / 2 - 10);
  ctx.strokeStyle = "rgba(239, 68, 68, 0.4)";
  ctx.stroke();

  // Show status
  ctx.fillStyle = "#06b6d4";
  ctx.font = "9px monospace";
  ctx.textAlign = "left";
  ctx.fillText("REC ● [PLAY]", 18, 25);
  ctx.textAlign = "right";
  ctx.fillText(`BEACON_SIG: ${Math.floor(80 + Math.sin(time) * 15)}%`, width - 18, 25);
  ctx.fillText(`SEC: ${time.toFixed(1)}s`, width - 18, height - 18);

  // Subtitles
  const subtitle = getSubtitleAt(time);
  if (subtitle) {
    // Draw subtitle background box for readability
    ctx.textAlign = "center";
    ctx.font = "13px sans-serif";
    const subWidth = ctx.measureText(subtitle).width;

    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(width / 2 - subWidth / 2 - 8, height - 42, subWidth + 16, 22);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(subtitle, width / 2, height - 26);
  }
}

// Draw the Reactor Webcam frame
export function drawReactorVideo(
  ctx: CanvasRenderingContext2D,
  time: number,
  width: number,
  height: number,
  showIsActive: boolean
) {
  // Background - Bedroom setup with LED strip
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#1e1b4b"); // deep purple/indigo
  grad.addColorStop(1, "#0f172a"); // dark slate
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // LED Strip glow on the wall behind
  const ledGlow = Math.sin(time * 2) * 20 + 40;
  ctx.fillStyle = `rgba(236, 72, 153, ${0.1 + (ledGlow / 300)})`; // Pink glow
  ctx.beginPath();
  ctx.arc(width / 2, 40, 100, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(168, 85, 247, ${0.1 + (ledGlow / 300)})`; // Purple glow
  ctx.beginPath();
  ctx.arc(40, height / 2, 80, 0, Math.PI * 2);
  ctx.fill();

  // Draw sound dampening foam panels on the wall (triangles)
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  for (let i = 0; i < width; i += 50) {
    ctx.fillRect(i, 10, 40, 40);
  }

  // Draw professional gaming chair (backrest)
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(width / 2 - 45, height);
  ctx.lineTo(width / 2 - 35, height - 130);
  ctx.quadraticCurveTo(width / 2 - 30, height - 150, width / 2 - 10, height - 150);
  ctx.lineTo(width / 2 + 10, height - 150);
  ctx.quadraticCurveTo(width / 2 + 30, height - 150, width / 2 + 35, height - 130);
  ctx.lineTo(width / 2 + 45, height);
  ctx.fill();

  // Chair neon trim
  ctx.strokeStyle = "#ec4899"; // Pink trim
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 35, height);
  ctx.lineTo(width / 2 - 27, height - 125);
  ctx.quadraticCurveTo(width / 2 - 25, height - 140, width / 2 - 5, height - 140);
  ctx.lineTo(width / 2 + 5, height - 140);
  ctx.quadraticCurveTo(width / 2 + 25, height - 140, width / 2 + 27, height - 125);
  ctx.lineTo(width / 2 + 35, height);
  ctx.stroke();

  // Draw Headrest pillow
  ctx.fillStyle = "#030712";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 25, height - 140, 50, 25, 8);
  ctx.fill();

  // Draw Reactor character!
  // Head / Neck
  ctx.fillStyle = "#fbcfe8"; // Neck skin
  ctx.fillRect(width / 2 - 10, height - 70, 20, 20);

  // Shoulders / Shirt
  ctx.fillStyle = "#1f2937"; // Charcoal t-shirt
  ctx.beginPath();
  ctx.moveTo(width / 2 - 40, height);
  ctx.quadraticCurveTo(width / 2 - 30, height - 55, width / 2 - 15, height - 52);
  ctx.lineTo(width / 2 + 15, height - 52);
  ctx.quadraticCurveTo(width / 2 + 30, height - 55, width / 2 + 40, height);
  ctx.closePath();
  ctx.fill();

  // Silver chain necklace
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(width / 2, height - 51, 12, 0, Math.PI);
  ctx.stroke();

  // Face
  ctx.fillStyle = "#fbcfe8"; // Peach-pink skin
  ctx.beginPath();
  ctx.arc(width / 2, height - 76, 22, 0, Math.PI * 2);
  ctx.fill();

  // Hair (Brown, with bangs, framing her face)
  ctx.fillStyle = "#451a03"; // Dark brown
  ctx.beginPath();
  ctx.arc(width / 2, height - 80, 24, Math.PI, 0); // Hair dome
  ctx.fill();

  // Side hair bangs hanging down
  ctx.beginPath();
  ctx.moveTo(width / 2 - 24, height - 80);
  ctx.quadraticCurveTo(width / 2 - 25, height - 55, width / 2 - 18, height - 50);
  ctx.lineTo(width / 2 - 14, height - 70);
  ctx.lineTo(width / 2, height - 85);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width / 2 + 24, height - 80);
  ctx.quadraticCurveTo(width / 2 + 25, height - 55, width / 2 + 18, height - 50);
  ctx.lineTo(width / 2 + 14, height - 70);
  ctx.lineTo(width / 2, height - 85);
  ctx.closePath();
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = "#270c00";
  ctx.lineWidth = 2;
  const reactState = Math.floor(time / 15) % 3; // Cycle emotional state

  ctx.beginPath();
  if (reactState === 0) {
    // Normal / Focus
    ctx.moveTo(width / 2 - 15, height - 82);
    ctx.lineTo(width / 2 - 5, height - 81);
    ctx.moveTo(width / 2 + 5, height - 81);
    ctx.lineTo(width / 2 + 15, height - 82);
  } else if (reactState === 1 && showIsActive) {
    // Shocked / Raised
    ctx.moveTo(width / 2 - 15, height - 85);
    ctx.quadraticCurveTo(width / 2 - 10, height - 88, width / 2 - 5, height - 85);
    ctx.moveTo(width / 2 + 5, height - 85);
    ctx.quadraticCurveTo(width / 2 + 10, height - 88, width / 2 + 15, height - 85);
  } else {
    // Sad / Pensive (when show is blacked out!)
    ctx.moveTo(width / 2 - 15, height - 80);
    ctx.lineTo(width / 2 - 5, height - 82);
    ctx.moveTo(width / 2 + 5, height - 82);
    ctx.lineTo(width / 2 + 15, height - 80);
  }
  ctx.stroke();

  // Eyes (Blinking every 4 seconds)
  const isBlinking = Math.floor(time) % 4 === 0 && (time % 1) < 0.15;
  ctx.fillStyle = "#1e293b";
  if (isBlinking) {
    ctx.strokeStyle = "#270c00";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 14, height - 77);
    ctx.lineTo(width / 2 - 6, height - 77);
    ctx.moveTo(width / 2 + 6, height - 77);
    ctx.lineTo(width / 2 + 14, height - 77);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(width / 2 - 10, height - 77, 2.5, 0, Math.PI * 2);
    ctx.arc(width / 2 + 10, height - 77, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye highlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(width / 2 - 11, height - 78, 0.8, 0, Math.PI * 2);
    ctx.arc(width / 2 + 9, height - 78, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth - Opens and closes according to her commentary speech
  const comment = getReactorCommentAt(time);
  const isSpeaking = !!comment;
  const mouthOpen = isSpeaking ? Math.abs(Math.sin(time * 12)) * 6 : 1;

  ctx.fillStyle = "#be123c"; // Lip outline
  ctx.beginPath();
  if (mouthOpen > 1) {
    ctx.arc(width / 2, height - 68, mouthOpen * 0.7, 0, Math.PI, false);
    ctx.fill();
  } else {
    // Smile / Line
    ctx.strokeStyle = "#9f1239";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 6, height - 68);
    ctx.quadraticCurveTo(width / 2, height - 66, width / 2 + 6, height - 68);
    ctx.stroke();
  }

  // Headset microphone and earcups
  ctx.fillStyle = "#020617";
  // Left earcup
  ctx.beginPath();
  ctx.roundRect(width / 2 - 27, height - 83, 6, 16, 3);
  ctx.fill();
  // Right earcup
  ctx.beginPath();
  ctx.roundRect(width / 2 + 21, height - 83, 6, 16, 3);
  ctx.fill();
  // Headband
  ctx.strokeStyle = "#020617";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width / 2, height - 84, 24, Math.PI, 0);
  ctx.stroke();

  // Mic boom arm reaching her mouth from left earcup
  ctx.strokeStyle = "#020617";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 24, height - 75);
  ctx.quadraticCurveTo(width / 2 - 18, height - 67, width / 2 - 7, height - 69);
  ctx.stroke();
  // Yellow foam windshield on mic
  ctx.fillStyle = "#eab308";
  ctx.beginPath();
  ctx.arc(width / 2 - 7, height - 69, 3, 0, Math.PI * 2);
  ctx.fill();

  // Large Studio Mic in Foreground on an arm! (Matches screenshot)
  ctx.save();
  ctx.translate(width / 2 - 25, height - 15);
  // Mic Stand / Shockmount
  ctx.strokeStyle = "rgba(100, 116, 139, 0.9)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-15, 30);
  ctx.lineTo(-5, -5);
  ctx.stroke();

  // Shockmount ring
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-5, -5, 12, 0, Math.PI * 2);
  ctx.stroke();

  // Microphone body (black capsule)
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(-9, -15, 8, 20, 3);
  ctx.fill();

  // Mic mesh grid (top half)
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.roundRect(-9, -24, 8, 9, 2);
  ctx.fill();

  // Pop filter badge / logo (like screenshot)
  ctx.fillStyle = "#eab308"; // Fire symbol yellow
  ctx.beginPath();
  ctx.arc(-5, -12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Speech bubble if speaking
  if (isSpeaking) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 4;

    const textWidth = ctx.measureText(comment).width;
    const bubbleWidth = Math.max(120, textWidth + 20);

    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#db2777"; // Hot pink border for speaker bubble
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.roundRect(width / 2 - bubbleWidth / 2, 10, bubbleWidth, 38, 8);
    ctx.fill();
    ctx.stroke();

    // Small arrow pointing down to head
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.moveTo(width / 2 - 6, 48);
    ctx.lineTo(width / 2 + 6, 48);
    ctx.lineTo(width / 2, 54);
    ctx.closePath();
    ctx.fill();

    // Draw outline for arrow
    ctx.strokeStyle = "#db2777";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 6, 48);
    ctx.lineTo(width / 2, 54);
    ctx.lineTo(width / 2 + 6, 48);
    ctx.stroke();

    // Text
    ctx.shadowBlur = 0; // Disable shadow for text
    ctx.fillStyle = "#fdf2f8";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Multi-line wrap if too wide
    if (textWidth > bubbleWidth - 15) {
      const words = comment.split(" ");
      let line1 = "";
      let line2 = "";
      for (let i = 0; i < words.length; i++) {
        if (ctx.measureText(line1 + " " + words[i]).width < bubbleWidth - 15) {
          line1 += (line1 ? " " : "") + words[i];
        } else {
          line2 += (line2 ? " " : "") + words[i];
        }
      }
      ctx.fillText(line1, width / 2, 22);
      ctx.fillText(line2, width / 2, 34);
    } else {
      ctx.fillText(comment, width / 2, 29);
    }

    ctx.restore();
  }

  // Camera Overlay HUD info
  ctx.fillStyle = "rgba(236, 72, 153, 0.7)";
  ctx.font = "bold 8px monospace";
  ctx.textAlign = "left";
  ctx.fillText("CAM_02 [REAC_REC]", 8, 12);
  ctx.textAlign = "right";
  ctx.fillText("1080p 60FPS", width - 8, 12);
}

export function getAccumulatedShowTime(time: number, clips: Clip[]) {
  let total = 0;
  const showClips = clips.filter(c => c.trackId === 'track-composite-vid' && !c.isBlackout);
  for (const clip of showClips) {
    if (time >= clip.startTime) {
      const activeDuration = Math.min(clip.duration, time - clip.startTime);
      total += activeDuration;
    }
  }
  return total;
}

