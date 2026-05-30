# คู่มือพัฒนา VOOC เมื่อต้องเชื่อมต่อ API/ฐานข้อมูลจริง (Production Integration Guide)

เอกสารนี้อธิบายแนวทางย้ายระบบ VOOC จากโหมดจำลอง (SQLite + demo login) ไปสู่การเชื่อมต่อ **API และฐานข้อมูลจริงรายโรงพยาบาล**

อ้างอิงแนวคิดจากไฟล์ตัวอย่าง:
`C:\Users\User\Downloads\cr-health--mysql-ai-report-generator-v-1.2\components\DbSettingsView.tsx`

---

## 1) ภาพรวมสถาปัตยกรรมที่แนะนำ

ปัจจุบัน VOOC:
- Frontend React เรียก `http://localhost:5000/api/v1`
- Backend Express (`server/server.js`)
- SQLite local (`server/database.js`)

สำหรับ Production แนะนำ:
1. Frontend (VOOC Web)
2. VOOC API Gateway (Node/Express)
3. Hospital Integration Layer (แยก connector ตาม รพ.)
4. Real DB / HIS API ของแต่ละ รพ.

หลักคิดสำคัญ:
- อย่าให้ Frontend ต่อ DB ตรง
- ให้ Backend เป็นชั้นกลางในการ AuthZ, Audit, Validation, Mapping
- แยก config ต่อ รพ. (host/port/db/user/schema/apiBase)

---

## 2) สิ่งที่ต้องเปลี่ยนจากโค้ดปัจจุบัน

### 2.1 Backend: แยก DB adapter จาก SQLite

ตอนนี้ `server/server.js` ผูกกับ `db` จาก `database.js` โดยตรง
ควร refactor เป็น interface เช่น:
- `getPatientsByHospital(hospitalCode)`
- `getDoctors()`
- `createTelemedTask(payload)`
- `updateTaskStatus(taskId, status, actor)`

แล้วมี implementation อย่างน้อย 2 แบบ:
- `sqliteAdapter` (dev/local)
- `hospitalDbAdapter` (production)

### 2.2 Backend: เพิ่ม settings ต่อฐานข้อมูลราย รพ.

แนวทางเดียวกับ `DbSettingsView.tsx`:
- GET `/api/settings` โหลดค่าปัจจุบัน
- POST `/api/test-connection` ทดสอบเชื่อมต่อ
- POST `/api/settings` บันทึก config

แต่สำหรับ VOOC ควรขยายเป็น multi-hospital:
- GET `/api/v1/integration/hospitals`
- GET `/api/v1/integration/hospitals/:code/settings`
- POST `/api/v1/integration/hospitals/:code/test-connection`
- PUT `/api/v1/integration/hospitals/:code/settings`

ตัวอย่างโครงข้อมูล settings ต่อ รพ.:

```json
{
  "hospitalCode": "CRH",
  "dbType": "mysql",
  "host": "10.10.1.20",
  "port": 3306,
  "database": "hosxp",
  "username": "vooc_reader",
  "password": "***encrypted***",
  "timezone": "Asia/Bangkok",
  "ssl": true,
  "readOnly": true,
  "updatedAt": "2026-05-30T00:00:00.000Z"
}
```

### 2.3 Frontend: หน้าจัดการการเชื่อมต่อ

นำแนวคิดจาก `DbSettingsView.tsx` มาใช้ใน VOOC Admin:
- ฟอร์มกรอก host/port/user/password/database
- ปุ่ม Test Connection
- ปุ่ม Save
- แสดงสถานะ success/error/info

เพิ่มเติมที่ควรมีใน VOOC:
- Dropdown เลือกโรงพยาบาล
- ซ่อน password จริงเสมอ
- RBAC: เฉพาะ role `admin` เท่านั้นที่แก้ค่าได้
- Audit log ทุกครั้งที่ test/save

---

## 3) ตัวอย่าง Backend (Node/Express) สำหรับ test connection

> หมายเหตุ: ตัวอย่างนี้ใช้ MySQL (`mysql2/promise`) เพื่ออธิบาย flow

```ts
// POST /api/v1/integration/hospitals/:code/test-connection
app.post('/api/v1/integration/hospitals/:code/test-connection', async (req, res) => {
  try {
    const { host, port, username, password, database } = req.body;

    // 1) validate input
    if (!host || !port || !username || !database) {
      return res.status(400).json({ error: 'INVALID_INPUT' });
    }

    // 2) test connection
    const conn = await mysql.createConnection({
      host,
      port: Number(port),
      user: username,
      password,
      database,
      connectTimeout: 5000,
      ssl: { rejectUnauthorized: true }
    });

    await conn.query('SELECT 1');
    await conn.end();

    // 3) audit
    appendAuditLog(req.auth.userId, 'admin', 'TEST_DB_CONNECTION', `hospital=${req.params.code}`);

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(400).json({
      error: 'TEST_CONNECTION_FAILED',
      message: err.message
    });
  }
});
```

---

## 4) การ map ข้อมูลจาก HIS/DB จริง เข้าสู่ VOOC model

อิงโครงใน `MockDataContext` และ endpoint ปัจจุบัน:
- PatientSnapshot
- Doctor
- TelemedTask
- ConsultationNote

กำหนดชั้น mapping แยกต่างหาก เช่น:
- `mapHosxpPatientToPatientSnapshot(row)`
- `mapRealDoctorToDoctor(row)`
- `mapTaskJoinRowsToTelemedTask(rows)`

ข้อควรระวัง:
- ฟอร์แมตเพศ/อายุ/หน่วยวัดต้อง normalize
- เวลาใช้ timezone เดียวกัน (`Asia/Bangkok`)
- รหัสโรค/ยา ใช้มาตรฐานเดียวกันทั้งระบบ

---

## 5) Security Checklist (ห้ามข้าม)

1. เก็บรหัสผ่าน DB แบบ encrypted-at-rest เท่านั้น
2. ห้ามส่ง password กลับ frontend หลังบันทึก
3. เปิด TLS/SSL ระหว่าง VOOC ↔ DB/HIS/API
4. จำกัดสิทธิ DB account เป็น least privilege (read-only สำหรับดึงข้อมูล)
5. ทุก endpoint settings/test connection ต้องใช้ admin role + audit log
6. เพิ่ม rate limit เฉพาะเส้น `/integration/*`
7. ป้องกัน SQL injection ด้วย parameterized queries เท่านั้น
8. หมุนเวียน secret ตามรอบเวลา

---

## 6) Rollout Plan แนะนำ (ทีละขั้น)

1. **Phase A: Read-only integration**
- เชื่อมต่อดึง `patients/doctors` จาก รพ.เดียวก่อน
- ยังไม่เขียนกลับ HIS

2. **Phase B: Multi-hospital config**
- เพิ่มหน้า settings เลือก รพ.
- test/save แยกตาม hospitalCode

3. **Phase C: Write-back workflow**
- ส่งผล consult/sync HIS แบบ idempotent
- เพิ่ม retry + dead-letter queue

4. **Phase D: Hardening**
- monitoring, alerting, SLA dashboard
- chaos/failover test

---

## 7) Test Plan ก่อนขึ้นจริง

1. Unit tests
- validation settings
- mapper HIS -> VOOC model

2. Integration tests
- test-connection success/fail
- authz admin-only
- hospital scope isolation

3. UAT
- พยาบาลแต่ละ รพ.เห็นเฉพาะข้อมูลของ รพ.ตน
- แพทย์รับเคส/ส่งผลได้ตาม flow เดิม

4. Security tests
- credential leakage check
- broken access control
- audit completeness

---

## 8) ตัวอย่างโครงไฟล์ที่ควรเพิ่ม

```text
server/
  integration/
    hospital-config.store.ts
    hospital-config.crypto.ts
    db/
      mysql-client.ts
      adapters/
        crh.adapter.ts
        mjc.adapter.ts
  routes/
    integration.routes.ts
  services/
    task.service.ts
```

---

## 9) สรุปแนวปฏิบัติจาก `DbSettingsView.tsx` ที่ควรนำมาใช้

จากตัวอย่าง `DbSettingsView.tsx` มี pattern ถูกต้อง 3 จุด:
1. โหลดค่า settings ตอนเปิดหน้า (`GET /api/settings`)
2. มีปุ่มทดสอบการเชื่อมต่อก่อนบันทึก (`POST /api/test-connection`)
3. บันทึก settings แยก endpoint (`POST /api/settings`)

สิ่งที่ต้องเพิ่มเมื่อใช้กับ VOOC production:
- แยก settings ต่อโรงพยาบาล
- บังคับ RBAC + audit trail
- เข้ารหัส credential + ไม่คืนค่ารหัสผ่าน
- รองรับ fallback/retry และ health monitoring

---

## 10) หมายเหตุสำหรับโปรเจกต์ VOOC นี้

โค้ดปัจจุบันยังอยู่ในโหมด demo เป็นหลัก (`demo-login`, SQLite local)
หากต้องใช้งานจริง แนะนำเริ่มจากการแยก integration module ก่อน แล้วค่อยย้าย endpoint ทีละชุด เพื่อลดผลกระทบกับ workflow เดิมของพยาบาล/แพทย์
