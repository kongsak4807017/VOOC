import React from 'react';
import { useMockData } from '../context/MockDataContext';
import { 
  TrendingUp, Clock, AlertTriangle, Users, Award, Radio, 
  MapPin, CheckCircle, BarChart3, PieChart 
} from 'lucide-react';

export const ExecutiveDashboard: React.FC = () => {
  const { tasks, doctors } = useMockData();

  // Basic stats calculation based on mock database
  const totalTasks = tasks.length + 124; // offset for mock numbers to look like realistic hospital scale
  const waitingTasks = tasks.filter(t => t.status === 'Published').length;
  const activeConsultations = tasks.filter(t => t.status === 'In Consultation').length;
  const completedTasks = tasks.filter(t => ['Nurse Review', 'Closed'].includes(t.status)).length + 115;
  const activeDocs = doctors.filter(d => d.isOnline).length;

  const totalWaitingSeconds = tasks.reduce((sum, t) => sum + t.waitingTimeSeconds, 0) + (115 * 620); // offset wait times
  const avgWaitingTime = Math.round(totalWaitingSeconds / (tasks.length + 115) / 60);

  // Sync rate
  const syncedTasks = tasks.filter(t => t.hisSyncStatus === 'Synced').length + 102;
  const syncRate = Math.round((syncedTasks / completedTasks) * 100);

  // SLA breach (wait time > 30 minutes)
  const slaBreaches = tasks.filter(t => t.waitingTimeSeconds > 1800).length + 4;
  const slaCompliance = 100 - Math.round((slaBreaches / totalTasks) * 100);

  // Mock data for graphs
  const hospitalData = [
    { name: 'รพ.เชียงรายฯ', count: tasks.filter(t => t.patientSnapshot.hospitalName === 'รพ.เชียงรายประชานุเคราะห์').length + 42, color: '#38bdf8' },
    { name: 'รพ.พะเยา', count: tasks.filter(t => t.patientSnapshot.hospitalName === 'รพ.พะเยา').length + 28, color: '#a855f7' },
    { name: 'รพ.แพร่', count: tasks.filter(t => t.patientSnapshot.hospitalName === 'รพ.แพร่').length + 22, color: '#10b981' },
    { name: 'รพ.น่าน', count: tasks.filter(t => t.patientSnapshot.hospitalName === 'รพ.น่าน').length + 19, color: '#f59e0b' },
    { name: 'รพ.แม่จัน', count: tasks.filter(t => t.patientSnapshot.hospitalName === 'รพ.แม่จัน').length + 13, color: '#f43f5e' }
  ];

  const maxCount = Math.max(...hospitalData.map(h => h.count), 50);

  return (
    <div className="animate-slide-up" style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', paddingBottom: '120px' }}>
      
      {/* Header Panel */}
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(16,185,129,0.15) 100%)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ padding: '6px', background: 'rgba(16, 185, 129, 0.15)', borderRadius: '10px', color: '#10b981' }}>
              <Radio size={24} />
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-title)', letterSpacing: '-0.02em' }}>
              Executive Command Board
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            สรุปผลภาพรวมและตัวชี้วัดประสิทธิภาพระบบจับคู่แพทย์ภาระงาน Telemedicine เขตสุขภาพที่ 1
          </p>
        </div>

        <span className="badge badge-green" style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
          ข้อมูลอัปเดตแบบเรียลไทม์ (Live data)
        </span>
      </div>

      {/* 6 Key Indicators Statistics grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        
        {/* KPI 1 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#6366f1' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={14} color="#6366f1" /> งานทั้งหมดวันนี้
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {totalTasks} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>เคส</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#a855f7', marginTop: '4px' }}>
            กำลังวิดีโอปรึกษาแพทย์ {activeConsultations} ราย
          </div>
        </div>

        {/* KPI 2 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#f59e0b' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={14} color="#f59e0b" /> เคสรอการจับคู่แพทย์
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {waitingTasks} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>เคส</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#ea580c' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={14} color="#ea580c" /> เวลารอคอยเฉลี่ย (Wait)
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {avgWaitingTime} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>นาที</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#10b981' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle size={14} color="#10b981" /> การตรวจเสร็จ (Done)
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {completedTasks} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>เคส</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#38bdf8', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Users size={12} /> แพทย์แสตนด์บายบอร์ด {activeDocs} คน
          </div>
        </div>

        {/* KPI 5 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#38bdf8' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={14} color="#38bdf8" /> ความสำเร็จ HIS Sync
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {syncRate} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>%</span>
          </div>
        </div>

        {/* KPI 6 */}
        <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#ef4444' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertTriangle size={14} color="#ef4444" /> บรรลุเกณฑ์ความเร็ว SLA
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '8px', color: '#fff', fontFamily: 'var(--font-title)' }}>
            {slaCompliance} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>%</span>
          </div>
        </div>

      </div>

      {/* Charts Display */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        
        {/* SVG Chart Left: Wait Time hourly Trend */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={18} color="#6366f1" />
            แนวโน้มเวลารอตรวจเฉลี่ยของผู้ป่วยในรายชั่วโมง (นาที)
          </h3>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px 0' }}>
            <svg viewBox="0 0 500 200" style={{ width: '100%', height: 'auto', background: 'transparent' }}>
              <defs>
                <linearGradient id="glowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
              <line x1="40" y1="60" x2="480" y2="60" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
              <line x1="40" y1="100" x2="480" y2="100" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
              <line x1="40" y1="140" x2="480" y2="140" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="rgba(255,255,255,0.1)" />

              {/* Y Axis labels */}
              <text x="15" y="25" fill="var(--text-muted)" fontSize="10">60m</text>
              <text x="15" y="65" fill="var(--text-muted)" fontSize="10">40m</text>
              <text x="15" y="105" fill="var(--text-muted)" fontSize="10">20m</text>
              <text x="15" y="145" fill="var(--text-muted)" fontSize="10">10m</text>
              <text x="15" y="175" fill="var(--text-muted)" fontSize="10">0m</text>

              {/* Area under the line */}
              <path 
                d="M 40 170 L 40 70 L 110 50 L 180 120 L 250 130 L 320 80 L 390 40 L 460 170 Z" 
                fill="url(#glowGrad)" 
              />

              {/* Glowing Line Graph */}
              <path 
                d="M 40 70 L 110 50 L 180 120 L 250 130 L 320 80 L 390 40 L 460 170" 
                fill="none" 
                stroke="#6366f1" 
                strokeWidth="3" 
                style={{ filter: 'drop-shadow(0px 4px 8px rgba(99,102,241,0.5))' }}
              />

              {/* Dots */}
              <circle cx="40" cy="70" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="110" cy="50" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="180" cy="120" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="250" cy="130" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="320" cy="80" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="390" cy="40" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />
              <circle cx="460" cy="170" r="5" fill="#6366f1" stroke="#fff" strokeWidth="1" />

              {/* Labels X Axis */}
              <text x="30" y="190" fill="var(--text-muted)" fontSize="9">08:00</text>
              <text x="100" y="190" fill="var(--text-muted)" fontSize="9">10:00</text>
              <text x="170" y="190" fill="var(--text-muted)" fontSize="9">12:00</text>
              <text x="240" y="190" fill="var(--text-muted)" fontSize="9">14:00</text>
              <text x="310" y="190" fill="var(--text-muted)" fontSize="9">16:00</text>
              <text x="380" y="190" fill="var(--text-muted)" fontSize="9">18:00</text>
              <text x="450" y="190" fill="var(--text-muted)" fontSize="9">20:00</text>
            </svg>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', textAlign: 'center', marginTop: '10px' }}>
            * อัตราสุ่มเฉลี่ยจากข้อมูลการล็อกอินของแพทย์และคิว HOSxP รายชั่วโมง
          </span>
        </div>

        {/* SVG Chart Right: Hospital task load bar chart */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PieChart size={18} color="#10b981" />
            ภาระงานค้างสะสมและเคสตรวจแยกตามรายโรงพยาบาลส่งงาน
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '10px 0' }}>
            {hospitalData.map(h => {
              const widthPercentage = Math.round((h.count / maxCount) * 100);
              return (
                <div key={h.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 600 }}>
                    <span>{h.name}</span>
                    <span style={{ color: h.color }}>{h.count} เคส</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div 
                      style={{ 
                        width: `${widthPercentage}%`, height: '100%', background: h.color, borderRadius: '999px',
                        boxShadow: `0 0 10px ${h.color}88`,
                        transition: 'width 1s ease-out'
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Network health, SLA summary and Province overview */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        
        {/* Table list of provinces inside region 1 */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} color="#38bdf8" />
            ตัวชี้วัดประสิทธิภาพจำแนกรายจังหวัดในเขตสุขภาพที่ 1
          </h3>

          <div className="glass-table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>จังหวัด</th>
                  <th>รพ.ที่ร่วมบริการ</th>
                  <th>จำนวนเคส</th>
                  <th>รอตรวจเกินเกณฑ์ (Breach)</th>
                  <th>SLA Compliance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong style={{color:'#fff'}}>เชียงราย</strong></td>
                  <td>รพ.เชียงรายฯ, รพ.แม่จัน, รพ.เวียงป่าเป้า</td>
                  <td>55 เคส</td>
                  <td>1 ราย</td>
                  <td><span className="badge badge-green">98.1%</span></td>
                </tr>
                <tr>
                  <td><strong style={{color:'#fff'}}>พะเยา</strong></td>
                  <td>รพ.พะเยา, รพ.เชียงคำ</td>
                  <td>28 เคส</td>
                  <td>1 ราย</td>
                  <td><span className="badge badge-green">96.4%</span></td>
                </tr>
                <tr>
                  <td><strong style={{color:'#fff'}}>แพร่</strong></td>
                  <td>รพ.แพร่, รพ.สอง</td>
                  <td>22 เคส</td>
                  <td>1 ราย</td>
                  <td><span className="badge badge-green">95.4%</span></td>
                </tr>
                <tr>
                  <td><strong style={{color:'#fff'}}>น่าน</strong></td>
                  <td>รพ.น่าน, รพ.ปัว</td>
                  <td>19 เคส</td>
                  <td>1 ราย</td>
                  <td><span className="badge badge-green">94.7%</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Doctor productivity list */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} color="#a855f7" />
            รายชื่อแพทย์ที่ตรวจสูงที่สุดในเครือข่ายวันนี้
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <strong style={{color:'#fff', fontSize: '0.9rem'}}>นพ.วิชัย ปัญญาดี</strong>
                <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>รพ.เชียงรายฯ | Family Med</div>
              </div>
              <span className="badge badge-primary" style={{ fontWeight: 800 }}>18 เคส</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <strong style={{color:'#fff', fontSize: '0.9rem'}}>พญ.นลิน สุขสวัสดิ์</strong>
                <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>รพ.มหาราชนครเชียงใหม่ | Cardio</div>
              </div>
              <span className="badge badge-primary" style={{ fontWeight: 800 }}>12 เคส</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <strong style={{color:'#fff', fontSize: '0.9rem'}}>นพ.อนันต์ ยอดเยี่ยม</strong>
                <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>รพ.แพร่ | General Practice</div>
              </div>
              <span className="badge badge-primary" style={{ fontWeight: 800 }}>10 เคส</span>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
