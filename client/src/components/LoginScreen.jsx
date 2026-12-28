import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Lock, User, KeyRound, ArrowRight, Delete, 
  AlertCircle, Store, Globe, Sun, Moon, Smartphone, Check, X,
  UserPlus, Download, Share
} from 'lucide-react';
import { sounds } from '../soundEffects';

export default function LoginScreen({ lang, t, theme, config, onToggleTheme, onToggleLang, onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('agent'); // 'agent', 'admin', or 'register'
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Agent Registration state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regBranch, setRegBranch] = useState('');
  const [regCountry, setRegCountry] = useState('HT');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // Mobile Download Instructions Modal
  const [showMobileGuide, setShowMobileGuide] = useState(false);

  // First-Run Real Admin Setup (shown only when 0 admins exist in DB)
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [setupLoading, setSetupLoading] = useState(false);

  useEffect(() => {
    fetch('/api/auth/setup-status')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.needsAdminSetup) {
          setNeedsAdminSetup(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleSetupAdmin = async (e) => {
    e.preventDefault();
    setError(null);
    setSetupLoading(true);
    try {
      const res = await fetch('/api/auth/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          username: regUsername,
          pin: regPin,
          password: regPassword,
          branchName: regBranch || 'Direksyon Jeneral',
          country: regCountry
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erè pandan kreyasyon Admin la');
      if (sounds.winner) sounds.winner(); else sounds.tap();
      setNeedsAdminSetup(false);
      onLoginSuccess(data.user);
    } catch (err) {
      if (sounds.error) sounds.error();
      setError(err.message);
    } finally {
      setSetupLoading(false);
    }
  };

  const handleRegisterAgent = async (e) => {
    e.preventDefault();
    setError(null);
    setRegSuccess('');
    setRegLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          username: regUsername,
          pin: regPin,
          password: regPassword,
          branchName: regBranch,
          country: regCountry
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erè pandan enskripsyon an');
      if (sounds.winner) sounds.winner(); else sounds.tap();
      setRegSuccess(
        lang === 'ht'
          ? `✅ Kont "${data.user?.username}" kreye (POS: ${data.user?.posId}). Tann Administratè a aktive l pou w ka kòmanse vann!`
          : `✅ Compte "${data.user?.username}" créé (POS : ${data.user?.posId}). Attendez l'activation par l'Administrateur pour commencer à vendre !`
      );
      setRegName('');
      setRegUsername('');
      setRegPin('');
      setRegPassword('');
      setRegBranch('');
    } catch (err) {
      if (sounds.error) sounds.error();
      setError(err.message);
    } finally {
      setRegLoading(false);
    }
  };

  // Device / POS Terminal Locking state
  const [deviceId, setDeviceId] = useState(() => {
    return localStorage.getItem('loto509_device_id') || config?.posId || 'POS-SUNMI-01';
  });
  const [showDeviceConfig, setShowDeviceConfig] = useState(false);
  const [tempDeviceId, setTempDeviceId] = useState('');
  const [deviceConfigSuccess, setDeviceConfigSuccess] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('loto509_device_id');
    if (!stored && config?.posId) {
      setDeviceId(config.posId);
      localStorage.setItem('loto509_device_id', config.posId);
    }
  }, [config]);

  // Handle PIN button click
  const handlePinDigit = (digit) => {
    sounds.tap();
    if (pin.length < 6) {
      setPin(prev => prev + digit);
      setError(null);
    }
  };

  const handlePinClear = () => {
    sounds.tap();
    setPin('');
    setError(null);
  };

  const handlePinBackspace = () => {
    sounds.tap();
    setPin(prev => prev.slice(0, -1));
    setError(null);
  };

  // Perform login submission
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const currentDevId = localStorage.getItem('loto509_device_id') || deviceId || config?.posId || 'POS-SUNMI-01';
      const payload = authMode === 'agent' 
        ? { pin: pin.trim(), deviceId: currentDevId } 
        : { username: username.trim(), password: password.trim(), deviceId: currentDevId };

      if (authMode === 'agent' && !pin) {
        throw new Error(lang === 'ht' ? "Tanpri tape yon kòd PIN" : "Veuillez saisir un code PIN");
      }
      if (authMode === 'admin' && (!username || !password)) {
        throw new Error(lang === 'ht' ? "Tanpri antre non ak modpas" : "Veuillez entrer nom et mot de passe");
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (lang === 'ht' ? "Koneksyon echwe" : "Échec de connexion"));
      }

      sounds.tap();
      onLoginSuccess(data.user);
    } catch (err) {
      sounds.error();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className={`login-page-container theme-${theme}`}>
      {/* Background Ambient Glow */}
      <div className="login-ambient-glow" />

      {/* Top Header Utilities */}
      <header className="login-top-bar">
        <div className="login-brand-mini">
          <div className="brand-logo-badge small logo-img-badge">
            <img src="/icons/icon-192.png" alt="LOTO509" className="brand-logo-img" />
          </div>
          <span className="login-system-tag">LOTO509 POS & BANK</span>
        </div>

        <div className="login-top-actions">
          <button
            type="button"
            className="btn-lang-toggle"
            onClick={() => { sounds.tap(); setShowMobileGuide(true); }}
            title={lang === 'ht' ? "Enstriksyon pou enstale sou mobil" : "Instructions d'installation mobile"}
            style={{
              background: 'rgba(245, 158, 11, 0.16)',
              borderColor: 'rgba(250, 204, 21, 0.45)',
              color: '#fde047'
            }}
          >
            <Download size={16} />
            <span className="lang-code-bold">{lang === 'ht' ? 'Mobil' : 'App'}</span>
          </button>
          <button 
            className="btn-lang-toggle" 
            onClick={onToggleLang}
            title={lang === 'ht' ? "Chanje an Français" : "Changer en Créole"}
          >
            <Globe size={16} />
            <span className="lang-code-bold">{lang === 'ht' ? 'FR' : 'HT'}</span>
            <span className="lang-name-pill">{lang === 'ht' ? 'Kreyòl' : 'Français'}</span>
          </button>

          <button 
            className="btn-theme-toggle"
            onClick={onToggleTheme}
            title={theme === 'dark' ? "Mòd Klè" : "Mòd Nwa"}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span className="theme-name-pill">{theme === 'dark' ? 'Klè' : 'Nwa'}</span>
          </button>
        </div>
      </header>

      {/* Main Login Card */}
      <div className="login-card-wrapper">
        <div className="login-card">
          {/* Brand & Title */}
          <div className="login-card-header">
            <div className="login-logo-hero logo-img-hero">
              <img src="/icons/icon-512.png" alt="LOTO509" className="brand-logo-img" />
            </div>
            <h1 className="login-title brand-title-gold">LOTO509</h1>
            <p className="login-subtitle">
              {lang === 'ht' 
                ? "Sistèm Nasyonal Bòlèt • Tèminal Touch POS & Bank" 
                : "Système National de Borlette • Terminal POS & Banque"}
            </p>
          </div>

          {/* Mode Switcher Tabs (or First-Run Admin Setup) */}
          {needsAdminSetup ? (
            <form onSubmit={handleSetupAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(250, 204, 21, 0.45)',
                color: '#fef08a',
                fontSize: '0.8rem',
                textAlign: 'center',
                fontWeight: 600
              }}>
                👑 {lang === 'ht'
                  ? 'Baz la vid! Kreye kont Administratè reyèl ou a kounye a.'
                  : 'Base vide ! Créez votre véritable compte Administrateur maintenant.'}
              </div>

              {error && (
                <div className="login-error-alert">
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                  {lang === 'ht' ? "Non Konplè Admin *" : "Nom Complet Admin *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="eg. Wisly Charles"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.65)', border: '1px solid rgba(250,204,21,0.35)', color: '#f8fafc', fontSize: '0.92rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Itilizatè Admin *" : "Identifiant Admin *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="eg. wisly"
                    value={regUsername}
                    onChange={e => setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.65)', border: '1px solid rgba(250,204,21,0.35)', color: '#f8fafc', fontSize: '0.92rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "PIN Admin (4-6 chif) *" : "PIN Admin (4-6 ch.) *"}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="eg. 4829"
                    value={regPin}
                    onChange={e => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.65)', border: '1px solid rgba(250,204,21,0.35)', color: '#fde047', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Modpas *" : "Mot de passe *"}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    placeholder="••••••"
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.65)', border: '1px solid rgba(250,204,21,0.35)', color: '#f8fafc', fontSize: '0.92rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Peyi" : "Pays"}
                  </label>
                  <select
                    value={regCountry}
                    onChange={e => setRegCountry(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '10px', background: 'rgba(2,6,23,0.85)', border: '1px solid rgba(250,204,21,0.35)', color: '#f8fafc', fontSize: '0.88rem' }}
                  >
                    <option value="HT">🇭🇹 Haiti</option>
                    <option value="DO">🇩🇴 Rep. Dominicana</option>
                    <option value="US">🇺🇸 Estados Unidos</option>
                    <option value="MX">🇲🇽 México</option>
                    <option value="BR">🇧🇷 Brasil</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={setupLoading}
                style={{
                  marginTop: '0.35rem',
                  padding: '12px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #facc15 0%, #d97706 100%)',
                  color: '#0f172a',
                  fontWeight: 900,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(245, 158, 11, 0.35)'
                }}
              >
                {setupLoading
                  ? (lang === 'ht' ? 'Ap kreye Admin...' : 'Création...')
                  : (lang === 'ht' ? '👑 Kreye Admin Reyèl & Antre' : '👑 Créer l\'Admin Réel & Entrer')}
              </button>
            </form>
          ) : (
          <>
          <div className="login-mode-tabs">
            <button 
              type="button"
              className={`login-tab ${authMode === 'agent' ? 'active' : ''}`}
              onClick={() => { sounds.tap(); setAuthMode('agent'); setError(null); setRegSuccess(''); }}
            >
              <Store size={17} />
              <span>{t.tabAgent || "Vandè POS"}</span>
            </button>
            <button 
              type="button"
              className={`login-tab ${authMode === 'admin' ? 'active' : ''}`}
              onClick={() => { sounds.tap(); setAuthMode('admin'); setError(null); setRegSuccess(''); }}
            >
              <ShieldCheck size={17} />
              <span>{t.tabAdmin || "Admin"}</span>
            </button>
            <button 
              type="button"
              className={`login-tab ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => { sounds.tap(); setAuthMode('register'); setError(null); }}
            >
              <UserPlus size={17} />
              <span>{lang === 'ht' ? "Enskri" : "S'inscrire"}</span>
            </button>
          </div>

          {/* Success Banner */}
          {regSuccess && (
            <div style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.35)',
              color: '#4ade80',
              fontSize: '0.82rem',
              marginBottom: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Check size={17} />
              <span>{regSuccess}</span>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="login-error-alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* FORM: AGENT TOUCH PIN-PAD */}
          {authMode === 'agent' && (
            <div className="login-agent-section">
              <div className="pin-display-wrapper">
                <span className="pin-display-label">
                  {lang === 'ht' ? "KÒD PIN TÈMINAL" : "CODE PIN DU TERMINAL"}
                </span>
                <div className="pin-dots">
                  {[0, 1, 2, 3].map(index => (
                    <div 
                      key={index} 
                      className={`pin-dot ${pin.length > index ? 'filled' : ''}`} 
                    />
                  ))}
                </div>
                <div className="pin-text-preview">
                  {pin ? '•'.repeat(pin.length) : (t.pinPlaceholder || "Tape PIN 4 chif")}
                </div>
              </div>

              {/* Touch Numeric PIN-pad */}
              <div className="pin-keypad">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                  <button 
                    key={num} 
                    type="button" 
                    className="pin-key-btn"
                    onClick={() => handlePinDigit(num)}
                  >
                    {num}
                  </button>
                ))}
                <button 
                  type="button" 
                  className="pin-key-btn key-action key-clear"
                  onClick={handlePinClear}
                  title="Efase tout"
                >
                  C
                </button>
                <button 
                  type="button" 
                  className="pin-key-btn"
                  onClick={() => handlePinDigit(0)}
                >
                  0
                </button>
                <button 
                  type="button" 
                  className="pin-key-btn key-action key-backspace"
                  onClick={handlePinBackspace}
                  title="Efase dènye"
                >
                  <Delete size={20} />
                </button>
              </div>

              {/* Submit Button */}
              <button 
                type="button"
                className="btn-login-submit"
                onClick={handleSubmit}
                disabled={loading || pin.length < 4}
              >
                {loading ? (
                  <div className="loading-spinner small"></div>
                ) : (
                  <>
                    <KeyRound size={20} />
                    <span>{t.loginButton || "Konekte Kounye a"}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          )}

          {/* FORM: ADMIN USERNAME & PASSWORD */}
          {authMode === 'admin' && (
            <form className="login-admin-section" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t.username || "Non Itilizatè"}</label>
                <div className="input-with-icon">
                  <User size={18} className="input-icon" />
                  <input 
                    type="text" 
                    className="login-input"
                    placeholder="admin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t.password || "Modpas oswa PIN"}</label>
                <div className="input-with-icon">
                  <Lock size={18} className="input-icon" />
                  <input 
                    type="password" 
                    className="login-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="btn-login-submit admin"
                disabled={loading || (!username && !password)}
              >
                {loading ? (
                  <div className="loading-spinner small"></div>
                ) : (
                  <>
                    <ShieldCheck size={20} />
                    <span>{t.loginButton || "Konekte Kounye a"}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Registered Device / Terminal POS ID Banner */}
          </>
          )}
          <div style={{
            marginTop: '1.25rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '0.78rem',
            color: 'rgba(255,255,255,0.7)'
          }}>
            <Smartphone size={15} color="#60a5fa" />
            <span>
              {lang === 'ht' ? "Aparèy / Tèminal:" : "Appareil / Terminal:"}{' '}
              <strong style={{ color: '#60a5fa', fontFamily: 'monospace', fontSize: '0.85rem' }}>{deviceId}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                sounds.tap();
                setTempDeviceId(deviceId);
                setShowDeviceConfig(true);
                setDeviceConfigSuccess('');
              }}
              style={{
                background: 'rgba(234, 179, 8, 0.15)',
                border: '1px solid rgba(234, 179, 8, 0.35)',
                color: '#facc15',
                borderRadius: '6px',
                padding: '2px 8px',
                fontSize: '0.72rem',
                cursor: 'pointer',
                fontWeight: 600,
                marginLeft: '4px'
              }}
              title={lang === 'ht' ? "Konfigire ID Aparèy sa a" : "Configurer ID de cet Appareil"}
            >
              {lang === 'ht' ? "Chanje" : "Changer"}
            </button>
          </div>

          {/* Device ID Configuration Modal */}
          {showDeviceConfig && (
            <div 
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.82)',
                backdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                padding: '1rem'
              }}
              onClick={() => setShowDeviceConfig(false)}
            >
              <div 
                style={{
                  background: 'var(--bg-card, #121826)',
                  border: '1px solid var(--border-color, rgba(255,255,255,0.15))',
                  borderRadius: '16px',
                  maxWidth: '400px',
                  width: '100%',
                  padding: '1.5rem',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)',
                  color: 'var(--text-primary, #f8fafc)'
                }}
                onClick={e => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Smartphone size={20} color="#60a5fa" />
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                      {lang === 'ht' ? "ID Tèminal / Aparèy" : "ID du Terminal / Appareil"}
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowDeviceConfig(false)}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <p style={{ fontSize: '0.8rem', opacity: 0.75, marginBottom: '1rem', lineHeight: '1.4' }}>
                  {lang === 'ht' 
                    ? "Chak ajan gen yon ID aparèy espesifik kote PIN li otorize. Chwazi oswa tape ID aparèy fizik sa a:" 
                    : "Chaque agent a un ID terminal spécifique où son PIN est autorisé. Choisissez ou tapez l'ID de cet appareil:"}
                </p>

                {/* Quick device selectors */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: '1rem' }}>
                  {['POS-SUNMI-01', 'POS-SUNMI-02', 'POS-SUNMI-03'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTempDeviceId(preset)}
                      style={{
                        flex: 1,
                        padding: '6px 4px',
                        borderRadius: '6px',
                        border: tempDeviceId === preset ? '1px solid #60a5fa' : '1px solid rgba(255,255,255,0.1)',
                        background: tempDeviceId === preset ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.04)',
                        color: tempDeviceId === preset ? '#60a5fa' : 'inherit',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="eg. POS-SUNMI-01"
                  value={tempDeviceId}
                  onChange={e => setTempDeviceId(e.target.value.toUpperCase())}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#fff',
                    fontFamily: 'monospace',
                    fontSize: '1rem',
                    fontWeight: 700,
                    marginBottom: '1rem'
                  }}
                />

                {deviceConfigSuccess && (
                  <div style={{ color: '#4ade80', fontSize: '0.8rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Check size={14} />
                    <span>{deviceConfigSuccess}</span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowDeviceConfig(false)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      color: 'inherit',
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    {lang === 'ht' ? "Anile" : "Annuler"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = tempDeviceId.trim().toUpperCase();
                      if (!clean) return;
                      localStorage.setItem('loto509_device_id', clean);
                      setDeviceId(clean);
                      sounds.tap();
                      setDeviceConfigSuccess(lang === 'ht' ? `✅ Aparèy anrejistre kòm ${clean}!` : `✅ Appareil enregistré sous ${clean}!`);
                      setTimeout(() => {
                        setShowDeviceConfig(false);
                        setDeviceConfigSuccess('');
                      }, 1000);
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {lang === 'ht' ? "Anrejistre Aparèy" : "Enregistrer Appareil"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FORM: AGENT REGISTRATION */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterAgent} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ fontSize: '0.78rem', opacity: 0.8, textAlign: 'center', marginBottom: '0.15rem' }}>
                {lang === 'ht'
                  ? "Kreye kont vandè POS ou. Administratè a ap valide epi aktive l."
                  : "Créez votre compte agent POS. L'Administrateur le validera et l'activera."}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                  {lang === 'ht' ? "Non Konplè *" : "Nom Complet *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'ht' ? "eg. Jean-Baptiste Pierre" : "ex. Jean-Baptiste Pierre"}
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  className="admin-login-input"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Itilizatè *" : "Identifiant *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="eg. jbpierre"
                    value={regUsername}
                    onChange={e => setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "PIN (4-6 chif) *" : "PIN (4-6 chiffres) *"}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="eg. 2580"
                    value={regPin}
                    onChange={e => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', color: '#fde047', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Modpas *" : "Mot de passe *"}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    placeholder="••••••"
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                    {lang === 'ht' ? "Peyi" : "Pays"}
                  </label>
                  <select
                    value={regCountry}
                    onChange={e => setRegCountry(e.target.value)}
                    style={{ width: '100%', padding: '10px 10px', borderRadius: '10px', background: 'rgba(2,6,23,0.85)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', fontSize: '0.88rem' }}
                  >
                    <option value="HT">🇭🇹 Haiti</option>
                    <option value="DO">🇩🇴 Rep. Dominicana</option>
                    <option value="US">🇺🇸 Estados Unidos</option>
                    <option value="MX">🇲🇽 México</option>
                    <option value="BR">🇧🇷 Brasil</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', opacity: 0.85 }}>
                  {lang === 'ht' ? "Sikisal / Adrès Pwen Vant" : "Succursale / Adresse"}
                </label>
                <input
                  type="text"
                  placeholder={lang === 'ht' ? "eg. Dèlma 33 / Petyonvil" : "ex. Delmas 33 / Pétion-Ville"}
                  value={regBranch}
                  onChange={e => setRegBranch(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', fontSize: '0.9rem' }}
                />
              </div>

              <button
                type="submit"
                disabled={regLoading}
                style={{
                  marginTop: '0.35rem',
                  padding: '12px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#0f172a',
                  fontWeight: 900,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 8px 20px rgba(245, 158, 11, 0.32)'
                }}
              >
                <UserPlus size={18} />
                <span>{regLoading ? (lang === 'ht' ? "Ap kreye kont lan..." : "Création...") : (lang === 'ht' ? "Enskri kòm Vandè POS" : "Créer mon compte Agent")}</span>
              </button>
            </form>
          )}

          {/* Mobile Download Instructions Trigger */}
          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => { sounds.tap(); setShowMobileGuide(true); }}
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(250, 204, 21, 0.3)',
                borderRadius: '999px',
                padding: '7px 14px',
                color: '#fde047',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Download size={14} />
              <span>{lang === 'ht' ? "Kòman pou telechaje sou telefòn (Android / iPhone)" : "Comment installer sur mobile (Android / iPhone)"}</span>
            </button>
          </div>

          {/* Mobile Download Instructions Modal */}
          {showMobileGuide && (
            <div
              onClick={() => setShowMobileGuide(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.78)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10001,
                padding: '1rem'
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                style={{
                  background: '#0f172a',
                  border: '1px solid rgba(250, 204, 21, 0.35)',
                  borderRadius: '18px',
                  maxWidth: '480px',
                  width: '100%',
                  padding: '1.35rem',
                  color: '#f8fafc',
                  boxShadow: '0 24px 50px rgba(0, 0, 0, 0.65)',
                  maxHeight: '90vh',
                  overflowY: 'auto'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Smartphone size={22} color="#facc15" />
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#fef08a' }}>
                      {lang === 'ht' ? "Enstale LOTO509 POS sou Aparèy ou" : "Installer LOTO509 POS sur votre appareil"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMobileGuide(false)}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    <X size={20} />
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.84rem', lineHeight: 1.45 }}>
                  {/* Android */}
                  <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', padding: '0.85rem' }}>
                    <div style={{ fontWeight: 800, color: '#34d399', marginBottom: '4px' }}>🤖 Android / Sunmi POS (Chrome)</div>
                    <ol style={{ margin: 0, paddingLeft: '1.2rem', opacity: 0.92 }}>
                      <li>{lang === 'ht' ? "Louvri lyen sa a nan navigatè Chrome." : "Ouvrez ce lien dans Chrome."}</li>
                      <li>{lang === 'ht' ? "Peze meni ⋮ (anwo adwat) oswa bouton « Enstale » anba ekran an." : "Appuyez sur le menu ⋮ (en haut à droite) ou le bouton « Installer »."}</li>
                      <li>{lang === 'ht' ? "Chwazi « Ajoute sou ekran prensipal / Enstale aplikasyon an »." : "Sélectionnez « Installer l'application » ou « Ajouter à l'écran d'accueil »."}</li>
                    </ol>
                  </div>

                  {/* iOS */}
                  <div style={{ background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '12px', padding: '0.85rem' }}>
                    <div style={{ fontWeight: 800, color: '#38bdf8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Share size={15} />
                      <span>iPhone / iPad (Safari)</span>
                    </div>
                    <ol style={{ margin: 0, paddingLeft: '1.2rem', opacity: 0.92 }}>
                      <li>{lang === 'ht' ? "Louvri sit la nan Safari (pa Chrome)." : "Ouvrez ce lien dans Safari."}</li>
                      <li>{lang === 'ht' ? "Peze ikòn Pataje a (kare ak flèch anlè) anba ekran an." : "Appuyez sur l'icône Partager (carré avec flèche) en bas."}</li>
                      <li>{lang === 'ht' ? "Chwazi « Sur l'écran d'accueil / Agregar a inicio » epi peze Ajouter." : "Choisissez « Sur l'écran d'accueil » puis appuyez sur Ajouter."}</li>
                    </ol>
                  </div>

                  {/* PC */}
                  <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px', padding: '0.85rem' }}>
                    <div style={{ fontWeight: 800, color: '#facc15', marginBottom: '4px' }}>💻 PC / Mac (Chrome o Edge)</div>
                    <ol style={{ margin: 0, paddingLeft: '1.2rem', opacity: 0.92 }}>
                      <li>{lang === 'ht' ? "Gade anwo adwat nan ba adrès la epi klike sou ikòn Enstale a (⊕)." : "Cliquez sur l'icône Installer (⊕) dans la barre d'adresse."}</li>
                      <li>{lang === 'ht' ? "Konfime « Enstale » pou w gen LOTO509 kòm aplikasyon dirèk." : "Confirmez « Installer » pour ouvrir LOTO509 comme une application."}</li>
                    </ol>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMobileGuide(false)}
                  style={{
                    marginTop: '1rem',
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    color: '#0f172a',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {lang === 'ht' ? "Konprann, Fèmen" : "Compris, Fermer"}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
