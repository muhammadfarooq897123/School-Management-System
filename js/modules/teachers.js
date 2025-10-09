import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function row(t) {
    return html`
        <tr>
            <td>${t.firstName} ${t.lastName}</td>
            <td>${t.subject || '-'}</td>
            <td>${t.phone || '-'}</td>
            <td>${t.email || '-'}</td>
            <td class="table-actions">
                <button class="btn" data-edit="${t.id}">Edit</button>
                <button class="btn btn-danger" data-del="${t.id}">Delete</button>
            </td>
        </tr>
    `;
}

function renderTeachers() {
    const container = document.createElement('div');
    container.className = 'grid';
    const teachers = db.getAll('teachers');

    container.innerHTML = html`
        <div class="card">
            <div style="display:flex; align-items:center; gap:15px; margin-bottom:15px;">
                <div style="background:white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.1); border:2px solid #3949ab;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                <h3 style="margin:0">Teachers</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div style="display:flex; gap:8px; margin-bottom:12px;">
                    <button id="addBtn" class="btn btn-primary">Add Teacher</button>
                    <input id="search" class="input" type="search" placeholder="Search teachers...">
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Subject</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="tbody">${teachers.map(row).join('')}</tbody>
            </table>
        </div>

        <dialog id="dlg">
            <form method="dialog" class="form" id="form">
                <h3 id="dlgTitle">Add Teacher</h3>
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
                    <label>Subject</label>
                    <input name="subject" class="input" required>
                </div>
                <div class="form-row">
                    <label>Contact Information</label>
                    <div class="form-row inline">
                        <div>
                            <label>Phone</label>
                            <input name="phone" class="input" placeholder="Teacher phone number">
                        </div>
                        <div>
                            <label>Email</label>
                            <input name="email" type="email" class="input" placeholder="Teacher email address">
                        </div>
                    </div>
                </div>
                <div class="form-row">
                    <label>Address</label>
                    <input name="address" class="input" placeholder="Home address"></input>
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

    function refresh(filter = '') {
        const list = db.getAll('teachers')
            .filter(t => (`${t.firstName} ${t.lastName}`.toLowerCase()).includes(filter.toLowerCase()));
        tbody.innerHTML = list.map(row).join('');
    }

    addBtn.addEventListener('click', () => { form.reset(); form.querySelector('#dlgTitle').textContent = 'Add Teacher'; dlg.showModal(); });
    cancel.addEventListener('click', () => dlg.close());

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const id = fd.get('id');
        const data = { 
            firstName: fd.get('firstName'), 
            lastName: fd.get('lastName'), 
            subject: fd.get('subject'),
            phone: fd.get('phone'),
            email: fd.get('email'),
            address: fd.get('address')
        };
        if (id) {
            db.update('teachers', id, data);
            window.dialogManager.success('Teacher updated successfully!');
        } else {
            db.insert('teachers', data);
            window.dialogManager.success('Teacher added successfully!');
        }
        dlg.close();
        refresh(search.value);
    });

    tbody.addEventListener('click', (e) => {
        const editId = e.target.closest('button')?.dataset?.edit;
        const delId = e.target.closest('button')?.dataset?.del;
        if (editId) {
            const t = db.getAll('teachers').find(x => x.id === editId);
            if (!t) return;
            form.reset();
            form.querySelector('#dlgTitle').textContent = 'Edit Teacher';
            form.elements.id.value = t.id;
            form.elements.firstName.value = t.firstName;
            form.elements.lastName.value = t.lastName;
            form.elements.subject.value = t.subject || '';
            form.elements.phone.value = t.phone || '';
            form.elements.email.value = t.email || '';
            form.elements.address.value = t.address || '';
            dlg.showModal();
        }
        if (delId) {
            window.dialogManager.confirm('Are you sure you want to delete this teacher? This action cannot be undone.', 'Delete Teacher', () => {
                db.delete('teachers', delId);
                refresh(search.value);
                window.dialogManager.success('Teacher deleted successfully!');
            });
        }
    });

    search.addEventListener('input', () => refresh(search.value));
    return container;
}

registerRoute('teachers', renderTeachers);
export default renderTeachers;


