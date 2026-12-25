type SoundKey = 'honk' | 'hohoho' | 'gift' | 'score' | 'bird' | 'land' | 'music';

const SOUND_PATHS: Record<SoundKey, string> = {
  honk: '/audio/honk.mp3',
  hohoho: '/audio/hohoho.mp3',
  gift: '/audio/gift.mp3',
  score: '/audio/score.mp3',
  bird: '/audio/bird.mp3',
  land: '/audio/land.mp3',
  music: '/audio/music.mp3',
};

const SOUND_VOLUMES: Record<SoundKey, number> = {
  honk: 0.72,
  hohoho: 0.85,
  gift: 0.7,
  score: 0.68,
  bird: 0.72,
  land: 0.7,
  music: 0.34,
};

const MUSIC_BASE_VOLUME = SOUND_VOLUMES.music;
const MUSIC_MUFFLED_VOLUME = MUSIC_BASE_VOLUME * 0.6;
const MUSIC_CLEAR_FREQ = 20000;
const MUSIC_MUFFLED_FREQ = 600;
const MUSIC_RAMP_SECONDS = 0.5;

let isMutedState = false;
let musicAudio: HTMLAudioElement | null = null;
let musicShouldPlay = false;
let isMusicMuffled = false;
let musicCtx: AudioContext | null = null;
let musicSource: MediaElementAudioSourceNode | null = null;
let musicFilter: BiquadFilterNode | null = null;
let musicGain: GainNode | null = null;
let scoreFollowupTimer: number | null = null;
const preloaded: Partial<Record<SoundKey, HTMLAudioElement>> = {};

function ensurePreloaded(): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  (Object.keys(SOUND_PATHS) as SoundKey[]).forEach((key) => {
    if (preloaded[key]) return;
    const audio = new Audio(SOUND_PATHS[key]);
    audio.preload = 'auto';
    audio.setAttribute('playsinline', '');
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.volume = key === 'music' ? 1.0 : SOUND_VOLUMES[key];
    if (key === 'music') {
      audio.loop = true;
      musicAudio = audio;
    }
    preloaded[key] = audio;
  });
}

function ensureMusicGraph(): void {
  if (typeof window === 'undefined' || !musicAudio || musicSource) return;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    // Fallback if Web Audio API is unavailable
    musicAudio.volume = isMusicMuffled ? MUSIC_MUFFLED_VOLUME : MUSIC_BASE_VOLUME;
    return;
  }

  try {
    const ctx = new AudioCtx();
    const source = ctx.createMediaElementSource(musicAudio);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isMusicMuffled ? MUSIC_MUFFLED_FREQ : MUSIC_CLEAR_FREQ;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = isMusicMuffled ? MUSIC_MUFFLED_VOLUME : MUSIC_BASE_VOLUME;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    musicCtx = ctx;
    musicSource = source;
    musicFilter = filter;
    musicGain = gain;
    musicAudio.volume = 1.0;
  } catch {
    // Keep playback working even if graph creation fails
    musicAudio.volume = isMusicMuffled ? MUSIC_MUFFLED_VOLUME : MUSIC_BASE_VOLUME;
  }
}

function applyMusicFilter(muffled: boolean, immediate = false): void {
  isMusicMuffled = muffled;
  const targetFreq = muffled ? MUSIC_MUFFLED_FREQ : MUSIC_CLEAR_FREQ;
  const targetGain = muffled ? MUSIC_MUFFLED_VOLUME : MUSIC_BASE_VOLUME;

  if (musicCtx && musicFilter && musicGain) {
    const now = musicCtx.currentTime;
    const freqParam = musicFilter.frequency;
    const gainParam = musicGain.gain;

    freqParam.cancelScheduledValues(now);
    gainParam.cancelScheduledValues(now);

    if (immediate || musicCtx.state !== 'running') {
      freqParam.setValueAtTime(targetFreq, now);
      gainParam.setValueAtTime(targetGain, now);
    } else {
      const safeCurrentFreq = Math.max(20, freqParam.value || MUSIC_CLEAR_FREQ);
      freqParam.setValueAtTime(safeCurrentFreq, now);
      freqParam.exponentialRampToValueAtTime(targetFreq, now + MUSIC_RAMP_SECONDS);

      gainParam.setValueAtTime(gainParam.value, now);
      gainParam.linearRampToValueAtTime(targetGain, now + MUSIC_RAMP_SECONDS);
    }
  } else if (musicAudio) {
    musicAudio.volume = targetGain;
  }
}

/**
 * Smoothly muffles or unmuffles the background music (without restarting it).
 * Indoor SFX (gift, score) play on separate audio elements and stay crystal clear.
 */
export function setMusicMuffled(muffled: boolean, immediate = false): void {
  applyMusicFilter(muffled, immediate);
}

/**
 * Unlocks Web Audio & HTMLAudioElement playback synchronously inside a user
 * tap/click gesture (essential for iOS Safari so music & indoor lowpass muffling work).
 */
export function unlockAudioOnGesture(): void {
  ensurePreloaded();
  ensureMusicGraph();
  if (musicCtx) {
    if (musicCtx.state === 'suspended') {
      musicCtx.resume().catch(() => {});
    }
    try {
      const silentBuffer = musicCtx.createBuffer(1, 1, 22050);
      const src = musicCtx.createBufferSource();
      src.buffer = silentBuffer;
      src.connect(musicCtx.destination);
      src.start(0);
    } catch {
      // Ignore silent buffer errors
    }
  }
  applyMusicFilter(isMusicMuffled, true);
  if (musicAudio && !isMutedState) {
    musicAudio.muted = false;
    const p = musicAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }
}

// Preload all 7 audio assets immediately in the browser
ensurePreloaded();

function playSfx(key: Exclude<SoundKey, 'music'>, volumeMultiplier = 1): void {
  if (isMutedState || typeof window === 'undefined' || typeof Audio === 'undefined') return;
  ensurePreloaded();

  const template = preloaded[key];
  if (!template) return;

  try {
    const instance = template.cloneNode(true) as HTMLAudioElement;
    instance.volume = Math.min(1, Math.max(0, SOUND_VOLUMES[key] * volumeMultiplier));
    const p = instance.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Ignore browser autoplay restrictions before user interaction
      });
    }
  } catch {
    // Ignore playback errors
  }
}

export function setAudioMuted(muted: boolean): void {
  isMutedState = muted;
  ensurePreloaded();
  if (musicAudio) {
    musicAudio.muted = muted;
    if (muted) {
      musicAudio.pause();
    } else if (musicShouldPlay) {
      ensureMusicGraph();
      if (musicCtx && musicCtx.state === 'suspended') {
        musicCtx.resume().catch(() => {});
      }
      applyMusicFilter(isMusicMuffled, true);
      const p = musicAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }
  }
}

export function startJingleBells(): void {
  ensurePreloaded();
  musicShouldPlay = true;
  if (isMutedState || !musicAudio) return;
  ensureMusicGraph();
  if (musicCtx && musicCtx.state === 'suspended') {
    musicCtx.resume().catch(() => {});
  }
  musicAudio.muted = false;
  if (musicAudio.paused) {
    const p = musicAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }
}

export function stopJingleBells(): void {
  musicShouldPlay = false;
  if (musicAudio && !musicAudio.paused) {
    musicAudio.pause();
  }
}

export function playBirdChirp(): void {
  playSfx('bird');
}

export function playSnowAlert(): void {
  playSfx('honk', 0.45);
}

export function playBellChime(): void {
  playSfx('honk');
}

export function playHoHoHo(): void {
  playSfx('hohoho');
}

export function playLandSfx(): void {
  playSfx('land');
}

export function playGiftPlacedSfx(): void {
  if (scoreFollowupTimer !== null) {
    window.clearTimeout(scoreFollowupTimer);
    scoreFollowupTimer = null;
  }
  playSfx('gift');
  scoreFollowupTimer = window.setTimeout(() => {
    scoreFollowupTimer = null;
    playSfx('score');
  }, 450);
}

export function playGiftCatch(): void {
  playSfx('score');
}

export function playHitThud(): void {
  playSfx('bird', 0.65);
}
