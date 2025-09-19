import { db } from '../storage.js';
import { html, formatCurrency } from '../utils.js';
import { registerRoute } from '../router.js';

function table(containerHtml) {
    const wrap = document.createElement('div');
    wrap.className = 'grid';
    wrap.innerHTML = html`<div class="card">${containerHtml}</div>`;
    return wrap;
}

registerRoute('view-students', () => {
    const classes = db.getAll('classes');
    const className = id => (classes.find(c => c.id === id)?.name || '-');
    const rows = db.getAll('students').map(s => html`
        <tr>
            <td>${s.firstName} ${s.lastName}</td>
            <td>${className(s.classId)}</td>
            <td>${s.phone || '-'}</td>
            <td>${s.email || '-'}</td>
            <td>${s.address || '-'}</td>
        </tr>
    `).join('');
    return table(html`
        <h3 style="margin-top:0">Students (View Only)</h3>
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Class</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Address</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-teachers', () => {
    const rows = db.getAll('teachers').map(t => html`<tr><td>${t.firstName} ${t.lastName}</td><td>${t.subject || '-'}</td></tr>`).join('');
    return table(html`
        <h3 style="margin-top:0">Teachers (View Only)</h3>
        <table>
            <thead><tr><th>Name</th><th>Subject</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-classes', () => {
    const teachers = db.getAll('teachers');
    const teacherName = id => {
        const t = teachers.find(x => x.id === id); return t ? `${t.firstName} ${t.lastName}` : '-';
    };
    const rows = db.getAll('classes').map(c => html`<tr><td>${c.name}</td><td>${teacherName(c.teacherId)}</td></tr>`).join('');
    return table(html`
        <h3 style="margin-top:0">Classes (View Only)</h3>
        <table>
            <thead><tr><th>Class</th><th>Teacher</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-attendance', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const className = id => (classes.find(c => c.id === id)?.name || '-');
    const studentName = id => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '-'; };
    const rows = db.getAll('attendance').map(a => html`<tr><td>${a.date}</td><td>${className(a.classId)}</td><td>${studentName(a.studentId)}</td><td>${a.status}</td></tr>`).join('');
    return table(html`
        <h3 style="margin-top:0">Student Attendance (View Only)</h3>
        <table>
            <thead><tr><th>Date</th><th>Class</th><th>Student</th><th>Status</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-teacher-attendance', () => {
    const teachers = db.getAll('teachers');
    const teacherName = id => { const t = teachers.find(x => x.id === id); return t ? `${t.firstName} ${t.lastName}` : '-'; };
    const rows = db.getAll('teacherAttendance').map(a => html`<tr><td>${a.date}</td><td>${teacherName(a.teacherId)}</td><td>${a.status}</td></tr>`).join('');
    return table(html`
        <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
            <div style="background:white; width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); border:1px solid #3949ab;">
                <img src="assets/logo.svg" alt="School logo" width="28" height="28">
            </div>
            <h3 style="margin:0">Teacher Attendance (View Only)</h3>
        </div>
        <table>
            <thead><tr><th>Date</th><th>Teacher</th><th>Status</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-grades', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const className = id => (classes.find(c => c.id === id)?.name || '-');
    const studentName = id => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '-'; };
    const rows = db.getAll('grades').map(g => html`<tr><td>${className(g.classId)}</td><td>${g.subject||''}</td><td>${g.exam||''}</td><td>${studentName(g.studentId)}</td><td>${g.obtained ?? ''}</td><td>${g.total ?? ''}</td><td>${g.score ?? ''}%</td></tr>`).join('');
    return table(html`
        <h3 style="margin-top:0">Grades (View Only)</h3>
        <table>
            <thead><tr><th>Class</th><th>Subject</th><th>Exam</th><th>Student</th><th>Obtained</th><th>Total</th><th>%</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-timetable', () => {
    const classes = db.getAll('classes');
    const teachers = db.getAll('teachers');
    const className = id => (classes.find(c => c.id === id)?.name || '-');
    const teacherName = id => { const t = teachers.find(x => x.id === id); return t ? `${t.firstName} ${t.lastName}` : '-'; };
    const rows = db.getAll('timetable').map(t => html`
        <tr>
            <td>${className(t.classId)}</td>
            <td>${t.day}</td>
            <td>${t.periodId}</td>
            <td>${teacherName(t.teacherId)}</td>
            <td>${t.subject || '-'}</td>
        </tr>
    `).join('');
    return table(html`
        <h3 style="margin-top:0">Timetable (View Only)</h3>
        <table>
            <thead>
                <tr>
                    <th>Class</th>
                    <th>Day</th>
                    <th>Period</th>
                    <th>Teacher</th>
                    <th>Subject</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});

registerRoute('view-fees', () => {
    const students = db.getAll('students');
    const classes = db.getAll('classes');
    const studentName = id => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '-'; };
    const className = id => { const c = classes.find(c => c.id === id); return c ? c.name : '-'; };
    const rows = db.getAll('fees').map(f => html`
        <tr>
            <td>${studentName(f.studentId)}</td>
            <td>${className(f.classId)}</td>
            <td>${f.term || ''}</td>
            <td>${formatCurrency(f.amount)}</td>
            <td>${f.status || ''}</td>
        </tr>
    `).join('');
    return table(html`
        <h3 style="margin-top:0">Fees (View Only)</h3>
        <table>
            <thead>
                <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Term</th>
                    <th>Amount</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `);
});
