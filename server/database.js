import sqlite3pkg from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
const sqlite3 = sqlite3pkg.verbose();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'vooc_database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล SQLite:', err.message);
  } else {
    console.log('🟢 เชื่อมต่อฐานข้อมูลถาวร SQLite VOOC สำเร็จ (ไฟล์: vooc_database.db)');
  }
});

// ฟังก์ชันสร้างตารางและ Seed ข้อมูลเริ่มต้น
function initializeDatabase() {
  db.serialize(() => {
    // 1. ตาราง PATIENTS (ข้อมูล Snapshot EMR จาก HOSxP)
    db.run(`
      CREATE TABLE IF NOT EXISTS patients (
        hn TEXT PRIMARY KEY,
        vn TEXT,
        fullname TEXT,
        age INTEGER,
        sex TEXT,
        hospitalName TEXT,
        provinceName TEXT,
        department TEXT,
        chiefComplaint TEXT,
        bp TEXT,
        hr INTEGER,
        temp REAL,
        weight REAL,
        height REAL,
        allergies TEXT,
        labs TEXT,
        historyDiagnosis TEXT,
        historyMedications TEXT,
        waitingTimeOnsiteMinutes INTEGER
      )
    `);

    // 2. ตาราง DOCTORS (บัญชีแพทย์ออนไลน์)
    db.run(`
      CREATE TABLE IF NOT EXISTS doctors (
        id TEXT PRIMARY KEY,
        name TEXT,
        specialty TEXT,
        hospital TEXT,
        licenseNumber TEXT,
        isOnline INTEGER DEFAULT 0
      )
    `);

    // 3. ตาราง TELEMED_TASKS (ภาระงานตรวจรักษาและประวัติสถานะ)
    db.run(`
      CREATE TABLE IF NOT EXISTS telemed_tasks (
        id TEXT PRIMARY KEY,
        vn TEXT,
        patientHn TEXT,
        priority TEXT,
        status TEXT,
        meetingLink TEXT,
        acceptedByDoctorId TEXT,
        publishedAt TEXT,
        acceptedAt TEXT,
        submittedAt TEXT,
        reviewedByNurse TEXT,
        reviewedAt TEXT,
        hisSyncStatus TEXT DEFAULT 'NotSynced',
        hisSyncedAt TEXT,
        waitingTimeSeconds INTEGER DEFAULT 0,
        FOREIGN KEY(patientHn) REFERENCES patients(hn),
        FOREIGN KEY(acceptedByDoctorId) REFERENCES doctors(id)
      )
    `);

    // 4. ตาราง CONSULTATION_NOTES (บันทึกรายงานการตรวจ SOAP ของแพทย์)
    db.run(`
      CREATE TABLE IF NOT EXISTS consultation_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        taskId TEXT UNIQUE,
        subjective TEXT,
        objective TEXT,
        assessment TEXT,
        plan TEXT,
        treatmentPlan TEXT,
        disposition TEXT,
        redFlagAdvice TEXT,
        FOREIGN KEY(taskId) REFERENCES telemed_tasks(id)
      )
    `);

    // 5. ตาราง PRESCRIBED_MEDICATIONS (ใบสั่งจ่ายยาทีละรายการ)
    db.run(`
      CREATE TABLE IF NOT EXISTS prescribed_medications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        taskId TEXT,
        name TEXT,
        dosage TEXT,
        quantity INTEGER,
        FOREIGN KEY(taskId) REFERENCES telemed_tasks(id)
      )
    `);

    // 6. ตาราง AUDIT_LOGS (PDPA / Transaction Logs)
    db.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT,
        actorName TEXT,
        role TEXT,
        action TEXT,
        details TEXT,
        prevHash TEXT DEFAULT '',
        hash TEXT DEFAULT ''
      )
    `);

    // Backward-compatible migrations for existing DB files
    db.run(`ALTER TABLE audit_logs ADD COLUMN prevHash TEXT DEFAULT ''`, () => {});
    db.run(`ALTER TABLE audit_logs ADD COLUMN hash TEXT DEFAULT ''`, () => {});

    console.log('⚡ ตรวจสอบและสร้างตารางความปลอดภัยในฐานข้อมูล VOOC เรียบร้อยแล้ว');

    // === SEED DATA: ข้อมูลตั้งต้นเมื่อเริ่มใช้งานครั้งแรก ===
    
    // Seed แพทย์ออนไลน์
    const initialDoctors = [
      { id: 'DOC-001', name: 'นพ.วิชัย สิริประเสริฐ', specialty: 'แพทย์เวชศาสตร์ทั่วไป (General Medicine)', hospital: 'รพ.เชียงรายประชานุเคราะห์', licenseNumber: 'ว.54821', isOnline: 1 },
      { id: 'DOC-002', name: 'พญ.อัจฉรา รักสงบ', specialty: 'แพทย์อายุรกรรมหัวใจ (Cardiology)', hospital: 'รพ.พะเยา', licenseNumber: 'ว.61024', isOnline: 1 },
      { id: 'DOC-003', name: 'นพ.อานนท์ เมืองแก้ว', specialty: 'แพทย์เวชศาสตร์ครอบครัว (Family Medicine)', hospital: 'รพ.แพร่', licenseNumber: 'ว.49210', isOnline: 1 }
    ];

    initialDoctors.forEach((doc) => {
      db.run(
        `INSERT OR IGNORE INTO doctors (id, name, specialty, hospital, licenseNumber, isOnline) VALUES (?, ?, ?, ?, ?, ?)`,
        [doc.id, doc.name, doc.specialty, doc.hospital, doc.licenseNumber, doc.isOnline]
      );
    });

    // Seed คิวผู้ป่วย (ประวัติ Snapshot จาก HOSxP ของโรงพยาบาลต่าง ๆ)
    const initialPatients = [
      {
        hn: '104-58-29', vn: '69022301', fullname: 'นางสมศรี รักดี', age: 64, sex: 'หญิง',
        hospitalName: 'รพ.เชียงรายประชานุเคราะห์', provinceName: 'เชียงราย', department: 'OPD NCD (โรคเรื้อรัง)',
        chiefComplaint: 'นัดติดตามโรคเบาหวานและความดันโลหิตสูง ไม่มีอาการผิดปกติ ทานยาต่อเนื่อง',
        bp: '138/84', hr: 72, temp: 36.6, weight: 68.0, height: 155.0,
        allergies: 'Penicillin (ผื่นคัน, หน้าบวม)',
        labs: 'HbA1c: 7.8% (เมื่อ 1 เดือนก่อน), BUN: 14, Cr: 0.9, eGFR: 72 ml/min',
        historyDiagnosis: 'E11.9 Type 2 Diabetes Mellitus without complications, I10 Essential Hypertension',
        historyMedications: 'Metformin 500 mg 1x2 pc, Losartan 50 mg 1x1 pc, Amlodipine 5 mg 1x1 pc',
        waitingTimeOnsiteMinutes: 75
      },
      {
        hn: '211-09-41', vn: '69022302', fullname: 'นายสมชาย ดีมาก', age: 72, sex: 'ชาย',
        hospitalName: 'รพ.พะเยา', provinceName: 'พะเยา', department: 'OPD ทั่วไป',
        chiefComplaint: 'มีอาการมึนศีรษะ ท้ายทอยตึงๆ วัดความดันที่บ้านได้สูง 158/95 mmHg',
        bp: '162/98', hr: 68, temp: 36.4, weight: 75.0, height: 168.0,
        allergies: 'ไม่มีประวัติแพ้ยา',
        labs: 'ไม่ได้ตรวจแล็บในวิสิตนี้',
        historyDiagnosis: 'I10 Essential Hypertension, E78.5 Hyperlipidemia',
        historyMedications: 'Enalapril 5 mg 1x1 pc, Atorvastatin 20 mg 1x1 before bed',
        waitingTimeOnsiteMinutes: 62
      },
      {
        hn: '402-12-88', vn: '69022303', fullname: 'นางสาววรรณา ใจงาม', age: 58, sex: 'หญิง',
        hospitalName: 'รพ.แม่จัน', provinceName: 'เชียงราย', department: 'OPD โรคเรื้อรัง (NCD)',
        chiefComplaint: 'ปวดศีรษะตื้อๆ บริเวณขมับ ทานยาพาราเซตามอลแล้วทุเลาลงเล็กน้อย วัดความดันโลหิตพบสูง 145/88 mmHg',
        bp: '146/90', hr: 78, temp: 36.8, weight: 62.0, height: 152.0,
        allergies: 'Aspirin (หายใจหอบหืด, แน่นหน้าอก)',
        labs: 'HbA1c: 6.9%, BUN: 12, Cr: 0.75, eGFR: 84 ml/min',
        historyDiagnosis: 'I10 Essential Hypertension',
        historyMedications: 'Losartan 50 mg 1x1 pc, Simvastatin 10 mg 1x1 before bed',
        waitingTimeOnsiteMinutes: 80
      },
      {
        hn: '308-44-15', vn: '69022304', fullname: 'นายวิเชียร สุวรรณ', age: 60, sex: 'ชาย',
        hospitalName: 'รพ.แพร่', provinceName: 'แพร่', department: 'OPD อายุรกรรม',
        chiefComplaint: 'ปัสสาวะบ่อยตอนกลางคืน 4-5 ครั้ง คอแห้งกระหายน้ำ น้ำหนักลดลง 2 กิโลกรัมใน 1 เดือน',
        bp: '130/78', hr: 84, temp: 36.5, weight: 78.0, height: 170.0,
        allergies: 'ไม่มีประวัติแพ้ยา',
        labs: 'FBS: 185 mg/dL, HbA1c: 8.5% (ตรวจวันนี้)',
        historyDiagnosis: 'E11.9 Type 2 Diabetes Mellitus without complications',
        historyMedications: 'Metformin 500 mg 1x1 pc, Glipizide 5 mg 1x1 before breakfast',
        waitingTimeOnsiteMinutes: 68
      },
      {
        hn: '501-77-39', vn: '69022305', fullname: 'นางจงจิตต์ รักถิ่น', age: 67, sex: 'หญิง',
        hospitalName: 'รพ.น่าน', provinceName: 'น่าน', department: 'OPD ทั่วไป',
        chiefComplaint: 'มีไข้ต่ำๆ ไอ มีเสมหะสีขาวใส คัดจมูก มีน้ำมูกเล็กน้อย 3 วัน',
        bp: '124/80', hr: 80, temp: 37.6, weight: 55.0, height: 150.0,
        allergies: 'Sulfa (ผื่นลมพิษแดงคัน)',
        labs: 'ไม่ได้ตรวจแล็บในวิสิตนี้',
        historyDiagnosis: 'J00 Acute nasopharyngitis [common cold]',
        historyMedications: 'ไม่มีประวัติโรคประจำตัว',
        waitingTimeOnsiteMinutes: 70
      },
      {
        hn: '104-99-99', vn: '69022306', fullname: 'นายสมเกียรติ ใจมั่น', age: 45, sex: 'ชาย',
        hospitalName: 'รพ.เชียงรายประชานุเคราะห์', provinceName: 'เชียงราย', department: 'OPD ทั่วไป',
        chiefComplaint: 'มีไข้ ไอ เจ็บคอ 2 วัน ทานยาพาราเซตามอลแล้วไข้ไม่ลดลง',
        bp: '122/78', hr: 82, temp: 38.2, weight: 70.0, height: 172.0,
        allergies: 'ไม่มีประวัติแพ้ยา',
        labs: 'ไม่ได้ตรวจแล็บในวิสิตนี้',
        historyDiagnosis: 'J02.9 Acute pharyngitis, unspecified',
        historyMedications: 'ไม่มีประวัติใช้ยาเดิมประจำ',
        waitingTimeOnsiteMinutes: 30 // Wait time < 60 minutes, won't show in automatic queue list
      }
    ];

    initialPatients.forEach((pat) => {
      db.run(
        `INSERT OR IGNORE INTO patients (
          hn, vn, fullname, age, sex, hospitalName, provinceName, department, chiefComplaint,
          bp, hr, temp, weight, height, allergies, labs, historyDiagnosis, historyMedications, waitingTimeOnsiteMinutes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pat.hn, pat.vn, pat.fullname, pat.age, pat.sex, pat.hospitalName, pat.provinceName, pat.department, pat.chiefComplaint,
          pat.bp, pat.hr, pat.temp, pat.weight, pat.height, pat.allergies, pat.labs, pat.historyDiagnosis, pat.historyMedications, pat.waitingTimeOnsiteMinutes
        ]
      );
    });

    // Seed Task ที่แพทย์ตรวจเสร็จแล้วรอพยาบาลปิดงาน (Nurse Review) เพื่อความรวดเร็วในการแสดงบอร์ดของระบบหลังบ้าน
    const sampleTaskId = 'VOOC-CRH-2026-0001';
    db.run(
      `INSERT OR IGNORE INTO telemed_tasks (
        id, vn, patientHn, priority, status, meetingLink, acceptedByDoctorId, 
        publishedAt, acceptedAt, submittedAt, hisSyncStatus, waitingTimeSeconds
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sampleTaskId, '69022301', '104-58-29', 'ปกติ', 'Nurse Review', 
        'https://meet.moph.go.th/room/vooc-crh-001', 'DOC-001',
        new Date(Date.now() - 3600000).toISOString(), 
        new Date(Date.now() - 3000000).toISOString(),
        new Date(Date.now() - 1200000).toISOString(),
        'NotSynced', 1800
      ],
      function(err) {
        if (!err) {
          // ใส่ SOAP Note สำหรับ Task ตัวอย่างนี้
          db.run(
            `INSERT OR IGNORE INTO consultation_notes (
              taskId, subjective, objective, assessment, plan, treatmentPlan, disposition, redFlagAdvice
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              sampleTaskId,
              'คนไข้รับการติดตามโรคเบาหวานและความดันโลหิตสูง สบายดี ทานยาสม่ำเสมอ คุมน้ำตาลและค่าความดันได้ทรงตัวตามเกณฑ์ปกติ',
              'Physical Exam: ปฏิสัมพันธ์ตอบโต้ได้ดี, หายใจปกติ, การเคลื่อนไหวปกติ. BP: 138/84 mmHg, HR: 72 bpm ที่จุดคัดกรอง',
              'ICD-10: E11.9 Diabetes Mellitus without complications, I10 Essential Hypertension (คุมอาการได้ดี)',
              'ทานยาตัวเดิมต่อเนื่อง ปรับลดพฤติกรรมการบริโภคเค็มและแป้งเพิ่มเติม ติดตามผลเลือดรอบหน้า',
              'นัดหมายตรวจติดตามอาการและประเมินผลแล็บในอีก 3 เดือนข้างหน้า ณ คลินิก NCD โรงพยาบาลใกล้บ้าน',
              'Completed',
              'มีอาการวิงเวียนศีรษะฉับพลัน แน่นหน้าอก หรือตามัว ปัสสาวะน้อย ให้มาพบแพทย์ทันทีก่อนนัด'
            ]
          );

          // ใส่รายการยาสำหรับ Task ตัวอย่างนี้
          const sampleMeds = [
            { name: 'Metformin 500 mg', dosage: 'รับประทานครั้งละ 1 เม็ด วันละ 2 ครั้ง หลังอาหารเช้า-เย็น', quantity: 180 },
            { name: 'Losartan 50 mg', dosage: 'รับประทานครั้งละ 1 เม็ด วันละ 1 ครั้ง หลังอาหารเช้า', quantity: 90 }
          ];

          sampleMeds.forEach(m => {
            db.run(
              `INSERT INTO prescribed_medications (taskId, name, dosage, quantity) VALUES (?, ?, ?, ?)`,
              [sampleTaskId, m.name, m.dosage, m.quantity]
            );
          });
        }
      }
    );

    // ใส่ Audit log ตั้งต้น
    db.run(
      `INSERT INTO audit_logs (timestamp, actorName, role, action, details) VALUES (?, ?, ?, ?, ?)`,
      [
        new Date().toISOString(),
        'ระบบส่วนกลาง MOPH Gateway',
        'ระบบ',
        'INITIALIZE_DATABASE',
        'จัดตั้งโครงสร้างตารางฐานข้อมูลและติดตั้ง Seed ข้อมูลแพทย์และผู้ป่วยสะสมเขต 1 เรียบร้อย'
      ]
    );

    console.log('🌱 สร้างข้อมูล Seed แพทย์ แฟ้มผู้ป่วยสะสม และ Task รอประเมินต้นแบบเรียบร้อยแล้ว');
  });
}

// เรียกให้เซ็ตอัพฐานข้อมูล
initializeDatabase();

export default db;
