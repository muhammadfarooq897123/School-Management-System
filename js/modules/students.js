import { db } from '../storage.js';
import { html, uid } from '../utils.js';
import { registerRoute } from '../router.js';

function studentRow(student) {
    const cls = db.getAll('classes').find(c => c.id === student.classId);
    return html`
        <tr>
            <td>${student.firstName} ${student.lastName}</td>
            <td>${cls?.name || '-'}</td>
            <td>${student.phone || '-'}</td>
            <td>${student.email || '-'}</td>
            <td class="table-actions">
                <button class="btn" data-edit="${student.id}">Edit</button>
                <button class="btn btn-danger" data-del="${student.id}">Delete</button>
            </td>
        </tr>
    `;
}

function renderStudents() {
    const container = document.createElement('div');
    container.className = 'grid';

    const classes = db.getAll('classes');
    const students = db.getAll('students');

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Students</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div style="display:flex; gap:8px; margin-bottom:12px; align-items:center; flex-wrap:wrap;">
                    <button id="addStudentBtn" class="btn btn-primary">Add Student</button>
                    <input id="studentSearch" class="input" type="search" placeholder="Search students..." style="min-width:200px;">
                    <select id="classFilter" class="input" style="min-width:180px;">
                        <option value="">All Classes</option>
                        ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                    </select>
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Class</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="studentsTbody">
                    ${students.map(studentRow).join('')}
                </tbody>
            </table>
        </div>

        <dialog id="studentDialog">
            <form method="dialog" class="form" id="studentForm">
                <h3 id="dialogTitle">Add Student</h3>
                <input type="hidden" name="id">
                <div class="form-row inline">
                    <div>
                        <label>First name</label>
                        <input name="firstName" class="input" required>
                    </div>
                    <div>
                        <label>Last name</label>
                        <input name="lastName" class="input" required>
                    </div>
                </div>
                <div class="form-row">
                    <label>Class</label>
                    <select name="classId" class="input" required>
                        <option value="">Select class...</option>
                        ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-row">
                    <label>Contact Information</label>
                    <div class="form-row inline">
                        <div>
                            <label>Phone</label>
                            <input name="phone" class="input" placeholder="Parent/Guardian phone">
                        </div>
                        <div>
                            <label>Email</label>
                            <input name="email" type="email" class="input" placeholder="Parent/Guardian email">
                        </div>
                    </div>
                </div>
                <div class="form-row">
                    <label>Address</label>
                    <input name="address" class="input" placeholder="Home address"></input>
                </div>
                <div style="display:flex; gap:8px; justify-content:flex-end;">
                    <button type="button" class="btn" id="cancelStudent">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save</button>
                </div>
            </form>
        </dialog>
    `;

    const tbody = container.querySelector('#studentsTbody');
    const addBtn = container.querySelector('#addStudentBtn');
    const dialog = container.querySelector('#studentDialog');
    const form = container.querySelector('#studentForm');
    const cancelBtn = container.querySelector('#cancelStudent');
    const search = container.querySelector('#studentSearch');
    const classFilter = container.querySelector('#classFilter');

    function refresh(filter = '') {
        const selectedClass = classFilter.value;
        const list = db.getAll('students')
            .filter(s => (!selectedClass || s.classId === selectedClass))
            .filter(s => (`${s.firstName} ${s.lastName}`.toLowerCase()).includes(filter.toLowerCase()));
        tbody.innerHTML = list.map(studentRow).join('');
    }

    addBtn.addEventListener('click', () => {
        form.reset();
        form.querySelector('#dialogTitle').textContent = 'Add Student';
        dialog.showModal();
    });

    cancelBtn.addEventListener('click', () => dialog.close());

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const id = fd.get('id');
        const data = {
            firstName: fd.get('firstName'),
            lastName: fd.get('lastName'),
            classId: fd.get('classId'),
            phone: fd.get('phone'),
            email: fd.get('email'),
            address: fd.get('address')
        };
        if (id) {
            db.update('students', id, data);
            window.dialogManager.success('Student updated successfully!');
        } else {
            db.insert('students', data);
            window.dialogManager.success('Student added successfully!');
        }
        dialog.close();
        refresh(search.value);
    });

    tbody.addEventListener('click', (e) => {
        const editId = e.target.closest('button')?.dataset?.edit;
        const delId = e.target.closest('button')?.dataset?.del;
        if (editId) {
            const s = db.getAll('students').find(x => x.id === editId);
            if (!s) return;
            form.reset();
            form.querySelector('#dialogTitle').textContent = 'Edit Student';
            form.elements.id.value = s.id;
            form.elements.firstName.value = s.firstName;
            form.elements.lastName.value = s.lastName;
            form.elements.classId.value = s.classId || '';
            form.elements.phone.value = s.phone || '';
            form.elements.email.value = s.email || '';
            form.elements.address.value = s.address || '';
            dialog.showModal();
        }
        if (delId) {
            window.dialogManager.confirm('Are you sure you want to delete this student? This action cannot be undone.', 'Delete Student', () => {
                db.delete('students', delId);
                refresh(search.value);
                window.dialogManager.success('Student deleted successfully!');
            });
        }
    });

    search.addEventListener('input', () => refresh(search.value));
    classFilter.addEventListener('change', () => refresh(search.value));
    return container;
}

registerRoute('students', renderStudents);
export default renderStudents;


