import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function renderAttendance() {
    const container = document.createElement('div');
    container.className = 'grid';

    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const today = new Date().toISOString().slice(0,10);

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Student Attendance</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div class="form-row inline">
                    <div>
                        <label>Date</label>
                        <input id="date" class="input" type="date" value="${today}">
                    </div>
                    <div>
                        <label>Class</label>
                        <select id="cls" class="input">
                            ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                        </select>
                    </div>
                </div>
            </div>
            <div style="margin-top:12px;">
                <table>
                    <thead>
                        <tr><th>Student</th><th>Status</th></tr>
                    </thead>
                    <tbody id="tbody"></tbody>
                </table>
            </div>
            <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:12px;">
                <button id="save" class="btn btn-primary">Save</button>
            </div>
        </div>
    `;

    const dateEl = container.querySelector('#date');
    const clsEl = container.querySelector('#cls');
    const tbody = container.querySelector('#tbody');
    const save = container.querySelector('#save');

    function refreshTable() {
        const selectedClassId = clsEl.value;
        const list = students.filter(s => s.classId === selectedClassId);
        const records = db.getAll('attendance').filter(a => a.date === dateEl.value && a.classId === selectedClassId);
        console.log('Refreshing table for class:', selectedClassId, 'Students:', list.map(s => ({id: s.id, name: `${s.firstName} ${s.lastName}`})));
        tbody.innerHTML = list.map(s => {
            const rec = records.find(r => r.studentId === s.id);
            const status = rec?.status || 'present';
            return html`<tr>
                <td>${s.firstName} ${s.lastName}</td>
                <td>
                    <select class="input" data-student-id="${s.id}">
                        <option value="present" ${status==='present'?'selected':''}>Present</option>
                        <option value="absent" ${status==='absent'?'selected':''}>Absent</option>
                        <option value="late" ${status==='late'?'selected':''}>Late</option>
                    </select>
                </td>
            </tr>`;
        }).join('');
    }

    dateEl.addEventListener('change', refreshTable);
    clsEl.addEventListener('change', refreshTable);
    refreshTable();

    save.addEventListener('click', () => {
        const selectedClassId = clsEl.value;
        const date = dateEl.value;
        
        // Get all existing attendance records
        const allAttendance = db.getAll('attendance');
        
        // Remove old records for this specific date and class
        const others = allAttendance.filter(a => !(a.date === date && a.classId === selectedClassId));
        
        // Create new records for this date and class
        const newRecs = Array.from(tbody.querySelectorAll('select')).map(sel => {
            const studentId = sel.dataset.studentId;
            console.log('Saving attendance for student ID:', studentId, 'Status:', sel.value);
            return {
                id: `${date}_${selectedClassId}_${studentId}`,
                date,
                classId: selectedClassId,
                studentId: studentId,
                status: sel.value
            };
        });
        
        // Replace all attendance records with the updated data
        db.replaceAll('attendance', [...others, ...newRecs]);
        window.dialogManager.success('Attendance saved successfully!');
    });

    return container;
}

registerRoute('attendance', renderAttendance);
export default renderAttendance;


