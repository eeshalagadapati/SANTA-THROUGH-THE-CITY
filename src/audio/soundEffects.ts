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

let isMutedState = false;
let musicAudio: HTMLAudioElement | null = null;
let musicShouldPlay = false;
let scoreFollowupTimer: number | null = null;
const preloaded: Partial<Record<SoundKey, HTMLAudioElement>> = {};

function ensurePreloaded(): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  (Object.keys(SOUND_PATHS) as SoundKey[]).forEach((key) => {
    if (preloaded[key]) return;
    const audio = new Audio(SOUND_PATHS[key]);
    audio.preload = 'auto';
    audio.volume = SOUND_VOLUMES[key];
    if (key === 'music') {
      audio.loop = true;
      musicAudio = audio;
    }
    preloaded[key] = audio;
  });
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
