import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLACEHOLDER_KEY = 'your_key_here';

/**
 * Loads ELEVENLABS_API_KEY from the project root .env file into process.env
 * (without overwriting an already-set environment variable).
 * Node scripts only — never import from src/ or frontend code.
 */
function loadDotEnv() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const envPath = path.resolve(scriptDir, '..', '.env');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    if (key in process.env) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

export function getElevenLabsApiKey() {
  loadDotEnv();
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();

  if (!apiKey || apiKey === PLACEHOLDER_KEY) {
    console.error(
      'Error: ELEVENLABS_API_KEY is missing or still set to the placeholder ("your_key_here").\n' +
        'Set a valid key in .env at the project root (without a VITE_ prefix) and try again.'
    );
    process.exit(1);
  }

  return apiKey;
}

// Allow running directly as a quick check: `node scripts/load-elevenlabs-env.mjs`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  getElevenLabsApiKey();
  console.log('ELEVENLABS_API_KEY is configured.');
}
