import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

function renderDashboard() {
    const students = db.getAll('students');
    const teachers = db.getAll('teachers');
    const classes = db.getAll('classes');

    const container = document.createElement('div');
    container.className = 'grid cols-3';
    container.innerHTML = html`
        <div class="card">
            <div class="muted">Students</div>
            <div style="font-size:28px;font-weight:700;">${students.length}</div>
        </div>
        <div class="card">
            <div class="muted">Teachers</div>
            <div style="font-size:28px;font-weight:700;">${teachers.length}</div>
        </div>
        <div class="card">
            <div class="muted">Classes</div>
            <div style="font-size:28px;font-weight:700;">${classes.length}</div>
        </div>
    `;
    return container;
}

registerRoute('dashboard', renderDashboard);

export default renderDashboard;


