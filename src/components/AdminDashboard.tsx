import React, { useState } from 'react';
import { useMockData } from '../context/MockDataContext';
import { ShieldAlert, Users, Plus, ShieldCheck } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { doctors, auditLogs, addDoctor, toggleDoctorStatus } = useMockData();

  // Doctor Form State
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('เวชปฏิบัติทั่วไป (General Practice)');
  const [docHospital, setDocHospital] = useState('รพ.เชียงรายประชานุเคราะห์');
  const [docLicense, setDocLicense] = useState('');

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !docLicense.trim()) return;

    addDoctor({
      id: `DOC-${Math.floor(100 + Math.random() * 900)}`,
      name: docName,
      specialty: docSpecialty,
      hospital: docHospital,
      licenseNumber: docLicense
    });

    setDocName('');
    setDocLicense('');
  };

  return (
    <div className="animate-slide-up" style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', paddingBottom: '120px' }}>
      
      {/* Header Panel */}
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(244,63,94,0.1) 100%)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ padding: '6px', background: 'rgba(244, 63, 94, 0.15)', borderRadius: '10px', color: '#f43f5e' }}>
              <ShieldAlert size={24} />
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em' }}>
              System Admin Suite
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            แผงควบคุมระบบตรวจสอบความถูกต้องความปลอดภัย (Audit Logs) และการจัดการแพทย์ในเขตสุขภาพ
          </p>
        </div>

        <span className="badge badge-red" style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
          โหมดผู้ดูแลระบบความปลอดภัยสูงสุด
        </span>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '24px' }}>
        
        {/* Left: Doctor Management and Register */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Add doctor form */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px', color: '#f43f5e' }}>
              <Plus size={18} /> ลงทะเบียนแพทย์ใหม่เข้าระบบ
            </h3>

            <form onSubmit={handleAddDoctor} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '4px', color: '#94a3b8' }}>ชื่อ-นามสกุลแพทย์ *</label>
                <input 
                  type="text" 
                  required
                  placeholder="เช่น นพ.สมศักดิ์ ชูเกียรติ"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '4px', color: '#94a3b8' }}>เลขที่ใบอนุญาตเวชกรรม (ว. เลขที่) *</label>
                <input 
                  type="text" 
                  required
                  placeholder="เช่น ว.58241"
                  value={docLicense}
                  onChange={(e) => setDocLicense(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '4px', color: '#94a3b8' }}>ความเชี่ยวชาญ / แผนก</label>
                <select 
                  value={docSpecialty}
                  onChange={(e) => setDocSpecialty(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <option value="เวชปฏิบัติทั่วไป (General Practice)">เวชปฏิบัติทั่วไป (General Practice)</option>
                  <option value="เวชศาสตร์ครอบครัว (Family Medicine)">เวชศาสตร์ครอบครัว (Family Medicine)</option>
                  <option value="อายุรศาสตร์ทั่วไป (Internal Medicine)">อายุรศาสตร์ทั่วไป (Internal Medicine)</option>
                  <option value="อายุรศาสตร์โรคหัวใจ (Cardiology)">อายุรศาสตร์โรคหัวใจ (Cardiology)</option>
                  <option value="กุมารเวชศาสตร์ (Pediatrics)">กุมารเวชศาสตร์ (Pediatrics)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '4px', color: '#94a3b8' }}>โรงพยาบาลต้นสังกัด</label>
                <select 
                  value={docHospital}
                  onChange={(e) => setDocHospital(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <option value="รพ.เชียงรายประชานุเคราะห์">รพ.เชียงรายประชานุเคราะห์</option>
                  <option value="รพ.พะเยา">รพ.พะเยา</option>
                  <option value="รพ.แพร่">รพ.แพร่</option>
                  <option value="รพ.น่าน">รพ.น่าน</option>
                  <option value="รพ.แม่จัน">รพ.แม่จัน</option>
                </select>
              </div>

              <button 
                type="submit" 
                className="btn-primary" 
                style={{ background: 'linear-gradient(135deg, #f43f5e 0%, #be123c 100%)', marginTop: '10px' }}
              >
                ยืนยันการลงทะเบียน
              </button>
            </form>
          </div>

          {/* Quick Doctor state switcher */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}>
              <Users size={18} /> รายชื่อแพทย์สัญญารับงานร่วมกัน
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {doctors.map(doc => (
                <div 
                  key={doc.id}
                  style={{ 
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{doc.name}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {doc.licenseNumber} | {doc.hospital}
                    </span>
                  </div>

                  <button
                    onClick={() => toggleDoctorStatus(doc.id)}
                    style={{
                      background: doc.isOnline ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid',
                      borderColor: doc.isOnline ? '#10b981' : 'rgba(255,255,255,0.1)',
                      color: doc.isOnline ? '#10b981' : 'var(--text-muted)',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 600
                    }}
                  >
                    {doc.isOnline ? 'ONLINE' : 'OFFLINE'}
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right: Security & PDPA Audit Logs */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', color: '#f43f5e' }}>
            <ShieldCheck size={22} />
            บันทึกประวัติความปลอดภัยและการจัดการข้อมูลผู้ป่วย (PDPA Audit Logs)
          </h3>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
            บันทึกรายละเอียดประวัติการกระทำ การดึงประวัติ และการส่งข้อมูลเวชระเบียนกลับ HIS รพ. เพื่อประโยชน์ในทางกฎหมายและมาตรฐานระดับราชการกระทรวงสาธารณสุข (ข้อมูลถูกเก็บรักษา 10 ปีตามนโยบาย)
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '550px', overflowY: 'auto', paddingRight: '8px' }}>
            {auditLogs.map(log => (
              <div 
                key={log.id} 
                className="glass-panel" 
                style={{ 
                  padding: '14px', 
                  background: 'rgba(0,0,0,0.15)', 
                  borderLeft: `3px solid ${
                    log.role === 'System' ? '#6366f1' : 
                    log.role === 'Nurse Controller' ? '#0ea5e9' : 
                    log.role === 'Doctor' ? '#a855f7' : '#f43f5e'
                  }`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.8rem', color: '#f8fafc' }}>
                    {log.actorName} ({log.role})
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {log.timestamp}
                  </span>
                </div>
                
                <div style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: '6px', color: '#38bdf8' }}>
                  {log.action}
                </div>

                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>
                  {log.details}
                </p>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px', fontSize: '0.7rem', color: 'var(--text-dark)' }}>
                  LOG_ID: {log.id} | SHA-256 Verified
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
