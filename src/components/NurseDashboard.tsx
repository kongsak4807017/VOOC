import React, { useState } from 'react';
import { useMockData } from '../context/MockDataContext';
import type { TelemedTask, PatientSnapshot } from '../context/MockDataContext';
import { 
  Database, Play, XCircle, CheckCircle, FileText, RefreshCw, AlertTriangle, 
  ExternalLink, ArrowRight, Clock, ShieldCheck, Heart, User, Clipboard, Pill 
} from 'lucide-react';

export const NurseDashboard: React.FC = () => {
  const { 
    hosxpQueue, tasks, publishTask, publishTaskFromSnapshot, cancelTask, nurseReviewApprove, 
    nurseRejectTask, syncToHIS, currentNurseHospital
  } = useMockData();

  const [selectedPatient, setSelectedPatient] = useState<PatientSnapshot | null>(null);
  const [priority, setPriority] = useState<'ปกติ' | 'ด่วนที่สุด'>('ปกติ');
  const [customMeetingLink, setCustomMeetingLink] = useState('');
  
  const [reviewTask, setReviewTask] = useState<TelemedTask | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const [activeTab, setActiveTab] = useState<'queue' | 'board' | 'review'>('queue');

  const [searchVn, setSearchVn] = useState('');
  const selectedHospital = currentNurseHospital;
  const [isQuerying, setIsQuerying] = useState(false);
  const [queryStep, setQueryStep] = useState(0);
  const [queriedPatient, setQueriedPatient] = useState<PatientSnapshot | null>(null);
  const [queryError, setQueryError] = useState('');

  // Filter HOSxP local queue: only show own hospital and wait time >= 60 minutes
  const filteredQueue = hosxpQueue.filter(patient => 
    patient.hospitalName === currentNurseHospital && 
    patient.waitingTimeOnsiteMinutes >= 60
  );

  // Filter reviewable tasks: only show completed consultations originating from this nurse's own hospital
  const reviewableTasks = tasks.filter(t => 
    t.patientSnapshot.hospitalName === currentNurseHospital &&
    (t.status === 'Nurse Review' || (t.status === 'Closed' && t.hisSyncStatus === 'NotSynced'))
  );

  const handleQueryHOSxP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchVn.trim()) return;
    setIsQuerying(true);
    setQueryStep(1);
    setQueryError('');
    setQueriedPatient(null);

    // Step 1: Connect local hospital LAN database
    setTimeout(() => {
      setQueryStep(2);
      // Step 2: Fetch Active Visit
      setTimeout(() => {
        setQueryStep(3);
        // Step 3: Fetch EMR History Summary
        setTimeout(() => {
          // Check in local pool (which acts as source HOSxP MySQL)
          const patient = hosxpQueue.find(p => p.vn === searchVn);
          if (patient) {
            // Verify if the patient belongs to this hospital
            if (patient.hospitalName !== selectedHospital) {
              setQueryError(`ตรวจพบคนไข้วิสิตนี้ในเขตสุขภาพ แต่ไม่ได้อยู่ในสังกัด ${selectedHospital} (พบที่ ${patient.hospitalName}) กรุณาเลือกสังกัดโรงพยาบาลที่ถูกต้อง`);
              setQueriedPatient(null);
            } else {
              setQueriedPatient(patient);
              setPriority(patient.age >= 60 ? 'ด่วนที่สุด' : 'ปกติ');
            }
            setIsQuerying(false);
          } else {
            // Check if already active task
            const activeT = tasks.find(t => t.vn === searchVn);
            if (activeT) {
              setQueryError(`วิสิต VN: ${searchVn} นี้ ได้ถูกส่งเข้ารับการตรวจ Telemedicine เรียบร้อยแล้วในรหัสงาน ${activeT.id}`);
            } else {
              setQueryError(`ไม่พบวิสิตผู้ป่วยค้างตรวจ (VN: ${searchVn}) ในระบบ HOSxP MySQL ของ ${selectedHospital} ในวันนี้ กรุณาตรวจสอบการกีย์ข้อมูลที่จุดลงทะเบียน`);
            }
            setIsQuerying(false);
          }
        }, 800);
      }, 600);
    }, 600);
  };

  const handlePublishQueried = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queriedPatient) return;
    publishTaskFromSnapshot(queriedPatient, priority, customMeetingLink || undefined);
    setQueriedPatient(null);
    setSearchVn('');
    setPriority('ปกติ');
    setCustomMeetingLink('');
    setActiveTab('board');
  };

  // Format wait time to string
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')} นาที`;
  };

  // Get SLA styling
  const getSLAStyle = (seconds: number) => {
    if (seconds < 900) return { badge: 'badge-green', text: '#10b981', glow: 'pulse-green-dot' };
    if (seconds < 1800) return { badge: 'badge-yellow', text: '#f59e0b', glow: 'pulse-yellow-dot' };
    if (seconds < 3600) return { badge: 'badge-orange', text: '#ea580c', glow: 'pulse-orange-dot' };
    return { badge: 'badge-red', text: '#ef4444', glow: 'pulse-red-dot' };
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    publishTask(selectedPatient.vn, priority, customMeetingLink || undefined);
    setSelectedPatient(null);
    setPriority('ปกติ');
    setCustomMeetingLink('');
    setActiveTab('board');
  };

  const handleApprove = (task: TelemedTask) => {
    nurseReviewApprove(task.id, 'พว.สุดารัตน์ ใจดี (Nurse Unit-1)');
    // Automatically select the task in review tab to let them click HIS Sync next
    setReviewTask({ ...task, status: 'Closed' });
  };

  const handleReject = (taskId: string) => {
    if (!rejectReason.trim()) return;
    nurseRejectTask(taskId, 'พว.สุดารัตน์ ใจดี (Nurse Unit-1)', rejectReason);
    setReviewTask(null);
    setShowRejectForm(false);
    setRejectReason('');
  };

  const handleSync = (taskId: string) => {
    syncToHIS(taskId, 'พว.สุดารัตน์ ใจดี (Nurse Unit-1)');
    if (reviewTask && reviewTask.id === taskId) {
      setReviewTask(prev => prev ? { ...prev, hisSyncStatus: 'Synced' } : null);
    }
  };

  return (
    <div className="animate-slide-up" style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', paddingBottom: '120px' }}>
      
      {/* Header Panel */}

      {/* Header Panel */}
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(30,41,59,0.8) 100%)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ padding: '6px', background: 'rgba(14, 165, 233, 0.15)', borderRadius: '10px', color: '#0ea5e9' }}>
              <Database size={24} />
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em' }}>
              Nurse Command Center
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            ศูนย์คัดกรอง จัดคิวผู้ป่วย Telemed ปิดงาน และนำส่งผลเวชระเบียนกลับสู่ระบบโรงพยาบาล HOSxP
          </p>

          {/* Active hospital from authenticated nurse session */}
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.03)', padding: '6px 12px', borderRadius: '10px', width: 'fit-content', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600 }}>สังกัดโรงพยาบาลของท่าน (LAN Auth):</span>
            <span style={{ padding: '4px 10px', fontSize: '0.8rem', background: 'rgba(14,165,233,0.12)', color: '#f8fafc', border: '1px solid rgba(56,189,248,0.35)', borderRadius: '8px', fontWeight: 700 }}>
              {currentNurseHospital}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            onClick={() => setActiveTab('queue')}
            className={`btn-secondary ${activeTab === 'queue' ? 'active' : ''}`}
            style={{ 
              borderColor: activeTab === 'queue' ? '#0ea5e9' : '',
              background: activeTab === 'queue' ? 'rgba(14, 165, 233, 0.1)' : '' 
            }}
          >
            คิวคัดกรอง HOSxP ({filteredQueue.length})
          </button>
          <button 
            onClick={() => setActiveTab('board')}
            className={`btn-secondary ${activeTab === 'board' ? 'active' : ''}`}
            style={{ 
              borderColor: activeTab === 'board' ? '#0ea5e9' : '',
              background: activeTab === 'board' ? 'rgba(14, 165, 233, 0.1)' : '' 
            }}
          >
            บอร์ดงานทั้งหมด ({tasks.length})
          </button>
          <button 
            onClick={() => setActiveTab('review')}
            className={`btn-secondary ${activeTab === 'review' ? 'active' : ''}`}
            style={{ 
              borderColor: activeTab === 'review' ? '#0ea5e9' : '',
              background: activeTab === 'review' ? 'rgba(14, 165, 233, 0.1)' : '',
              position: 'relative'
            }}
          >
            รอนำส่งกลับ HIS ({tasks.filter(t => t.status === 'Nurse Review').length})
            {tasks.filter(t => t.status === 'Nurse Review').length > 0 && (
              <span style={{ 
                position: 'absolute', top: '-6px', right: '-6px', width: '18px', height: '18px',
                background: '#ef4444', borderRadius: '50%', color: 'white', fontSize: '0.65rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800
              }}>
                {tasks.filter(t => t.status === 'Nurse Review').length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
        
        {/* Tab 1: Queue list from HOSxP */}
        {activeTab === 'queue' && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            
            {/* Direct VN Query Section (Requested feature) */}
            <div className="glass-panel" style={{ 
              padding: '20px', 
              marginBottom: '28px', 
              border: '1px solid rgba(14, 165, 233, 0.25)', 
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(14, 165, 233, 0.04) 100%)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)' 
            }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8', marginBottom: '4px' }}>
                <Database size={18} />
                ระบบเชื่อมโยงข้อมูลด้วย Secure Web API (Push EMR Snapshot Engine)
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '16px' }}>
                โปรแกรมเชื่อมต่อภายใน รพ. ต้นทางจะทำการคิวรี HOSxP MySQL ภายในระบบ LAN ของตนเอง แล้วทำการ **Push Payload (JSON)** ผ่าน Secure Web API มาที่บอร์ดกลางของ VOOC เพื่อความปลอดภัยสูงสุด (ไม่ต้องเปิดพอร์ต SQL ข้ามเขต)
              </p>

              <form onSubmit={handleQueryHOSxP} style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 600 }}>1. สังกัดโรงพยาบาลผู้ส่งงาน (Client Auth)</span>
                  <div style={{ padding: '8px 12px', fontSize: '0.85rem', width: '220px', background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(56,189,248,0.25)', borderRadius: '8px', color: '#f8fafc', fontWeight: 700 }}>
                    {selectedHospital}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 600 }}>2. คีย์ระบุเลข Visit Number (VN) ของ รพ. ท่าน</span>
                  <input 
                    type="text" 
                    placeholder="เช่น 69022303" 
                    value={searchVn}
                    onChange={(e) => setSearchVn(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '0.85rem', width: '220px' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignSelf: 'flex-end' }}>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    style={{ padding: '8px 16px', fontSize: '0.85rem', height: '38px', background: '#0ea5e9' }}
                    disabled={isQuerying}
                  >
                    {isQuerying ? 'กำลังส่งข้อมูล...' : 'คิวรี HOSxP & Push ไปยัง VOOC'}
                  </button>
                </div>

                {/* Helper guide inside query box */}
                <div style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.75rem', maxWidth: '380px' }}>
                  <strong style={{ color: '#0ea5e9' }}>💡 รหัส VN สำหรับทดสอบสืบค้นข้ามระบบ:</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 8px', marginTop: '4px', color: 'var(--text-muted)' }}>
                    <span>• รพ.แม่จัน: <strong style={{color:'#fff'}}>69022303</strong></span>
                    <span>• รพ.เชียงรายฯ: <strong style={{color:'#fff'}}>69022301</strong></span>
                    <span>• รพ.พะเยา: <strong style={{color:'#fff'}}>69022302</strong></span>
                    <span>• รพ.แพร่: <strong style={{color:'#fff'}}>69022304</strong></span>
                    <span>• รพ.น่าน: <strong style={{color:'#fff'}}>69022305</strong></span>
                  </div>
                </div>
              </form>

              {/* Secure connection logs simulator */}
              {isQuerying && (
                <div className="glass-panel" style={{ padding: '12px', marginTop: '16px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(14,165,233,0.25)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: queryStep >= 1 ? '#0ea5e9' : 'var(--text-dark)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: queryStep >= 1 ? '#0ea5e9' : '#334155' }} />
                    1. โปรแกรม Local HIS Agent ทำการ Query ฐานข้อมูล HOSxP MySQL ภายในวง LAN รพ. {selectedHospital}... {queryStep > 1 && '🟢 สำเร็จ'}
                  </span>
                  <span style={{ color: queryStep >= 2 ? '#0ea5e9' : 'var(--text-dark)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: queryStep >= 2 ? '#0ea5e9' : '#334155' }} />
                    2. แปลงแฟ้มประวัติคนไข้ EMR (Vital Signs, แล็บ, ยาเดิม) เป็น JSON Payload ในระดับมาตรฐาน HL7/FHIR... {queryStep > 2 && '🟢 สำเร็จ'}
                  </span>
                  <span style={{ color: queryStep >= 3 ? '#0ea5e9' : 'var(--text-dark)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: queryStep >= 3 ? '#0ea5e9' : '#334155' }} />
                    3. ส่งคำสั่ง POST /api/v1/tasks/push-snapshot ขึ้น VOOC Cloud... {queryStep > 3 && '🟢 อัพโหลดสำเร็จและสร้าง Task สำเร็จ'}
                  </span>
                </div>
              )}

              {/* Query Error display */}
              {queryError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', padding: '12px', borderRadius: '8px', color: '#ef4444', fontSize: '0.85rem', marginTop: '16px' }}>
                  <AlertTriangle size={16} />
                  <span>{queryError}</span>
                </div>
              )}

              {/* Queried Patient EMR snapshot folder preview */}
              {queriedPatient && (
                <div className="glass-panel animate-slide-up" style={{ 
                  padding: '20px', 
                  marginTop: '16px', 
                  background: 'rgba(15, 23, 42, 0.6)', 
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  boxShadow: '0 0 20px rgba(16, 185, 129, 0.1)' 
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px', marginBottom: '14px' }}>
                    <div>
                      <span className="badge badge-green" style={{ fontSize: '0.65rem', marginBottom: '4px' }}>ดึงข้อมูลประวัติ EMR สำเร็จ</span>
                      <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
                        {queriedPatient.fullname} ({queriedPatient.sex}, {queriedPatient.age} ปี)
                      </h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        โรงพยาบาลต้นทาง: <strong style={{color:'#38bdf8'}}>{queriedPatient.hospitalName}</strong> | แผนก: {queriedPatient.department}
                      </span>
                    </div>

                    <button 
                      onClick={() => setQueriedPatient(null)} 
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
                    >
                      <XCircle size={18} />
                    </button>
                  </div>

                  <form onSubmit={handlePublishQueried} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', fontSize: '0.85rem' }}>
                      
                      {/* Left: clinical snapshots */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(0,0,0,0.15)', padding: '12px', borderRadius: '10px' }}>
                        <div><strong>H.N.:</strong> {queriedPatient.hn} | <strong>V.N.:</strong> {queriedPatient.vn}</div>
                        <div><strong>สัญญาณชีพ (Vital Signs):</strong> BP {queriedPatient.vitalSigns.bp} | HR {queriedPatient.vitalSigns.hr} bpm | Temp {queriedPatient.vitalSigns.temp}°C</div>
                        <div>
                          <strong>ประวัติการแพ้ยา:</strong> 
                          <span style={{ marginLeft: '4px', color: queriedPatient.allergies.includes('ไม่มี') ? '#10b981' : '#f43f5e', fontWeight: 600 }}>
                            {queriedPatient.allergies}
                          </span>
                        </div>
                        <div><strong>ประวัติการเจ็บป่วยเดิม:</strong> {queriedPatient.historyDiagnosis}</div>
                        <div><strong>ยาเดิมต่อเนื่อง:</strong> {queriedPatient.historyMedications}</div>
                      </div>

                      {/* Right: configuration form */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '4px' }}>
                            ระดับความเร่งด่วน (Priority)
                          </label>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => setPriority('ปกติ')}
                              style={{
                                flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid', fontSize: '0.8rem', fontWeight: 600,
                                background: priority === 'ปกติ' ? 'rgba(14,165,233,0.12)' : 'rgba(255,255,255,0.02)',
                                borderColor: priority === 'ปกติ' ? '#0ea5e9' : 'rgba(255,255,255,0.06)',
                                color: priority === 'ปกติ' ? '#0ea5e9' : 'var(--text-muted)'
                              }}
                            >
                              ปกติ (SLA 60 น.)
                            </button>
                            <button
                              type="button"
                              onClick={() => setPriority('ด่วนที่สุด')}
                              style={{
                                flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid', fontSize: '0.8rem', fontWeight: 600,
                                background: priority === 'ด่วนที่สุด' ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.02)',
                                borderColor: priority === 'ด่วนที่สุด' ? '#ef4444' : 'rgba(255,255,255,0.06)',
                                color: priority === 'ด่วนที่สุด' ? '#ef4444' : 'var(--text-muted)'
                              }}
                            >
                              ด่วนที่สุด (SLA 15 น.)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '4px' }}>
                            ห้องวิดีโอ MOPH Meeting Link
                          </label>
                          <input 
                            type="text" 
                            placeholder="ปล่อยว่างเพื่อสุ่มลิงก์อัตโนมัติ" 
                            value={customMeetingLink}
                            onChange={(e) => setCustomMeetingLink(e.target.value)}
                            style={{ padding: '6px 10px', fontSize: '0.8rem', width: '100%' }}
                          />
                        </div>

                        <button
                          type="submit"
                          className="btn-primary"
                          style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', padding: '10px 16px', fontSize: '0.85rem', width: '100%', marginTop: '4px' }}
                        >
                          ยืนยันอนุมัติและส่งเคสขึ้นบอร์ดกลางแพทย์ <ArrowRight size={16} />
                        </button>
                      </div>

                    </div>
                  </form>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={20} color="#0ea5e9" />
                คิวผู้ป่วยสะสมค้างตรวจใน HOSxP รอนานเกิน 60 นาที (ดึงออโต้ราย รพ.)
              </h2>
              <span className="badge badge-green" style={{ fontSize: '0.8rem' }}>
                สังกัด: {currentNurseHospital}
              </span>
            </div>

            {filteredQueue.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-muted)' }}>
                <Clipboard size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                <h3>ไม่มีคิวผู้ป่วยรอนานเกิน 60 นาทีของ {currentNurseHospital}</h3>
                <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>
                  ระบบคัดกรองอัจฉริยะประเมินว่าไม่มีผู้ป่วยติดขัดค้างรอนานกว่าเกณฑ์ในขณะนี้ หรือถูกดันขึ้นบอร์ดหมดแล้ว
                </p>
              </div>
            ) : (
              <div className="glass-table-container">
                <table className="glass-table">
                  <thead>
                    <tr>
                      <th>HN / VN</th>
                      <th>คนไข้ / เพศ / อายุ</th>
                      <th>แผนก / โรงพยาบาล</th>
                      <th>อาการสำคัญ (Chief Complaint)</th>
                      <th>เวลารอใน รพ. ท้องถิ่น</th>
                      <th>สัญญาณชีพแรกรับ</th>
                      <th>ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredQueue.map(patient => (
                      <tr key={patient.vn}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#f8fafc' }}>HN: {patient.hn}</div>
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>VN: {patient.vn}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{patient.fullname}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            เพศ {patient.sex} | {patient.age} ปี
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500, color: '#38bdf8' }}>{patient.department}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{patient.hospitalName}</div>
                        </td>
                        <td style={{ maxWidth: '240px', fontSize: '0.85rem' }}>{patient.chiefComplaint}</td>
                        <td>
                          <span className="badge badge-red" style={{ fontWeight: 800 }}>
                            {patient.waitingTimeOnsiteMinutes} นาที
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.85rem', display: 'grid', gridTemplateColumns: 'auto auto', gap: 'x 12px' }}>
                            <span>BP: <strong style={{color: '#f8fafc'}}>{patient.vitalSigns.bp}</strong></span>
                            <span>HR: <strong style={{color: '#f8fafc'}}>{patient.vitalSigns.hr} /m</strong></span>
                            <span>Temp: <strong style={{color: '#f8fafc'}}>{patient.vitalSigns.temp}°C</strong></span>
                          </div>
                        </td>
                        <td>
                          <button 
                            className="btn-primary" 
                            style={{ padding: '8px 14px', fontSize: '0.8rem' }}
                            onClick={() => setSelectedPatient(patient)}
                          >
                            <Play size={14} /> ดันขึ้นบอร์ดกลาง
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: All Tasks Board */}
        {activeTab === 'board' && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={20} color="#0ea5e9" />
              รายการภาระงานตรวจ Telemedicine วันนี้
            </h2>

            {tasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-muted)' }}>
                <AlertTriangle size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                <h3>ยังไม่มีบัตรงาาน Telemed ถูกสร้างในระบบวันนี้</h3>
                <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>กรุณากลับไปที่หน้า "คิวคัดกรอง HOSxP" และเลือกสร้างงานเพื่อนำขึ้นระบบ</p>
              </div>
            ) : (
              <div className="glass-table-container">
                <table className="glass-table">
                  <thead>
                    <tr>
                      <th>เลขงาน / VN</th>
                      <th>คนไข้ / โรงพยาบาล</th>
                      <th>ความเร่งด่วน</th>
                      <th>ผู้รับงาน (แพทย์)</th>
                      <th>เวลารอตรวจ (SLA)</th>
                      <th>สถานะ</th>
                      <th>การดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map(task => {
                      const sla = getSLAStyle(task.waitingTimeSeconds);
                      return (
                        <tr key={task.id}>
                          <td>
                            <div style={{ fontWeight: 800, color: '#38bdf8' }}>{task.id}</div>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>VN: {task.vn}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{task.patientSnapshot.fullname}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {task.patientSnapshot.hospitalName} ({task.patientSnapshot.provinceName})
                            </div>
                          </td>
                          <td>
                            <span className={task.priority === 'ด่วนที่สุด' ? 'badge badge-red' : 'badge badge-primary'}>
                              {task.priority}
                            </span>
                          </td>
                          <td>
                            {task.acceptedByDoctor ? (
                              <div>
                                <div style={{ fontWeight: 600, color: '#a855f7' }}>{task.acceptedByDoctor.name}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{task.acceptedByDoctor.hospital}</div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-dark)', fontStyle: 'italic' }}>รอแพทย์รับงาน...</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span className={`pulse-green-dot ${sla.glow}`} style={{ width: '8px', height: '8px', borderRadius: '50%', background: sla.text }} />
                              <span style={{ fontWeight: 700, color: sla.text }}>
                                {formatTime(task.waitingTimeSeconds)}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${
                              task.status === 'Published' ? 'badge-primary' : 
                              task.status === 'Accepted' ? 'badge-yellow' : 
                              task.status === 'In Consultation' ? 'badge-orange' : 
                              task.status === 'Nurse Review' ? 'badge-red' : 
                              task.status === 'Closed' ? 'badge-green' : 'badge-secondary'
                            }`}>
                              {task.status === 'Published' ? 'บอร์ดกลาง (ดึงแพทย์)' : 
                               task.status === 'Accepted' ? 'แพทย์กดรับแล้ว' : 
                               task.status === 'In Consultation' ? 'กำลังตรวจรักษา' : 
                               task.status === 'Nurse Review' ? 'รอพยาบาลปิดงาน' : 
                               task.status === 'Closed' ? 'ปิดงานเรียบร้อย' : 'ยกเลิก'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              {task.status === 'Nurse Review' && (
                                <button 
                                  className="btn-primary" 
                                  style={{ padding: '6px 10px', fontSize: '0.75rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', boxShadow: 'none' }}
                                  onClick={() => {
                                    setReviewTask(task);
                                    setActiveTab('review');
                                  }}
                                >
                                  ตรวจทานผล
                                </button>
                              )}
                              {task.status === 'Closed' && task.hisSyncStatus === 'NotSynced' && (
                                <button 
                                  className="btn-primary" 
                                  style={{ padding: '6px 10px', fontSize: '0.75rem', background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)', boxShadow: 'none' }}
                                  onClick={() => {
                                    setReviewTask(task);
                                    setActiveTab('review');
                                  }}
                                >
                                  ส่งเข้า HOSxP
                                </button>
                              )}
                              {['Published', 'Accepted'].includes(task.status) && (
                                <button 
                                  className="btn-secondary" 
                                  style={{ padding: '6px 8px', borderColor: '#ef4444', color: '#ef4444', background: 'transparent' }}
                                  onClick={() => {
                                    const reason = prompt('กรุณากรอกเหตุผลในการยกเลิกงานนี้:');
                                    if (reason) cancelTask(task.id, reason);
                                  }}
                                >
                                  ยกเลิก
                                </button>
                              )}
                              {task.status === 'Closed' && task.hisSyncStatus === 'Synced' && (
                                <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
                                  <ShieldCheck size={14} /> สำเร็จ (HIS)
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Nurse Review & Sync HOSxP Portal */}
        {activeTab === 'review' && (
          <div style={{ display: 'grid', gridTemplateColumns: reviewTask ? '350px 1fr' : '1fr', gap: '24px' }}>
            
            {/* List side */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>รายการเวชระเบียนที่ต้องตรวจสอบ</h3>
              
              {reviewableTasks.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '30px 10px' }}>
                  ไม่มีเวชระเบียนรอนำส่งของ {currentNurseHospital} ในขณะนี้
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {reviewableTasks.map(t => (
                    <div 
                      key={t.id}
                      onClick={() => {
                        setReviewTask(t);
                        setShowRejectForm(false);
                      }}
                      className="glass-panel"
                      style={{ 
                        padding: '12px', 
                        cursor: 'pointer',
                        borderColor: reviewTask?.id === t.id ? '#0ea5e9' : 'rgba(255,255,255,0.06)',
                        background: reviewTask?.id === t.id ? 'rgba(14,165,233,0.08)' : 'rgba(15,23,42,0.4)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.85rem' }}>{t.id}</span>
                        <span className={`badge ${t.status === 'Nurse Review' ? 'badge-red' : 'badge-green'}`} style={{ fontSize: '0.65rem' }}>
                          {t.status === 'Nurse Review' ? 'รอพยาบาลปิดงาน' : 'เสร็จบนแอป/รอ HIS'}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginTop: '6px' }}>{t.patientSnapshot.fullname}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.patientSnapshot.hospitalName}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Document details review side */}
            {reviewTask ? (
              <div className="glass-panel" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px', marginBottom: '20px' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      แฟ้มตรวจสอบเอกสารทางการแพทย์
                    </span>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      เลขงานตรวจ: {reviewTask.id}
                      <span className={`badge ${reviewTask.status === 'Closed' ? 'badge-green' : 'badge-yellow'}`} style={{ fontSize: '0.75rem' }}>
                        {reviewTask.status === 'Closed' ? 'เวชระเบียนบันทึกฝั่ง VOOC สำเร็จ' : 'รอบันทึกผลเวชระเบียน'}
                      </span>
                    </h2>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {reviewTask.status === 'Nurse Review' && (
                      <>
                        <button 
                          className="btn-danger" 
                          style={{ padding: '8px 16px', fontSize: '0.85rem', background: '#ef4444' }}
                          onClick={() => setShowRejectForm(!showRejectForm)}
                        >
                          <XCircle size={16} /> ส่งกลับให้แพทย์แก้ไข
                        </button>
                        <button 
                          className="btn-primary" 
                          style={{ padding: '8px 16px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                          onClick={() => handleApprove(reviewTask)}
                        >
                          <CheckCircle size={16} /> อนุมัติบันทึกเวชระเบียน VOOC
                        </button>
                      </>
                    )}
                    {reviewTask.status === 'Closed' && reviewTask.hisSyncStatus === 'NotSynced' && (
                      <button 
                        className="btn-primary" 
                        style={{ padding: '10px 20px', fontSize: '0.9rem', background: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)' }}
                        onClick={() => handleSync(reviewTask.id)}
                      >
                        <RefreshCw size={16} /> ส่งผลกลับเข้า HIS โรงพยาบาล ({reviewTask.patientSnapshot.hospitalName})
                      </button>
                    )}
                    {reviewTask.hisSyncStatus === 'Synced' && (
                      <div className="badge badge-green" style={{ padding: '10px 18px', fontSize: '0.85rem' }}>
                        <ShieldCheck size={18} /> ส่งกลับเข้าเวชระเบียนโรงพยาบาลสำเร็จแล้ว
                      </div>
                    )}
                  </div>
                </div>

                {/* Reject Form toggle */}
                {showRejectForm && (
                  <div className="glass-panel" style={{ padding: '16px', marginBottom: '20px', border: '1px solid rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.05)' }}>
                    <h4 style={{ color: '#ef4444', marginBottom: '8px', fontWeight: 600 }}>เหตุผลการตีกลับให้แพทย์แก้ไข</h4>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="text"
                        placeholder="เช่น ประวัติอาการไม่ครบถ้วน, ตรวจร่างกายไม่สอดคล้อง, ยาไม่ตรงแผน..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button 
                        className="btn-danger" 
                        style={{ padding: '8px 16px' }} 
                        onClick={() => handleReject(reviewTask.id)}
                      >
                        ยืนยันส่งกลับ
                      </button>
                    </div>
                  </div>
                )}

                {/* Case File Folders comparison layout */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  
                  {/* Left: Original HOSxP File */}
                  <div className="glass-panel" style={{ padding: '20px', background: 'rgba(15,23,42,0.3)' }}>
                    <h4 style={{ fontSize: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}>
                      <Clipboard size={16} /> ข้อมูลประวัติจาก HOSxP OPD visit (เดิม)
                    </h4>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>ผู้ป่วย:</span>
                        <div style={{ fontWeight: 600, color: '#f8fafc' }}>
                          {reviewTask.patientSnapshot.fullname} ({reviewTask.patientSnapshot.sex}, {reviewTask.patientSnapshot.age} ปี)
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>HN:</span>
                          <div style={{ fontWeight: 600 }}>{reviewTask.patientSnapshot.hn}</div>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>VN:</span>
                          <div style={{ fontWeight: 600 }}>{reviewTask.patientSnapshot.vn}</div>
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>แผนกต้นทาง:</span>
                        <div>{reviewTask.patientSnapshot.department}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>ความดันและสัญญาณชีพแรกรับ:</span>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '4px', background: 'rgba(0,0,0,0.15)', padding: '8px', borderRadius: '8px' }}>
                          <span>BP: <strong>{reviewTask.patientSnapshot.vitalSigns.bp}</strong> mmHg</span>
                          <span>HR: <strong>{reviewTask.patientSnapshot.vitalSigns.hr}</strong> /min</span>
                          <span>Temp: <strong>{reviewTask.patientSnapshot.vitalSigns.temp}</strong> °C</span>
                          <span>BW: <strong>{reviewTask.patientSnapshot.vitalSigns.weight}</strong> kg</span>
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>ประวัติการแพ้ยา:</span>
                        <div style={{ color: reviewTask.patientSnapshot.allergies.includes('ไม่มี') ? '#10b981' : '#f43f5e', fontWeight: 600 }}>
                          {reviewTask.patientSnapshot.allergies}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>ประวัติการเจ็บป่วยเดิม (Diagnosis History):</span>
                        <div style={{ background: 'rgba(0,0,0,0.1)', padding: '6px', borderRadius: '4px', fontStyle: 'italic' }}>
                          {reviewTask.patientSnapshot.historyDiagnosis}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>ยาเดิมที่ทานอยู่:</span>
                        <div>{reviewTask.patientSnapshot.historyMedications}</div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Telemed Treatment File (VOOC Database) */}
                  <div className="glass-panel" style={{ padding: '20px', background: 'rgba(15,23,42,0.3)', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                    <h4 style={{ fontSize: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: '#a855f7' }}>
                      <Heart size={16} /> บันทึกการตรวจรักษา Telemed (VOOC Platform)
                    </h4>

                    {reviewTask.consultationNote ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', gap: '10px', background: 'rgba(168, 85, 247, 0.08)', padding: '8px', borderRadius: '8px', border: '1px solid rgba(168, 85, 247, 0.15)' }}>
                          <User size={16} color="#a855f7" />
                          <div>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>แพทย์ผู้ทำการรักษา:</span>
                            <div style={{ fontWeight: 600, color: '#f8fafc' }}>
                              {reviewTask.acceptedByDoctor?.name} (เลขใบอนุญาต: {reviewTask.acceptedByDoctor?.licenseNumber})
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {reviewTask.acceptedByDoctor?.specialty} | {reviewTask.acceptedByDoctor?.hospital}
                            </div>
                          </div>
                        </div>

                        <div>
                          <strong style={{ color: '#a855f7' }}>SOAP Note:</strong>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px', background: 'rgba(0,0,0,0.15)', padding: '10px', borderRadius: '8px' }}>
                            <div><strong style={{color: '#94a3b8'}}>S (Subjective):</strong> {reviewTask.consultationNote.subjective}</div>
                            <div><strong style={{color: '#94a3b8'}}>O (Objective):</strong> {reviewTask.consultationNote.objective}</div>
                            <div><strong style={{color: '#94a3b8'}}>A (Assessment):</strong> {reviewTask.consultationNote.assessment}</div>
                            <div><strong style={{color: '#94a3b8'}}>P (Plan):</strong> {reviewTask.consultationNote.plan}</div>
                          </div>
                        </div>

                        <div>
                          <strong style={{ color: '#a855f7', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Pill size={14} /> รายการสั่งจ่ายยา (Medications):
                          </strong>
                          {reviewTask.consultationNote.prescribedMedications.length === 0 ? (
                            <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '4px' }}>ไม่มีการสั่งยา</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
                              {reviewTask.consultationNote.prescribedMedications.map(med => (
                                <div 
                                  key={med.id} 
                                  style={{ 
                                    display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.03)', 
                                    padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' 
                                  }}
                                >
                                  <div>
                                    <strong style={{ color: '#f8fafc' }}>{med.name}</strong>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{med.dosage}</div>
                                  </div>
                                  <div style={{ fontWeight: 600, color: '#38bdf8' }}>x {med.quantity} เม็ด/ขวด</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <strong style={{ color: '#a855f7' }}>แผนการรักษาร่วมและคำแนะนำ (Treatment Plan):</strong>
                          <div style={{ marginTop: '4px' }}>{reviewTask.consultationNote.treatmentPlan}</div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>ผลลัพธ์การตรวจ (Disposition):</span>
                            <div style={{ fontWeight: 700, color: '#10b981' }}>
                              {reviewTask.consultationNote.disposition === 'Completed' ? 'ตรวจรักษาเสร็จสมบูรณ์' :
                               reviewTask.consultationNote.disposition === 'Refer' ? 'ส่งต่อโรงพยาบาลใหญ่' :
                               reviewTask.consultationNote.disposition === 'OnsiteNeeded' ? 'ต้องตรวจเพิ่มที่รพ.' : 'นัดหมายติดตามอาการ'}
                            </div>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>อาการเฝ้าระวังที่ต้องพบแพทย์ทันที:</span>
                            <div style={{ color: '#f43f5e', fontWeight: 600 }}>{reviewTask.consultationNote.redFlagAdvice || '-'}</div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        แพทย์ยังไม่ได้ทำการส่งผล SOAP Note
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <FileText size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                <h3>กรุณาเลือกรายการด้านซ้ายเพื่อทำการตรวจเอกสารเวชระเบียน</h3>
                <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>เลือกรายการเวชระเบียนเพื่อตรวจสอบ SOAP ยา แผนการรักษา และประทับตราอนุมัติ หรือส่ง Sync ข้อมูลเข้า HIS โรงพยาบาล</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Patient Create Task Modal */}
      {selectedPatient && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1100, 
          background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' 
        }}>
          <div className="glass-panel animate-slide-up" style={{ width: '100%', maxWidth: '600px', padding: '28px', background: 'var(--bg-darker)', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-title)' }}>
                ออกเลขที่งาน Telemedicine Task
              </h3>
              <button 
                onClick={() => setSelectedPatient(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handlePublish} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Patient overview inside modal */}
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: '0.75rem', color: '#0ea5e9', fontWeight: 700 }}>ดึงข้อมูลวิสิตจาก HOSxP H.N. {selectedPatient.hn}</span>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>{selectedPatient.fullname} ({selectedPatient.age} ปี)</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  <strong>อาการสำคัญ:</strong> {selectedPatient.chiefComplaint}
                </p>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  <strong>โรงพยาบาลต้นทาง:</strong> {selectedPatient.hospitalName}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                  เลือกระดับความเร่งด่วน (Priority)
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setPriority('ปกติ')}
                    style={{
                      flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid',
                      fontWeight: 600, fontSize: '0.9rem',
                      background: priority === 'ปกติ' ? 'rgba(14,165,233,0.15)' : 'rgba(255,255,255,0.02)',
                      borderColor: priority === 'ปกติ' ? '#0ea5e9' : 'rgba(255,255,255,0.08)',
                      color: priority === 'ปกติ' ? '#0ea5e9' : 'var(--text-muted)'
                    }}
                  >
                    ปกติ (Green SLA - 60 นาที)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('ด่วนที่สุด')}
                    style={{
                      flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid',
                      fontWeight: 600, fontSize: '0.9rem',
                      background: priority === 'ด่วนที่สุด' ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.02)',
                      borderColor: priority === 'ด่วนที่สุด' ? '#ef4444' : 'rgba(255,255,255,0.08)',
                      color: priority === 'ด่วนที่สุด' ? '#ef4444' : 'var(--text-muted)'
                    }}
                  >
                    ด่วนที่สุด (Red SLA - 15 นาที)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                  ห้องตรวจ MOPH Meeting Room Link (ดึงอัตโนมัติ)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    value={customMeetingLink}
                    onChange={(e) => setCustomMeetingLink(e.target.value)}
                    placeholder="ปล่อยว่างเพื่อสร้างห้อง MOPH Meeting อัตโนมัติ"
                    style={{ width: '100%', paddingRight: '40px' }}
                  />
                  <span style={{ position: 'absolute', right: '12px', top: '12px', color: '#10b981' }}>
                    <ExternalLink size={16} />
                  </span>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dark)', marginTop: '4px', display: 'block' }}>
                  ห้องวิดีโอถูกสร้างบนคลาวด์กระทรวงสาธารณสุขของไทยโดยตรง ปลอดภัยตาม PDPA
                </span>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedPatient(null)}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                >
                  อนุมัติและเผยแพร่งาน <ArrowRight size={16} />
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

