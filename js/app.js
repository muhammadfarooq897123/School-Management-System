import { db } from './storage.js';
import { startRouter } from './router.js';
import './modules/dashboard.js';
import './modules/students.js';
import './modules/teachers.js';
import './modules/classes.js';
import './modules/attendance.js';
import './modules/teacher-attendance.js';
import './modules/grades.js';
import './modules/timetable.js';
import './modules/fees.js';
import './modules/viewers.js';
import './modules/reports.js';
import './modules/advanced-reports.js';

// Professional Dialog System
class DialogManager {
    constructor() {
        this.activeDialog = null;
    }

    showDialog(options) {
        const {
            type = 'info',
            title = 'Notification',
            message = '',
            confirmText = 'OK',
            cancelText = 'Cancel',
            onConfirm = null,
            onCancel = null,
            showCancel = false
        } = options;

        // Remove existing dialog if any
        this.hideDialog();

        const overlay = document.createElement('div');
        overlay.className = 'dialog-overlay';
        overlay.id = 'dialog-overlay';

        const dialog = document.createElement('div');
        dialog.className = 'dialog';

        const iconMap = {
            success: '✓',
            warning: '⚠',
            danger: '✕',
            info: 'ℹ'
        };

        const iconClass = type;
        const icon = iconMap[type] || iconMap.info;

        dialog.innerHTML = `
            <div class="dialog-content">
                <div class="dialog-header">
                    <div class="dialog-icon ${iconClass}">${icon}</div>
                    <h3 class="dialog-title">${title}</h3>
                    <button class="dialog-close" onclick="window.dialogManager.hideDialog()">×</button>
                </div>
                <div class="dialog-body">
                    ${message}
                </div>
                <div class="dialog-footer">
                    ${showCancel ? `<button class="dialog-btn dialog-btn-secondary" onclick="window.dialogManager.handleCancel()">${cancelText}</button>` : ''}
                    <button class="dialog-btn ${type === 'danger' ? 'dialog-btn-danger' : type === 'success' ? 'dialog-btn-success' : 'dialog-btn-primary'}" onclick="window.dialogManager.handleConfirm()">${confirmText}</button>
                </div>
            </div>
        `;

        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        // Store callbacks
        this.activeDialog = {
            overlay,
            onConfirm,
            onCancel
        };

        // Show with animation
        setTimeout(() => {
            overlay.classList.add('show');
        }, 10);

        // Close on overlay click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.hideDialog();
            }
        });

        // Close on Escape key
        const handleKeydown = (e) => {
            if (e.key === 'Escape') {
                this.hideDialog();
                document.removeEventListener('keydown', handleKeydown);
            }
        };
        document.addEventListener('keydown', handleKeydown);
    }

    handleConfirm() {
        if (this.activeDialog && this.activeDialog.onConfirm) {
            this.activeDialog.onConfirm();
        }
        this.hideDialog();
    }

    handleCancel() {
        if (this.activeDialog && this.activeDialog.onCancel) {
            this.activeDialog.onCancel();
        }
        this.hideDialog();
    }

    hideDialog() {
        if (this.activeDialog) {
            this.activeDialog.overlay.classList.remove('show');
            setTimeout(() => {
                if (this.activeDialog && this.activeDialog.overlay.parentNode) {
                    this.activeDialog.overlay.parentNode.removeChild(this.activeDialog.overlay);
                }
                this.activeDialog = null;
            }, 300);
        }
    }

    // Convenience methods
    success(message, title = 'Success') {
        this.showDialog({
            type: 'success',
            title,
            message,
            confirmText: 'OK'
        });
    }

    error(message, title = 'Error') {
        this.showDialog({
            type: 'danger',
            title,
            message,
            confirmText: 'OK'
        });
    }

    warning(message, title = 'Warning') {
        this.showDialog({
            type: 'warning',
            title,
            message,
            confirmText: 'OK'
        });
    }

    info(message, title = 'Information') {
        this.showDialog({
            type: 'info',
            title,
            message,
            confirmText: 'OK'
        });
    }

    confirm(message, title = 'Confirm', onConfirm = null, onCancel = null) {
        this.showDialog({
            type: 'warning',
            title,
            message,
            confirmText: 'Yes',
            cancelText: 'No',
            showCancel: true,
            onConfirm,
            onCancel
        });
    }
}

// Create global dialog manager instance
window.dialogManager = new DialogManager();

// Replace native alert and confirm functions
window.alert = (message) => {
    window.dialogManager.info(message, 'Notification');
};

window.confirm = (message) => {
    return new Promise((resolve) => {
        window.dialogManager.showDialog({
            type: 'warning',
            title: 'Confirm',
            message,
            confirmText: 'Yes',
            cancelText: 'No',
            showCancel: true,
            onConfirm: () => resolve(true),
            onCancel: () => resolve(false)
        });
    });
};

function setupSidebarToggle() {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('sidebarToggle');
    const shell = document.querySelector('.app-shell');
    toggle?.addEventListener('click', () => {
        if (window.matchMedia('(max-width: 900px)').matches) {
            sidebar.classList.toggle('open');
        } else {
            shell.classList.toggle('collapsed');
        }
    });
}

function setupImportExport() {
    const exportBtn = document.getElementById('exportDataBtn');
    const importInput = document.getElementById('importDataInput');
    // Renumber buttons removed
    // const downloadTemplateBtn = document.getElementById('downloadTemplateBtn');
    const status = document.getElementById('opStatus');
    // Reset buttons
    const resetAllBtn = document.getElementById('resetAllBtn');
    const resetStudentsBtn = document.getElementById('resetStudentsBtn');
    const resetTeachersBtn = document.getElementById('resetTeachersBtn');
    const resetClassesBtn = document.getElementById('resetClassesBtn');
    const resetAttendanceBtn = document.getElementById('resetAttendanceBtn');
    const resetGradesBtn = document.getElementById('resetGradesBtn');
    const resetTimetableBtn = document.getElementById('resetTimetableBtn');
    const resetFeesBtn = document.getElementById('resetFeesBtn');
    const resetToggleBtn = document.getElementById('resetToggleBtn');
    const resetGroup = document.getElementById('resetGroup');
    // View group
    const viewToggleBtn = document.getElementById('viewToggleBtn');
    const viewGroup = document.getElementById('viewGroup');
    const viewButtons = [
        ['viewStudentsBtn', '#/view-students'],
        ['viewTeachersBtn', '#/view-teachers'],
        ['viewClassesBtn', '#/view-classes'],
        ['viewAttendanceBtn', '#/view-attendance'],
        ['viewTeacherAttendanceBtn', '#/view-teacher-attendance'],
        ['viewGradesBtn', '#/view-grades'],
        ['viewTimetableBtn', '#/view-timetable'],
        ['viewFeesBtn', '#/view-fees']
    ];
    // Reports group
    const reportsToggleBtn = document.getElementById('reportsToggleBtn');
    const reportsGroup = document.getElementById('reportsGroup');
    const reportButtons = [
        ['reportStudentsByClassBtn', '#/report-students-by-class'],
        ['reportAttendanceSummaryBtn', '#/report-attendance-summary'],
        ['reportGradeSheetBtn', '#/report-grade-sheet']
    ];

    function saveAndReload(newState, message) {
        db.import(newState);
        status.textContent = `${message} Reloading...`;
        setTimeout(() => location.reload(), 400);
    }

    function resetStudents(state) {
        const s = state;
        s.students = [];
        s.meta = s.meta || {}; s.meta.seq = s.meta.seq || {}; s.meta.seq.students = 1;
        return s;
    }

    function resetTeachers(state) {
        const s = state;
        s.teachers = [];
        s.meta = s.meta || {}; s.meta.seq = s.meta.seq || {}; s.meta.seq.teachers = 1;
        (s.classes || []).forEach(c => { c.teacherId = null; });
        (s.timetable || []).forEach(t => { t.teacherId = null; });
        return s;
    }

    function resetClasses(state) {
        const s = state;
        s.classes = [];
        s.meta = s.meta || {}; s.meta.seq = s.meta.seq || {}; s.meta.seq.classes = 1;
        (s.students || []).forEach(st => { st.classId = null; });
        s.attendance = [];
        s.grades = [];
        s.timetable = [];
        return s;
    }

    function resetAttendance(state) {
        const s = state;
        s.attendance = [];
        return s;
    }
    
    function resetTeacherAttendance(state) {
        const s = state;
        s.teacherAttendance = [];
        return s;
    }

    function resetGrades(state) {
        const s = state;
        s.grades = [];
        return s;
    }

    function resetTimetable(state) {
        const s = state;
        s.timetable = [];
        return s;
    }

    function resetFees(state) {
        const s = state;
        s.fees = [];
        return s;
    }

    // View toggling and navigation
    viewToggleBtn?.addEventListener('click', () => {
        const isHidden = getComputedStyle(viewGroup).display === 'none';
        viewGroup.style.display = isHidden ? 'grid' : 'none';
        viewToggleBtn.textContent = isHidden ? 'View ▴' : 'View ▾';
    });
    viewButtons.forEach(([id, hash]) => {
        const btn = document.getElementById(id);
        btn?.addEventListener('click', () => { location.hash = hash; });
    });

    // Reset group toggle
    resetToggleBtn?.addEventListener('click', () => {
        const isHidden = getComputedStyle(resetGroup).display === 'none';
        resetGroup.style.display = isHidden ? 'grid' : 'none';
        resetToggleBtn.textContent = isHidden ? 'Reset ▴' : 'Reset ▾';
    });

    // Reports group toggle
    reportsToggleBtn?.addEventListener('click', () => {
        const isHidden = getComputedStyle(reportsGroup).display === 'none';
        reportsGroup.style.display = isHidden ? 'grid' : 'none';
        reportsToggleBtn.textContent = isHidden ? 'Reports ▴' : 'Reports ▾';
    });
    reportButtons.forEach(([id, hash]) => {
        const btn = document.getElementById(id);
        btn?.addEventListener('click', () => { location.hash = hash; });
    });
    
    // Advanced report buttons
    const advancedReportButtons = [
        ['reportStudentPerformanceBtn', '#/report-student-performance'],
        ['reportAttendanceTrendsBtn', '#/report-attendance-trends'],
        ['reportAttendanceSheetBtn', '#/report-attendance-sheet'],
        ['reportStudentCardBtn', '#/report-student-card'],
        ['reportAdvancedTimetableBtn', '#/report-advanced-timetable'],
        ['reportFeeChallanBtn', '#/report-fee-challan']
    ];
    advancedReportButtons.forEach(([id, hash]) => {
        const btn = document.getElementById(id);
        btn?.addEventListener('click', () => { location.hash = hash; });
    });
    exportBtn?.addEventListener('click', () => {
        status.textContent = 'Preparing Excel...';
        const data = db.export();
        const wb = XLSX.utils.book_new();
        const toTextId = (v) => {
            const s = String(v == null ? '' : v);
            return /^\d+$/.test(s) ? s.padStart(4, '0') : s;
        };
        // Build lookup maps to guarantee IDs (not names) in export
        const studentIdSet = new Set((data.students || []).map(s => String(s.id)));
        const studentNameToId = new Map((data.students || []).map(s => [`${s.firstName||''} ${s.lastName||''}`.trim(), String(s.id)]));
        const studentIdToName = new Map((data.students || []).map(s => [String(s.id), `${s.firstName||''} ${s.lastName||''}`.trim()]));
        const classIdSet = new Set((data.classes || []).map(c => String(c.id)));
        const classNameToId = new Map((data.classes || []).map(c => [String(c.name||'').trim(), String(c.id)]));
        const classIdToName = new Map((data.classes || []).map(c => [String(c.id), String(c.name||'').trim()]));
        const normalizeStudentRef = (val) => {
            const raw = String(val == null ? '' : val).trim();
            if (studentIdSet.has(raw)) return toTextId(raw);
            const byName = studentNameToId.get(raw);
            return toTextId(byName || raw);
        };
        const normalizeClassRef = (val) => {
            const raw = String(val == null ? '' : val).trim();
            if (classIdSet.has(raw)) return toTextId(raw);
            const byName = classNameToId.get(raw);
            return toTextId(byName || raw);
        };
        const addSheet = (name, rows) => {
            const ws = XLSX.utils.json_to_sheet(Array.isArray(rows) ? rows : []);
            XLSX.utils.book_append_sheet(wb, ws, name);
        };
        const students = (data.students || []).map(r => ({
            id: toTextId(r.id),
            firstName: r.firstName || '',
            lastName: r.lastName || '',
            className: classIdToName.get(String(r.classId)) || String(r.classId || ''),
            phone: r.phone || '',
            email: r.email || '',
            address: r.address || ''
        }));
        const teachers = (data.teachers || []).map(r => ({ ...r, id: toTextId(r.id) }));
        const teacherIdToName = new Map((data.teachers || []).map(t => [String(t.id), `${t.firstName||''} ${t.lastName||''}`.trim()]));
        const classes = (data.classes || []).map(r => ({
            id: toTextId(r.id),
            name: r.name || '',
            teacherName: teacherIdToName.get(String(r.teacherId)) || String(r.teacherId || '')
        }));
        const attendance = (data.attendance || []).map(r => ({
            date: r.date || '',
            className: classIdToName.get(String(r.classId)) || String(r.classId || ''),
            studentName: studentIdToName.get(String(r.studentId)) || String(r.studentId || ''),
            status: r.status || ''
        }));
        
        const teacherAttendance = (data.teacherAttendance || []).map(r => ({
            date: r.date || '',
            teacherName: teacherIdToName.get(String(r.teacherId)) || String(r.teacherId || ''),
            status: r.status || ''
        }));
    const grades = (data.grades || []).map(r => ({
            // omit internal id from export to avoid confusion
            className: classIdToName.get(String(r.classId)) || String(r.classId || ''),
            subject: r.subject || '',
            exam: r.exam || '',
            studentName: studentIdToName.get(String(r.studentId)) || String(r.studentId || ''),
            obtained: r.obtained,
            total: r.total,
        Percentage: r.score
        }));
        const timetable = (data.timetable || []).map(r => ({
            className: classIdToName.get(String(r.classId)) || String(r.classId || ''),
            day: r.day || '',
            periodId: r.periodId || '',
            teacherName: teacherIdToName.get(String(r.teacherId)) || String(r.teacherId || ''),
            subject: r.subject || ''
        }));
        const fees = (data.fees || []).map(r => ({
            id: String(r.id||''),
            studentName: studentIdToName.get(String(r.studentId)) || String(r.studentId || ''),
            term: r.term || '',
            amount: r.amount,
            status: r.status || ''
        }));
        addSheet('students', students);
        addSheet('teachers', teachers);
        addSheet('classes', classes);
        addSheet('attendance', attendance);
        addSheet('teacherAttendance', teacherAttendance);
        addSheet('grades', grades);
        addSheet('timetable', timetable);
        addSheet('fees', fees);
        XLSX.writeFile(wb, 'sms-data.xlsx');
        status.textContent = '';
        setTimeout(() => {
            window.dialogManager.success('Excel file exported successfully!<br><br><strong>File:</strong> sms-data.xlsx<br><strong>Location:</strong> Downloads folder', 'Export Complete');
        }, 100);
    });
    importInput?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            status.textContent = 'Importing Excel...';
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });
            const get = (name) => {
                const ws = wb.Sheets[name];
                return ws ? XLSX.utils.sheet_to_json(ws) : [];
            };
            const importedClasses = get('classes');
            const existing = db.export();
            const classNameToId = new Map(((importedClasses && importedClasses.length) ? importedClasses : (existing.classes || [])).map(c => [String(c.name||'').trim(), String(c.id||'') ]));
            const teacherNameToId = new Map((get('teachers') || existing.teachers || []).map(t => [`${t.firstName||''} ${t.lastName||''}`.trim(), String(t.id||'')]));
            const studentNameToIdImport = new Map((get('students') || existing.students || []).map(s => [`${s.firstName||''} ${s.lastName||''}`.trim(), String(s.id||'')]));
            const toTextId = (v) => {
                const s = String(v == null ? '' : v);
                return /^\d+$/.test(s) ? s.padStart(4, '0') : s;
            };
            const mapIds = (rows, fields) => (rows || []).map(r => {
                const out = { ...r };
                fields.forEach(f => { if (f in out) out[f] = toTextId(out[f]); });
                return out;
            });
            const imported = {
                students: mapIds(get('students'), ['id']).map(s => {
                    const out = { ...s };
                    if (out.className && !out.classId) {
                        const cid = classNameToId.get(String(out.className).trim());
                        if (cid) out.classId = cid;
                        delete out.className;
                    }
                    return out;
                }),
                teachers: mapIds(get('teachers'), ['id']),
                classes: mapIds(get('classes'), ['id']).map(c => ({
                    ...c,
                    teacherId: c.teacherId || teacherNameToId.get(String(c.teacherName||'').trim()) || c.teacherId,
                })),
                attendance: mapIds(get('attendance'), []).map(a => ({
                    ...a,
                    classId: a.classId || classNameToId.get(String(a.className||'').trim()) || a.classId,
                    studentId: a.studentId || studentNameToIdImport.get(String(a.studentName||'').trim()) || a.studentId,
                })),
                teacherAttendance: mapIds(get('teacherAttendance'), []).map(a => ({
                    ...a,
                    teacherId: a.teacherId || teacherNameToId.get(String(a.teacherName||'').trim()) || a.teacherId,
                    id: a.id || `${a.date || ''}_${a.teacherId || ''}`
                })),
                grades: mapIds(get('grades'), []).map(g => {
                    const out = { ...g };
                    out.classId = out.classId || classNameToId.get(String(out.className||'').trim()) || out.classId;
                    out.studentId = out.studentId || studentNameToIdImport.get(String(out.studentName||'').trim()) || out.studentId;
                    // Accept either 'Percentage' or 'score'
                    if (out.Percentage != null && out.score == null) {
                        out.score = Number(out.Percentage);
                    }
                    out.id = out.id || `${out.classId || ''}_${(out.subject || '').trim()}_${out.exam || ''}_${out.studentId || ''}`;
                    return out;
                }),
                timetable: mapIds(get('timetable'), []).map(t => ({
                    ...t,
                    classId: t.classId || classNameToId.get(String(t.className||'').trim()) || t.classId,
                    teacherId: t.teacherId || teacherNameToId.get(String(t.teacherName||'').trim()) || t.teacherId,
                    subject: t.subject || '',
                    id: t.id || `${t.classId || ''}_${t.day || ''}_${t.periodId || ''}`
                })),
                fees: mapIds(get('fees'), ['id']).map(f => ({
                    ...f,
                    studentId: f.studentId || studentNameToIdImport.get(String(f.studentName||'').trim()) || f.studentId,
                })),
            };
            db.import(imported);
            status.textContent = '';
            setTimeout(() => {
                window.dialogManager.success('Excel file imported successfully!<br><br><strong>Data imported:</strong><br>• Students<br>• Teachers<br>• Classes<br>• Attendance Records<br>• Grades<br>• Timetable<br>• Fees<br><br>The application will reload to show the updated data.', 'Import Complete');
            }, 100);
            setTimeout(() => location.reload(), 2000);
        } catch (err) {
            window.dialogManager.error('Invalid Excel file. Please make sure you are importing a valid Excel file.', 'Import Error');
            status.textContent = '';
        }
    });

    // Renumber listeners removed

    // Template download removed

    // Reset listeners
    resetAllBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset ALL sheets (students, teachers, classes, attendance, grades, timetable, fees)? This cannot be undone.', 'Reset All Data', () => {
            status.textContent = 'Resetting all...';
            let s = db.export();
            resetStudents(s);
            resetTeachers(s);
            resetClasses(s);
            resetAttendance(s);
            resetTeacherAttendance(s);
            resetGrades(s);
            resetTimetable(s);
            resetFees(s);
            saveAndReload(s, 'All sheets reset.');
            window.dialogManager.success('All data has been reset successfully!');
        });
    });

    resetStudentsBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Students and sequence to 0001?', 'Reset Students', () => {
            status.textContent = 'Resetting students...';
            const s = resetStudents(db.export());
            saveAndReload(s, 'Students reset.');
            window.dialogManager.success('Students have been reset successfully!');
        });
    });

    resetTeachersBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Teachers and sequence to 0001?', 'Reset Teachers', () => {
            status.textContent = 'Resetting teachers...';
            const s = resetTeachers(db.export());
            saveAndReload(s, 'Teachers reset.');
            window.dialogManager.success('Teachers have been reset successfully!');
        });
    });

    resetClassesBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Classes and sequence to 0001? Attendance/Grades/Timetable will be cleared.', 'Reset Classes', () => {
            status.textContent = 'Resetting classes...';
            const s = resetClasses(db.export());
            saveAndReload(s, 'Classes reset.');
            window.dialogManager.success('Classes have been reset successfully!');
        });
    });

    resetAttendanceBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Student Attendance?', 'Reset Student Attendance', () => {
            status.textContent = 'Resetting student attendance...';
            const s = resetAttendance(db.export());
            saveAndReload(s, 'Student attendance reset.');
            window.dialogManager.success('Student attendance has been reset successfully!');
        });
    });
    
    const resetTeacherAttendanceBtn = document.getElementById('resetTeacherAttendanceBtn');
    resetTeacherAttendanceBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Teacher Attendance?', 'Reset Teacher Attendance', () => {
            status.textContent = 'Resetting teacher attendance...';
            const s = resetTeacherAttendance(db.export());
            saveAndReload(s, 'Teacher attendance reset.');
            window.dialogManager.success('Teacher attendance has been reset successfully!');
        });
    });

    resetGradesBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Grades?', 'Reset Grades', () => {
            status.textContent = 'Resetting grades...';
            const s = resetGrades(db.export());
            saveAndReload(s, 'Grades reset.');
            window.dialogManager.success('Grades have been reset successfully!');
        });
    });

    resetTimetableBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Timetable?', 'Reset Timetable', () => {
            status.textContent = 'Resetting timetable...';
            const s = resetTimetable(db.export());
            saveAndReload(s, 'Timetable reset.');
            window.dialogManager.success('Timetable has been reset successfully!');
        });
    });

    resetFeesBtn?.addEventListener('click', () => {
        window.dialogManager.confirm('Reset Fees?', 'Reset Fees', () => {
            status.textContent = 'Resetting fees...';
            const s = resetFees(db.export());
            saveAndReload(s, 'Fees reset.');
            window.dialogManager.success('Fees have been reset successfully!');
        });
    });
}

window.addEventListener('DOMContentLoaded', () => {
    setupSidebarToggle();
    setupImportExport();
    // Theme & density toggles
    const root = document.documentElement;
    const themeKey = 'ui:theme';
    const densityKey = 'ui:density';
    const savedTheme = localStorage.getItem(themeKey) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const savedDensity = localStorage.getItem(densityKey) || 'comfortable';
    root.setAttribute('data-theme', savedTheme);
    root.setAttribute('data-density', savedDensity);
    const themeToggle = document.getElementById('themeToggle');
    const densityToggle = document.getElementById('densityToggle');
    const syncThemeIcon = () => { if (themeToggle) themeToggle.textContent = (root.getAttribute('data-theme') === 'dark') ? '☀' : '🌙'; };
    const syncDensityIcon = () => { if (densityToggle) densityToggle.textContent = (root.getAttribute('data-density') === 'compact') ? '⇵' : '⇅'; };
    syncThemeIcon();
    syncDensityIcon();
    themeToggle?.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        localStorage.setItem(themeKey, next);
        syncThemeIcon();
    });
    densityToggle?.addEventListener('click', () => {
        const next = root.getAttribute('data-density') === 'compact' ? 'comfortable' : 'compact';
        root.setAttribute('data-density', next);
        localStorage.setItem(densityKey, next);
        syncDensityIcon();
    });
    // Principal profile population (used in dashboard header)
    const defaultPrincipal = { name: 'Principal Name', title: 'Principal', avatar: 'assets/icon-192.png' };
    const stored = JSON.parse(localStorage.getItem('principal:profile') || 'null') || defaultPrincipal;
    const principalName = document.getElementById('principalName');
    const principalAvatar = document.getElementById('principalAvatar');
    if (principalName) principalName.textContent = stored.name || defaultPrincipal.name;
    if (principalAvatar && stored.avatar) principalAvatar.src = stored.avatar;
    startRouter();
});


