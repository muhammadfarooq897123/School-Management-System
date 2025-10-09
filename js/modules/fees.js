import { db } from '../storage.js';
import { html, formatCurrency } from '../utils.js';
import { registerRoute } from '../router.js';

function row(f) {
    const s = db.getAll('students').find(x => x.id === f.studentId);
    const c = db.getAll('classes').find(x => x.id === f.classId);
    return html`<tr>
        <td>${s ? `${s.firstName} ${s.lastName}` : '-'}</td>
        <td>${c ? c.name : '-'}</td>
        <td>${f.term || '-'}</td>
        <td>${formatCurrency(f.amount)}</td>
        <td>${f.status || 'unpaid'}</td>
        <td class="table-actions">
            <button class="btn" data-edit="${f.id}">Edit</button>
            <button class="btn btn-danger" data-del="${f.id}">Delete</button>
        </td>
    </tr>`;
}

function renderFees() {
    const container = document.createElement('div');
    container.className = 'grid';
    const students = db.getAll('students');
    const classes = db.getAll('classes');
    const fees = db.getAll('fees');

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Fees</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div style="display:flex; gap:8px; margin-bottom:12px;">
                    <button id="addBtn" class="btn btn-primary">Add Fee</button>
                    <input id="search" class="input" placeholder="Search by student, class, or term...">
                    <select id="classFilter" class="input" style="min-width:180px;">
                        <option value="">All Classes</option>
                        ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                    </select>
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Student</th>
                        <th>Class</th>
                        <th>Term</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="tbody">${fees.map(row).join('')}</tbody>
            </table>
        </div>

        <dialog id="dlg">
            <form method="dialog" class="form" id="form">
                <h3 id="dlgTitle">Add Fee</h3>
                <input type="hidden" name="id">
                <div class="form-row inline">
                    <div>
                        <label>Class</label>
                        <select name="classId" class="input" id="classSelect">
                            <option value="">Select class...</option>
                            ${db.getAll('classes').map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label>Student</label>
                        <select name="studentId" class="input" required id="studentSelect">
                            <option value="">Select student...</option>
                            ${students.map(s => `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-row inline">
                    <div>
                        <label>Term</label>
                        <input name="term" class="input" placeholder="e.g. 2025-Q1" required>
                    </div>
                    <div>
                        <label>Amount (Rs.)</label>
                        <input name="amount" class="input" type="number" step="0.01" placeholder="Enter amount in Rs." required>
                    </div>
                </div>
                <div class="form-row">
                    <label>Status</label>
                    <select name="status" class="input">
                        <option value="unpaid">Unpaid</option>
                        <option value="partial">Partial</option>
                        <option value="paid">Paid</option>
                    </select>
                </div>
                <div style="display:flex; gap:8px; justify-content:flex-end;">
                    <button type="button" class="btn" id="cancel">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save</button>
                </div>
            </form>
        </dialog>
    `;

    const tbody = container.querySelector('#tbody');
    const addBtn = container.querySelector('#addBtn');
    const dlg = container.querySelector('#dlg');
    const form = container.querySelector('#form');
    const cancel = container.querySelector('#cancel');
    const search = container.querySelector('#search');
    const classFilter = container.querySelector('#classFilter');
    const classSelect = container.querySelector('#classSelect');
    const studentSelect = container.querySelector('#studentSelect');

    function refresh(filter = '') {
        const selectedClass = classFilter ? classFilter.value : '';
        const list = db.getAll('fees').filter(f => {
            const s = db.getAll('students').find(x => x.id === f.studentId);
            const c = db.getAll('classes').find(x => x.id === f.classId);
            const name = s ? `${s.firstName} ${s.lastName}` : '';
            const className = c ? c.name : '';
            const matchesText = name.toLowerCase().includes(filter.toLowerCase()) || 
                   (f.term || '').toLowerCase().includes(filter.toLowerCase()) || 
                   className.toLowerCase().includes(filter.toLowerCase());
            const matchesClass = !selectedClass || f.classId === selectedClass;
            return matchesText && matchesClass;
        });
        tbody.innerHTML = list.map(row).join('');
    }

    addBtn.addEventListener('click', () => { 
        form.reset(); 
        form.querySelector('#dlgTitle').textContent = 'Add Fee'; 
        if (classFilter) {
            form.elements.classId.value = classFilter.value || '';
            updateStudentOptions(classFilter.value || '');
        }
        dlg.showModal(); 
    });
    cancel.addEventListener('click', () => dlg.close());

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const id = fd.get('id');
        const data = {
            studentId: fd.get('studentId'),
            classId: fd.get('classId'),
            term: fd.get('term'),
            amount: Number(fd.get('amount') || 0),
            status: fd.get('status') || 'unpaid'
        };
        if (id) {
            db.update('fees', id, data);
            window.dialogManager.success('Fee record updated successfully!');
        } else {
            db.insert('fees', data);
            window.dialogManager.success('Fee record added successfully!');
        }
        dlg.close();
        refresh(search.value);
    });

    tbody.addEventListener('click', (e) => {
        const editId = e.target.closest('button')?.dataset?.edit;
        const delId = e.target.closest('button')?.dataset?.del;
        if (editId) {
            const f = db.getAll('fees').find(x => x.id === editId);
            if (!f) return;
            form.reset();
            form.querySelector('#dlgTitle').textContent = 'Edit Fee';
            form.elements.id.value = f.id;
            form.elements.classId.value = f.classId || '';
            // Update student dropdown based on class first
            updateStudentOptions(f.classId || '');
            form.elements.studentId.value = f.studentId || '';
            form.elements.term.value = f.term || '';
            form.elements.amount.value = f.amount || '';
            form.elements.status.value = f.status || 'unpaid';
            dlg.showModal();
        }
        if (delId) {
            window.dialogManager.confirm('Are you sure you want to delete this fee record? This action cannot be undone.', 'Delete Fee Record', () => {
                db.delete('fees', delId);
                refresh(search.value);
                window.dialogManager.success('Fee record deleted successfully!');
            });
        }
    });

    search.addEventListener('input', () => refresh(search.value));
    classFilter?.addEventListener('change', () => refresh(search.value));

    // Filter students based on selected class
    function updateStudentOptions(selectedClassId) {
        const filteredStudents = selectedClassId 
            ? students.filter(s => s.classId === selectedClassId)
            : students;
        
        studentSelect.innerHTML = `
            <option value="">Select student...</option>
            ${filteredStudents.map(s => `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`).join('')}
        `;
    }
    
    classSelect.addEventListener('change', () => {
        updateStudentOptions(classSelect.value);
    });
    return container;
}

registerRoute('fees', renderFees);
export default renderFees;


