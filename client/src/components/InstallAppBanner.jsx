import React, { useEffect, useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';

const DISMISS_KEY = 'loto509_pwa_dismissed_at';
const DISMISS_DURATION_MS = 1000 * 60 * 60 * 24 * 3; // 3 days

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return (isIOS || isIPadOS) && !window.MSStream;
}

export default function InstallAppBanner({ lang = 'ht' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandaloneMode()) return;

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_DURATION_MS) return;

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
      setShowIOSGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (isIOSDevice()) {
      setShowIOSGuide(true);
      setVisible(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!visible || isStandaloneMode()) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  const copy = lang === 'fr'
    ? {
        title: 'Installer LOTO509 POS',
        subtitle: 'Accès rapide en plein écran sur cet appareil',
        button: 'Installer',
        iosHint: 'Appuyez sur Partager puis « Sur l\'écran d\'accueil »'
      }
    : {
        title: 'Enstale LOTO509 POS',
        subtitle: 'Aksè rapid nan plen ekran sou aparèy sa a',
        button: 'Enstale',
        iosHint: 'Peze Pataje epi « Ajoute sou ekran prensipal la »'
      };

  return (
    <div
      role="region"
      aria-label={copy.title}
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'max(14px, env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        width: 'min(94vw, 460px)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 14px',
        borderRadius: '14px',
        background: 'rgba(15, 23, 42, 0.96)',
        border: '1px solid rgba(250, 204, 21, 0.4)',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(12px)',
        color: '#f8fafc'
      }}
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          background: 'rgba(250, 204, 21, 0.16)',
          color: '#facc15',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {showIOSGuide && !deferredPrompt ? <Share size={20} /> : <Smartphone size={20} />}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, lineHeight: 1.2 }}>
          {copy.title}
        </div>
        <div style={{ fontSize: '0.75rem', opacity: 0.78, marginTop: '2px', lineHeight: 1.25 }}>
          {showIOSGuide && !deferredPrompt ? copy.iosHint : copy.subtitle}
        </div>
      </div>

      {deferredPrompt && (
        <button
          type="button"
          onClick={handleInstall}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            borderRadius: '9px',
            border: 'none',
            background: 'linear-gradient(135deg, #facc15, #f59e0b)',
            color: '#0f172a',
            fontWeight: 800,
            fontSize: '0.8rem',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          <Download size={14} />
          <span>{copy.button}</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close"
        style={{
          background: 'transparent',
          border: 'none',
          color: '#94a3b8',
          padding: '4px',
          cursor: 'pointer',
          flexShrink: 0
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
