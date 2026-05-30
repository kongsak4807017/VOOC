# คู่มือใช้งาน VOOC Demo Login + Dummy IDs

เอกสารนี้สรุปบัญชีทดสอบ (Dummy IDs) สำหรับ **พยาบาล** และ **แพทย์** พร้อมขั้นตอนเข้าใช้งานระบบ VOOC

## 1) Dummy IDs ที่สร้างให้

### พยาบาล (Nurse)
| ID | PIN | หน่วยงาน |
|---|---|---|
| NUR-MJC-001 | 123456 | Mae Chan Hospital |
| NUR-CRH-002 | 234567 | Chiangrai Prachanukroh Hospital |

### แพทย์ (Doctor)
| ID | PIN | สาขา |
|---|---|---|
| DOC-001 | 345678 | General Medicine |
| DOC-002 | 456789 | Cardiology |
| DOC-003 | 567890 | Family Medicine |

หมายเหตุ:
- ฝั่ง API ของระบบยังใช้ `doctorId` แบบ `DOC-xxx` ตามข้อมูลแพทย์ในฐานข้อมูล
- Dummy IDs ถูกแสดงบนหน้า Login เพื่อใช้เป็นบัญชีสาธิต/ฝึกใช้งาน

## 2) วิธีเข้าใช้งานระบบ

1. เปิดโปรเจกต์และรัน:
   - `npm run dev`
2. เปิดเบราว์เซอร์ที่ `http://localhost:5173`
3. เลือกบทบาทที่ต้องการ: **พยาบาล** หรือ **แพทย์ผู้เชี่ยวชาญ**
4. ดู Dummy ID ในกล่อง `DUMMY ID (Demo Login)`
5. กดปุ่มเข้าสู่ระบบ (SSO/Provider/ThaiD จำลอง)

## 3) ภาพประกอบการใช้งาน

### 3.1 หน้า Login (โหมดพยาบาล) พร้อม Dummy IDs
![Login Nurse](./screenshots/01-login-dummy-ids.png)

### 3.2 หน้า Dashboard พยาบาล หลังล็อกอิน
![Nurse Dashboard](./screenshots/02-nurse-dashboard.png)

### 3.3 หน้า Dashboard แพทย์ หลังล็อกอิน
![Doctor Dashboard](./screenshots/03-doctor-dashboard.png)

### 3.4 หน้า Login (โหมดแพทย์) พร้อม Dummy IDs
![Login Doctor](./screenshots/04-login-doctor-dummy-ids.png)

## 4) ไฟล์ที่เกี่ยวข้อง

- `src/App.tsx` : เพิ่มแสดง Dummy IDs ในหน้า Login
- `docs/VOOC-DUMMY-ID-MANUAL.md` : เอกสารคู่มือฉบับนี้
- `docs/screenshots/*.png` : ภาพประกอบ
