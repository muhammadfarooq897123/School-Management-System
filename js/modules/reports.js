import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function wrapPrintable(inner) {
    const div = document.createElement('div');
    div.className = 'grid';
    div.innerHTML = html`
        <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                <h3 style="margin:0">${inner.title}</h3>
                <button class="btn" id="printBtn">Print</button>
            </div>
            ${inner.body}
        </div>
    `;
    div.querySelector('#printBtn')?.addEventListener('click', () => window.print());
    return div;
}

registerRoute('report-students-by-class', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const body = html`
        <div class="form-row" style="margin-bottom:12px;">
            <label>Class</label>
            <select id="cls" class="input">
                ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
            </select>
        </div>
        <table>
            <thead><tr><th>Name</th></tr></thead>
            <tbody id="tbody"></tbody>
        </table>`;
    const el = wrapPrintable({ title: 'Students by Class', body });
    const clsEl = el.querySelector('#cls');
    const tbody = el.querySelector('#tbody');
    const refresh = () => {
        const list = students.filter(s => s.classId === clsEl.value);
        tbody.innerHTML = list.map(s => `<tr><td>${s.firstName} ${s.lastName}</td></tr>`).join('');
    };
    clsEl.addEventListener('change', refresh);
    refresh();
    return el;
});

registerRoute('report-attendance-summary', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const attendance = db.getAll('attendance');
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Date</label>
                <input id="date" class="input" type="date" value="${new Date().toISOString().slice(0,10)}">
            </div>
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    <option value="">All</option>
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
        </div>
        <table>
            <thead><tr><th>Class</th><th>Present</th><th>Absent</th><th>Late</th></tr></thead>
            <tbody id="tbody"></tbody>
        </table>`;
    const el = wrapPrintable({ title: 'Attendance Summary', body });
    const dateEl = el.querySelector('#date');
    const clsEl = el.querySelector('#cls');
    const tbody = el.querySelector('#tbody');
    const refresh = () => {
        const date = dateEl.value;
        const clsFilter = clsEl.value;
        const grouped = new Map();
        attendance.filter(a => a.date === date && (!clsFilter || a.classId === clsFilter)).forEach(a => {
            if (!grouped.has(a.classId)) {
                grouped.set(a.classId, { 
                    present: [], 
                    absent: [], 
                    late: [] 
                });
            }
            const g = grouped.get(a.classId);
            const student = students.find(s => s.id === a.studentId);
            const studentName = student ? `${student.firstName} ${student.lastName}` : a.studentId;
            g[a.status].push(studentName);
        });
        tbody.innerHTML = Array.from(grouped.entries()).map(([classId, g]) => {
            const name = classes.find(c => c.id === classId)?.name || '-';
            return `<tr>
                <td>${name}</td>
                <td>
                    <div>${g.present.length} students</div>
                    <div class="student-list">${g.present.join('<br>')}</div>
                </td>
                <td>
                    <div>${g.absent.length} students</div>
                    <div class="student-list">${g.absent.join('<br>')}</div>
                </td>
                <td>
                    <div>${g.late.length} students</div>
                    <div class="student-list">${g.late.join('<br>')}</div>
                </td>
            </tr>`;
        }).join('');
    };
    dateEl.addEventListener('change', refresh);
    clsEl.addEventListener('change', refresh);
    refresh();
    return el;
});

registerRoute('report-grade-sheet', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const grades = db.getAll('grades');
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>Student</label>
                <select id="student" class="input">
                    <option value="">All Students</option>
                </select>
            </div>
            <div>
                <label>Exam</label>
                <input id="exam" class="input" placeholder="e.g. Midterm (optional)">
            </div>
        </div>
        <table>
            <thead><tr><th>Subject</th><th>Student</th><th>Exam</th><th>Obtained</th><th>Total</th><th>%</th></tr></thead>
            <tbody id="tbody"></tbody>
        </table>`;
    const el = wrapPrintable({ title: 'Grade Sheet', body });
    const clsEl = el.querySelector('#cls');
    const studentEl = el.querySelector('#student');
    const examEl = el.querySelector('#exam');
    const tbody = el.querySelector('#tbody');
    const pct = (o,t) => (t>0 ? Math.round((o/t)*100) : '');
    
    function updateStudentOptions() {
        const classId = clsEl.value;
        const classStudents = students.filter(s => s.classId === classId);
        studentEl.innerHTML = `<option value="">All Students</option>` + 
            classStudents.map(s => `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`).join('');
    }
    
    const refresh = () => {
        const cls = clsEl.value;
        const studentId = studentEl.value;
        const ex = examEl.value.trim();
        
        // Filter grades based on selected criteria
        const list = grades.filter(g => {
            return g.classId === cls && 
                  (!studentId || g.studentId === studentId) && 
                  (!ex || (g.exam||'').trim() === ex);
        });
        
        // Group by subject to show each subject separately
        const bySubject = new Map();
        list.forEach(g => {
            const subj = g.subject || 'Undefined';
            if (!bySubject.has(subj)) {
                bySubject.set(subj, []);
            }
            bySubject.get(subj).push(g);
        });
        
        // Generate table rows
        let rows = '';
        if (bySubject.size === 0) {
            rows = '<tr><td colspan="6">No grades found matching the criteria</td></tr>';
        } else {
            Array.from(bySubject.entries()).forEach(([subject, gradeList]) => {
                gradeList.forEach((g, index) => {
                    const s = students.find(x => x.id === g.studentId);
                    const name = s ? `${s.firstName} ${s.lastName}` : '-';
                    const showSubject = index === 0; // Only show subject name for the first row of each subject
                    rows += `<tr>
                        <td>${showSubject ? subject : ''}</td>
                        <td>${name}</td>
                        <td>${g.exam || '-'}</td>
                        <td>${g.obtained ?? ''}</td>
                        <td>${g.total ?? ''}</td>
                        <td>${pct(g.obtained, g.total)}${pct(g.obtained, g.total) ? '%' : ''}</td>
                    </tr>`;
                });
            });
        }
        
        tbody.innerHTML = rows;
    };
    
    clsEl.addEventListener('change', () => {
        updateStudentOptions();
        refresh();
    });
    studentEl.addEventListener('change', refresh);
    examEl.addEventListener('input', refresh);
    
    // Initial setup
    updateStudentOptions();
    refresh();
    
    return el;
});


