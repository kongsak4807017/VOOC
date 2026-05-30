# VOOC Telemedicine

VOOC (Virtual OPD Operation Center) คือระบบกลางสำหรับประสานงาน Telemedicine ระหว่างพยาบาล-แพทย์-ผู้บริหาร-แอดมิน  
โครงการนี้ใช้สำหรับจำลองและพัฒนากระบวนการคัดกรองผู้ป่วย, ส่งเคส, ตรวจรักษา, ทบทวนผล, และเชื่อมข้อมูลกลับ HIS

## ระบบนี้มีไว้ทำอะไร

1. ลดเวลารอของผู้ป่วย OPD โดยส่งเคสที่เหมาะสมเข้า Telemedicine
2. เพิ่มประสิทธิภาพการใช้แพทย์ข้ามโรงพยาบาลในเครือข่าย
3. สร้างมาตรฐาน workflow เดียวกันทั้งเขตสุขภาพ
4. บันทึก audit trail เพื่อรองรับ PDPA และการตรวจสอบย้อนหลัง
5. เป็นฐานสำหรับพัฒนาจากระบบจำลองไปสู่การเชื่อม API/ฐานข้อมูลจริงรายโรงพยาบาล

## ภาพรวมการทำงาน

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express
- Database (ปัจจุบัน): SQLite (สำหรับ demo/simulation)
- โครง role หลัก: พยาบาล, แพทย์, ผู้บริหาร, แอดมิน

## ตัวอย่างหน้าจอ

### หน้าเข้าสู่ระบบ
![Login](docs/screenshots/01-login-dummy-ids.png)

### มุมมองพยาบาล
![Nurse Dashboard](docs/screenshots/02-nurse-dashboard.png)

### มุมมองแพทย์
![Doctor Dashboard](docs/screenshots/03-doctor-dashboard.png)

### Executive Summary (A4 One-page)
![Executive Summary](docs/VOOC-Executive-Summary-OnePage-A4.png)

## เริ่มต้นใช้งาน (สำหรับทีมพัฒนา)

```bash
npm install
npm run dev
```

ระบบจะเปิด:
- Web: `http://localhost:5173`
- API: `http://localhost:5000/api/v1`

## โครงสร้างสำคัญของโปรเจกต์

```text
src/
  components/            หน้าจอหลักแต่ละ role
  context/MockDataContext.tsx   business flow ฝั่ง frontend
server/
  server.js              REST API หลัก
  database.js            schema + seed data (SQLite)
docs/
  VOOC-REAL-INTEGRATION-GUIDE.md
  VOOC-Executive-Summary-OnePage.html/.png
```

## แผนดำเนินการ (Roadmap)

1. **Phase A: Read-only Integration (สัปดาห์ที่ 1-2)**  
ต่อข้อมูลผู้ป่วย/แพทย์จริงจากโรงพยาบาลนำร่อง โดยยังไม่เขียนกลับ HIS

2. **Phase B: Multi-Hospital Settings (สัปดาห์ที่ 3-4)**  
เพิ่มหน้าตั้งค่าเชื่อมต่อรายโรงพยาบาล (โหลดค่า / ทดสอบ / บันทึก)

3. **Phase C: Write-back & Sync (สัปดาห์ที่ 5-8)**  
ส่งผล consult กลับ HIS แบบ idempotent พร้อม retry/error handling

4. **Phase D: Hardening & Scale (สัปดาห์ที่ 9+)**  
เพิ่ม monitoring, alerting, security hardening และ rollout หลายโรงพยาบาล

## Implement Plan (สำหรับทีมพัฒนาต่อ)

### 1) Backend Refactor

1. แยก data access ออกจาก `server.js` เป็น adapter layer
2. เตรียม 2 โหมด: `sqliteAdapter` (dev) และ `hospitalAdapter` (prod)
3. แยก route integration สำหรับจัดการ connection settings ราย รพ.

### 2) Integration Settings (แนวเดียวกับ DbSettingsView)

1. สร้าง endpoint:
   - `GET /api/v1/integration/hospitals/:code/settings`
   - `POST /api/v1/integration/hospitals/:code/test-connection`
   - `PUT /api/v1/integration/hospitals/:code/settings`
2. เก็บ credential แบบเข้ารหัส
3. บังคับ RBAC เฉพาะ admin และบันทึก audit ทุก action

### 3) Data Mapping & Validation

1. ทำ mapper กลางจาก schema HIS -> VOOC model
2. กำหนดมาตรฐานหน่วยข้อมูลและ timezone เดียวกัน
3. ใช้ parameterized queries ทุกจุด

### 4) Security Baseline

1. TLS ระหว่าง service
2. Least-privilege DB account
3. Secret rotation
4. Audit trail ครบทุกธุรกรรมสำคัญ

### 5) Test & Release

1. Unit test: validation, mapper, role scope
2. Integration test: test-connection, authz, hospital isolation
3. UAT กับรพ.นำร่อง
4. ค่อยเปิด production ด้วย feature flag

## เอกสารอ้างอิงในโปรเจกต์

- คู่มือเชื่อมระบบจริง: [docs/VOOC-REAL-INTEGRATION-GUIDE.md](docs/VOOC-REAL-INTEGRATION-GUIDE.md)
- คู่มือ dummy/login: [docs/VOOC-DUMMY-ID-MANUAL.md](docs/VOOC-DUMMY-ID-MANUAL.md)
- Executive brief: [docs/VOOC-Executive-Summary-OnePage.html](docs/VOOC-Executive-Summary-OnePage.html)

## หมายเหตุ

เวอร์ชันปัจจุบันยังเป็น simulation-first เพื่อเร่งการพัฒนา workflow  
ก่อนขึ้นใช้งานจริง ให้ยึดแผน integration + security checklist ในเอกสาร `VOOC-REAL-INTEGRATION-GUIDE.md` เป็นหลัก
