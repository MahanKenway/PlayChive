---
slug: how-webassembly-runs-classic-engines
lang: en
title: How WebAssembly Runs Classic C and C++ Games Inside Your Browser
description: A plain-English look at how PLAYCHIVE compiles open-source C/C++ engines like OpenTTD, LibreQuake, and C-Dogs SDL into fast, sandboxed WebAssembly browser runtimes.
excerpt: No plugins, no installers, and no remote cloud-streaming servers—here is how 1990s C and C++ game engines execute natively right on your device inside a browser tab.
date: 2026-12-15
updated: 2026-12-18
author: Mahan Tavakoli
authorUrl: https://github.com/MahanKenway
category: Architecture
tags:
  - webassembly
  - emscripten
  - retro-engines
  - preservation
games:
  - blasphemer
  - cdogs-sdl
  - gnu-freedink
  - openttd
  - librequake
  - ecwolf
featured: false
draft: false
keyTakeaway: Unlike cloud gaming that streams compressed video from a distant server, WebAssembly executes real compiled C/C++ game code locally on your CPU inside the browser's security sandbox.
sources:
  - label: WebAssembly Official Specification
    url: https://webassembly.org/
  - label: Emscripten Compiler Toolchain
    url: https://emscripten.org/
  - label: PLAYCHIVE Source Repository
    url: https://github.com/MahanKenway/PlayChive
faq:
  - q: Is PLAYCHIVE cloud gaming?
    a: No. There is no remote GPU streaming video to you. Your browser downloads the static WebAssembly runtime once and runs it locally on your own device.
  - q: Can WebAssembly games access my personal files?
    a: No. Everything runs inside the browser sandbox. Even local WAD or game-data imports only stay in temporary session memory unless you deliberately pin them.
---

When someone opens **LibreQuake** or **OpenTTD** in a browser tab, the first assumption is usually that a powerful remote server is streaming video back over the internet. On PLAYCHIVE, that is not what happens at all. Your own phone or laptop is genuinely executing the classic C/C++ game engine locally.

## Cloud streaming vs. WebAssembly

| Aspect | Cloud Streaming | WebAssembly (PLAYCHIVE) |
| --- | --- | --- |
| Where code runs | Remote data center GPU | Your own browser sandbox |
| Input latency | Depends on server ping | Instant local response |
| Offline replay | Impossible | Works via Offline Pack |
| Privacy & accounts | Usually login required | Zero accounts, local saves |

## What Emscripten actually translates

Most classic open-source engines were written for desktop operating systems using **SDL** (for windows, audio, and controllers) and **C/C++**. Toolchains like **Emscripten** recompile that exact source code into a compact binary format called `.wasm` plus a thin JavaScript bridge:

1. **Graphics:** Classic software framebuffers or OpenGL calls map straight onto **Canvas 2D** or **WebGL / WebGL2**.
2. **Audio:** Sound mixers stream buffers into the browser's **Web Audio API**.
3. **File systems:** Engines that expect `C:\games\` or `/usr/share/` read from an in-memory virtual filesystem (`MEMFS`) backed by browser storage (`IndexedDB`) for saves.
4. **Input:** Keyboard events, pointer lock, touch controls, and physical gamepads translate directly into the engine's original input queue.

[[game:cdogs-sdl]]

[[game:blasphemer]]

## Why local execution matters for game preservation

Servers eventually shut down, and cloud streaming subscriptions disappear. Because WebAssembly runtimes are just static files (`.wasm`, `.js`, and lawful free game assets), anyone can archive them, mirror them, or run them offline years later. That is why every PLAYCHIVE runtime keeps its upstream license notices and can even be exported into the Offline Pack.

[[game:ecwolf]]

## Keeping heavy runtimes separate from the hub

One practical engineering rule keeps the hub fast: every runtime loads **only when you click Launch**. The main catalog stays tiny and instant to browse, while engines like **GNU FreeDink** or **OpenTTD** stay tucked away inside their own isolated pages until you actually enter them.

[[game:gnu-freedink]]
