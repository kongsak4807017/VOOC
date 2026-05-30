import React, { useState } from 'react';
import './styles/theme.css';
import { MockDataProvider, useMockData } from './context/MockDataContext';
import { NurseDashboard } from './components/NurseDashboard';
import { DoctorMarketplace } from './components/DoctorMarketplace';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { 
  Heart, Activity, ShieldAlert, Award, LogOut, Lock, Radio, 
  QrCode, Fingerprint, Smartphone, KeyRound, CheckCircle 
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { 
    currentRole, setCurrentRole, 
    currentDoctor, setCurrentDoctor, 
    currentNurseHospital, setCurrentNurseHospital,
    isLoggedIn, setIsLoggedIn,
    doctors 
  } = useMockData();

  // Login Form States
  const [loginMethod, setLoginMethod] = useState<'sso' | 'provider' | 'thaid'>('sso');
  const [loginRole, setLoginRole] = useState<'พยาบาล' | 'แพทย์'>('พยาบาล');
  const autoHospital = currentNurseHospital || 'เธฃเธ.เนเธกเนเธเธฑเธ';
  const [password, setPassword] = useState('123456');
  
  // Provider ID States
  const [providerId, setProviderId] = useState('PROV-10294');
  const [providerPin, setProviderPin] = useState('123456');
  
  // ThaiD States
  const [thaidScanStep, setThaidScanStep] = useState<'idle' | 'scanning' | 'success'>('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const defaultDoctor = doctors.find(d => d.isOnline) || doctors[0];
  const doctorForLogin = defaultDoctor || {
    id: 'DOC-001',
    name: 'Auto doctor account',
    specialty: 'General Medicine',
    hospital: 'VOOC',
    licenseNumber: '',
    activeTasksCount: 0,
    isOnline: true
  };
  const doctorDisplayName = currentDoctor?.name || doctorForLogin.name || 'Auto doctor account';

  const issueAccessToken = async (role: 'nurse' | 'doctor' | 'executive' | 'admin', hospital = '', doctorId = '') => {
    const res = await fetch('http://localhost:5000/api/v1/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, hospital, doctorId })
    });
    if (!res.ok) throw new Error('AUTH_FAILED');
    const data = await res.json();
    localStorage.setItem('vooc_access_token', data.accessToken);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (loginRole === 'พยาบาล') {
        await issueAccessToken('nurse', autoHospital, '');
        setCurrentRole('พยาบาล');
        setCurrentNurseHospital(autoHospital);
      } else {
        await issueAccessToken('doctor', '', doctorForLogin.id);
        setCurrentRole('แพทย์');
        setCurrentDoctor(doctorForLogin);
      }
      setIsLoggedIn(true);
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleThaidSimulateScan = () => {
    if (thaidScanStep !== 'idle') return;
    setThaidScanStep('scanning');
    
    // Simulate scanning and retrieving ThaiD Digital Signature & MOPH Token
    setTimeout(() => {
      setThaidScanStep('success');
      
      setTimeout(() => {
        if (loginRole === 'พยาบาล') {
          issueAccessToken('nurse', autoHospital, '').catch(() => {});
          setCurrentRole('พยาบาล');
          setCurrentNurseHospital(autoHospital);
        } else {
          setCurrentRole('แพทย์');
          issueAccessToken('doctor', '', doctorForLogin.id).catch(() => {});
          setCurrentDoctor(doctorForLogin);
        }
        setIsLoggedIn(true);
        setThaidScanStep('idle');
      }, 1000);
    }, 2000);
  };

  const handleLogout = () => {
    localStorage.removeItem('vooc_access_token');
    setIsLoggedIn(false);
  };

  // 1. Logged Out Portal Screen (Beautiful high-end authentication page)
  if (!isLoggedIn) {
    return (
      <div 
        style={{ 
          minHeight: '100vh', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          padding: '24px',
          background: 'radial-gradient(circle at center, #0f172a 0%, #020617 100%)'
        }}
      >
        <div 
          className="glass-panel animate-slide-up" 
          style={{ 
            width: '100%', 
            maxWidth: '520px', 
            padding: '40px 32px', 
            background: 'rgba(9, 15, 35, 0.75)', 
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '24px',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8)'
          }}
        >
          {/* Logo brand */}
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div 
              style={{ 
                padding: '12px', 
                background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', 
                borderRadius: '16px', 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                boxShadow: '0 0 25px rgba(99, 102, 241, 0.45)',
                marginBottom: '16px'
              }}
            >
              <Heart size={32} color="#fff" />
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em', color: '#fff', margin: 0 }}>
              VOOC TELEMEDICINE
            </h1>
            <div style={{ fontSize: '0.75rem', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginTop: '4px' }}>
              Virtual OPD Operation Center
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              เน€เธเธ•เธชเธธเธเธ เธฒเธเธ—เธตเน 1 เธเธฃเธฐเธ—เธฃเธงเธเธชเธฒเธเธฒเธฃเธ“เธชเธธเธ เธเธฃเธฐเน€เธ—เธจเนเธ—เธข
            </div>
          </div>

          {/* Tab Method Selection (SSO, Provider ID, ThaiD) */}
          <div style={{ display: 'flex', background: 'rgba(0, 0, 0, 0.4)', padding: '5px', borderRadius: '14px', marginBottom: '24px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <button
              onClick={() => { setLoginMethod('sso'); setThaidScanStep('idle'); }}
              style={{
                flex: 1,
                border: 'none',
                background: loginMethod === 'sso' ? '#6366f1' : 'transparent',
                color: loginMethod === 'sso' ? '#ffffff' : '#94a3b8',
                padding: '8px 4px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                transition: 'all 0.2s ease'
              }}
            >
              <Lock size={12} /> Single Sign-On
            </button>
            <button
              onClick={() => { setLoginMethod('provider'); setThaidScanStep('idle'); }}
              style={{
                flex: 1,
                border: 'none',
                background: loginMethod === 'provider' ? '#0ea5e9' : 'transparent',
                color: loginMethod === 'provider' ? '#ffffff' : '#94a3b8',
                padding: '8px 4px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                transition: 'all 0.2s ease'
              }}
            >
              <KeyRound size={12} /> Provider ID
            </button>
            <button
              onClick={() => { setLoginMethod('thaid'); setThaidScanStep('idle'); }}
              style={{
                flex: 1,
                border: 'none',
                background: loginMethod === 'thaid' ? '#ec4899' : 'transparent',
                color: loginMethod === 'thaid' ? '#ffffff' : '#94a3b8',
                padding: '8px 4px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                transition: 'all 0.2s ease'
              }}
            >
              <QrCode size={12} /> ThaiD Digital ID
            </button>
          </div>

          {/* Role selection inside the login method context (Except when ThaiD scanning is already in progress) */}
          {thaidScanStep === 'idle' && (
            <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.03)', padding: '4px', borderRadius: '12px', marginBottom: '20px', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
              <button
                type="button"
                onClick={() => setLoginRole('พยาบาล')}
                style={{
                  flex: 1,
                  border: 'none',
                  background: loginRole === 'พยาบาล' ? 'rgba(255,255,255,0.08)' : 'transparent',
                  color: loginRole === 'พยาบาล' ? '#38bdf8' : '#94a3b8',
                  padding: '8px',
                  borderRadius: '9px',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Activity size={14} /> เธเธขเธฒเธเธฒเธฅ / เธชเธฑเธเธเธฑเธ” เธฃเธ.
              </button>
              <button
                type="button"
                onClick={() => setLoginRole('แพทย์')}
                style={{
                  flex: 1,
                  border: 'none',
                  background: loginRole === 'แพทย์' ? 'rgba(255,255,255,0.08)' : 'transparent',
                  color: loginRole === 'แพทย์' ? '#c084fc' : '#94a3b8',
                  padding: '8px',
                  borderRadius: '9px',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Award size={14} /> เนเธเธ—เธขเนเธเธนเนเน€เธเธตเนเธขเธงเธเธฒเธ
              </button>
            </div>
          )}

          {/* Form Render based on selection */}
          {loginMethod === 'sso' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {loginRole === 'พยาบาล' ? (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                    เธชเธฑเธเธเธฑเธ”เนเธฃเธเธเธขเธฒเธเธฒเธฅ (Intranet / LAN IP Mapping)
                  </label>
                  <div
                    style={{ width: '100%', padding: '12px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff' }}
                  >
                    {autoHospital} (Auto)
                  </div>
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                    เน€เธฅเธทเธญเธเธเธฑเธเธเธตเธเธนเนเนเธเนเนเธเธ—เธขเนเธญเธญเธเนเธฅเธเน
                  </label>
                  <div style={{ width: '100%', padding: '8px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}>{doctorDisplayName}</div>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                  เธฃเธซเธฑเธชเธเนเธฒเธเธเธงเธฒเธกเธเธฅเธญเธ”เธ เธฑเธข (MOPH Single Sign-On)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ width: '100%', paddingLeft: '38px' }}
                  />
                  <span style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-dark)' }}>
                    <Lock size={16} />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  padding: '12px 24px',
                  marginTop: '10px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)'
                }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'เธเธณเธฅเธฑเธเธ•เธฃเธงเธเธชเธญเธเธชเธดเธ—เธเธดเน...' : 'เธขเธทเธเธขเธฑเธเธฅเนเธญเธเธญเธดเธเน€เธเนเธฒเธ—เธณเธเธฒเธ'}
              </button>
            </form>
          )}

          {loginMethod === 'provider' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                  Provider ID (เธฃเธซเธฑเธชเธเธนเนเนเธซเนเธเธฃเธดเธเธฒเธฃ / เน€เธฅเธเนเธเธญเธเธธเธเธฒเธ•เธงเธดเธเธฒเธเธตเธ)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    value={providerId}
                    onChange={(e) => setProviderId(e.target.value)}
                    placeholder="เน€เธเนเธ PROV-10294 เธซเธฃเธทเธญ เธง.67291"
                    style={{ width: '100%', paddingLeft: '38px' }}
                  />
                  <span style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-dark)' }}>
                    <Fingerprint size={16} />
                  </span>
                </div>
              </div>

              {loginRole === 'พยาบาล' ? (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                    เธฃเธฐเธเธธเธชเธฑเธเธเธฑเธ”เนเธเธเธฒเธฃเธฅเธเธ—เธฐเน€เธเธตเธขเธเธเธถเนเธเธฃเธฐเธเธเธเธเธดเธเธฑเธ•เธดเธเธฒเธ
                  </label>
                  <div
                    style={{ width: '100%', padding: '12px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff' }}
                  >
                    {autoHospital} (Auto)
                  </div>
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                    เธเธนเธเธเธฑเธเธเธตเนเธเธ—เธขเนเธชเธณเธซเธฃเธฑเธเธเธฒเธฃเนเธซเนเธเธณเธเธฃเธถเธเธฉเธฒ
                  </label>
                  <div style={{ width: '100%', padding: '8px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}>{doctorDisplayName}</div>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
                  เธฃเธซเธฑเธชเธเธงเธฒเธกเธเธฅเธญเธ”เธ เธฑเธข PIN (6 เธซเธฅเธฑเธ)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="password"
                    required
                    maxLength={6}
                    value={providerPin}
                    onChange={(e) => setProviderPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="โ€ขโ€ขโ€ขโ€ขโ€ขโ€ข"
                    style={{ width: '100%', paddingLeft: '38px', letterSpacing: '0.4em' }}
                  />
                  <span style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-dark)' }}>
                    <Lock size={16} />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
                  padding: '12px 24px',
                  marginTop: '10px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(14, 165, 233, 0.3)'
                }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'เธเธณเธฅเธฑเธเธ•เธฃเธงเธเธชเธญเธเธเธตเธขเนเนเธฅเธฐเธชเธดเธ—เธเธดเน...' : 'เธขเธทเธเธขเธฑเธเธฅเนเธญเธเธญเธดเธเธ”เนเธงเธข Provider ID'}
              </button>
            </form>
          )}

          {loginMethod === 'thaid' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              
              {thaidScanStep === 'idle' && (
                <div className="animate-slide-up" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '12px', textAlign: 'left', width: '100%' }}>
                    <span style={{ fontWeight: 700, color: '#ec4899' }}>1. เธชเนเธเธเน€เธเนเธฒเนเธเนเนเธเธเธฒเธเธฐ:</span>
                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px 14px', borderRadius: '10px', marginTop: '6px', fontSize: '0.85rem', color: '#fff', border: '1px solid rgba(255,255,255,0.04)' }}>
                      {loginRole === 'พยาบาล' ? (
                        <span>เธชเธดเธ—เธเธดเนเธเธขเธฒเธเธฒเธฅ เธเธฃเธฐเธเธณ <strong style={{ color: '#38bdf8' }}>{autoHospital}</strong></span>
                      ) : (
                        <span>เธเธฒเธขเนเธเธ—เธขเน/เนเธเธ—เธขเนเธเธนเนเน€เธเธตเนเธขเธงเธเธฒเธ: <strong style={{ color: '#c084fc' }}>{doctorDisplayName}</strong></span>
                      )}
                    </div>
                    {/* Selectors mapping for ThaiD identity binding */}
                    <div style={{ marginTop: '10px' }}>
                      {loginRole === 'พยาบาล' ? (
                        <div style={{ width: '100%', padding: '8px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}>
                          {autoHospital} (Auto)
                        </div>
                      ) : (
                        <div style={{ width: '100%', padding: '8px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}>{doctorDisplayName}</div>
                      )}
                    </div>
                  </div>

                  {/* QR Code Container styled elegantly */}
                  <div 
                    style={{ 
                      background: '#fff', 
                      padding: '16px', 
                      borderRadius: '20px', 
                      boxShadow: '0 0 30px rgba(236, 72, 153, 0.25)',
                      border: '4px solid rgba(236, 72, 153, 0.4)',
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '16px'
                    }}
                  >
                    {/* Simulated elegant QR code from ThaiD */}
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span className="pulse-green-dot" style={{ width: '100%', height: '2px', background: '#ec4899', position: 'absolute', top: '50%', boxShadow: '0 0 10px #ec4899', animation: 'scan-laser 2s infinite ease-in-out' }} />
                    </div>
                    {/* Glowing mock QR code representing ThaiD portal */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 10px)', gap: '2px', background: '#fff', padding: '6px' }}>
                      {Array.from({ length: 144 }).map((_, i) => {
                        const isFilled = (i % 3 === 0 || i % 5 === 0 || i < 30 || i > 110 || (i % 12 === 0));
                        return (
                          <div 
                            key={i} 
                            style={{ 
                              width: '10px', 
                              height: '10px', 
                              background: isFilled ? '#0f172a' : '#fff',
                              borderRadius: (i === 0 || i === 11 || i === 132 || i === 143) ? '2px' : '0'
                            }} 
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '20px' }}>
                    เน€เธเธดเธ”เนเธญเธ <strong style={{ color: '#fff' }}>ThaiD</strong> เธเธเนเธ—เธฃเธจเธฑเธเธ—เนเธกเธทเธญเธ–เธทเธญ เน€เธเธทเนเธญเธชเนเธเธ QR Code เธขเธทเธเธขเธฑเธเธ•เธฑเธงเธ•เธเธฃเธฐเธ”เธฑเธเธเธงเธฒเธกเธเธฅเธญเธ”เธ เธฑเธข IAL2.3
                  </div>

                  <button
                    onClick={handleThaidSimulateScan}
                    className="btn-primary"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
                      padding: '12px 24px',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      boxShadow: '0 4px 15px rgba(236, 72, 153, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      justifyContent: 'center',
                      width: '100%'
                    }}
                  >
                    <Smartphone size={16} /> เธเธณเธฅเธญเธเธเธฒเธฃเธชเนเธเธเธ”เนเธงเธขเนเธญเธ ThaiD
                  </button>
                </div>
              )}

              {thaidScanStep === 'scanning' && (
                <div style={{ padding: '30px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(236, 72, 153, 0.1)', border: '2px solid #ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <QrCode size={28} className="animate-pulse" color="#ec4899" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>เธเธณเธฅเธฑเธเธ•เธฃเธงเธเธเธเธเธณเธชเธฑเนเธเน€เธเธทเนเธญเธกเธ•เนเธญ...</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      เธฃเธฐเธเธเธชเนเธเธชเธฑเธเธเธฒเธ“ Secure Token เนเธเธ—เธตเนเนเธ—เธฃเธจเธฑเธเธ—เนเธกเธทเธญเธ–เธทเธญเธเธญเธเธ—เนเธฒเธเนเธฅเนเธง เธเธฃเธธเธ“เธฒเธญเธเธธเธกเธฑเธ•เธดเธเธเนเธญเธเธเธฅเธดเน€เธเธเธฑเธ ThaiD
                    </p>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#ec4899', fontWeight: 600 }}>
                    ๐”’ เธ•เธฃเธงเธเธชเธญเธเธเธฒเธฃเธ—เธณเธฃเธฒเธขเธเธฒเธฃเธขเธทเธเธขเธฑเธเธ•เธฑเธงเธ•เธ (MOPH Gateway Auth v3)
                  </span>
                </div>
              )}

              {thaidScanStep === 'success' && (
                <div style={{ padding: '30px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', border: '2px solid #10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CheckCircle size={28} color="#10b981" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#10b981' }}>เธขเธทเธเธขเธฑเธเธ•เธฑเธงเธ•เธเธ”เธดเธเธดเธ—เธฑเธฅเธชเธณเน€เธฃเนเธ!</h3>
                    <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                      เธชเธดเธ—เธเธดเนเธเธฒเธฃเนเธเนเธเธฒเธเธเธนเธเธเธฑเธ {loginRole === 'พยาบาล' ? autoHospital : doctorDisplayName} เน€เธฃเธตเธขเธเธฃเนเธญเธขเนเธฅเนเธง เธเธณเธฅเธฑเธเธเธณเน€เธเนเธฒเธชเธนเนเธฃเธฐเธเธ...
                    </p>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Removed role bypass in secure mode */}

        </div>
      </div>
    );
  }

  // 2. Logged In View (Strict perspective isolation)
  const getHeaderIconAndColor = () => {
    switch (currentRole) {
      case 'พยาบาล':
        return { icon: Activity, color: '#0ea5e9', text: 'พยาบาล', details: currentNurseHospital };
      case 'แพทย์':
        return { icon: Award, color: '#a855f7', text: 'แพทย์', details: currentDoctor?.name || '' };
      case 'ผู้บริหาร':
        return { icon: Radio, color: '#10b981', text: 'ผู้บริหาร', details: 'Command Center เขต 1' };
      case 'แอดมิน':
        return { icon: ShieldAlert, color: '#f43f5e', text: 'แอดมิน', details: 'แอดมินระบบหลัก' };
      default:
        return { icon: Activity, color: '#6366f1', text: 'เธเธนเนเนเธเน', details: 'VOOC' };
    }
  };

  const HeaderInfo = getHeaderIconAndColor();
  const HeaderIcon = HeaderInfo.icon;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Universal Navbar */}
      <header 
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(9, 15, 35, 0.75)',
          backdropFilter: 'blur(12px)',
          position: 'sticky',
          top: 0,
          zIndex: 999,
          padding: '12px 24px'
        }}
      >
        <div 
          style={{ 
            maxWidth: '1400px', 
            margin: '0 auto', 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center' 
          }}
        >
          {/* Logo brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div 
              style={{ 
                padding: '8px', 
                background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', 
                borderRadius: '10px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                boxShadow: '0 0 15px rgba(99, 102, 241, 0.4)' 
              }}
            >
              <Heart size={20} color="#fff" />
            </div>
            <div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em', color: '#fff' }}>
                VOOC <span style={{ color: '#6366f1', fontWeight: 400 }}>Telemedicine</span>
              </span>
              <div style={{ fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                Virtual OPD Operation Center
              </div>
            </div>
          </div>

          {/* Middle: Active user badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255, 255, 255, 0.03)', padding: '6px 14px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: HeaderInfo.color, boxShadow: `0 0 8px ${HeaderInfo.color}`, display: 'inline-block' }} />
            <HeaderIcon size={14} color={HeaderInfo.color} />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f8fafc' }}>
              เธฅเนเธญเธเธญเธดเธ: {HeaderInfo.text} | <strong style={{ color: HeaderInfo.color }}>{HeaderInfo.details}</strong>
            </span>
          </div>

          {/* Right: Logout button */}
          <button
            onClick={handleLogout}
            className="btn-secondary"
            style={{ 
              padding: '8px 14px', 
              fontSize: '0.8rem', 
              borderColor: 'rgba(239, 68, 68, 0.25)', 
              color: '#ef4444',
              background: 'rgba(239, 68, 68, 0.05)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <LogOut size={14} /> เธญเธญเธเธเธฒเธเธฃเธฐเธเธ
          </button>
        </div>
      </header>

      {/* Main Perspective Views */}
      <main style={{ flex: 1 }}>
        {currentRole === 'พยาบาล' && <NurseDashboard />}
        {currentRole === 'แพทย์' && <DoctorMarketplace />}
        {currentRole === 'ผู้บริหาร' && <ExecutiveDashboard />}
        {currentRole === 'แอดมิน' && <AdminDashboard />}
      </main>

    </div>
  );
};

function App() {
  return (
    <MockDataProvider>
      <AppContent />
    </MockDataProvider>
  );
}

export default App;








