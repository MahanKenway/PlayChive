# How WebAssembly Runs Classic C and C++ Games Inside Your Browser

> A plain-English look at how PLAYCHIVE compiles open-source C/C++ engines like OpenTTD, LibreQuake, and C-Dogs SDL into fast, sandboxed WebAssembly browser runtimes.

- Canonical: https://playchive.ir/blog/how-webassembly-runs-classic-engines/
- Date: 2026-12-15 (updated 2026-12-18)
- Category: Architecture

**Key takeaway:** Unlike cloud gaming that streams compressed video from a distant server, WebAssembly executes real compiled C/C++ game code locally on your CPU inside the browser's security sandbox.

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

(Game card: `cdogs-sdl`)

(Game card: `blasphemer`)

## Why local execution matters for game preservation

Servers eventually shut down, and cloud streaming subscriptions disappear. Because WebAssembly runtimes are just static files (`.wasm`, `.js`, and lawful free game assets), anyone can archive them, mirror them, or run them offline years later. That is why every PLAYCHIVE runtime keeps its upstream license notices and can even be exported into the Offline Pack.

(Game card: `ecwolf`)

## Keeping heavy runtimes separate from the hub

One practical engineering rule keeps the hub fast: every runtime loads **only when you click Launch**. The main catalog stays tiny and instant to browse, while engines like **GNU FreeDink** or **OpenTTD** stay tucked away inside their own isolated pages until you actually enter them.

(Game card: `gnu-freedink`)
