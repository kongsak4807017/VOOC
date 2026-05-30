import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import db from './database.js';

const app = express();
const PORT = 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'dev-only-change-me';
const DATA_ENCRYPTION_KEY = process.env.DATA_ENCRYPTION_KEY || 'dev-data-key-change-me-32bytes-minimum';
const ACCESS_TOKEN_TTL_SEC = Number(process.env.ACCESS_TOKEN_TTL_SEC || 60 * 60 * 8);

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '256kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

const limiter = new Map();
app.use((req, res, next) => {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const windowMs = 60_000;
  const max = req.path.includes('/auth/') ? 40 : 300;
  const state = limiter.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > state.resetAt) {
    state.count = 0;
    state.resetAt = now + windowMs;
  }
  state.count += 1;
  limiter.set(key, state);
  if (state.count > max) return res.status(429).json({ error: 'RATE_LIMIT' });
  next();
});

const getTimestamp = () => new Date().toISOString();
const safeEq = (a, b) => {
  const A = Buffer.from(String(a));
  const B = Buffer.from(String(b));
  if (A.length !== B.length) return false;
  return crypto.timingSafeEqual(A, B);
};
const b64u = (s) => Buffer.from(s).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const fromB64u = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4), 'base64').toString('utf8');

function signAccessToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + ACCESS_TOKEN_TTL_SEC, iss: 'vooc-api', aud: 'vooc-web' };
  const h = b64u(JSON.stringify(header));
  const p = b64u(JSON.stringify(body));
  const sig = crypto.createHmac('sha256', ACCESS_TOKEN_SECRET).update(`${h}.${p}`).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${h}.${p}.${sig}`;
}
function verifyAccessToken(token) {
  const [h, p, s] = String(token || '').split('.');
  if (!h || !p || !s) return null;
  const expSig = crypto.createHmac('sha256', ACCESS_TOKEN_SECRET).update(`${h}.${p}`).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  if (!safeEq(expSig, s)) return null;
  const payload = JSON.parse(fromB64u(p));
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now || payload.iss !== 'vooc-api' || payload.aud !== 'vooc-web') return null;
  return payload;
}

function encryptText(text) {
  if (!text) return '';
  if (String(text).startsWith('enc:')) return text;
  const key = crypto.createHash('sha256').update(DATA_ENCRYPTION_KEY).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${Buffer.concat([iv, tag, enc]).toString('base64')}`;
}
function decryptText(text) {
  if (!text) return '';
  if (!String(text).startsWith('enc:')) return text;
  try {
    const raw = Buffer.from(String(text).slice(4), 'base64');
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const key = crypto.createHash('sha256').update(DATA_ENCRYPTION_KEY).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

app.use((req, res, next) => {
  if (req.path.startsWith('/api/v1/auth/')) return next();
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const payload = verifyAccessToken(token);
  if (!payload) return res.status(401).json({ error: 'UNAUTHORIZED' });
  req.auth = payload;
  next();
});

const hasRole = (req, roles) => roles.includes(req.auth?.role);
const validateRole = (r) => ['nurse', 'doctor', 'executive', 'admin'].includes(r);
const validateDoctorId = (d) => typeof d === 'string' && /^DOC-\d{3,}$/.test(d);

function appendAuditLog(actorName, role, action, details) {
  db.get('SELECT hash FROM audit_logs ORDER BY id DESC LIMIT 1', [], (_e, row) => {
    const prevHash = row?.hash || '';
    const ts = getTimestamp();
    const raw = `${ts}|${actorName}|${role}|${action}|${details}|${prevHash}`;
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    db.run('INSERT INTO audit_logs (timestamp, actorName, role, action, details, prevHash, hash) VALUES (?, ?, ?, ?, ?, ?, ?)', [ts, actorName, role, action, details, prevHash, hash]);
  });
}

app.post('/api/v1/auth/demo-login', (req, res) => {
  const { role, hospital, doctorId } = req.body || {};
  if (!validateRole(role)) return res.status(400).json({ error: 'INVALID_ROLE' });
  if (role === 'doctor' && !validateDoctorId(doctorId)) return res.status(400).json({ error: 'INVALID_DOCTOR' });
  const token = signAccessToken({ role, hospital: hospital || '', doctorId: doctorId || '' });
  res.json({ accessToken: token, expiresIn: ACCESS_TOKEN_TTL_SEC });
});

app.get('/api/v1/patients', (req, res) => {
  if (!hasRole(req, ['nurse', 'executive', 'admin'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const query = req.auth.role === 'nurse' ? 'SELECT * FROM patients WHERE hospitalName = ?' : 'SELECT * FROM patients';
  const params = req.auth.role === 'nurse' ? [req.auth.hospital] : [];
  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map((r) => ({ ...r, fullname: decryptText(r.fullname), chiefComplaint: decryptText(r.chiefComplaint), allergies: decryptText(r.allergies), labs: decryptText(r.labs), historyDiagnosis: decryptText(r.historyDiagnosis), historyMedications: decryptText(r.historyMedications), vitalSigns: { bp: r.bp, hr: r.hr, temp: r.temp, weight: r.weight, height: r.height } })));
  });
});

app.get('/api/v1/doctors', (req, res) => {
  db.all('SELECT * FROM doctors', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map((r) => ({ id: r.id, name: r.name, specialty: r.specialty, hospital: r.hospital, licenseNumber: hasRole(req, ['admin', 'executive']) ? r.licenseNumber : '', isOnline: r.isOnline === 1 })));
  });
});

app.post('/api/v1/doctors/:id/toggle-online', (req, res) => {
  if (!hasRole(req, ['admin'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const { id } = req.params;
  db.get('SELECT isOnline, name FROM doctors WHERE id = ?', [id], (err, doc) => {
    if (err || !doc) return res.status(404).json({ error: 'DOCTOR_NOT_FOUND' });
    const nextStatus = doc.isOnline === 1 ? 0 : 1;
    db.run('UPDATE doctors SET isOnline = ? WHERE id = ?', [nextStatus, id], (upErr) => {
      if (upErr) return res.status(500).json({ error: upErr.message });
      appendAuditLog(doc.name, 'doctor', 'TOGGLE_DOCTOR_STATUS', `status=${nextStatus === 1 ? 'online' : 'offline'}`);
      res.json({ success: true, isOnline: nextStatus === 1 });
    });
  });
});

app.get('/api/v1/tasks', (req, res) => {
  if (!hasRole(req, ['nurse', 'doctor', 'executive', 'admin'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const q = `SELECT t.*, p.fullname, p.age, p.sex, p.hospitalName, p.provinceName, p.department, p.chiefComplaint, p.bp, p.hr, p.temp, p.weight, p.height, p.allergies, p.labs, p.historyDiagnosis, p.historyMedications, d.name as docName, d.specialty as docSpecialty, d.hospital as docHospital, d.licenseNumber as docLicense FROM telemed_tasks t JOIN patients p ON t.patientHn = p.hn LEFT JOIN doctors d ON t.acceptedByDoctorId = d.id WHERE ((?='nurse' AND p.hospitalName=?) OR (?='doctor' AND (t.status='Published' OR t.acceptedByDoctorId=?)) OR (? IN ('executive','admin')))`;
  db.all(q, [req.auth.role, req.auth.hospital, req.auth.role, req.auth.doctorId, req.auth.role], (err, tasks) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all('SELECT * FROM consultation_notes', [], (e1, notes) => {
      if (e1) return res.status(500).json({ error: e1.message });
      db.all('SELECT * FROM prescribed_medications', [], (e2, meds) => {
        if (e2) return res.status(500).json({ error: e2.message });
        const out = tasks.map((t) => {
          const n = notes.find((x) => x.taskId === t.id);
          const pm = meds.filter((x) => x.taskId === t.id).map((m) => ({ id: String(m.id), name: m.name, dosage: m.dosage, quantity: m.quantity }));
          return { id: t.id, vn: t.vn, priority: t.priority, status: t.status, meetingLink: t.meetingLink, publishedAt: t.publishedAt, acceptedAt: t.acceptedAt, submittedAt: t.submittedAt, reviewedByNurse: t.reviewedByNurse, reviewedAt: t.reviewedAt, hisSyncStatus: t.hisSyncStatus, hisSyncedAt: t.hisSyncedAt, waitingTimeSeconds: t.waitingTimeSeconds, patientSnapshot: { hn: t.patientHn, vn: t.vn, fullname: decryptText(t.fullname), age: t.age, sex: t.sex, hospitalName: t.hospitalName, provinceName: t.provinceName, department: t.department, chiefComplaint: decryptText(t.chiefComplaint), vitalSigns: { bp: t.bp, hr: t.hr, temp: t.temp, weight: t.weight, height: t.height }, allergies: decryptText(t.allergies), labs: decryptText(t.labs), historyDiagnosis: decryptText(t.historyDiagnosis), historyMedications: decryptText(t.historyMedications) }, acceptedByDoctor: t.acceptedByDoctorId ? { id: t.acceptedByDoctorId, name: t.docName, specialty: t.docSpecialty, hospital: t.docHospital, licenseNumber: hasRole(req, ['admin', 'executive']) ? t.docLicense : '', activeTasksCount: 0, isOnline: true } : undefined, consultationNote: n ? { subjective: decryptText(n.subjective), objective: decryptText(n.objective), assessment: decryptText(n.assessment), plan: decryptText(n.plan), treatmentPlan: decryptText(n.treatmentPlan), disposition: n.disposition, redFlagAdvice: decryptText(n.redFlagAdvice), prescribedMedications: pm } : undefined };
        });
        res.json(out);
      });
    });
  });
});

app.post('/api/v1/tasks/push-snapshot', (req, res) => {
  if (!hasRole(req, ['nurse'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const { patient, priority, customMeetingLink } = req.body || {};
  if (!patient || !patient.vn) return res.status(400).json({ error: 'INVALID_PAYLOAD' });
  if (patient.hospitalName !== req.auth.hospital) return res.status(403).json({ error: 'FORBIDDEN_HOSPITAL_SCOPE' });
  const hCode = String(patient.hospitalName).includes('แม่จัน') ? 'MJC' : String(patient.hospitalName).includes('เชียงราย') ? 'CRH' : String(patient.hospitalName).includes('พะเยา') ? 'PYO' : String(patient.hospitalName).includes('แพร่') ? 'PRH' : 'NAN';
  const rand = Math.floor(1000 + Math.random() * 9000);
  const taskId = `VOOC-${hCode}-2026-${rand}`;
  const meeting = customMeetingLink || `https://meet.moph.go.th/room/vooc-${hCode.toLowerCase()}-${rand}`;
  db.serialize(() => {
    db.run(`INSERT OR REPLACE INTO patients (hn,vn,fullname,age,sex,hospitalName,provinceName,department,chiefComplaint,bp,hr,temp,weight,height,allergies,labs,historyDiagnosis,historyMedications,waitingTimeOnsiteMinutes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [patient.hn, patient.vn, encryptText(patient.fullname), patient.age, patient.sex, patient.hospitalName, patient.provinceName, patient.department, encryptText(patient.chiefComplaint), patient.vitalSigns.bp, patient.vitalSigns.hr, patient.vitalSigns.temp, patient.vitalSigns.weight, patient.vitalSigns.height, encryptText(patient.allergies), encryptText(patient.labs), encryptText(patient.historyDiagnosis), encryptText(patient.historyMedications), patient.waitingTimeOnsiteMinutes]);
    db.run(`INSERT INTO telemed_tasks (id,vn,patientHn,priority,status,meetingLink,publishedAt,waitingTimeSeconds) VALUES (?,?,?,?,?,?,?,?)`, [taskId, patient.vn, patient.hn, priority || 'ปกติ', 'Published', meeting, getTimestamp(), 0], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      appendAuditLog('nurse', 'nurse', 'PUBLISH_TASK', `task=${taskId}`);
      res.json({ success: true, taskId });
    });
  });
});

app.post('/api/v1/tasks/:id/accept', (req, res) => {
  if (!hasRole(req, ['doctor'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.run(`UPDATE telemed_tasks SET status='Accepted', acceptedByDoctorId=?, acceptedAt=? WHERE id=? AND status='Published'`, [req.auth.doctorId, getTimestamp(), req.params.id], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'ACCEPT_FAILED' });
    appendAuditLog(req.auth.doctorId, 'doctor', 'ACCEPT_TASK', `task=${req.params.id}`);
    res.json({ success: true });
  });
});

app.post('/api/v1/tasks/:id/release', (req, res) => {
  if (!hasRole(req, ['doctor'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.run(`UPDATE telemed_tasks SET status='Published', acceptedByDoctorId=NULL, acceptedAt=NULL WHERE id=? AND acceptedByDoctorId=?`, [req.params.id, req.auth.doctorId], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'RELEASE_FAILED' });
    res.json({ success: true });
  });
});

app.post('/api/v1/tasks/:id/start-consult', (req, res) => {
  if (!hasRole(req, ['doctor'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.run(`UPDATE telemed_tasks SET status='In Consultation' WHERE id=? AND acceptedByDoctorId=?`, [req.params.id, req.auth.doctorId], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'START_FAILED' });
    res.json({ success: true });
  });
});

app.post('/api/v1/tasks/:id/submit-consult', (req, res) => {
  if (!hasRole(req, ['doctor'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const note = req.body?.note;
  if (!note) return res.status(400).json({ error: 'INVALID_NOTE' });
  db.serialize(() => {
    db.run(`INSERT OR REPLACE INTO consultation_notes (taskId,subjective,objective,assessment,plan,treatmentPlan,disposition,redFlagAdvice) VALUES (?,?,?,?,?,?,?,?)`, [req.params.id, encryptText(note.subjective), encryptText(note.objective), encryptText(note.assessment), encryptText(note.plan), encryptText(note.treatmentPlan || ''), note.disposition, encryptText(note.redFlagAdvice || '')]);
    db.run('DELETE FROM prescribed_medications WHERE taskId=?', [req.params.id], () => {
      const stmt = db.prepare('INSERT INTO prescribed_medications (taskId,name,dosage,quantity) VALUES (?,?,?,?)');
      (Array.isArray(note.prescribedMedications) ? note.prescribedMedications : []).forEach((m) => stmt.run([req.params.id, m.name, m.dosage, m.quantity]));
      stmt.finalize();
    });
    db.run(`UPDATE telemed_tasks SET status='Nurse Review', submittedAt=? WHERE id=? AND acceptedByDoctorId=?`, [getTimestamp(), req.params.id, req.auth.doctorId], function (err) {
      if (err || this.changes === 0) return res.status(400).json({ error: 'SUBMIT_FAILED' });
      res.json({ success: true });
    });
  });
});

app.post('/api/v1/tasks/:id/approve-review', (req, res) => {
  if (!hasRole(req, ['nurse'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const nurseName = String(req.body?.nurseName || 'nurse');
  db.run(`UPDATE telemed_tasks SET status='Closed', reviewedByNurse=?, reviewedAt=? WHERE id=? AND id IN (SELECT t.id FROM telemed_tasks t JOIN patients p ON t.patientHn=p.hn WHERE p.hospitalName=?)`, [nurseName, getTimestamp(), req.params.id, req.auth.hospital], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'APPROVE_FAILED' });
    res.json({ success: true });
  });
});

app.post('/api/v1/tasks/:id/sync-his', (req, res) => {
  if (!hasRole(req, ['nurse'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.run(`UPDATE telemed_tasks SET hisSyncStatus='Synced', hisSyncedAt=? WHERE id=? AND id IN (SELECT t.id FROM telemed_tasks t JOIN patients p ON t.patientHn=p.hn WHERE p.hospitalName=?)`, [getTimestamp(), req.params.id, req.auth.hospital], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'SYNC_FAILED' });
    res.json({ success: true });
  });
});

app.post('/api/v1/tasks/:id/cancel', (req, res) => {
  if (!hasRole(req, ['nurse', 'admin'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.run(`UPDATE telemed_tasks SET status='Cancelled' WHERE id=? AND (?='admin' OR id IN (SELECT t.id FROM telemed_tasks t JOIN patients p ON t.patientHn=p.hn WHERE p.hospitalName=?))`, [req.params.id, req.auth.role, req.auth.hospital], function (err) {
    if (err || this.changes === 0) return res.status(400).json({ error: 'CANCEL_FAILED' });
    res.json({ success: true });
  });
});

app.get('/api/v1/audit-logs', (req, res) => {
  if (!hasRole(req, ['admin', 'executive'])) return res.status(403).json({ error: 'FORBIDDEN' });
  db.all('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/v1/audit-logs', (req, res) => {
  if (!hasRole(req, ['admin', 'executive'])) return res.status(403).json({ error: 'FORBIDDEN' });
  const { actorName, role, action, details } = req.body || {};
  if (!actorName || !action) return res.status(400).json({ error: 'MISSING_FIELDS' });
  appendAuditLog(String(actorName), String(role || 'user'), String(action), String(details || ''));
  res.json({ success: true });
});

setInterval(() => {
  db.run(`UPDATE telemed_tasks SET waitingTimeSeconds = waitingTimeSeconds + 1 WHERE status IN ('Published','Accepted','In Consultation')`);
}, 1000);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VOOC API running on http://localhost:${PORT}/api/v1`);
});
