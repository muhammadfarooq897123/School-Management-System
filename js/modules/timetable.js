import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function renderTimetable() {
    const container = document.createElement('div');
    container.className = 'grid';

    const classes = db.getAll('classes');
    const teachers = db.getAll('teachers');

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Timetable</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div class="form-row inline">
                    <div>
                        <label>Class</label>
                        <select id="cls" class="input">
                            ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label>Teacher</label>
                        <select id="tch" class="input">
                            <option value="">Any</option>
                            ${teachers.map(t => `<option value="${t.id}">${t.firstName} ${t.lastName}</option>`).join('')}
                        </select>
                    </div>
                </div>
            </div>
            <div style="overflow:auto; margin-top:12px;">
                <table>
                    <thead>
                        <tr>
                            <th>Period</th>
                            ${DAYS.map(d => `<th>${d}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody id="tbody"></tbody>
                </table>
            </div>
            <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:12px;">
                <button id="save" class="btn btn-primary">Save</button>
            </div>
        </div>
    `;

    const clsEl = container.querySelector('#cls');
    const tchEl = container.querySelector('#tch');
    const tbody = container.querySelector('#tbody');
    const save = container.querySelector('#save');

    const periods = [
        { id: 'P1', name: '08:00 - 09:00' },
        { id: 'P2', name: '09:00 - 10:00' },
        { id: 'P3', name: '10:15 - 11:15' },
        { id: 'P4', name: '11:15 - 12:15' },
        { id: 'P5', name: '13:15 - 14:15' },
        { id: 'P6', name: '14:15 - 15:15' }
    ];

    function refreshTable() {
        const cls = clsEl.value;
        const teacherFilter = tchEl.value || null;
        const records = db.getAll('timetable').filter(r => r.classId === cls);
        tbody.innerHTML = periods.map(p => html`<tr>
            <td>${p.name}</td>
            ${DAYS.map(day => {
                const rec = records.find(r => r.day === day && r.periodId === p.id);
                const teacherId = rec?.teacherId || '';
                const subject = rec?.subject || '';
                return `<td>
                    <div style="display:flex; flex-direction:column; gap:4px;">
                        <select class="input" data-day="${day}" data-period="${p.id}">
                            <option value="">--</option>
                            ${teachers
                                .filter(t => !teacherFilter || t.id === teacherFilter)
                                .map(t => `<option value="${t.id}" ${teacherId===t.id?'selected':''}>${t.firstName} ${t.lastName}</option>`).join('')}
                        </select>
                        <input type="text" class="input" data-day="${day}" data-period="${p.id}" data-type="subject" placeholder="Subject" value="${subject}" style="font-size:12px;">
                    </div>
                </td>`;
            }).join('')}
        </tr>`).join('');
    }

    clsEl.addEventListener('change', refreshTable);
    tchEl.addEventListener('change', refreshTable);
    refreshTable();

    save.addEventListener('click', () => {
        const cls = clsEl.value;
        const others = db.getAll('timetable').filter(r => r.classId !== cls);
        const newRecs = [];
        tbody.querySelectorAll('select').forEach(sel => {
            const day = sel.dataset.day;
            const periodId = sel.dataset.period;
            const teacherId = sel.value || null;
            // Skip if not a teacher select element
            if (sel.dataset.type === 'subject') return;
            if (teacherId) {
                // Find the corresponding subject input
                const subjectInput = tbody.querySelector(`input[data-day="${day}"][data-period="${periodId}"][data-type="subject"]`);
                const subject = subjectInput ? subjectInput.value : '';
                newRecs.push({ id: `${cls}_${day}_${periodId}`, classId: cls, day, periodId, teacherId, subject });
            }
        });
        db.replaceAll('timetable', [...others, ...newRecs]);
        window.dialogManager.success('Timetable saved successfully!');
    });

    return container;
}

registerRoute('timetable', renderTimetable);
export default renderTimetable;


