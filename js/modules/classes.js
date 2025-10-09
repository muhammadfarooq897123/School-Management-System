import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function row(c) {
    const t = db.getAll('teachers').find(x => x.id === c.teacherId);
    return html`
        <tr>
            <td>${c.name}</td>
            <td>${t ? `${t.firstName} ${t.lastName}` : '-'}</td>
            <td class="table-actions">
                <button class="btn" data-edit="${c.id}">Edit</button>
                <button class="btn btn-danger" data-del="${c.id}">Delete</button>
            </td>
        </tr>
    `;
}

function renderClasses() {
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
                <h3 style="margin:0">Classes</h3>
            </div>
            <div style="border-top:1px solid var(--border); padding-top:15px;">
                <div style="display:flex; gap:8px; margin-bottom:12px;">
                    <button id="addBtn" class="btn btn-primary">Add Class</button>
                    <input id="search" class="input" type="search" placeholder="Search classes...">
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Teacher</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="tbody">${classes.map(row).join('')}</tbody>
            </table>
        </div>

        <dialog id="dlg">
            <form method="dialog" class="form" id="form">
                <h3 id="dlgTitle">Add Class</h3>
                <input type="hidden" name="id">
                <div class="form-row">
                    <label>Class name</label>
                    <input name="name" class="input" required>
                </div>
                <div class="form-row">
                    <label>Teacher</label>
                    <select name="teacherId" class="input">
                        <option value="">No teacher</option>
                        ${teachers.map(t => `<option value="${t.id}">${t.firstName} ${t.lastName}</option>`).join('')}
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

    function refresh(filter = '') {
        const list = db.getAll('classes')
            .filter(c => (c.name.toLowerCase()).includes(filter.toLowerCase()));
        tbody.innerHTML = list.map(row).join('');
    }

    addBtn.addEventListener('click', () => { form.reset(); form.querySelector('#dlgTitle').textContent = 'Add Class'; dlg.showModal(); });
    cancel.addEventListener('click', () => dlg.close());

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const id = fd.get('id');
        const data = { name: fd.get('name'), teacherId: fd.get('teacherId') || null };
        if (id) {
            db.update('classes', id, data);
            window.dialogManager.success('Class updated successfully!');
        } else {
            db.insert('classes', data);
            window.dialogManager.success('Class added successfully!');
        }
        dlg.close();
        refresh(search.value);
    });

    tbody.addEventListener('click', (e) => {
        const editId = e.target.closest('button')?.dataset?.edit;
        const delId = e.target.closest('button')?.dataset?.del;
        if (editId) {
            const c = db.getAll('classes').find(x => x.id === editId);
            if (!c) return;
            form.reset();
            form.querySelector('#dlgTitle').textContent = 'Edit Class';
            form.elements.id.value = c.id;
            form.elements.name.value = c.name;
            form.elements.teacherId.value = c.teacherId || '';
            dlg.showModal();
        }
        if (delId) {
            window.dialogManager.confirm('Are you sure you want to delete this class? This will also remove all related attendance, grades, and timetable records.', 'Delete Class', () => {
                db.delete('classes', delId);
                refresh(search.value);
                window.dialogManager.success('Class deleted successfully!');
            });
        }
    });

    search.addEventListener('input', () => refresh(search.value));
    return container;
}

registerRoute('classes', renderClasses);
export default renderClasses;


