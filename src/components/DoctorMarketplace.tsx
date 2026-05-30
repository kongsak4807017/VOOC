import React, { useState, useEffect } from 'react';
import { useMockData } from '../context/MockDataContext';
import type { TelemedTask, MedicationItem } from '../context/MockDataContext';
import { 
  Award, Heart, User, CheckSquare, Clock, Video, FileText, Plus, Trash2, 
  ChevronRight, ArrowLeft, Send, ShieldAlert, AlertTriangle, Play, Clipboard, Pill
} from 'lucide-react';

export const DoctorMarketplace: React.FC = () => {
  const { 
    tasks, currentDoctor, acceptTask, releaseTask, startConsultation, submitConsultation 
  } = useMockData();

  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'history'>('available');
  const [selectedTask, setSelectedTask] = useState<TelemedTask | null>(null);

  // SOAP Form State
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState('');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [disposition, setDisposition] = useState<'Completed' | 'Refer' | 'OnsiteNeeded' | 'Appointment'>('Completed');
  const [redFlagAdvice, setRedFlagAdvice] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');

  // Prescription Form State
  const [medsList, setMedsList] = useState<MedicationItem[]>([]);
  const [selectedMed, setSelectedMed] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medQty, setMedQty] = useState(30);

  // Common prefilled drugs pool
  const mockDrugs = [
    { name: 'Metformin 500 mg', defaultDosage: 'รับประทานครั้งละ 1 เม็ด วันละ 2 ครั้ง หลังอาหารเช้า-เย็น' },
    { name: 'Losartan 50 mg', defaultDosage: 'รับประทานครั้งละ 1 เม็ด วันละ 1 ครั้ง หลังอาหารเช้า' },
    { name: 'Amlodipine 5 mg', defaultDosage: 'รับประทานครั้งละ 1 เม็ด วันละ 1 ครั้ง หลังอาหารเช้า' },
    { name: 'Simvastatin 20 mg', defaultDosage: 'รับประทานครั้งละ 1 เม็ด วันละ 1 ครั้ง ก่อนนอน' },
    { name: 'Paracetamol 500 mg', defaultDosage: 'รับประทานครั้งละ 1-2 เม็ด ทุก 4-6 ชั่วโมง เมื่อมีอาการปวดหรือไข้' },
    { name: 'Cetirizine 10 mg', defaultDosage: 'รับประทานครั้งละ 1 เม็ด วันละ 1 ครั้ง หลังอาหารเช้าหรือก่อนนอน' },
    { name: 'Triamcinolone 0.1% cream', defaultDosage: 'ทาบางๆ บริเวณผิวหนังที่มีอาการแพ้ วันละ 2 ครั้ง เช้า-เย็น' }
  ];

  // Set default dosage when drug is chosen
  useEffect(() => {
    const drug = mockDrugs.find(d => d.name === selectedMed);
    if (drug) {
      setMedDosage(drug.defaultDosage);
    }
  }, [selectedMed]);

  if (!currentDoctor) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-muted)' }}>
        <ShieldAlert size={48} color="#ef4444" style={{ marginBottom: '16px' }} />
        <h2>ยังไม่ได้ออนไลน์แพทย์เข้าระบบ</h2>
        <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>กรุณาสลับไปยังบทบาท "แอดมิน" เพื่อตรวจสอบว่าแพทย์เปิดออนไลน์อยู่</p>
      </div>
    );
  }

  // Filter Tasks
  const availableTasks = tasks.filter(t => t.status === 'Published');
  const myActiveTask = tasks.find(t => 
    t.acceptedByDoctor?.id === currentDoctor.id && 
    ['Accepted', 'In Consultation'].includes(t.status)
  );
  const myHistoryTasks = tasks.filter(t => 
    t.acceptedByDoctor?.id === currentDoctor.id && 
    ['Nurse Review', 'Closed'].includes(t.status)
  );

  // SLA status color helper
  const getSLAStyle = (seconds: number) => {
    if (seconds < 900) return { border: 'rgba(16, 185, 129, 0.25)', bg: 'rgba(16, 185, 129, 0.08)', text: '#10b981', label: 'ปกติ (SLA ปลอดภัย)' };
    if (seconds < 1800) return { border: 'rgba(245, 158, 11, 0.25)', bg: 'rgba(245, 158, 11, 0.08)', text: '#f59e0b', label: 'รอตรวจปานกลาง' };
    if (seconds < 3600) return { border: 'rgba(234, 88, 12, 0.25)', bg: 'rgba(234, 88, 12, 0.08)', text: '#ea580c', label: 'เกินมาตรฐานชั่วคราว' };
    return { border: 'rgba(239, 68, 68, 0.35)', bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444', label: 'เสี่ยงหลุด SLA (เร่งด่วน)' };
  };

  const handleAccept = (taskId: string) => {
    if (myActiveTask) {
      alert('คุณมีรายการผู้ป่วยที่กำลังตรวจค้างอยู่ กรุณาตรวจให้เสร็จสิ้นก่อนรับงานใหม่');
      return;
    }
    acceptTask(taskId, currentDoctor.id);
    setActiveTab('active');
  };

  const handleAddMed = () => {
    if (!selectedMed || !medDosage.trim() || medQty <= 0) return;
    const newMed: MedicationItem = {
      id: `MED-${Math.floor(1000 + Math.random() * 9000)}`,
      name: selectedMed,
      dosage: medDosage,
      quantity: medQty
    };
    setMedsList([...medsList, newMed]);
    setSelectedMed('');
    setMedDosage('');
    setMedQty(30);
  };

  const handleRemoveMed = (id: string) => {
    setMedsList(medsList.filter(m => m.id !== id));
  };

  const handleStartConsult = (taskId: string) => {
    startConsultation(taskId);
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      setSelectedTask(task);
      // Pre-fill fields to make demo extremely high-fidelity and pleasant
      setSubjective(`คนไข้แจ้งอาการสำคัญคือ: ${task.patientSnapshot.chiefComplaint}\nสบายดี ทานยาสม่ำเสมอ ไม่มีโรคแทรกซ้อนเพิ่มเติม`);
      setObjective(`ตรวจร่างกายเบื้องต้นผ่านระบบ Telehealth: หายใจปกติ, ระดับการรับรู้ปกติ\nVital Signs แรกรับที่สถานีบริการ: BP: ${task.patientSnapshot.vitalSigns.bp} mmHg, Pulse: ${task.patientSnapshot.vitalSigns.hr} bpm, Temp: ${task.patientSnapshot.vitalSigns.temp}°C`);
      setAssessment(task.patientSnapshot.historyDiagnosis);
      setPlan(`รับยาตัวเดิมต่อเนื่อง ปรับพฤติกรรมการทานอาหารหวานและรสเค็มเพิ่มขึ้น ออกกำลังกายสม่ำเสมอ`);
      setTreatmentPlan(`นัดเจาะเลือดสกรีนการทำงานตับไตใน 3 เดือนข้างหน้า ติดตามผลเบาหวาน HT ตามนัด`);
      setRedFlagAdvice(`ระวังอาการ วิงเวียนศีรษะฉับพลัน, ตาพร่ามัว, เจ็บแน่นหน้าอก หรือปัสสาวะมีปัญหา ให้พบแพทย์รพ.ใกล้บ้านทันที`);
      setDisposition('Completed');
    }
  };

  const handleCancelConsult = (taskId: string) => {
    const confirmRelease = window.confirm('คุณต้องการยกเลิกและส่งงานนี้กลับเข้าสู่บอร์ดกลางใช่หรือไม่? แพทย์คนอื่นจะสามารถกดรับงานต่อได้');
    if (confirmRelease) {
      releaseTask(taskId);
      setSelectedTask(null);
      setActiveTab('available');
    }
  };

  const handleSubmitSOAP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    if (!subjective.trim() || !objective.trim() || !assessment.trim() || !plan.trim()) {
      alert('กรุณากรอกข้อมูล SOAP ให้ครบถ้วนทุกช่องเพื่อความปลอดภัยของเวชระเบียน');
      return;
    }

    const note = {
      subjective,
      objective,
      assessment,
      plan,
      prescribedMedications: medsList,
      treatmentPlan,
      disposition,
      redFlagAdvice
    };

    submitConsultation(selectedTask.id, note);
    setSelectedTask(null);
    setMedsList([]);
    setSubjective('');
    setObjective('');
    setAssessment('');
    setPlan('');
    setTreatmentPlan('');
    setRedFlagAdvice('');
    setActiveTab('history');
  };

  return (
    <div className="animate-slide-up" style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', paddingBottom: '120px' }}>
      
      {/* Consultation Room view is active */}
      {selectedTask && selectedTask.status === 'In Consultation' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
          
          {/* Header Panel */}
          <div className="glass-panel" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(9, 15, 35, 0.8)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <button 
                onClick={() => setSelectedTask(null)}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '8px', borderRadius: '50%', color: 'white' }}
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 700 }}>
                  ระบบรักษาทางไกล MOPH SECURE TELEMEDICINE
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  เลขที่งาน: {selectedTask.id}
                  <span className="badge badge-orange" style={{ fontSize: '0.7rem' }}>
                    กำลังเชื่อมต่อผู้ป่วย
                  </span>
                </h2>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn-secondary" 
                style={{ borderColor: '#ef4444', color: '#ef4444', background: 'transparent' }}
                onClick={() => handleCancelConsult(selectedTask.id)}
              >
                <Trash2 size={16} /> ปล่อยงานกลับคืนบอร์ด
              </button>
            </div>
          </div>

          {/* Core Consultation Area */}
          <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px' }}>
            
            {/* Left Column: Patient clinical snapshot */}
            <div className="glass-panel" style={{ padding: '20px', height: 'fit-content', background: 'rgba(15,23,42,0.4)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px', marginBottom: '16px', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clipboard size={18} />
                ประวัติแฟ้มข้อมูลคนไข้จาก รพ.
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.85rem' }}>
                
                {/* Profile card */}
                <div style={{ display: 'flex', gap: '12px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ padding: '8px', background: 'rgba(14,165,233,0.1)', borderRadius: '50%', height: '40px', width: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={20} color="#0ea5e9" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{selectedTask.patientSnapshot.fullname}</h4>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>
                      เพศ: {selectedTask.patientSnapshot.sex} | อายุ: {selectedTask.patientSnapshot.age} ปี
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>H.N.</span>
                    <div style={{ fontWeight: 600 }}>{selectedTask.patientSnapshot.hn}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>V.N. OPD</span>
                    <div style={{ fontWeight: 600 }}>{selectedTask.patientSnapshot.vn}</div>
                  </div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>โรงพยาบาลที่ส่งงาน:</span>
                  <div style={{ fontWeight: 600, color: '#0ea5e9' }}>{selectedTask.patientSnapshot.hospitalName} ({selectedTask.patientSnapshot.provinceName})</div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>สัญญาณชีพแรกรับที่จุดตรวจ (Vital Signs):</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '4px', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
                    <span>BP: <strong style={{ color: 'white' }}>{selectedTask.patientSnapshot.vitalSigns.bp}</strong> mmHg</span>
                    <span>HR: <strong style={{ color: 'white' }}>{selectedTask.patientSnapshot.vitalSigns.hr}</strong> bpm</span>
                    <span>Temp: <strong style={{ color: 'white' }}>{selectedTask.patientSnapshot.vitalSigns.temp}</strong> °C</span>
                    <span>น้ำหนัก: <strong style={{ color: 'white' }}>{selectedTask.patientSnapshot.vitalSigns.weight}</strong> kg</span>
                  </div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>ประวัติการแพ้ยา:</span>
                  <div style={{ 
                    fontWeight: 700, 
                    color: selectedTask.patientSnapshot.allergies.includes('ไม่มี') ? '#10b981' : '#f43f5e',
                    background: selectedTask.patientSnapshot.allergies.includes('ไม่มี') ? 'rgba(16,185,129,0.06)' : 'rgba(244,63,94,0.06)',
                    padding: '6px 10px', borderRadius: '6px'
                  }}>
                    {selectedTask.patientSnapshot.allergies}
                  </div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>ผลห้องปฏิบัติการ/ประวัติแล็บที่สำคัญ:</span>
                  <div style={{ background: 'rgba(0,0,0,0.1)', padding: '8px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    {selectedTask.patientSnapshot.labs}
                  </div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>การวินิจฉัยประวัติเดิม (Diagnosis History):</span>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    {selectedTask.patientSnapshot.historyDiagnosis}
                  </div>
                </div>

                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>ประวัติการใช้ยาเดิม (Medications History):</span>
                  <div style={{ fontStyle: 'italic' }}>
                    {selectedTask.patientSnapshot.historyMedications}
                  </div>
                </div>

              </div>
            </div>

            {/* Right Column: Video Meeting + SOAP Note + Medication prescribing */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Simulated MOPH Video Room */}
              <div className="glass-panel" style={{ padding: '16px', background: 'black', border: '1px solid rgba(168, 85, 247, 0.4)', borderRadius: '16px', overflow: 'hidden' }}>
                <div style={{ position: 'relative', width: '100%', height: '240px', background: '#090f23', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  
                  {/* Glowing secure badge */}
                  <div style={{ position: 'absolute', top: '16px', left: '16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.8)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'white', display: 'inline-block', animation: 'pulse-glow 1s infinite' }} />
                    MOPH Telemed Secure Channel Active
                  </div>

                  <div style={{ position: 'absolute', top: '16px', right: '16px', fontSize: '0.75rem', color: '#94a3b8' }}>
                    ความละเอียด: Full HD 1080p | สัญญาณ: ยอดเยี่ยม
                  </div>

                  {/* Simulated screen components */}
                  <div style={{ display: 'flex', gap: '40px', alignItems: 'center' }}>
                    
                    {/* Patient avatar frame */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(14,165,233,0.15)', border: '2px solid #0ea5e9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={36} color="#0ea5e9" />
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{selectedTask.patientSnapshot.fullname} (คนไข้)</span>
                    </div>

                    <div style={{ width: '60px', height: '2px', background: 'dashed rgba(255,255,255,0.2)' }} />

                    {/* Doctor avatar frame */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(168,85,247,0.15)', border: '2px solid #a855f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Award size={36} color="#a855f7" />
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{currentDoctor.name} (คุณหมอ)</span>
                    </div>

                  </div>

                  <div style={{ marginTop: '24px', display: 'flex', gap: '10px' }}>
                    <a 
                      href={selectedTask.meetingLink} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn-primary" 
                      style={{ fontSize: '0.8rem', padding: '8px 16px', background: '#10b981' }}
                    >
                      <Video size={14} /> เปิดห้องตรวจภายนอก (MOPH Meeting App)
                    </a>
                  </div>
                </div>
              </div>

              {/* SOAP Documentation and Medication Form */}
              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: '#a855f7' }}>
                  <FileText size={20} />
                  บันทึกบันทึกเวชระเบียนผู้ป่วย (SOAP Note & Prescriptions)
                </h3>

                <form onSubmit={handleSubmitSOAP} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  {/* SOAP Layout */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        S (Subjective) - อาการสำคัญ ประวัติ และคำบอกเล่าคนไข้ *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={subjective}
                        onChange={(e) => setSubjective(e.target.value)}
                        placeholder="เช่น ผู้ป่วยไม่มีอาการแน่นอก หายใจสะดวกปกติ ทานยาสม่ำเสมอดี..."
                        style={{ width: '100%', resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        O (Objective) - ผลตรวจร่างกาย การส่องตรวจ หรือ Vital Signs ปัจจุบัน *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={objective}
                        onChange={(e) => setObjective(e.target.value)}
                        placeholder="เช่น สื่อสารได้ปกติชัดเจน หัวใจเต้นสม่ำเสมอดี แผลแห้งดี..."
                        style={{ width: '100%', resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        A (Assessment) - การวินิจฉัยโรคและรหัสวินิจฉัย ICD-10 *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={assessment}
                        onChange={(e) => setAssessment(e.target.value)}
                        placeholder="เช่น E11.9 Type 2 Diabetes without complications..."
                        style={{ width: '100%', resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        P (Plan) - แผนการตรวจและรักษาทางการแพทย์ *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={plan}
                        onChange={(e) => setPlan(e.target.value)}
                        placeholder="เช่น สั่งจ่ายยาเดิม รับประทานตามเวลาอย่างเคร่งครัด..."
                        style={{ width: '100%', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  {/* Prescriptions Form Component */}
                  <div className="glass-panel" style={{ padding: '16px', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: '#0ea5e9' }}>
                      <Pill size={16} />
                      ระบบสั่งจ่ายยาของคนไข้ (Medication Prescription Platform Database)
                    </h4>

                    {/* Adder Inputs */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 100px 100px', gap: '10px', marginBottom: '14px' }}>
                      <div>
                        <select 
                          value={selectedMed} 
                          onChange={(e) => setSelectedMed(e.target.value)}
                          style={{ width: '100%', padding: '8px' }}
                        >
                          <option value="">-- เลือกยา --</option>
                          {mockDrugs.map(d => (
                            <option key={d.name} value={d.name}>{d.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <input 
                          type="text" 
                          placeholder="วิธีใช้ยา (Dosage / Instruction)"
                          value={medDosage}
                          onChange={(e) => setMedDosage(e.target.value)}
                          style={{ width: '100%', padding: '8px' }}
                        />
                      </div>
                      <div>
                        <input 
                          type="number" 
                          placeholder="จำนวน"
                          value={medQty}
                          onChange={(e) => setMedQty(Number(e.target.value))}
                          style={{ width: '100%', padding: '8px' }}
                        />
                      </div>
                      <button 
                        type="button" 
                        className="btn-primary" 
                        onClick={handleAddMed}
                        style={{ padding: '8px 12px', background: '#0ea5e9', fontSize: '0.8rem' }}
                      >
                        <Plus size={16} /> สั่งยา
                      </button>
                    </div>

                    {/* Prescribed list table */}
                    {medsList.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic', textAlign: 'center', padding: '10px 0' }}>
                        ยังไม่มีรายการยาในเวชระเบียนวิสิตนี้
                      </p>
                    ) : (
                      <div className="glass-table-container">
                        <table className="glass-table" style={{ fontSize: '0.8rem' }}>
                          <thead>
                            <tr>
                              <th>ชื่อยา</th>
                              <th>วิธีใช้</th>
                              <th>จำนวนสั่งจ่าย</th>
                              <th>ลบ</th>
                            </tr>
                          </thead>
                          <tbody>
                            {medsList.map(med => (
                              <tr key={med.id}>
                                <td><strong style={{ color: '#fff' }}>{med.name}</strong></td>
                                <td>{med.dosage}</td>
                                <td><strong style={{ color: '#0ea5e9' }}>{med.quantity}</strong> เม็ด/ขวด</td>
                                <td>
                                  <button 
                                    type="button" 
                                    onClick={() => handleRemoveMed(med.id)}
                                    style={{ background: 'transparent', border: 'none', color: '#ef4444' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Disposition and Red Flag */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        ผลลัพธ์การดูแลรักษา (Disposition) *
                      </label>
                      <select
                        value={disposition}
                        onChange={(e) => setDisposition(e.target.value as any)}
                        style={{ width: '100%' }}
                      >
                        <option value="Completed">ตรวจรักษาเสร็จสมบูรณ์ (จ่ายยาต่อเนื่อง)</option>
                        <option value="Appointment">นัดหมายตรวจติดตามครั้งถัดไป (Appointment)</option>
                        <option value="OnsiteNeeded">ส่งตัวตรวจออนไซต์ที่โรงพยาบาล (Onsite Consultation)</option>
                        <option value="Refer">ส่งต่อโรงพยาบาลทั่วไป/โรงพยาบาลศูนย์ (Referral)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                        แผนรักษาร่วมและคำแนะนำการเฝ้าระวังความเสี่ยง (Red Flags)
                      </label>
                      <input
                        type="text"
                        value={redFlagAdvice}
                        onChange={(e) => setRedFlagAdvice(e.target.value)}
                        placeholder="เช่น หากวิงเวียนศีรษะ ชาตามตัวเพิ่ม ให้รีบมารพ.ทันที"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: '#94a3b8' }}>
                      บันทึกแผนและจุดประสงค์การพยาบาลระยะยาว (Treatment & Nursing Plan)
                    </label>
                    <input
                      type="text"
                      value={treatmentPlan}
                      onChange={(e) => setTreatmentPlan(e.target.value)}
                      placeholder="เช่น เจาะแล็บเบาหวานในอีก 3 เดือนเพื่อประเมินผลการปรับพฤติกรรม..."
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', marginTop: '10px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSelectedTask(null)}
                    >
                      ย่อแบบบันทึก
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      style={{ background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)', padding: '12px 24px' }}
                    >
                      <Send size={16} /> บันทึกและส่งตรวจทานเวชระเบียน <ChevronRight size={16} />
                    </button>
                  </div>

                </form>
              </div>

            </div>

          </div>

        </div>
      ) : (
        <>
          {/* Header Dashboard view */}
          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(88,28,135,0.2) 100%)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ padding: '6px', background: 'rgba(168, 85, 247, 0.15)', borderRadius: '10px', color: '#a855f7' }}>
                  <Award size={24} />
                </span>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em' }}>
                  Doctor Telemed Suite
                </h1>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                สวัสดีครับ <strong style={{ color: '#f8fafc' }}>{currentDoctor.name}</strong> ({currentDoctor.specialty}) | รพ. ต้นสังกัด: {currentDoctor.hospital}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={() => setActiveTab('available')}
                className={`btn-secondary ${activeTab === 'available' ? 'active' : ''}`}
                style={{ 
                  borderColor: activeTab === 'available' ? '#a855f7' : '',
                  background: activeTab === 'available' ? 'rgba(168, 85, 247, 0.1)' : '' 
                }}
              >
                บอร์ดรับงานว่าง ({availableTasks.length})
              </button>
              <button 
                onClick={() => setActiveTab('active')}
                className={`btn-secondary ${activeTab === 'active' ? 'active' : ''}`}
                style={{ 
                  borderColor: activeTab === 'active' ? '#a855f7' : '',
                  background: activeTab === 'active' ? 'rgba(168, 85, 247, 0.1)' : '',
                  position: 'relative'
                }}
              >
                งานที่ล็อกอยู่ ({myActiveTask ? 1 : 0})
                {myActiveTask && (
                  <span style={{ 
                    position: 'absolute', top: '-6px', right: '-6px', width: '10px', height: '10px',
                    background: '#f59e0b', borderRadius: '50%'
                  }} />
                )}
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`btn-secondary ${activeTab === 'history' ? 'active' : ''}`}
                style={{ 
                  borderColor: activeTab === 'history' ? '#a855f7' : '',
                  background: activeTab === 'history' ? 'rgba(168, 85, 247, 0.1)' : '' 
                }}
              >
                ประวัติตรวจของฉัน ({myHistoryTasks.length})
              </button>
            </div>
          </div>

          {/* Active Tab View */}
          
          {/* Tab 1: Available Tasks marketplace */}
          {activeTab === 'available' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                  รายการภาระงานรอแพทย์รับงาน (Grab matching style)
                </h2>
                <span className="badge badge-primary" style={{ fontSize: '0.8rem' }}>
                  คิวรอรวมระดับเขต: {availableTasks.length} รายงาน
                </span>
              </div>

              {availableTasks.length === 0 ? (
                <div className="glass-panel animate-fade-in" style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Heart size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                  <h3>ไม่มีเคสผู้ป่วยคงค้างคอย Telemedicine ในระบบ</h3>
                  <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>ขอบคุณสำหรับการแสตนด์บายบอร์ดกลาง จะมีการแจ้งเตือนเมื่อพยาบาลสร้าง Task เข้ามาใหม่</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
                  {availableTasks.map(task => {
                    const sla = getSLAStyle(task.waitingTimeSeconds);
                    return (
                      <div 
                        key={task.id} 
                        className="glass-panel animate-fade-in"
                        style={{ 
                          padding: '20px', 
                          border: `1px solid ${sla.border}`,
                          background: `linear-gradient(135deg, rgba(9, 15, 35, 0.65) 0%, ${sla.bg} 100%)`
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700 }}>
                            {task.patientSnapshot.hospitalName}
                          </span>
                          <span className={`badge ${task.priority === 'ด่วนที่สุด' ? 'badge-red' : 'badge-primary'}`} style={{ fontSize: '0.65rem' }}>
                            {task.priority}
                          </span>
                        </div>

                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '8px', color: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>HN: {task.patientSnapshot.hn}</span>
                          <span style={{ fontSize: '0.8rem', color: '#38bdf8' }}>{task.id}</span>
                        </h3>

                        <div style={{ fontSize: '0.85rem', marginTop: '8px', color: 'var(--text-muted)' }}>
                          เพศ: {task.patientSnapshot.sex} | อายุ: {task.patientSnapshot.age} ปี | แผนก: {task.patientSnapshot.department}
                        </div>

                        <div style={{ 
                          background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', 
                          marginTop: '12px', fontSize: '0.85rem', borderLeft: '3px solid #38bdf8' 
                        }}>
                          <strong>อาการสำคัญ:</strong> {task.patientSnapshot.chiefComplaint}
                        </div>

                        {/* Vital Signs line */}
                        <div style={{ display: 'flex', gap: '14px', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '10px' }}>
                          <span>BP: <strong style={{color:'#fff'}}>{task.patientSnapshot.vitalSigns.bp}</strong></span>
                          <span>HR: <strong style={{color:'#fff'}}>{task.patientSnapshot.vitalSigns.hr} /ม.</strong></span>
                          <span>Temp: <strong style={{color:'#fff'}}>{task.patientSnapshot.vitalSigns.temp}°C</strong></span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '18px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Clock size={14} color={sla.text} />
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: sla.text }}>
                              คอยแล้ว {Math.floor(task.waitingTimeSeconds / 60)} นาที ({sla.label})
                            </span>
                          </div>
                          
                          <button 
                            className="btn-primary"
                            style={{ padding: '8px 16px', fontSize: '0.8rem', background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)' }}
                            onClick={() => handleAccept(task.id)}
                          >
                            กดรับเคสตรวจ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Active accepted task list */}
          {activeTab === 'active' && (
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '20px' }}>
                รายการเคสผู้ป่วยที่อยู่ในความดูแลของท่าน
              </h2>

              {!myActiveTask ? (
                <div className="glass-panel animate-fade-in" style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <CheckSquare size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                  <h3>ไม่มีผู้ป่วยรอตรวจที่ยอมรับในปัจจุบัน</h3>
                  <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>คุณสามารถเลือกรับงานได้ที่แท็บ "บอร์ดรับงานว่าง"</p>
                </div>
              ) : (
                <div className="glass-panel animate-fade-in" style={{ padding: '24px', maxWidth: '700px', border: '1px solid rgba(245, 158, 11, 0.3)', background: 'linear-gradient(135deg, rgba(15,23,42,0.85) 0%, rgba(245, 158, 11, 0.05) 100%)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: '#0ea5e9', fontWeight: 700 }}>
                      {myActiveTask.patientSnapshot.hospitalName}
                    </span>
                    <span className="badge badge-orange" style={{ fontSize: '0.7rem' }}>
                      สิทธิ์การตรวจถูกล็อก
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '8px', color: '#f8fafc', display: 'flex', justifyContent: 'space-between' }}>
                    <span>คนไข้: {myActiveTask.patientSnapshot.fullname}</span>
                    <span style={{ color: '#38bdf8' }}>{myActiveTask.id}</span>
                  </h3>

                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    HN: {myActiveTask.patientSnapshot.hn} | VN: {myActiveTask.patientSnapshot.vn} | อายุ: {myActiveTask.patientSnapshot.age} ปี
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '14px', borderRadius: '10px', marginTop: '14px', fontSize: '0.9rem' }}>
                    <strong>อาการสำคัญของคนไข้:</strong> {myActiveTask.patientSnapshot.chiefComplaint}
                  </div>

                  {myActiveTask.status === 'Accepted' && (
                    <div className="glass-panel" style={{ padding: '14px', marginTop: '16px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <AlertTriangle size={20} color="#ef4444" />
                      <div style={{ fontSize: '0.85rem' }}>
                        <strong>กรุณาเข้าพบผู้ป่วยก่อนหมดเวลาล็อกงาน:</strong> 
                        <div style={{ color: '#ef4444', fontWeight: 700, fontSize: '1.05rem', marginTop: '2px' }}>
                          {myActiveTask.lockSecondsLeft !== undefined ? `${Math.floor(myActiveTask.lockSecondsLeft / 60)}:${(myActiveTask.lockSecondsLeft % 60).toString().padStart(2, '0')}` : '10:00'} นาที
                        </div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>หากเกินเวลา 10 นาที ระบบจะโยนบัตรรักษากลับเข้าบอร์ดกลางเพื่อไม่ให้เป็นคอขวดสะสม</span>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
                    <button
                      className="btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => handleCancelConsult(myActiveTask.id)}
                    >
                      ยกเลิกและปล่อยงานค้าง
                    </button>
                    <button
                      className="btn-primary"
                      style={{ flex: 2, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', boxShadow: 'none' }}
                      onClick={() => handleStartConsult(myActiveTask.id)}
                    >
                      <Play size={16} /> เริ่มตรวจผู้ป่วยทางไกล (Telemed)
                    </button>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* Tab 3: Completed History list */}
          {activeTab === 'history' && (
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '20px' }}>
                ประวัติบันทึกการรักษาของแพทย์
              </h2>

              {myHistoryTasks.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>
                  ไม่พบประวัติการตรวจ Telemed วันนี้
                </p>
              ) : (
                <div className="glass-table-container">
                  <table className="glass-table">
                    <thead>
                      <tr>
                        <th>เลขงานตรวจ</th>
                        <th>ข้อมูลคนไข้</th>
                        <th>โรงพยาบาล</th>
                        <th>เวลารับเคส</th>
                        <th>ยาที่ท่านสั่งจ่าย</th>
                        <th>สถานะการนำเข้า HIS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myHistoryTasks.map(h => (
                        <tr key={h.id}>
                          <td><strong style={{color: '#a855f7'}}>{h.id}</strong></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{h.patientSnapshot.fullname}</div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>HN: {h.patientSnapshot.hn}</span>
                          </td>
                          <td>{h.patientSnapshot.hospitalName}</td>
                          <td>{h.acceptedAt}</td>
                          <td style={{ maxWidth: '300px' }}>
                            {h.consultationNote?.prescribedMedications.map(m => (
                              <div key={m.id} style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                - {m.name} x {m.quantity}
                              </div>
                            )) || <span style={{fontStyle:'italic', color: 'var(--text-dark)'}}>ไม่มีสั่งยา</span>}
                          </td>
                          <td>
                            <span className={`badge ${h.hisSyncStatus === 'Synced' ? 'badge-green' : 'badge-primary'}`}>
                              {h.hisSyncStatus === 'Synced' ? 'Sync HOSxP แล้ว' : 'รอบันทึกเวชระเบียน'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

    </div>
  );
};
