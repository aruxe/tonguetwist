import { joinResults } from "./match.js";

const Engine = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const LOCALE = { sv: "sv-SE", en: "en-US" };

export const hasSpeech = Boolean(Engine);

/**
 * Asks for the microphone while the visitor's click is still fresh, then lets
 * go of it. Resolves to true when the browser can listen.
 */
export function askForMic(lang) {
  if (!Engine) return Promise.resolve(false);
  return new Promise((resolve) => {
    const rec = new Engine();
    rec.lang = LOCALE[lang];
    const done = (ok) => {
      clearTimeout(timer);
      rec.onstart = rec.onerror = null;
      try {
        rec.abort();
      } catch {
        // never started
      }
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), 20000);
    rec.onstart = () => done(true);
    rec.onerror = () => done(false);
    try {
      rec.start();
    } catch {
      done(false);
    }
  });
}

/**
 * Listens until stopped. onText(transcript, session) gets everything heard in
 * the current session; engines end sessions on silence, so a new one is started.
 */
export function listen(lang, { onText, onFail }) {
  let stopped = false;
  let session = 0;
  let quickEnds = 0;
  let rec;
  const fail = () => {
    if (stopped) return;
    stop();
    onFail();
  };
  const begin = () => {
    if (stopped) return;
    const startedAt = Date.now();
    const mine = ++session;
    rec = new Engine();
    rec.lang = LOCALE[lang];
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      if (stopped || mine !== session) return;
      onText(joinResults(Array.from(e.results, (r) => r[0].transcript)), mine);
    };
    rec.onerror = (e) => {
      if (!["no-speech", "aborted"].includes(e.error)) fail();
    };
    rec.onend = () => {
      if (stopped) return;
      quickEnds = Date.now() - startedAt < 500 ? quickEnds + 1 : 0;
      if (quickEnds > 5) return fail();
      setTimeout(begin, quickEnds * 150);
    };
    try {
      rec.start();
    } catch {
      fail();
    }
  };
  const stop = () => {
    stopped = true;
    try {
      rec?.abort();
    } catch {
      // already ended
    }
  };
  begin();
  return stop;
}

export function say(text, lang) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALE[lang];
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();
