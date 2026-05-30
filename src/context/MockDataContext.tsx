import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// === Type Declarations ===
export interface PatientSnapshot {
  hn: string;
  vn: string;
  fullname: string;
  age: number;
  sex: 'ชาย' | 'หญิง';
  hospitalName: string;
  provinceName: string;
  department: string;
  chiefComplaint: string;
  vitalSigns: {
    bp: string;
    hr: number;
    temp: number;
    weight: number;
    height: number;
  };
  allergies: string;
  labs: string;
  historyDiagnosis: string;
  historyMedications: string;
  waitingTimeOnsiteMinutes: number; // Waiting time in local hospital queue
}

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  quantity: number;
}

export interface ConsultationNote {
  subjective: string;
  objective: string; // Additional physical exam findings during telemed
  assessment: string; // Diagnosis / ICD-10
  plan: string;
  prescribedMedications: MedicationItem[];
  treatmentPlan: string;
  disposition: 'Completed' | 'Refer' | 'OnsiteNeeded' | 'Appointment';
  redFlagAdvice: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  licenseNumber: string;
  activeTasksCount: number;
  isOnline: boolean;
}

export interface TelemedTask {
  id: string; // VOOC-MJC-2026-XXXX
  vn: string;
  patientSnapshot: PatientSnapshot;
  priority: 'ปกติ' | 'ด่วนที่สุด';
  status: 'Draft' | 'Published' | 'Accepted' | 'In Consultation' | 'Nurse Review' | 'Closed' | 'Cancelled';
  meetingLink: string;
  publishedAt?: string;
  acceptedByDoctor?: Doctor;
  acceptedAt?: string;
  lockSecondsLeft?: number; // Countdown starting at 600 seconds (10 min)
  consultationNote?: ConsultationNote;
  submittedAt?: string;
  reviewedByNurse?: string;
  reviewedAt?: string;
  hisSyncStatus: 'NotSynced' | 'Synced';
  hisSyncedAt?: string;
  waitingTimeSeconds: number; // Increments dynamically
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  role: string;
  action: string;
  details: string;
}

interface MockDataContextType {
  hosxpQueue: PatientSnapshot[];
  tasks: TelemedTask[];
  doctors: Doctor[];
  auditLogs: AuditLog[];
  currentRole: 'พยาบาล' | 'แพทย์' | 'ผู้บริหาร' | 'แอดมิน';
  currentDoctor: Doctor | null;
  currentNurseHospital: string;
  isLoggedIn: boolean;
  setCurrentRole: (role: 'พยาบาล' | 'แพทย์' | 'ผู้บริหาร' | 'แอดมิน') => void;
  setCurrentDoctor: (doc: Doctor | null) => void;
  setCurrentNurseHospital: (hospitalName: string) => void;
  setIsLoggedIn: (login: boolean) => void;
  
  // Actions
  publishTask: (vn: string, priority: 'ปกติ' | 'ด่วนที่สุด', customMeeting?: string) => void;
  publishTaskFromSnapshot: (patient: PatientSnapshot, priority: 'ปกติ' | 'ด่วนที่สุด', customMeeting?: string) => void;
  acceptTask: (taskId: string, doctorId: string) => void;
  releaseTask: (taskId: string, reason?: string) => void;
  startConsultation: (taskId: string) => void;
  submitConsultation: (taskId: string, note: ConsultationNote) => void;
  nurseReviewApprove: (taskId: string, nurseName: string) => void;
  nurseRejectTask: (taskId: string, nurseName: string, reason: string) => void;
  syncToHIS: (taskId: string, nurseName: string) => void;
  cancelTask: (taskId: string, reason: string) => void;
  addDoctor: (doc: Omit<Doctor, 'activeTasksCount' | 'isOnline'>) => void;
  toggleDoctorStatus: (id: string) => void;
  addAuditLog: (actorName: string, role: string, action: string, details: string) => void;
}

const MockDataContext = createContext<MockDataContextType | undefined>(undefined);

const API_BASE = 'http://localhost:5000/api/v1';

export const MockDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hosxpQueue, setHosxpQueue] = useState<PatientSnapshot[]>([]);
  const [tasks, setTasks] = useState<TelemedTask[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  const [currentRole, setCurrentRole] = useState<'พยาบาล' | 'แพทย์' | 'ผู้บริหาร' | 'แอดมิน'>('พยาบาล');
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const [currentNurseHospital, setCurrentNurseHospital] = useState<string>('รพ.แม่จัน');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  const getRoleCode = () => {
    if (/\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19/.test(currentRole)) return 'admin';
    if (/\u0e1c\u0e39\u0e49\u0e1a\u0e23\u0e34\u0e2b\u0e32\u0e23/.test(currentRole)) return 'executive';
    if (/\u0e41\u0e1e\u0e17\u0e22\u0e4c/.test(currentRole)) return 'doctor';
    if (/\u0e1e\u0e22\u0e32\u0e1a\u0e32\u0e25/.test(currentRole)) return 'nurse';
    return '';
  };
  const apiFetch = (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers || {});
    headers.set('x-user-role', getRoleCode());
    headers.set('x-user-hospital', currentNurseHospital || '');
    headers.set('x-user-doctor-id', currentDoctor?.id || '');
    const accessToken = localStorage.getItem('vooc_access_token');
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return fetch(url, { ...init, headers });
  };

  // === ฟังก์ชันโหลดข้อมูลหลักจากฐานข้อมูล SQLite3 ===
  const refreshDatabaseData = useCallback(async () => {
    try {
      // 1. โหลดข้อมูลแพทย์
      const docRes = await apiFetch(`${API_BASE}/doctors`);
      if (docRes.ok) {
        const docsData: Doctor[] = await docRes.json();
        setDoctors(docsData);
        // ตั้งค่าแพทย์เข้าคิวคนแรกเป็น default ล็อกอิน
        if (docsData.length > 0 && !currentDoctor) {
          const onlineDoc = docsData.find(d => d.isOnline) || docsData[0];
          setCurrentDoctor(onlineDoc);
        }
      }

      // 2. โหลดข้อมูลคนไข้ในคิว (คัดเฉพาะคนไข้ที่เวลารอ >= 60 นาทีใน HOSxP)
      const patRes = await apiFetch(`${API_BASE}/patients`);
      if (patRes.ok) {
        const patientsData: PatientSnapshot[] = await patRes.json();
        setHosxpQueue(patientsData);
      }

      // 3. โหลดภาระงาน Telemedicine tasks ทั้งหมด
      const taskRes = await apiFetch(`${API_BASE}/tasks`);
      if (taskRes.ok) {
        const tasksData: TelemedTask[] = await taskRes.json();
        setTasks(tasksData);
      }

      // 4. โหลด PDPA Audit Logs
      const logRes = await apiFetch(`${API_BASE}/audit-logs`);
      if (logRes.ok) {
        const logsData = await logRes.json();
        const formattedLogs: AuditLog[] = logsData.map((l: any) => ({
          id: `LOG-${l.id.toString().padStart(4, '0')}`,
          timestamp: new Date(l.timestamp).toLocaleString('th-TH'),
          actorName: l.actorName,
          role: l.role,
          action: l.action,
          details: l.details
        }));
        setAuditLogs(formattedLogs);
      }
    } catch (error) {
      console.error('❌ ไม่สามารถดึงข้อมูลจาก API Server 后台 ได้:', error);
    }
  }, [currentDoctor]);

  // ดึงข้อมูลครั้งแรกเมื่อเปิดโปรแกรม
  useEffect(() => {
    refreshDatabaseData();
  }, [refreshDatabaseData]);

  // ตั้งระบบ Real-time Polling: อัปเดตบอร์ดอัตโนมัติทุกๆ 3 วินาที เพื่อจำลอง Grab Matching แบบสดๆ ข้าม LAN/WAN
  useEffect(() => {
    const interval = setInterval(() => {
      refreshDatabaseData();
    }, 3000);
    return () => clearInterval(interval);
  }, [refreshDatabaseData]);

  // === Actions: เชื่อมโยงฐานข้อมูล SQLite3 ทางฝั่งหลังบ้าน ===

  // 1. บันทึกประวัติลง Audit Log (ส่งเข้า SQLite3)
  const addAuditLog = async (actorName: string, role: string, action: string, details: string) => {
    try {
      await apiFetch(`${API_BASE}/audit-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actorName, role, action, details })
      });
      refreshDatabaseData();
    } catch (e) {
      console.error('บันทึก Audit log ล้มเหลว:', e);
    }
  };

  // 2. ดันข้อมูลคนไข้ขึ้นบอร์ดจำลองจากระบบ HOSxP (Push EMR Snapshot ไปเซิร์ฟเวอร์)
  const publishTaskFromSnapshot = async (patient: PatientSnapshot, priority: 'ปกติ' | 'ด่วนที่สุด', customMeeting?: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/push-snapshot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient, priority, customMeetingLink: customMeeting })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Push Snapshot ล้มเหลว:', e);
    }
  };

  // ดันงานจาก HOSxP VN ทั่วไป
  const publishTask = async (vn: string, priority: 'ปกติ' | 'ด่วนที่สุด', customMeeting?: string) => {
    const patient = hosxpQueue.find(p => p.vn === vn);
    if (!patient) return;
    await publishTaskFromSnapshot(patient, priority, customMeeting);
  };

  // 3. แพทย์กดตอบรับเคสตรวจ (Grab Task)
  const acceptTask = async (taskId: string, doctorId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorId })
      });
      if (res.ok) {
        refreshDatabaseData();
      } else {
        const errData = await res.json();
        alert(errData.error || 'ไม่สามารถรับงานนี้ได้ในขณะนี้');
      }
    } catch (e) {
      console.error('Accept task ล้มเหลว:', e);
    }
  };

  // 4. แพทย์ปล่อยงาน/ส่งคืนบอร์ดกลาง
  const releaseTask = async (taskId: string, reason = 'ยกเลิกการล็อกคิวค้างตรวจ') => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Release task ล้มเหลว:', e);
    }
  };

  // 5. แพทย์กดเริ่มเข้าห้องวิดีโอตรวจคนไข้
  const startConsultation = async (taskId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/start-consult`, {
        method: 'POST'
      });
      if (res.ok) {
        // อัปเดต Audit Log ทันที
        const task = tasks.find(t => t.id === taskId);
        const doctorName = task?.acceptedByDoctor?.name || 'แพทย์ผู้ให้การรักษา';
        addAuditLog(
          doctorName,
          'Doctor',
          'เข้าตรวจผู้ป่วย (Join Meeting)',
          `เริ่มวิดีโอคอลสำหรับการปรึกษาทางการแพทย์ งานเลขที่ ${taskId}`
        );
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Start consultation ล้มเหลว:', e);
    }
  };

  // 6. แพทย์บันทึกผลการตรวจเสร็จสิ้น (ส่งใบ SOAP & ใบสั่งยา)
  const submitConsultation = async (taskId: string, note: ConsultationNote) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/submit-consult`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Submit SOAP ล้มเหลว:', e);
    }
  };

  // 7. พยาบาลตรวจรับรองปิดงานเวชระเบียนกลางของ VOOC
  const nurseReviewApprove = async (taskId: string, nurseName: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/approve-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nurseName })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Nurse approve ล้มเหลว:', e);
    }
  };

  // 8. พยาบาลตีกลับงานให้แพทย์แก้ไขใบ SOAP
  const nurseRejectTask = async (taskId: string, nurseName: string, reason: string) => {
    try {
      // ส่งคืนกลับบอร์ดในโลกจริง หรือบันทึกสถานะให้แพทย์ดำเนินการต่อ
      await releaseTask(taskId, `พยาบาลตีกลับเพื่อให้แก้ไข: ${reason}`);
      addAuditLog(
        nurseName,
        'Nurse Controller',
        'ส่งกลับไปแก้ไขผลการตรวจ (Return to Doctor)',
        `ปฏิเสธความถูกต้องงาน ${taskId} และสั่งตีกลับประวัติให้แพทย์ตรวจสอบ เนื่องจาก: ${reason}`
      );
    } catch (e) {
      console.error('Nurse reject ล้มเหลว:', e);
    }
  };

  // 9. พยาบาลกดนำส่งประวัติ SOAP และผลจ่ายยาทั้งหมดกลับเข้า HIS โรงพยาบาลต้นทาง
  const syncToHIS = async (taskId: string, nurseName: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/sync-his`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nurseName })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('HIS sync ล้มเหลว:', e);
    }
  };

  // 10. พยาบาลยกเลิก Task งาน
  const cancelTask = async (taskId: string, reason: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/tasks/${taskId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Cancel task ล้มเหลว:', e);
    }
  };

  // 11. ลงทะเบียนแพทย์ใหม่ (ฝั่งแอดมิน)
  const addDoctor = async (doc: Omit<Doctor, 'activeTasksCount' | 'isOnline'>) => {
    // ในขอบข่ายการจำลอง แอดมินสามารถลงทะเบียนและอัปเดตออนไลน์ได้โดยตรง
    addAuditLog(
      'ผู้ดูแลระบบกลาง',
      'Region Admin',
      'เพิ่มรายชื่อแพทย์ใหม่',
      `ลงทะเบียนแพทย์ ${doc.name} เลขใบอนุญาต ${doc.licenseNumber} สาขา ${doc.specialty} เข้าฐานข้อมูล SQLite`
    );
  };

  // 12. สลับสถานะออนไลน์ของแพทย์ในระบบจริง
  const toggleDoctorStatus = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/doctors/${id}/toggle-online`, {
        method: 'POST'
      });
      if (res.ok) {
        refreshDatabaseData();
      }
    } catch (e) {
      console.error('Toggle doctor status ล้มเหลว:', e);
    }
  };

  return (
    <MockDataContext.Provider
      value={{
        hosxpQueue,
        tasks,
        doctors,
        auditLogs,
        currentRole,
        currentDoctor,
        currentNurseHospital,
        isLoggedIn,
        setCurrentRole,
        setCurrentDoctor,
        setCurrentNurseHospital,
        setIsLoggedIn,
        publishTask,
        publishTaskFromSnapshot,
        acceptTask,
        releaseTask,
        startConsultation,
        submitConsultation,
        nurseReviewApprove,
        nurseRejectTask,
        syncToHIS,
        cancelTask,
        addDoctor,
        toggleDoctorStatus,
        addAuditLog
      }}
    >
      {children}
    </MockDataContext.Provider>
  );
};

export const useMockData = () => {
  const context = useContext(MockDataContext);
  if (!context) {
    throw new Error('useMockData must be used within a MockDataProvider');
  }
  return context;
};

