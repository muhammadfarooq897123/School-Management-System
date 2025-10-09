import { db } from '../storage.js';
import { html, formatCurrency } from '../utils.js';
import { registerRoute } from '../router.js';

function renderDashboard() {
    const students = db.getAll('students');
    const teachers = db.getAll('teachers');
    const classes = db.getAll('classes');
    const attendance = db.getAll('attendance');
    const fees = db.getAll('fees');
    const grades = db.getAll('grades');

    // Calculate statistics
    const totalStudents = students.length;
    const totalTeachers = teachers.length;
    const totalClasses = classes.length;
    
    // Calculate attendance statistics
    const today = new Date().toISOString().slice(0, 10);
    const todayAttendance = attendance.filter(a => a.date === today);
    const presentToday = todayAttendance.filter(a => a.status === 'present').length;
    const absentToday = todayAttendance.filter(a => a.status === 'absent').length;
    const attendanceRate = todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 0;
    // 7-day average attendance (excluding today)
    function getDateNDaysAgo(n) {
        const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10);
    }
    const last7Dates = Array.from({ length: 7 }, (_, i) => getDateNDaysAgo(i + 1));
    const dailyRates = last7Dates.map(d => {
        const day = attendance.filter(a => a.date === d);
        if (!day.length) return null;
        const p = day.filter(a => a.status === 'present').length;
        return Math.round((p / day.length) * 100);
    }).filter(v => v != null);
    const last7Avg = dailyRates.length ? Math.round(dailyRates.reduce((a, b) => a + b, 0) / dailyRates.length) : 0;
    const attendanceDelta = attendanceRate - last7Avg;
    
    // Calculate fee statistics
    const totalFees = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
    const paidFees = fees.filter(f => f.status === 'paid').reduce((sum, f) => sum + (f.amount || 0), 0);
    const pendingFees = fees.filter(f => f.status === 'unpaid').reduce((sum, f) => sum + (f.amount || 0), 0);
    const partialFees = fees.filter(f => f.status === 'partial').reduce((sum, f) => sum + (f.amount || 0), 0);
    const outstandingFees = Math.max(totalFees - paidFees, 0);
    const collectionRate = totalFees > 0 ? Math.round((paidFees / totalFees) * 100) : 0;
    
    // Calculate grade statistics
    const totalGrades = grades.length;
    const averageGrade = totalGrades > 0 ? Math.round(grades.reduce((sum, g) => sum + (g.score || 0), 0) / totalGrades) : 0;
    const passRate = totalGrades > 0 ? Math.round((grades.filter(g => (g.score || 0) >= 50).length / totalGrades) * 100) : 0;
    // Top performing class by average score
    const classIdToScores = new Map();
    (grades || []).forEach(g => {
        const cid = String(g.classId || '');
        if (!cid) return;
        const arr = classIdToScores.get(cid) || [];
        arr.push(Number(g.score || 0));
        classIdToScores.set(cid, arr);
    });
    let topClassId = '';
    let topClassAvg = 0;
    classIdToScores.forEach((arr, cid) => {
        if (!arr.length) return;
        const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
        if (avg > topClassAvg) { topClassAvg = avg; topClassId = cid; }
    });
    const topClass = classes.find(c => String(c.id) === String(topClassId));
    const topClassName = topClass ? topClass.name : '-';

    const container = document.createElement('div');
    container.className = 'grid';
    
    container.innerHTML = html`
        <div class="card fade-in">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
                <div style="background:linear-gradient(135deg, var(--primary), #8b5cf6); width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; box-shadow:0 4px 12px rgba(99,102,241,.3)">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 11l9-7 9 7"/>
                        <path d="M9 22V12h6v10"/>
                        <path d="M21 22H3"/>
                    </svg>
                </div>
                <div style="display:flex; align-items:center; gap:10px; justify-content:space-between; width:100%;">
                    <h3 style="margin:0;">School Management Dashboard</h3>
                    <div style="font-size:12px; color:var(--muted)">Welcome to The Royal School System</div>
                    <div style="font-size:10px; color:var(--muted);">Updated: ${new Date().toLocaleString()}</div>
                </div>
            </div>
        </div>

        <div class="card" style="margin-top:8px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                <h3 style="margin:0;">Principal</h3>
            </div>
            <div style="display:flex; align-items:center; gap:18px;">
                <img id="principalAvatar" alt="Principal" src="assets/icon-192.png" style="width:250px; height:220px; border-radius:16px; object-fit:cover; box-shadow:0 12px 24px rgba(0,0,0,.14); border:1px solid var(--border-light);">
                <div>
                    <div id="principalName" style="font-weight:800; font-size:22px;">Abdul Razaq</div>
                    <div style="font-size:13px; color:var(--muted);">Principal</div>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                <h3 style="margin:0;">Overview</h3>
            </div>
            <div class="grid cols-4">
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Total Students</div>
                        <div style="font-size:22px; font-weight:800; margin-top:4px;">${totalStudents}</div>
                        <div style="font-size:11px; color:var(--muted); margin-top:2px;">Enrolled</div>
                    </div>
                    <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#3b82f6,#1d4ed8); box-shadow:0 4px 12px rgba(59,130,246,.3)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                        </svg>
                    </div>
                </div>
            </div>
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Total Teachers</div>
                        <div style="font-size:22px; font-weight:800; margin-top:4px;">${totalTeachers}</div>
                        <div style="font-size:11px; color:var(--muted); margin-top:2px;">Teaching Staff</div>
                    </div>
                    <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#10b981,#059669); box-shadow:0 4px 12px rgba(16,185,129,.3)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="7" r="4"/>
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        </svg>
                    </div>
                </div>
            </div>
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Total Classes</div>
                        <div style="font-size:22px; font-weight:800; margin-top:4px;">${totalClasses}</div>
                        <div style="font-size:11px; color:var(--muted); margin-top:2px;">Active</div>
                    </div>
                    <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#f59e0b,#d97706); box-shadow:0 4px 12px rgba(245,158,11,.3)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="14" rx="2" ry="2"/>
                            <path d="M16 2v4M8 2v4M3 10h18"/>
                        </svg>
                    </div>
                </div>
            </div>
            </div>
            </div>
            
        <div class="card" style="margin-top:8px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                <h3 style="margin:0;">Attendance & Fees</h3>
            </div>
            <div class="grid cols-4">
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Today's Attendance</div>
                        <div style="font-size:22px; font-weight:800; margin-top:4px;">${attendanceRate}%</div>
                        <div style="font-size:11px; color:var(--muted); margin-top:2px;">${presentToday} present, ${absentToday} absent</div>
                        <div style="margin-top:8px; height:6px; background:var(--border-light); border-radius:999px; overflow:hidden;">
                            <div style="height:100%; width:${attendanceRate}%; background:linear-gradient(90deg, #8b5cf6, #7c3aed);"></div>
                        </div>
                        <div style="margin-top:6px; display:flex; gap:8px; align-items:center;">
                            <span style="font-size:11px; color:var(--muted);">7-day avg: ${last7Avg}%</span>
                            <span style="font-size:11px; font-weight:600; color:${attendanceDelta>0?'#10b981':attendanceDelta<0?'#ef4444':'var(--muted)'};">${attendanceDelta>0?'+':''}${attendanceDelta}%</span>
                        </div>
                    </div>
                    <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#8b5cf6,#7c3aed); box-shadow:0 4px 12px rgba(139,92,246,.3)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 3v18h18"/>
                            <rect x="7" y="13" width="3" height="5"/>
                            <rect x="12" y="9" width="3" height="9"/>
                            <rect x="17" y="5" width="3" height="13"/>
                        </svg>
                    </div>
                </div>
            </div>
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Fee Collection</div>
                        <div style="font-size:22px; font-weight:800; margin-top:4px;">${collectionRate}%</div>
                        <div style="font-size:11px; color:var(--muted); margin-top:2px;">${formatCurrency(paidFees)} collected</div>
                        <div style="margin-top:8px; height:6px; background:var(--border-light); border-radius:999px; overflow:hidden;">
                            <div style="height:100%; width:${collectionRate}%; background:linear-gradient(90deg, #ef4444, #dc2626);"></div>
                        </div>
                        <div style="margin-top:6px; display:flex; gap:6px; flex-wrap:wrap;">
                            <span style="background:rgba(16,185,129,.12); color:#059669; padding:3px 6px; border-radius:999px; font-size:11px;">Paid: ${formatCurrency(paidFees)}</span>
                            <span style="background:rgba(245,158,11,.12); color:#b45309; padding:3px 6px; border-radius:999px; font-size:11px;">Partial: ${formatCurrency(partialFees)}</span>
                            <span style="background:rgba(239,68,68,.12); color:#b91c1c; padding:3px 6px; border-radius:999px; font-size:11px;">Outstanding: ${formatCurrency(outstandingFees)}</span>
                        </div>
                    </div>
                    <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#ef4444,#dc2626); box-shadow:0 4px 12px rgba(239,68,68,.3)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="1" x2="12" y2="23"/>
                            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                        </svg>
                    </div>
                </div>
            </div>
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <div style="font-size:12px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Average Grade</div>
                        <div style="font-size:28px; font-weight:800; margin-top:6px;">${averageGrade}%</div>
                        <div style="font-size:12px; color:var(--muted); margin-top:4px;">${totalGrades} grades recorded</div>
                    </div>
                    <div style="width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#06b6d4,#0891b2); box-shadow:0 6px 16px rgba(6,182,212,.35)">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                            <polyline points="17 6 23 6 23 12"/>
                        </svg>
                    </div>
                </div>
            </div>
            </div>
            </div>
            
        <div class="card" style="margin-top:8px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                <h3 style="margin:0;">Academic Insights</h3>
            </div>
            <div class="grid cols-4">
            <div class="card">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                            <div style="font-size:11px; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); font-weight:600;">Top Class</div>
                            <div style="font-size:14px; font-weight:700; margin-top:4px;">${topClassName}</div>
                            <div style="font-size:11px; color:var(--muted); margin-top:2px;">Avg: ${Math.round(topClassAvg)}%</div>
                    </div>
                        <div style="width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; color:white; background:linear-gradient(135deg,#3b82f6,#1d4ed8); box-shadow:0 4px 12px rgba(59,130,246,.3)">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 3h18v4H3z"/>
                            <path d="M5 7v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7"/>
                        </svg>
                    </div>
                </div>
            </div>
            </div>
        </div>
        
        <div class="card">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
                <h3 style="margin:0;">Quick Actions</h3>
            </div>
            <div class="grid cols-3">
                <a href="#/students" class="btn btn-primary" aria-label="Manage Students" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                    </svg>
                    <span>Manage Students</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
                <a href="#/teachers" class="btn btn-primary" aria-label="Manage Teachers" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="7" r="4"/>
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    </svg>
                    <span>Manage Teachers</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
                <a href="#/classes" class="btn btn-primary" aria-label="Manage Classes" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="14" rx="2" ry="2"/>
                        <path d="M16 2v4M8 2v4M3 10h18"/>
                    </svg>
                    <span>Manage Classes</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
                <a href="#/attendance" class="btn btn-primary" aria-label="Mark Attendance" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 3v18h18"/>
                        <rect x="7" y="13" width="3" height="5"/>
                        <rect x="12" y="9" width="3" height="9"/>
                        <rect x="17" y="5" width="3" height="13"/>
                    </svg>
                    <span>Mark Attendance</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
                <a href="#/fees" class="btn btn-primary" aria-label="Manage Fees" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="1" x2="12" y2="23"/>
                        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                    </svg>
                    <span>Manage Fees</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
                <a href="#/report-students-by-class" class="btn btn-primary" aria-label="View Reports" style="display:flex; align-items:center; gap:10px; justify-content:center;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <span>View Reports</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </a>
        </div>
        </div>
    `;
    
    return container;
}

registerRoute('dashboard', renderDashboard);

export default renderDashboard;
