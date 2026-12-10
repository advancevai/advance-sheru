import { useCallback, useEffect, useRef, useState } from 'react';

const BG_FRAME_URL = 'https://neoxclub12.com/register?inviteCode=86WFC7N&from=web';
const HUD_ASSET_PATH = '/assets/aistudio/indianpenel44_62a8cc22.html';

export default function App() {
  const hudIframeRef = useRef<HTMLIFrameElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const [hudClipPath, setHudClipPath] = useState<string>('none');

  const syncClipPath = useCallback(() => {
    if (isDraggingRef.current) {
      setHudClipPath((prev) => (prev === 'none' ? prev : 'none'));
      return;
    }

    const iframe = hudIframeRef.current;
    const doc = iframe?.contentDocument;
    if (!iframe || !doc || !doc.documentElement) return;

    const root = doc.getElementById('tufan-widget-root');
    if (!root) return;

    const wrap = root.querySelector('.wrap.visible') as HTMLElement | null;
    const launcher = root.querySelector('.launcher') as HTMLElement | null;
    const target =
      wrap ??
      (launcher && doc.defaultView?.getComputedStyle(launcher).display !== 'none'
        ? launcher
        : null);

    if (!target) {
      setHudClipPath((prev) => (prev === 'none' ? prev : 'none'));
      return;
    }

    const rect = target.getBoundingClientRect();
    const vw = doc.documentElement.clientWidth || iframe.clientWidth;
    const vh = doc.documentElement.clientHeight || iframe.clientHeight;
    if (!vw || !vh || rect.width <= 0 || rect.height <= 0) return;

    const pad = 24;
    const top = Math.max(0, Math.floor(rect.top - pad));
    const left = Math.max(0, Math.floor(rect.left - pad));
    const right = Math.max(0, Math.floor(vw - (rect.right + pad)));
    const bottom = Math.max(0, Math.floor(vh - (rect.bottom + pad)));

    const next = `inset(${top}px ${right}px ${bottom}px ${left}px round 22px)`;
    setHudClipPath((prev) => (prev === next ? prev : next));
  }, []);

  const applyTransparentDocStyles = useCallback((doc: Document | null | undefined) => {
    if (!doc) return;
    if (doc.documentElement) {
      doc.documentElement.style.setProperty('background', 'transparent', 'important');
      doc.documentElement.style.setProperty('background-color', 'transparent', 'important');
      doc.documentElement.style.setProperty('color-scheme', 'normal');
    }
    if (doc.body) {
      doc.body.style.setProperty('background', 'transparent', 'important');
      doc.body.style.setProperty('background-color', 'transparent', 'important');
    }
  }, []);

  useEffect(() => {
    let cleanupDocListeners: (() => void) | undefined;
    let boundDoc: Document | null = null;
    let settleTimer: number | undefined;

    const bindDocObservers = () => {
      const doc = hudIframeRef.current?.contentDocument;
      if (!doc || !doc.documentElement) return;
      if (boundDoc === doc && cleanupDocListeners) return;

      const root = doc.getElementById('tufan-widget-root');
      if (!root) return;

      cleanupDocListeners?.();
      boundDoc = doc;
      applyTransparentDocStyles(doc);

      const onPointerDown = () => {
        isDraggingRef.current = true;
        setHudClipPath('none');
      };

      const onPointerUp = () => {
        if (!isDraggingRef.current) return;
        isDraggingRef.current = false;
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(syncClipPath, 80);
      };

      const observer = new MutationObserver(() => {
        syncClipPath();
      });
      observer.observe(root, {
        attributes: true,
        childList: true,
        subtree: true,
      });

      doc.addEventListener('pointerdown', onPointerDown, true);
      doc.addEventListener('pointerup', onPointerUp, true);
      doc.addEventListener('pointercancel', onPointerUp, true);
      window.addEventListener('pointerup', onPointerUp, true);
      window.addEventListener('blur', onPointerUp);
      window.addEventListener('resize', syncClipPath);

      syncClipPath();

      cleanupDocListeners = () => {
        observer.disconnect();
        doc.removeEventListener('pointerdown', onPointerDown, true);
        doc.removeEventListener('pointerup', onPointerUp, true);
        doc.removeEventListener('pointercancel', onPointerUp, true);
        window.removeEventListener('pointerup', onPointerUp, true);
        window.removeEventListener('blur', onPointerUp);
        window.removeEventListener('resize', syncClipPath);
      };
    };

    bindDocObservers();
    const pollId = window.setInterval(() => {
      const currentDoc = hudIframeRef.current?.contentDocument ?? null;
      if (!cleanupDocListeners || currentDoc !== boundDoc) {
        bindDocObservers();
      } else {
        syncClipPath();
      }
    }, 150);

    return () => {
      window.clearInterval(pollId);
      window.clearTimeout(settleTimer);
      cleanupDocListeners?.();
    };
  }, [applyTransparentDocStyles, syncClipPath]);

  const handleHudLoad = useCallback(() => {
    try {
      const doc = hudIframeRef.current?.contentDocument;
      applyTransparentDocStyles(doc);
      hudIframeRef.current?.contentWindow?.postMessage({ url: BG_FRAME_URL }, '*');
    } catch {
      // Ignore postMessage errors before iframe readiness
    }
    window.setTimeout(syncClipPath, 60);
  }, [applyTransparentDocStyles, syncClipPath]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b1120]">
      <iframe
        src={BG_FRAME_URL}
        title="Game Frame"
        style={{ colorScheme: 'normal' }}
        className="fixed inset-0 z-0 h-dvh w-screen border-0 bg-[#0b1120]"
        allow="autoplay; clipboard-read; clipboard-write"
      />

      <iframe
        ref={hudIframeRef}
        src={HUD_ASSET_PATH}
        title="ADVANCE SHERU VAI — Prediction Panel"
        onLoad={handleHudLoad}
        style={{
          clipPath: hudClipPath,
          colorScheme: 'normal',
          backgroundColor: 'transparent',
        }}
        className="fixed inset-0 z-10 h-dvh w-screen border-0 bg-transparent"
        allow="autoplay"
      />
    </main>
  );
}
