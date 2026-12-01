// Local TTS Reader - voice choice, shared by background.js (Chrome speaks there),
// content.js (Firefox speaks in the page) and popup.js (settings).
// Only function declarations here: the file may be injected into a page more than once.

// "he-IL" -> "he". CLD reports Hebrew as "iw".
function baseLang(l) {
  const b = (l || "").toLowerCase().split(/[-_]/)[0];
  return b === "iw" ? "he" : b;
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Chat author from a message's text, e.g. "4:26 UnDadFeated: Stock price..." -> "UnDadFeated",
// "@StevenAnthony-v2r if you want peace" -> "@StevenAnthony-v2r". null if none found.
function speakerOf(text) {
  const t = (text || "").trim();
  const at = t.match(/^@[\w.-]{2,40}/);
  if (at) return at[0].toLowerCase();
  const named = t.match(/^(?:\d{1,2}:\d{2}(?::\d{2})?\s*(?:[AP]M)?\s+)?([^:\s][^:]{0,39}?):\s/i);
  return named ? named[1].trim().toLowerCase() : null;
}

/**
 * Pick a voice for one part of the text.
 * voices: [{ name, lang }]  (local voices only)
 * s: settings { voiceName, autoLang, langVoices: { he: "Microsoft Asaf", ... }, chatVoices }
 * lang: detected base language or null; speaker: chat author or null
 * Returns { voice, pitch, missing } - missing = detected language without an installed voice.
 */
function resolveVoice(voices, s, lang, speaker) {
  if (!voices.length) return { voice: null, pitch: 1, missing: null };
  const byName = (n) => voices.find((v) => v.name === n);
  const preferred = byName(s.voiceName);
  const fallback = preferred || voices.find((v) => baseLang(v.lang) === "en") || voices[0];

  let target = s.autoLang && lang ? lang : baseLang(fallback.lang);
  let pool = voices.filter((v) => baseLang(v.lang) === target);
  let missing = null;
  if (!pool.length) {
    missing = target;
    target = baseLang(fallback.lang);
    pool = voices.filter((v) => baseLang(v.lang) === target);
  }

  // The voice chosen for this language in settings, else the default voice if it fits, else the first.
  const chosen = byName((s.langVoices || {})[target]);
  let voice =
    (chosen && pool.includes(chosen) && chosen) ||
    (preferred && pool.includes(preferred) && preferred) ||
    pool[0] ||
    fallback;

  // Live chat: each user gets their own voice (from this language's voices) and pitch,
  // the same every time, so you can tell users apart even with one installed voice.
  let pitch = 1;
  if (s.chatVoices && speaker) {
    const h = hashString(speaker);
    const start = pool.indexOf(voice);
    voice = pool[(start + (h % pool.length)) % pool.length] || voice;
    pitch = [1, 0.85, 1.15, 0.92, 1.08, 0.8, 1.2][(h >>> 8) % 7];
  }
  return { voice, pitch, missing };
}
