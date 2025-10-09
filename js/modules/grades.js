import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function renderGrades() {
    const container = document.createElement('div');
    container.className = 'grid';

    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const teacherSubjects = Array.from(new Set(db.getAll('teachers').map(t => (t.subject || '').trim()).filter(Boolean)));

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Grades</h3>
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
                        <label>Subject</label>
                        <input id="subject" class="input" list="subjects" placeholder="e.g. Math">
                        <datalist id="subjects">
                            ${teacherSubjects.map(s => `<option value="${s}">`).join('')}
                        </datalist>
                    </div>
                    <div>
                        <label>Exam</label>
                        <input id="exam" class="input" placeholder="e.g. Midterm">
                    </div>
                </div>
            </div>
            <div style="margin-top:12px;">
                <table>
                    <thead>
                        <tr><th>Student</th><th>Obtained</th><th>Total</th><th>%</th></tr>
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
    const examEl = container.querySelector('#exam');
    const subjectEl = container.querySelector('#subject');
    const tbody = container.querySelector('#tbody');
    const save = container.querySelector('#save');

    function pct(obt, tot) {
        const o = Number(obt);
        const t = Number(tot);
        if (!t || isNaN(o) || isNaN(t)) return '';
        return Math.round((o / t) * 100);
    }

    function refreshTable() {
        const cls = clsEl.value;
        const exam = examEl.value.trim();
        const subject = subjectEl.value.trim();
        const list = students.filter(s => s.classId === cls);
        const records = db.getAll('grades').filter(g => g.classId === cls && g.exam === exam && (g.subject || '').trim() === subject);
        tbody.innerHTML = list.map(s => {
            const rec = records.find(r => r.studentId === s.id);
            const obtained = rec?.obtained ?? '';
            const total = rec?.total ?? '';
            const percent = pct(obtained, total);
            return html`<tr>
                <td>${s.firstName} ${s.lastName}</td>
                <td><input class="input" type="number" min="0" step="1" data-field="obtained" data-sid="${s.id}" value="${obtained}"></td>
                <td><input class="input" type="number" min="1" step="1" data-field="total" data-sid="${s.id}" value="${total}"></td>
                <td data-pct-for="${s.id}">${percent === '' ? '' : percent + '%'}</td>
            </tr>`;
        }).join('');
    }

    clsEl.addEventListener('change', refreshTable);
    subjectEl.addEventListener('input', refreshTable);
    examEl.addEventListener('input', refreshTable);
    refreshTable();

    tbody.addEventListener('input', (e) => {
        const inp = e.target.closest('input');
        if (!inp) return;
        const sid = inp.dataset.sid;
        const rowInputs = Array.from(tbody.querySelectorAll(`input[data-sid="${sid}"]`));
        const got = rowInputs.find(i => i.dataset.field === 'obtained')?.value;
        const tot = rowInputs.find(i => i.dataset.field === 'total')?.value;
        const cell = tbody.querySelector(`[data-pct-for="${sid}"]`);
        const percent = pct(got, tot);
        cell.textContent = percent === '' ? '' : percent + '%';
    });

    save.addEventListener('click', () => {
        const cls = clsEl.value;
        const exam = examEl.value.trim();
        const subject = subjectEl.value.trim();
        const others = db.getAll('grades').filter(g => !(g.classId === cls && g.exam === exam && (g.subject || '').trim() === subject));
        const byStudent = {};
        Array.from(tbody.querySelectorAll('input')).forEach(inp => {
            const sid = inp.dataset.sid;
            byStudent[sid] = byStudent[sid] || { obtained: '', total: '' };
            byStudent[sid][inp.dataset.field] = inp.value;
        });
        const newRecs = Object.entries(byStudent).map(([sid, vals]) => {
            const o = Number(vals.obtained || 0);
            const t = Number(vals.total || 0);
            const score = t > 0 ? Math.round((o / t) * 100) : 0;
            return {
                id: `${cls}_${subject}_${exam}_${sid}`,
                classId: cls,
                subject,
                exam,
                studentId: sid,
                obtained: o,
                total: t,
                score
            };
        });
        db.replaceAll('grades', [...others, ...newRecs]);
        window.dialogManager.success('Grades saved successfully!');
    });

    return container;
}

registerRoute('grades', renderGrades);
export default renderGrades;


