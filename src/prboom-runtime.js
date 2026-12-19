export function initPrboomRuntime({
  title,
  iwadUrl = 'assets/freedoom2.wad',
  pwads = [],
  deh = null,
  complevel = null,
  buildId = '20261218-dwasm-v1',
}) {
  const canvas = document.getElementById('canvas');
  const screen = document.getElementById('screen');
  const standby = document.getElementById('standby');
  const result = document.getElementById('result');
  const fullscreenBtn = document.getElementById('btn-fullscreen');
  const setStatus = (text) => {
    if (result) result.textContent = text;
  };

  const keyCodes = {
    ArrowUp: 38,
    ArrowLeft: 37,
    ArrowDown: 40,
    ArrowRight: 39,
    Space: 32,
    Escape: 27,
    Enter: 13,
    AltLeft: 18,
    ControlLeft: 17,
    Tab: 9,
    BracketRight: 221,
  };
  const keyNames = {
    ArrowUp: 'ArrowUp',
    ArrowLeft: 'ArrowLeft',
    ArrowDown: 'ArrowDown',
    ArrowRight: 'ArrowRight',
    Space: ' ',
    Escape: 'Escape',
    Enter: 'Enter',
    AltLeft: 'Alt',
    ControlLeft: 'Control',
    Tab: 'Tab',
    BracketRight: ']',
  };

  const resumeAudio = () => {
    const ctx = window.Module?.SDL2?.audioContext;
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }
  };

  const dispatchKey = (code, type) => {
    resumeAudio();
    canvas?.focus({ preventScroll: true });
    const event = new KeyboardEvent(type, {
      code,
      key: keyNames[code] || code,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperties(event, {
      keyCode: { value: keyCodes[code] || 0 },
      which: { value: keyCodes[code] || 0 },
    });
    canvas?.dispatchEvent(event);
  };

  document.querySelectorAll('[data-key]').forEach((button) => {
    const key = button.dataset.key;
    const press = (event) => {
      event.preventDefault();
      button.classList.add('is-active');
      dispatchKey(key, 'keydown');
    };
    const release = (event) => {
      event.preventDefault();
      button.classList.remove('is-active');
      dispatchKey(key, 'keyup');
    };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', (event) => {
      if (event.buttons) release(event);
    });
  });

  let pointerLockArmed = false;
  const captureMouse = () => {
    if (!pointerLockArmed || !canvas || document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
    const request = canvas.requestPointerLock();
    if (request && typeof request.catch === 'function') request.catch(() => {});
  };

  canvas?.addEventListener('pointerdown', () => {
    pointerLockArmed = true;
    resumeAudio();
    canvas.focus({ preventScroll: true });
    captureMouse();
  });

  window.addEventListener('keydown', resumeAudio, { passive: true });

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === screen) {
      canvas?.focus({ preventScroll: true });
    }
  });

  fullscreenBtn?.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await screen.requestFullscreen({ navigationUI: 'hide' });
      canvas?.focus({ preventScroll: true });
    } catch (error) {
      setStatus(`Fullscreen unavailable\n${error.message}`);
    }
  });

  async function fetchBinaryWithProgress(url, label, onProgress) {
    const sep = url.includes('?') ? '&' : '?';
    const response = await fetch(`${url}${sep}v=${encodeURIComponent(buildId)}`);
    if (!response.ok) {
      throw new Error(`${label} HTTP ${response.status}`);
    }
    const total = Number(response.headers.get('content-length')) || 0;
    if (!response.body || !total) {
      const buf = await response.arrayBuffer();
      onProgress(1);
      return new Uint8Array(buf);
    }
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      onProgress(Math.min(1, received / total));
    }
    const out = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  }

  async function boot() {
    const downloads = [
      { url: iwadUrl, fsName: 'freedoom2.wad', label: 'Freedoom Phase 2 base' },
      ...pwads.map((url) => ({
        url,
        fsName: url.split('/').pop(),
        label: url.split('/').pop(),
      })),
    ];
    if (deh) {
      downloads.push({
        url: deh,
        fsName: deh.split('/').pop(),
        label: deh.split('/').pop(),
      });
    }

    const progressByFile = new Array(downloads.length).fill(0);
    const updateProgress = (currentLabel) => {
      const pct = Math.round((progressByFile.reduce((a, b) => a + b, 0) / downloads.length) * 100);
      if (standby) {
        const sub = standby.querySelector('span');
        if (sub) sub.textContent = `Fetching ${currentLabel} (${pct}%)`;
      }
      setStatus(`LOADING DATA\n${currentLabel}… ${pct}%`);
    };

    try {
      const fetched = [];
      for (let i = 0; i < downloads.length; i += 1) {
        const item = downloads[i];
        updateProgress(item.label);
        const bytes = await fetchBinaryWithProgress(item.url, item.label, (ratio) => {
          progressByFile[i] = ratio;
          updateProgress(item.label);
        });
        fetched.push({ fsName: item.fsName, bytes });
      }

      setStatus('BOOTING ENGINE\nStarting PrBoom+ / PrBoomX WebAssembly…');
      if (standby) {
        const sub = standby.querySelector('span');
        if (sub) sub.textContent = 'Starting WebAssembly runtime…';
      }

      const args = ['-iwad', '/freedoom2.wad'];
      if (pwads.length) {
        args.push('-file', ...pwads.map((url) => `/${url.split('/').pop()}`));
      }
      if (deh) {
        args.push('-deh', `/${deh.split('/').pop()}`);
      }
      if (complevel !== null && complevel !== undefined) {
        args.push('-complevel', String(complevel));
      }

      window.Module = {
        canvas,
        arguments: args,
        locateFile: (file) => `dwasm/${file}?v=${encodeURIComponent(buildId)}`,
        preRun: [
          () => {
            for (const { fsName, bytes } of fetched) {
              window.Module.FS.writeFile(`/${fsName}`, bytes);
            }
          },
        ],
        hideConsole: () => {
          screen?.classList.add('is-running');
          canvas?.focus({ preventScroll: true });
          setStatus(`RUNNING\n${title} active in PrBoom+ WebAssembly.\nClick canvas for mouse-look · Esc for menu.`);
        },
        showConsole: () => {
          setStatus(`EXITING\n${title} closed cleanly.`);
        },
        captureMouse: () => {
          captureMouse();
        },
        winResized: () => {},
        softExit: (status) => {
          if (status !== 0) {
            setStatus(`EXITED (${status})\nReload page to restart ${title}.`);
          }
        },
        setStatus: (text) => {
          if (text) setStatus(`ENGINE\n${text}`);
        },
        print: (msg) => console.log('[PRBOOM]', msg),
        printErr: (msg) => console.warn('[PRBOOM]', msg),
        onAbort: (msg) => {
          setStatus(`NOT READY\n${msg || 'WebAssembly runtime aborted.'}`);
        },
      };

      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `dwasm/index.js?v=${encodeURIComponent(buildId)}`;
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Failed to load PrBoom+ WebAssembly script'));
        document.body.appendChild(script);
      });
    } catch (error) {
      console.error(error);
      setStatus(`NOT READY\n${error.message}`);
    }
  }

  boot();
}
