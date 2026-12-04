// Local TTS Reader - content script (injected on demand into all frames).
// Handles the "Read section" element picker and live watching of the picked element.

(() => {
  if (window.__localTtsReaderLoaded) return;
  window.__localTtsReaderLoaded = true;

  const ext = globalThis.browser || globalThis.chrome;
  const ACCENT = "#e91e63";
  let picker = null;
  let watcher = null;

  const send = (msg) => ext.runtime.sendMessage(msg).catch(() => {});
  const textOf = (node) =>
    (node.nodeType === Node.TEXT_NODE ? node.textContent : node.innerText || node.textContent || "")
      .replace(/\s+/g, " ")
      .trim();

  // ---------------- picker ----------------
  // First, a chat found on the page is suggested (highlighted with the toolbar); Enter or
  // "✓ Read this" confirms it, a click on the page switches to picking by hand.
  // Desktop: hover highlights, click reads, ↑/↓ parent/child, Esc cancels.
  // Touch (Firefox for Android): tap highlights, then use the toolbar buttons.
  // With several frames (e.g. YouTube chat iframe) only the frame in use shows its UI.

  const frameToken = Math.random().toString(36).slice(2);

  function startPick(liveOnlyNew) {
    cancelPick();

    const box = document.createElement("div");
    Object.assign(box.style, {
      position: "fixed", zIndex: "2147483647", pointerEvents: "none",
      border: `2px solid ${ACCENT}`, background: "rgba(233,30,99,0.12)",
      borderRadius: "3px", display: "none", boxSizing: "border-box",
    });
    const label = document.createElement("div");
    Object.assign(label.style, {
      position: "fixed", zIndex: "2147483647", pointerEvents: "none",
      background: ACCENT, color: "#fff", font: "12px/1.4 system-ui, sans-serif",
      padding: "3px 6px", borderRadius: "3px", maxWidth: "90vw",
      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "none",
    });

    // Toolbar lives in a shadow root so page CSS can't restyle it.
    const bar = document.createElement("div");
    Object.assign(bar.style, {
      position: "fixed", zIndex: "2147483647", left: "0", right: "0", bottom: "16px",
      display: "none", pointerEvents: "none", // only the bar inside takes clicks
    });
    const shadow = bar.attachShadow({ mode: "closed" });
    // Built with DOM APIs, no HTML strings.
    const style = document.createElement("style");
    style.textContent = `
      :host { display: flex; justify-content: center; }
      .bar { pointer-events: auto; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 8px;
             background: #202124; border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,.35);
             font: 14px/1.2 system-ui, sans-serif; max-width: 92vw; }
      button { all: unset; cursor: pointer; padding: 10px 12px; border-radius: 6px;
               background: #3c3d41; color: #fff; white-space: nowrap; }
      button.read { background: ${ACCENT}; }
      button:disabled { opacity: .4; cursor: default; }`;
    const barInner = document.createElement("div");
    barInner.className = "bar";
    for (const [act, text] of [["deselect", "◌ Deselect"], ["parent", "▲ Parent"], ["child", "▼ Child"], ["read", "✓ Read this"], ["cancel", "✕ Cancel"]]) {
      const b = document.createElement("button");
      b.dataset.act = act;
      b.textContent = text;
      if (act === "read") b.className = "read";
      barInner.append(b);
    }
    shadow.append(style, barInner);
    document.documentElement.append(box, label, bar);

    const state = { box, label, bar, current: null, history: [], liveOnlyNew, touch: false, suggest: false, leftSuggest: false };
    const childBtn = shadow.querySelector('[data-act="child"]');
    const deselectBtn = shadow.querySelector('[data-act="deselect"]');
    // Deselect only with a mouse: it lets the highlight follow the pointer again. On touch,
    // tapping another part of the page already does that.
    const coarse = matchMedia("(pointer: coarse)").matches;

    const describe = (el) => {
      let s = el.tagName.toLowerCase();
      if (el.id) s += "#" + el.id;
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
      if (cls) s += "." + cls;
      return s;
    };

    const hideUi = () => {
      state.current = null;
      box.style.display = label.style.display = bar.style.display = "none";
    };

    const highlight = (el) => {
      if (!el) return hideUi();
      if (!state.current) send({ type: "pickFrame", token: frameToken, leftSuggest: !state.suggest }); // this frame is now in use
      state.current = el;
      const r = el.getBoundingClientRect();
      Object.assign(box.style, { display: "block", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      label.textContent = state.suggest
        ? (state.touch || coarse
            ? "Chat found  —  tap ✓ Read this, or tap another part of the page"
            : "Chat found  —  Enter or ✓ Read this to confirm · Deselect or click the page to pick another · Esc: cancel")
        : state.touch
          ? `${describe(el)}  —  use the buttons below`
          : `${describe(el)}  —  ↑ bigger area · ↓ smaller · click: read · Esc: cancel`;
      label.style.display = "block";
      label.style.left = Math.max(0, r.left) + "px";
      label.style.top = (r.top > 24 ? r.top - 22 : Math.min(r.bottom + 2, innerHeight - 22)) + "px";
      // Toolbar for touch, and for a suggestion (the highlight then doesn't follow the mouse).
      // Otherwise, with a mouse, moving to the toolbar would re-highlight the page.
      bar.style.display = state.touch || state.suggest ? "flex" : "none";
      childBtn.disabled = !state.history.length;
      deselectBtn.style.display = state.suggest && !state.touch && !coarse ? "" : "none";
    };

    const toParent = () => {
      const p = state.current?.parentElement;
      if (p && state.current !== document.body && p !== document.documentElement) {
        state.history.push(state.current);
        highlight(p);
      }
    };
    const toChild = () => { if (state.history.length) highlight(state.history.pop()); };
    // Leave the suggestion: nothing highlighted, and the mouse highlights again in every frame.
    const deselect = () => {
      state.suggest = false;
      state.history = [];
      hideUi();
      send({ type: "pickFrame", token: frameToken, leftSuggest: true });
    };

    shadow.addEventListener("click", (e) => {
      const act = e.target.closest?.("button")?.dataset.act;
      if (act === "parent") toParent();
      else if (act === "child") toChild();
      else if (act === "read" && state.current) choose(state.current);
      else if (act === "cancel") cancelPick();
      else if (act === "deselect") deselect();
    });

    const ours = (e) => e.target === bar || e.target === box || e.target === label;
    const block = (e) => {
      if (ours(e)) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    };

    const onMove = (e) => {
      if (state.suggest || state.touch || ours(e) || !(e.target instanceof Element)) return;
      if (e.target !== state.current) { state.history = []; highlight(e.target); }
    };
    const onPointerDown = (e) => {
      if (ours(e)) return;
      block(e);
      state.touch = e.pointerType === "touch" || e.pointerType === "pen";
      if (state.suggest) {
        // a click on the page = "not this one": pick by hand from here
        state.suggest = false;
        state.leftSuggest = true;
        if (e.target instanceof Element) { state.history = []; highlight(e.target); }
        return;
      }
      if (state.touch && e.target instanceof Element) { state.history = []; highlight(e.target); }
    };
    const onClick = (e) => {
      if (ours(e)) return;
      block(e);
      if (state.leftSuggest) { state.leftSuggest = false; return; } // that click only left the suggestion
      if (!state.touch && state.current) choose(state.current); // touch: tap only highlights
    };
    const onTouchStart = (e) => { if (!ours(e)) e.stopPropagation(); }; // keep page scrolling
    // Apply a picker key in this frame. Returns false if this frame has no highlight.
    const applyKey = (key) => {
      if (key === "Escape") { cancelPick(); return true; }
      if (!state.current) return false;
      if (key === "ArrowUp") toParent();
      else if (key === "ArrowDown") toChild();
      else if (key === "Enter") choose(state.current);
      return true;
    };
    // While picking, these keys never reach the page (e.g. YouTube would change the
    // player volume). Keyboard focus is often in another frame than the highlight
    // (YouTube chat is an iframe), so keys are forwarded to the frame that has it.
    const onKey = (e) => {
      if (!PICK_KEYS.includes(e.key)) return;
      block(e);
      if (e.key === "Escape") send({ type: "pickKey", key: "Escape" }); // cancel in every frame
      if (!applyKey(e.key)) send({ type: "pickKey", key: e.key });
    };
    const onScroll = () => state.current && highlight(state.current);

    state.listeners = [
      ["mousemove", onMove], ["pointerdown", onPointerDown], ["click", onClick], ["keydown", onKey],
      ["mousedown", block], ["mouseup", block], ["pointerup", block],
      ["touchstart", onTouchStart], ["touchend", block],
      ["scroll", onScroll],
    ];
    for (const [t, fn] of state.listeners) window.addEventListener(t, fn, { capture: true, passive: false });
    state.hideUi = hideUi;
    state.applyKey = applyKey;
    picker = state;

    // Offer this frame's best chat candidate; the background shows the best one of all frames.
    const found = findChatCandidate();
    if (found) {
      state.suggestEl = found.el;
      send({ type: "pickCandidate", token: frameToken, score: found.score });
    }
    state.showSuggestion = () => {
      if (!state.suggestEl?.isConnected) return;
      state.suggestEl.scrollIntoView?.({ block: "nearest" });
      state.suggest = true;
      state.history = [];
      highlight(state.suggestEl);
    };
  }

  // ---------------- chat detection ----------------
  // Known chat lists first, then ARIA roles chats use, then any scrolling list of many similar
  // short items inside something named chat / comment / message.
  const CHAT_SELECTORS = [
    ['[data-test-selector="chat-scrollable-area__message-container"]', 100], // Twitch
    [".chat-scrollable-area__message-container", 100], // Twitch
    ["yt-live-chat-item-list-renderer #items", 100], // YouTube live chat (iframe)
    ["#chatroom-messages", 90], // Kick
    ["#chat-history-list", 90], // Rumble
    ["#chat-items", 90], // Bilibili live
    ["#chat_area", 90], // SOOP (AfreecaTV)
    ['[class*="live_chatting_list_wrapper"]', 90], // Chzzk
    ['[data-e2e="chat-room"] [class*="ItemContainer" i]', 85], // TikTok LIVE
    ['[class*="chat-list" i][class*="scroll" i]', 80], // Trovo and others
    ['[role="log"]', 70],
    ['[aria-live="polite"][class*="chat" i], [aria-live="polite"][id*="chat" i]', 65],
  ];
  const CHAT_HINT = /chat|comment|message|messages|live/i;

  function isShown(el) {
    const r = el.getBoundingClientRect();
    return r.width > 60 && r.height > 60;
  }

  function hintOf(el) {
    for (let n = el, i = 0; n && n !== document.body && i < 5; n = n.parentElement, i++) {
      const id = n.id || "";
      const cls = typeof n.className === "string" ? n.className : "";
      const extra = (n.getAttribute("data-e2e") || "") + " " + (n.getAttribute("aria-label") || "") + " " + (n.getAttribute("data-testid") || "");
      if (CHAT_HINT.test(id + " " + cls + " " + extra)) return true;
    }
    return false;
  }

  function scrollsNearby(el) {
    for (let n = el, i = 0; n && n !== document.body && i < 4; n = n.parentElement, i++) {
      if (n.scrollHeight > n.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
    }
    return false;
  }

  // Chat messages are siblings that look alike (same tag and first class) and are short.
  function messageScore(el) {
    const kids = [...el.children].filter((c) => !/^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName));
    if (kids.length < 5) return 0;
    const sig = (c) => c.tagName + "." + (typeof c.className === "string" ? c.className.trim().split(/s+/)[0] : "");
    const counts = new Map();
    for (const c of kids) counts.set(sig(c), (counts.get(sig(c)) || 0) + 1);
    const same = Math.max(...counts.values()) / kids.length;
    if (same < 0.6) return 0;
    const avg = kids.reduce((n, c) => n + (c.textContent || "").trim().length, 0) / kids.length;
    if (avg < 2 || avg > 400) return 0;
    return kids.length;
  }

  function findChatCandidate() {
    for (const [sel, score] of CHAT_SELECTORS) {
      let el = null;
      try { el = [...document.querySelectorAll(sel)].find(isShown); } catch (_) {}
      if (el) return { el, score };
    }
    let best = null;
    for (const el of document.querySelectorAll("div, ul, ol, section")) {
      if (el.childElementCount < 5 || !hintOf(el) || !isShown(el)) continue;
      const n = messageScore(el);
      if (!n) continue;
      const score = scrollsNearby(el) ? 50 : 40;
      if (!best || score > best.score || (score === best.score && n > best.n)) best = { el, n, score };
    }
    return best ? { el: best.el, score: best.score } : null;
  }

  // The background chose the best candidate of all frames. That frame shows it; in every frame
  // the mouse then stops highlighting until a click (YouTube's chat is an iframe, so moving
  // over the rest of the page would otherwise take the highlight away from it).
  function onPickSuggest(token) {
    if (!picker) return;
    if (token === frameToken) picker.showSuggestion();
    else picker.suggest = true;
  }

  function cancelPick() {
    if (!picker) return;
    for (const [t, fn] of picker.listeners) window.removeEventListener(t, fn, { capture: true });
    picker.box.remove();
    picker.label.remove();
    picker.bar.remove();
    picker = null;
  }

  // Another frame started being used: hide this frame's highlight and toolbar.
  // If that was a click away from the suggestion, the mouse highlights here again too.
  function onPickFrame(token, leftSuggest) {
    if (!picker || token === frameToken) return;
    picker.hideUi();
    if (leftSuggest) picker.suggest = false;
  }

  const PICK_KEYS = ["ArrowUp", "ArrowDown", "Enter", "Escape"];

  // A key pressed in another frame: only the frame with a highlight acts on it.
  function onPickKey(key) {
    if (picker) picker.applyKey(key);
  }

  function choose(el) {
    const liveOnlyNew = picker.liveOnlyNew;
    cancelPick();
    send({ type: "picked" });
    startWatch(el, liveOnlyNew);
  }

  // ---------------- watcher ----------------

  function startWatch(el, liveOnlyNew) {
    stopWatch();

    const prevOutline = el.style.outline;
    const prevOffset = el.style.outlineOffset;
    el.style.outline = `2px dashed ${ACCENT}`;
    el.style.outlineOffset = "-2px";

    if (!liveOnlyNew) send({ type: "speak", texts: [textOf(el)], mode: "replace" });

    const seen = new WeakSet();
    let queue = [];
    let timer = null;

    // Frameworks (YouTube, Twitch) often insert an empty element and fill it a moment later,
    // so collect added nodes and read them after a short delay.
    const flush = () => {
      timer = null;
      const nodes = queue.filter((n) => n.isConnected && el.contains(n));
      queue = [];
      // keep only top-most nodes of this batch
      const roots = nodes.filter((n) => !nodes.some((o) => o !== n && o.contains(n)));
      const texts = [];
      for (const n of roots) {
        // skip if this node, or an ancestor inside the section, was already read
        let p = n, done = false;
        while (p && p !== el) { if (seen.has(p)) { done = true; break; } p = p.parentNode; }
        if (done) continue;
        seen.add(n);
        const t = textOf(n);
        if (t) texts.push(t); // DOM order = chat order (newest last)
      }
      // The backlog setting decides how many of the newest waiting messages are kept.
      if (texts.length) send({ type: "speak", texts, mode: "live" });
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const n of m.addedNodes) {
          if (n.nodeType === Node.ELEMENT_NODE || (n.nodeType === Node.TEXT_NODE && n.textContent.trim())) {
            queue.push(n);
          }
        }
      }
      if (queue.length && !timer) timer = setTimeout(flush, 250);
    });
    observer.observe(el, { childList: true, subtree: true });

    watcher = {
      stop() {
        observer.disconnect();
        clearTimeout(timer);
        el.style.outline = prevOutline;
        el.style.outlineOffset = prevOffset;
      },
    };
  }

  function stopWatch() {
    if (watcher) { watcher.stop(); watcher = null; }
  }

  // ---------------- speech engine (Firefox) ----------------
  // Chrome speaks from the background with chrome.tts. Firefox has no chrome.tts, so the
  // top frame speaks one item at a time with speechSynthesis and reports "ttsItemEnd";
  // the player in background.js decides what comes next. Voice choice: voices.js.

  const speech = { token: null, timer: null };

  function pageVoices() {
    return speechSynthesis
      .getVoices()
      .filter((v) => v.localService)
      .map((v) => ({ name: v.name, lang: v.lang, v }));
  }

  function ttsStop() {
    speech.token = null;
    clearTimeout(speech.timer);
    speechSynthesis.cancel();
  }

  // Some browsers load the voice list a moment after the page: wait for it (max 1.5 s).
  function voicesReady() {
    if (pageVoices().length) return Promise.resolve();
    return new Promise((resolve) => {
      speechSynthesis.addEventListener("voiceschanged", resolve, { once: true });
      speechSynthesis.getVoices();
      setTimeout(resolve, 1500);
    });
  }

  // Parts are spoken one after another, with a short pause when the language changes.
  async function ttsItem({ parts, speaker, settings, token, gap }) {
    ttsStop();
    speech.token = token;
    await voicesReady();
    if (speech.token !== token) return; // stopped or replaced while waiting
    const voices = pageVoices();
    let i = 0;
    const speakNext = () => {
      if (speech.token !== token) return; // stopped or replaced meanwhile
      const part = parts[i];
      const { voice, pitch, missing } = resolveVoice(voices, settings, part.lang, speaker);
      if (missing) send({ type: "missingVoice", lang: missing });
      const u = new SpeechSynthesisUtterance(part.text);
      if (voice) { u.voice = voice.v; u.lang = voice.lang; }
      u.rate = settings.rate;
      u.volume = settings.volume;
      u.pitch = pitch;
      u.onend = u.onerror = () => {
        if (speech.token !== token) return;
        i++;
        if (i >= parts.length) {
          speech.token = null;
          send({ type: "ttsItemEnd", token });
          return;
        }
        speech.timer = setTimeout(speakNext, parts[i].lang !== parts[i - 1].lang ? gap || 0 : 0);
      };
      speechSynthesis.speak(u);
    };
    speakNext();
  }

  // ---------------- messages ----------------

  ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "startPick") { stopWatch(); startPick(msg.liveOnlyNew !== false); }
    else if (msg.type === "cancelPick") cancelPick();
    else if (msg.type === "pickFrame") onPickFrame(msg.token, msg.leftSuggest);
    else if (msg.type === "pickKey") onPickKey(msg.key);
    else if (msg.type === "pickSuggest") onPickSuggest(msg.token);
    else if (msg.type === "stopWatch") stopWatch();
    else if (msg.type === "ttsItem" && window === window.top) ttsItem(msg);
    else if (msg.type === "ttsStop" && window === window.top) ttsStop();
  });
})();
