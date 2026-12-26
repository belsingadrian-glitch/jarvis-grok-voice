// @ts-nocheck
// Spoken replies through Grok text-to-speech (xAI Voice), kept apart from whichever brain wrote the words.
// Checked against the official guide on 2026-12-26:
//   https://docs.x.ai/developers/model-capabilities/audio/text-to-speech
//   POST https://api.grok.com/v1/tts          raw audio (REST, one utterance)
//   wss://api.grok.com/v1/tts                 streaming (text.delta / text.done → audio.delta / audio.done)
//   GET  https://api.grok.com/v1/api-key      key check, no speech
//   GET  https://api.grok.com/v1/tts/voices   built-in voices
// PCM at 24 kHz is signed 16-bit little-endian mono (audio/pcm), which is what the overlay already plays.
// The chat brain is not called from here. The key is the caller's (the secret store's `grok-tts` entry).
// api.x.ai is the same service; the documented host is api.grok.com.

export const GROK_API = 'https://api.grok.com';
export const GROK_TTS = `${GROK_API}/v1/tts`;
export const GROK_SECRET = 'grok-tts';
// One synthesis endpoint. This is not a chat model id, so a brain change never retargets the mouth.
export const GROK_MODEL = 'grok-tts';
export const GROK_MODELS = [GROK_MODEL];
export const GROK_RATE = 24000;
export const GROK_CODEC = 'pcm';
export const GROK_DEFAULT_VOICE = 'leo';
export const GROK_DEFAULT_LANGUAGE = 'en';
export const GROK_MAX_CHARS = 60_000;
export const GROK_SPEED_MIN = 0.7;
export const GROK_SPEED_MAX = 1.5;

// Tone notes from the Text to Speech guide (Voices). Ids are case-insensitive on the wire; we send them lowercase.
export const GROK_VOICES = [
  ['altair', 'Elegant, premium'],
  ['ara', 'Warm, friendly'],
  ['atlas', 'Confident, commanding'],
  ['aurora', 'Serene, radiant'],
  ['carina', 'Soft, soothing'],
  ['castor', 'Easygoing'],
  ['celeste', 'Reassuring'],
  ['cosmo', 'Bright, curious'],
  ['eve', 'Energetic, British'],
  ['helios', 'Upbeat'],
  ['helix', 'Bold, dynamic'],
  ['iris', 'Friendly, upbeat'],
  ['kepler', 'Inventive'],
  ['leo', 'Authoritative, British'],
  ['liora', 'Calm, luminous'],
  ['lumen', 'Warm, articulate'],
  ['luna', 'Gentle'],
  ['lux', 'Grounded, calm'],
  ['naksh', 'Thoughtful'],
  ['orion', 'Cinematic'],
  ['perseus', 'Strong, confident'],
  ['rex', 'Confident, clear'],
  ['rigel', 'Precise, professional'],
  ['sal', 'Smooth, balanced'],
  ['sirius', 'Playful'],
  ['ursa', 'Warm, steady'],
  ['zagan', 'Dramatic'],
  ['zenith', 'Sharp, focused'],
].map(([id, tone]) => ({ id, tone }));

// Each look's Grok voice until the user picks another. Jarvis speaks as Leo (authoritative British).
export const GROK_LOOK_VOICES = {
  jarvis: 'leo', glayos: 'zenith', ultren: 'zagan', sarah: 'ara', adrian: 'rex', rita: 'sal',
};

// BCP-47 codes the guide lists. `auto` detects. Swedish is not in the list, so it is left to `auto`.
export const GROK_LANGUAGES = [
  'auto', 'en', 'ar-EG', 'ar-SA', 'ar-AE', 'bn', 'zh', 'fr', 'de', 'hi', 'id', 'it', 'ja', 'ko',
  'pt-BR', 'pt-PT', 'ru', 'es-MX', 'es-ES', 'tr', 'vi',
];
const LANGUAGE_SET = new Set(GROK_LANGUAGES.map((c) => c.toLowerCase()));

/** A language code the TTS API will accept. Unknown codes, including Swedish, become `auto`. */
export function grokLanguage(code) {
  if (code == null || code === '') return GROK_DEFAULT_LANGUAGE;
  const norm = String(code).trim().replace('_', '-');
  if (!norm) return GROK_DEFAULT_LANGUAGE;
  const lower = norm.toLowerCase();
  if (lower === 'auto') return 'auto';
  if (LANGUAGE_SET.has(lower)) return GROK_LANGUAGES.find((c) => c.toLowerCase() === lower);
  const primary = lower.split('-')[0];
  if (primary === 'en') return 'en';
  if (primary === 'zh') return 'zh';
  if (LANGUAGE_SET.has(primary)) return GROK_LANGUAGES.find((c) => c.toLowerCase() === primary);
  return 'auto';
}

export const clampSpeed = (speed) => {
  const n = Number(speed);
  if (!Number.isFinite(n)) return 1;
  return Math.min(GROK_SPEED_MAX, Math.max(GROK_SPEED_MIN, n));
};

// Fish-style cues ([warm], [chuckling]) would be read aloud. Map the ones Grok performs; drop the rest.
// Inline tags and wrapping tags are the ones in the guide's Speech tags section.
const INLINE = {
  laughing: '[laugh]', chuckling: '[chuckle]', giggling: '[giggle]', sobbing: '[cry]', 'crying loudly': '[cry]',
  sighing: '[sigh]', gasping: '[breath]', panting: '[breath]', yawning: '[breath]', break: '[pause]', 'long-break': '[long-pause]',
  'audience laughing': '[laugh]', 'background laughter': '[laugh]', 'crowd laughing': '[laugh]',
};
const WRAP = {
  whispering: 'whisper', 'soft tone': 'soft', shouting: 'loud', screaming: 'loud', 'in a hurry tone': 'fast', emphasis: 'emphasis',
  calm: 'soft', gentle: 'soft', soothing: 'soft', warm: 'soft', caring: 'soft', kind: 'soft', reassuring: 'soft', tender: 'soft',
  excited: 'fast', enthusiastic: 'fast', urgent: 'fast', upbeat: 'fast', cheerful: 'fast',
};
const GROK_INLINE = new Set(['laugh', 'chuckle', 'giggle', 'cry', 'sigh', 'breath', 'pause', 'long-pause', 'tsk', 'tongue-click', 'lip-smack', 'inhale', 'exhale', 'hum-tune']);
const CUE_WORD = /^[a-z]+(?:[ ,-]+[a-z]+){0,3}$/;
const cueKind = (inner) => {
  const words = String(inner).toLowerCase().trim().replace(/^(?:slightly|very|extremely|a bit|a little|quietly|deeply)\s+/, '');
  const pick = (table) => table[words] ?? table[words.split(/\s+and\s+|,/)[0].trim()];
  if (Object.hasOwn(INLINE, words) || Object.hasOwn(INLINE, words.split(/\s+and\s+|,/)[0].trim())) return { inline: pick(INLINE) };
  if (Object.hasOwn(WRAP, words) || Object.hasOwn(WRAP, words.split(/\s+and\s+|,/)[0].trim())) return { wrap: pick(WRAP) };
  return null;
};

/** Fish cues in, Grok speech tags out. Brackets that are not cues (a draft's "[Landlord Name]") stay. */
export function mapCues(text) {
  let s = String(text ?? '');
  let wrap = null;
  const lead = s.match(/^\s*\[([a-z]+(?:[ ,-]+[a-z]+){0,3})\]\s*/);
  if (lead) {
    const kind = cueKind(lead[1]);
    s = s.slice(lead[0].length);
    if (kind?.wrap) wrap = kind.wrap;
    else if (kind?.inline) s = `${kind.inline} ${s}`;
  }
  s = s.replace(/\[([^\]]+)\]/g, (whole, inner) => {
    if (GROK_INLINE.has(String(inner).toLowerCase())) return whole;
    if (!CUE_WORD.test(inner)) return whole;
    const kind = cueKind(inner);
    if (!kind) return '';
    if (kind.inline) return ` ${kind.inline} `;
    if (!wrap) wrap = kind.wrap;
    return ' ';
  });
  s = s.replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(s.replace(/\[[^\]]*\]/g, ''))) return '';
  return wrap ? `<${wrap}>${s}</${wrap}>` : s;
}

/** REST body. `language` is required by the API. MP3 is the unary default; the live socket asks for PCM itself. */
export function speechRequest(text, {
  voice = GROK_DEFAULT_VOICE, language = GROK_DEFAULT_LANGUAGE, codec = 'mp3', sampleRate = GROK_RATE,
  bitRate = 128000, speed = 1,
} = {}) {
  const output_format = { codec, sample_rate: sampleRate };
  if (codec === 'mp3') output_format.bit_rate = bitRate;
  const body = {
    text: String(text ?? '').slice(0, GROK_MAX_CHARS),
    voice_id: voice || GROK_DEFAULT_VOICE,
    language: grokLanguage(language),
    output_format,
  };
  if (speed !== 1) body.speed = clampSpeed(speed);
  return body;
}

/** Is the key good? Never throws. Same shape as fishAccount. Credit is not exposed by this endpoint. */
export async function grokAccount(key, { fetchImpl = fetch, timeout = 6000, api = GROK_API } = {}) {
  if (!key) return { ok: false, reason: 'key' };
  try {
    const r = await fetchImpl(`${api}/v1/api-key`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeout),
    });
    if (r.status === 401 || r.status === 403) return { ok: false, reason: 'key' };
    if (!r.ok) return { ok: false, reason: 'network' };
    return { ok: true, credit: null };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

const wsBase = (api) => api.replace(/^http/, 'ws');

/** Streaming socket URL. Query values are checked by the server before the upgrade. */
export function grokSocketUrl({ api = GROK_API, voice = GROK_DEFAULT_VOICE, language = GROK_DEFAULT_LANGUAGE, rate = GROK_RATE, codec = GROK_CODEC } = {}) {
  const u = new URL('/v1/tts', wsBase(api));
  u.searchParams.set('language', grokLanguage(language));
  u.searchParams.set('voice', voice || GROK_DEFAULT_VOICE);
  u.searchParams.set('codec', codec);
  u.searchParams.set('sample_rate', String(rate));
  return u.toString();
}

const failError = (message, status) => Object.assign(new Error(message), status ? { status } : {});

/**
 * One reply's voice, the same shape as FishVoice. say() as sentences arrive, then end(). abort() stops at once.
 * onAudio(Uint8Array) gets PCM (whole 16-bit samples); onEnd() after audio.done; onError(err) instead, with err.heard.
 */
export class GrokVoice {
  constructor({
    key, voice = GROK_DEFAULT_VOICE, model = GROK_MODEL, language = GROK_DEFAULT_LANGUAGE, rate = GROK_RATE,
    api = GROK_API, WebSocketImpl = globalThis.WebSocket, onAudio, onEnd, onError, openTimeout = 8000, audioTimeout = 12000,
  }) {
    Object.assign(this, { key, voice, model, rate, api, WebSocketImpl, onAudio, onEnd, onError, openTimeout, audioTimeout });
    this.language = grokLanguage(language);
    this.queue = [];
    this.state = 'new'; // new → opening → open → done
    this.ending = false;
    this.heard = false;
    this.said = 0;
    this.odd = null;
    this.timer = null;
  }

  open() {
    if (this.state !== 'new') return this;
    this.state = 'opening';
    let ws;
    try {
      ws = new this.WebSocketImpl(grokSocketUrl({ api: this.api, voice: this.voice, language: this.language, rate: this.rate }), {
        headers: { Authorization: `Bearer ${this.key}` },
      });
    } catch (e) {
      return this.fail(failError(`Grok: ${e.message || 'could not open the voice'}`)), this;
    }
    this.ws = ws;
    this.arm(this.openTimeout, 'Grok took too long to connect');
    ws.onopen = () => {
      if (this.state === 'done') return;
      this.state = 'open';
      this.clear();
      for (const m of this.queue.splice(0)) ws.send(m);
      if (this.ending) this.arm(this.audioTimeout, 'Grok stopped sending audio');
    };
    ws.onmessage = (e) => {
      if (this.state === 'done' || typeof e.data !== 'string') return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'audio.delta' && m.delta) {
        const pcm = this.whole(Buffer.from(m.delta, 'base64'));
        if (!pcm.length) return;
        this.heard = true;
        if (this.ending) this.arm(this.audioTimeout, 'Grok stopped sending audio'); else this.clear();
        this.onAudio?.(pcm);
      } else if (m.type === 'audio.done') {
        if (!this.heard) return this.fail(failError('Grok sent no audio'));
        this.finish();
      } else if (m.type === 'error') {
        const message = String(m.message ?? 'error').slice(0, 240);
        const status = /unauthor|api key/i.test(message) ? 401 : undefined;
        this.fail(failError(`Grok: ${message}`, status));
      }
    };
    ws.onerror = () => this.fail(failError(this.heard ? 'Grok connection dropped' : 'Could not reach Grok'));
    ws.onclose = () => { if (this.state !== 'done') this.fail(failError(this.state === 'opening' ? 'Could not reach Grok' : 'Grok closed the connection')); };
    return this;
  }

  send(msg) {
    const raw = JSON.stringify(msg);
    if (this.state === 'open' && this.ws?.readyState === 1) this.ws.send(raw);
    else this.queue.push(raw);
  }

  say(text) {
    if (this.state === 'done' || this.ending) return;
    const spoken = mapCues(text);
    if (!spoken) return;
    if (this.state === 'new') this.open();
    this.said++;
    const piece = spoken.endsWith(' ') ? spoken : `${spoken} `;
    // Deltas are capped at 60,000 characters. A sentence is far smaller; a long one is split.
    for (let i = 0; i < piece.length; i += GROK_MAX_CHARS) this.send({ type: 'text.delta', delta: piece.slice(i, i + GROK_MAX_CHARS) });
  }

  end() {
    if (this.state === 'done' || this.ending) return;
    if (!this.said) return this.close(), this.onEnd?.();
    this.ending = true;
    this.send({ type: 'text.done' });
    if (this.state === 'open') this.arm(this.audioTimeout, 'Grok stopped sending audio');
  }

  abort() {
    if (this.state === 'open') { try { this.ws?.send(JSON.stringify({ type: 'text.clear' })); } catch { /* already closing */ } }
    this.close();
  }

  // A socket opened ahead of its reply takes the reply's callbacks. False once it has closed.
  rebind({ onAudio, onEnd, onError }) {
    if (this.state === 'done') return false;
    Object.assign(this, { onAudio, onEnd, onError });
    return true;
  }

  whole(b) {
    if (this.odd != null) { b = Buffer.concat([Buffer.from([this.odd]), b]); this.odd = null; }
    if (b.length % 2) { this.odd = b[b.length - 1]; b = b.subarray(0, b.length - 1); }
    return b;
  }

  arm(ms, why) { this.clear(); this.timer = setTimeout(() => this.fail(failError(why)), ms); }
  clear() { clearTimeout(this.timer); this.timer = null; }

  close() {
    if (this.state === 'done') return;
    this.state = 'done';
    this.clear();
    this.queue.length = 0;
    try { this.ws?.close(); } catch { /* already closed */ }
  }

  finish() { if (this.state === 'done') return; this.close(); this.onEnd?.(); }

  fail(err) {
    if (this.state === 'done') return;
    this.close();
    err.heard = this.heard;
    this.onError?.(err);
  }
}
