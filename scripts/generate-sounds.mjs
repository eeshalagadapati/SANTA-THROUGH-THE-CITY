import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLACEHOLDER_KEY = 'your_key_here';
const ENDPOINT = 'https://api.elevenlabs.io/v1/sound-generation';

const SOUNDS = [
  {
    filename: 'honk.mp3',
    duration_seconds: 2,
    loop: false,
    text: 'bright punchy sleigh bell chime, two quick rings',
  },
  {
    filename: 'hohoho.mp3',
    duration_seconds: 2.5,
    loop: false,
    text: 'deep warm jolly Santa laughing "ho ho ho"',
  },
  {
    filename: 'gift.mp3',
    duration_seconds: 1.5,
    loop: false,
    text: 'magical sparkle and soft thud of a present',
  },
  {
    filename: 'score.mp3',
    duration_seconds: 1.5,
    loop: false,
    text: 'cheerful rising coin chime',
  },
  {
    filename: 'bird.mp3',
    duration_seconds: 1,
    loop: false,
    text: 'quick bird squawk and wing flap',
  },
  {
    filename: 'land.mp3',
    duration_seconds: 1.5,
    loop: false,
    text: 'sleigh settling on snow with jingling bells',
  },
  {
    filename: 'music.mp3',
    duration_seconds: 15,
    loop: true,
    text: 'festive sleigh-bell orchestra loop, no vocals',
  },
];

async function generateOne(apiKey, sound, modelId) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: sound.text,
      duration_seconds: sound.duration_seconds,
      loop: sound.loop,
      model_id: modelId,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    return { ok: false, status: response.status, errorBody };
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  return { ok: true, buffer };
}

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey || apiKey === PLACEHOLDER_KEY) {
    console.error(
      'Error: ELEVENLABS_API_KEY is missing or still set to the placeholder ("your_key_here").\n' +
      'Set your key in .env and run: node --env-file=.env scripts/generate-sounds.mjs'
    );
    process.exit(1);
  }

  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.resolve(scriptDir, '..', 'public', 'audio');
  fs.mkdirSync(outDir, { recursive: true });

  let failures = 0;

  for (const sound of SOUNDS) {
    const outPath = path.join(outDir, sound.filename);
    if (fs.existsSync(outPath)) {
      console.log(`Skipping existing file: ${sound.filename}`);
      continue;
    }

    console.log(`Generating ${sound.filename} (${sound.duration_seconds}s${sound.loop ? ', loop' : ''})...`);
    let result = await generateOne(apiKey, sound, 'eleven_text_to_sound_v3');

    if (!result.ok && sound.loop) {
      console.warn(
        `v3 failed for looped ${sound.filename} (status ${result.status}): ${result.errorBody}\nRetrying with eleven_text_to_sound_v2...`
      );
      result = await generateOne(apiKey, sound, 'eleven_text_to_sound_v2');
    }

    if (!result.ok) {
      console.error(`Failed ${sound.filename} — status ${result.status}: ${result.errorBody}`);
      failures++;
      continue;
    }

    fs.writeFileSync(outPath, result.buffer);
    console.log(`Saved ${sound.filename} (${result.buffer.length} bytes)`);
  }

  if (failures > 0) {
    console.error(`Completed with ${failures} error(s).`);
    process.exit(1);
  }

  console.log('All sounds ready in public/audio.');
}

main().catch((err) => {
  console.error('Unexpected error generating sounds:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
