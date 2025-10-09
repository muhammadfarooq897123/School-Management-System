import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function renderTeacherAttendance() {
    const container = document.createElement('div');
    container.className = 'grid';

    const teachers = db.getAll('teachers');
    const today = new Date().toISOString().slice(0,10);

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Teacher Attendance</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div class="form-row inline">
                    <div>
                        <label>Date</label>
                        <input id="date" class="input" type="date" value="${today}">
                    </div>
                </div>
                <div style="margin-top:12px;">
                    <table>
                        <thead>
                            <tr><th>Teacher</th><th>Subject</th><th>Status</th></tr>
                        </thead>
                        <tbody id="tbody"></tbody>
                    </table>
                </div>
                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:12px;">
                    <button id="save" class="btn btn-primary">Save</button>
                </div>
            </div>
        </div>
    `;

    const dateEl = container.querySelector('#date');
    const tbody = container.querySelector('#tbody');
    const save = container.querySelector('#save');

    function refreshTable() {
        const date = dateEl.value;
        const records = db.getAll('teacherAttendance').filter(a => a.date === date);
        tbody.innerHTML = teachers.map(t => {
            const rec = records.find(r => r.teacherId === t.id);
            const status = rec?.status || 'present';
            return html`<tr>
                <td>${t.firstName} ${t.lastName}</td>
                <td>${t.subject || '-'}</td>
                <td>
                    <select class="input" data-tid="${t.id}">
                        <option value="present" ${status==='present'?'selected':''}>Present</option>
                        <option value="absent" ${status==='absent'?'selected':''}>Absent</option>
                        <option value="late" ${status==='late'?'selected':''}>Late</option>
                        <option value="leave" ${status==='leave'?'selected':''}>On Leave</option>
                    </select>
                </td>
            </tr>`;
        }).join('');
    }

    dateEl.addEventListener('change', refreshTable);
    refreshTable();

    save.addEventListener('click', () => {
        const date = dateEl.value;
        // remove old
        const others = db.getAll('teacherAttendance').filter(a => a.date !== date);
        const newRecs = Array.from(tbody.querySelectorAll('select')).map(sel => ({
            id: `${date}_${sel.dataset.tid}`,
            date,
            teacherId: sel.dataset.tid,
            status: sel.value
        }));
        db.replaceAll('teacherAttendance', [...others, ...newRecs]);
        window.dialogManager.success('Teacher attendance saved successfully!');
    });

    return container;
}

registerRoute('teacher-attendance', renderTeacherAttendance);
export default renderTeacherAttendance;
