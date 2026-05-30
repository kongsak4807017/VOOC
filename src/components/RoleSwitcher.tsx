import React from 'react';
import { useMockData } from '../context/MockDataContext';
import { Activity, ShieldAlert, Award, Radio } from 'lucide-react';

export const RoleSwitcher: React.FC = () => {
  const { currentRole, setCurrentRole, doctors, currentDoctor, setCurrentDoctor } = useMockData();

  const roles = [
    { name: 'พยาบาล', label: 'Nurse Controller', icon: Activity, color: '#0ea5e9' },
    { name: 'แพทย์', label: 'Doctor Marketplace', icon: Award, color: '#a855f7' },
    { name: 'ผู้บริหาร', label: 'Executive Command', icon: Radio, color: '#10b981' },
    { name: 'แอดมิน', label: 'System Admin', icon: ShieldAlert, color: '#f43f5e' }
  ] as const;

  return (
    <div 
      className="glass-panel" 
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1000,
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        maxWidth: '90%',
        background: 'rgba(9, 15, 35, 0.85)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: '24px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingRight: '16px', borderRight: '1px solid rgba(255, 255, 255, 0.1)' }}>
        <span style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
          Simulation Center
        </span>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 10px #10b981' }} />
          ระบบจำลองกำลังทำงาน
        </span>
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        {roles.map(role => {
          const Icon = role.icon;
          const isActive = currentRole === role.name;

          return (
            <button
              key={role.name}
              onClick={() => setCurrentRole(role.name)}
              style={{
                background: isActive ? role.color : 'transparent',
                border: 'none',
                color: isActive ? '#020617' : '#94a3b8',
                padding: '8px 16px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                fontSize: '0.85rem',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isActive ? `0 4px 15px ${role.color}44` : 'none'
              }}
            >
              <Icon size={16} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.1 }}>
                <span style={{ fontSize: '0.8rem' }}>{role.name}</span>
                <span style={{ fontSize: '0.6rem', opacity: 0.8, fontWeight: 500 }}>{role.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {currentRole === 'แพทย์' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '16px', borderLeft: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>สวมบทเป็น:</span>
          <select
            value={currentDoctor?.id || ''}
            onChange={(e) => {
              const doc = doctors.find(d => d.id === e.target.value);
              if (doc) setCurrentDoctor(doc);
            }}
            style={{
              padding: '4px 8px',
              fontSize: '0.8rem',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              color: '#f8fafc'
            }}
          >
            {doctors.filter(d => d.isOnline).map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.name} ({doc.specialty.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};
