# Local TTS Reader

A browser extension for **Firefox** and **Chrome** that reads text aloud using the voices installed on your device. It can read a selection, a whole page, or a section you pick, such as a live **Twitch** or **YouTube** chat that it keeps reading as new messages arrive.

All speech uses **local voices only**. No cloud TTS, no account, and nothing you read is sent anywhere.

![Reading a page](Screenshots/004.jpg)

## Install

- **Firefox** (desktop and Android): [Get it on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/local-tts-reader/)
- **Chrome** (and Brave, Opera): [Get it on the Chrome Web Store](https://chromewebstore.google.com/detail/inocimkdcpoahcnpjemnnmjbgabmcako)
- **Edge**: [Get it on Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/bckegjahfagoodfjiobkjadfbckfffcg)

## Features

- **Read selected text:** select text and click the toolbar icon, use the right-click menu, or press `Alt+Shift+R`.
- **Read the whole page:** ▶ Play with an empty box and nothing selected reads the main text of the page, paragraph by paragraph. If text is selected on the page, ▶ Play reads the selection (handy to hear it again after ✕ Clear).
- **Read section:** the chat on the page (Twitch, YouTube Live, Kick, or anything that looks like a chat) is found and highlighted automatically; press Enter or **✓ Read this** to confirm. Or pick any area by hand: hover it, use `↑` / `↓` to grow or shrink the highlight, and click. On touch screens, tap the area and use the **Parent** / **Read this** buttons.
- **Live chat mode:** only new messages are read as they arrive. When the chat is fast, a **backlog** setting keeps only the newest *N* waiting messages, so you stay current.
- **One box, one Play button:** paste text into the box and press **▶ Play** to read it, or leave the box empty and **▶ Play** reads the selected text, or the whole page if nothing is selected. While reading, the box shows the paragraphs: the current one is highlighted, click any paragraph to jump there, **⏮ / ⏭** go back or forward.
- **Open in a tab:** the **↗** button, a middle click on the toolbar icon in Firefox, or right-click the icon → *Open Local TTS Reader in a new tab* in Chrome opens the reader as a full page, handy for long pasted texts. Reading continues while you browse other tabs.
- **PDFs and protected pages** (where browsers do not allow extensions to run): paste the text into the box. Line breaks from PDFs are joined back into sentences.
- **▶ / ⏸** pauses and resumes; **✕ Clear** stops reading and clears the box.
- **A separate list per tab.** Tabs that read at the same time take turns on the single speech channel.
- **Automatic language detection** for each message, done offline. Mixed text such as an English username followed by a Hebrew message is read with a matching voice for each part.
- **Skip menus & navigation** (on by default): Read all leaves out menus, navigation bars and link lists. Turn it off if something you want is skipped.
- **Voice per language:** choose which installed voice reads each language. A short pause separates parts in different languages.
- **Live chat voices** (optional): each chat user gets their own voice and pitch, the same every time.
- **Settings** behind the ⚙ button: default voice, speed, volume, backlog.
- A **⚠** button tells you when a language has no installed voice and how to add one on Windows, macOS, Linux, Android and ChromeOS.

<p>
  <img src="Screenshots/006.jpg" alt="Reading a live Twitch chat" width="380">
  <img src="Screenshots/005.jpg" alt="Settings" width="380">
</p>

## Voices

The extension uses whatever voices your operating system provides:

| OS | Where to add voices |
|---|---|
| Windows | Settings → Time & language → Speech → Add voices |
| macOS | System Settings → Accessibility → Spoken Content → System voice → Manage Voices |
| Linux | Install `speech-dispatcher` with a voice engine, e.g. `sudo apt install speech-dispatcher espeak-ng` (RHVoice or Piper for more natural voices). Chrome on Linux may need `--enable-speech-dispatcher`. |
| Android | Settings → Text-to-speech |

Restart the browser after installing new voices.

## Keyboard shortcuts (desktop)

| Shortcut | Action |
|---|---|
| `Alt+Shift+R` | Read selected text |
| `Alt+Shift+X` | Stop |

## Build from source

Requires [Node.js](https://nodejs.org/). There are no dependencies.

```sh
node build.mjs
```

This creates the following files. Zips from older versions are deleted on each build.

- `dist/chrome/` and `dist/local-tts-reader-chrome-<version>.zip` for the Chrome Web Store
- `dist/firefox/` and `dist/local-tts-reader-firefox-<version>.zip` for addons.mozilla.org

**Try it without installing:**

- **Chrome:** go to `chrome://extensions`, turn on Developer mode, click **Load unpacked**, and select the project folder.
- **Firefox:** go to `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

## Privacy

Local TTS Reader does not collect, store, or transmit any personal data. Page text is processed only on your device and is spoken with local text-to-speech voices. The only data stored is your settings (voice, speed, volume, backlog), kept in the browser's extension storage.

**Why it asks for access to all websites:** so it can read any page you choose, including chats inside iframes such as YouTube live chat, and keep reading a picked chat as new messages arrive. Scripts run only after you click the extension.

## License

Copyright © 2026. All rights reserved.

## Try it without installing (demo)

```sh
node tools/dev-server.mjs
```

Then open http://localhost:8765/demo/ – the real popup, background and content script run in one tab next to a sample article and a simulated live chat. The `chrome.*` API is replaced by a small shim (`demo/shim.js`); the toolbar icon, right-click menu and shortcuts don't exist there.
