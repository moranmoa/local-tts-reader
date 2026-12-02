// Demo-only stand-in for the chrome.* extension API, so the real extension files can run in a
// normal page: demo/index.html holds a "hub"; the popup, the background and the web page each
// run in their own frame and talk through it. chrome.tts is mapped to the top window's
// speechSynthesis, so the extension takes its Chrome path. Not part of the extension build.
(() => {
  const role = document.currentScript?.dataset.role || "popup"; // popup | bg | content
  const hub =
    (window.top && window.top.__ttsHub) ||
    (window.opener && window.opener.top && window.opener.top.__ttsHub);
  if (!hub) {
    console.warn("Local TTS demo: open /demo/ to run this page.");
    return;
  }
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const TAB = { id: 1, index: 0 };

  // Deliver a message to listeners; resolves with the first sendResponse / returned promise.
  function deliver(listeners, msg, sender) {
    return new Promise((resolve, reject) => {
      if (!listeners.length) return reject(new Error("Could not establish connection. Receiving end does not exist."));
      let done = false, waiting = false;
      const sendResponse = (r) => { if (!done) { done = true; resolve(clone(r)); } };
      for (const fn of listeners) {
        const ret = fn(clone(msg), sender, sendResponse);
        if (ret === true) waiting = true;
        else if (ret && typeof ret.then === "function") { waiting = true; ret.then(sendResponse, () => sendResponse(undefined)); }
      }
      if (!waiting && !done) resolve(undefined);
    });
  }

  function area(name) {
    const store = hub.storage[name];
    return {
      async get(keys) {
        if (keys == null) return clone(store);
        if (typeof keys === "string") return clone({ [keys]: store[keys] });
        if (Array.isArray(keys)) return clone(Object.fromEntries(keys.map((k) => [k, store[k]])));
        const out = {};
        for (const [k, def] of Object.entries(keys)) out[k] = k in store ? store[k] : def;
        return clone(out);
      },
      async set(obj) {
        const changes = {};
        for (const [k, v] of Object.entries(obj)) {
          changes[k] = { oldValue: clone(store[k]), newValue: clone(v) };
          store[k] = clone(v);
        }
        for (const fn of hub.storageListeners) { try { fn(clone(changes), name); } catch (_) {} }
      },
    };
  }

  const stub = { addListener() {} };
  window.chrome = {
    runtime: {
      sendMessage: (msg) =>
        deliver(hub.listeners.bg, msg, role === "content" ? { tab: clone(TAB), frameId: 0 } : {}),
      onMessage: { addListener: (fn) => hub.listeners[role === "bg" ? "bg" : role === "content" ? "content" : "popup"].push(fn) },
      onInstalled: stub,
      getURL: (p) => location.origin + "/" + p,
      getManifest: () => {
        const x = new XMLHttpRequest();
        x.open("GET", "/manifest.json", false);
        x.send();
        return JSON.parse(x.responseText);
      },
      getPlatformInfo: async () => ({ os: /Mac/.test(navigator.platform) ? "mac" : /Linux/.test(navigator.platform) ? "linux" : "win" }),
    },
    tabs: {
      query: async () => [clone(TAB)],
      getCurrent: async () => ({ id: 99, index: 1 }),
      create: async (o) => { window.top.open(o.url, "_blank"); return { id: 99 }; },
      sendMessage: (tabId, msg) => deliver(hub.listeners.content, msg, { id: "local-tts-reader" }),
      onUpdated: stub,
      onRemoved: stub,
    },
    scripting: {
      async executeScript({ files, func, args = [] }) {
        const page = hub.pageWindow();
        if (!page) throw new Error("Cannot access contents of the page");
        if (files) {
          for (const f of files) {
            if (page.__ttsLoaded?.[f]) continue;
            await new Promise((ok, fail) => {
              const s = page.document.createElement("script");
              s.src = "/" + f;
              s.onload = ok;
              s.onerror = () => fail(new Error("load " + f));
              page.document.head.append(s);
            });
            (page.__ttsLoaded ||= {})[f] = true;
          }
          return [{ result: undefined, frameId: 0 }];
        }
        const fn = page.eval("(" + func.toString() + ")");
        return [{ result: clone(await fn(...args)), frameId: 0 }];
      },
    },
    storage: {
      sync: area("sync"),
      local: area("local"),
      session: area("session"),
      onChanged: { addListener: (fn) => hub.storageListeners.push(fn) },
    },
    i18n: { detectLanguage: async () => ({ isReliable: false, languages: [] }) },
    tts: makeTts(),
  };

  // chrome.tts stand-in. Speech goes through the top window: Chromium lets a frame speak only
  // after the user clicked in it (or in a frame inside it), and the top window gets every click.
  function makeTts() {
    const synth = window.top.speechSynthesis;
    const Utter = window.top.SpeechSynthesisUtterance;
    const voicesLoaded = () =>
      synth.getVoices().length
        ? Promise.resolve()
        : new Promise((r) => { synth.addEventListener("voiceschanged", r, { once: true }); setTimeout(r, 3000); });
    return {
      getVoices(cb) {
        voicesLoaded().then(() =>
          cb(synth.getVoices().map((v) => ({ voiceName: v.name, lang: v.lang, remote: !v.localService })))
        );
      },
      speak(text, o = {}) {
        if (!o.enqueue) synth.cancel();
        const u = new Utter(text);
        const v = synth.getVoices().find((x) => x.name === o.voiceName);
        if (v) { u.voice = v; u.lang = v.lang; }
        if (o.rate) u.rate = o.rate;
        if (o.volume != null) u.volume = o.volume;
        if (o.pitch) u.pitch = o.pitch;
        const ev = (type) => { try { o.onEvent?.({ type }); } catch (_) {} };
        u.onstart = () => ev("start");
        u.onend = () => ev("end");
        u.onerror = (e) => ev(e.error === "interrupted" || e.error === "canceled" ? "interrupted" : "error");
        synth.speak(u);
      },
      stop() { synth.cancel(); },
      isSpeaking: async () => synth.speaking,
    };
  }
})();
