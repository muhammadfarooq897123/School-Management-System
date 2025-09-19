import { uid } from './utils.js';

const STORAGE_KEY = 'sms:data:v1';

function getDefaultData() {
    const teacherId = '0001';
    const classId = '0001';
    return {
        meta: { seq: { students: 2, teachers: 2, classes: 2 } },
        students: [{ id: '0001', firstName: 'John', lastName: 'Doe', classId }],
        teachers: [{ id: teacherId, firstName: 'Jane', lastName: 'Smith', subject: 'Math' }],
        classes: [{ id: classId, name: 'Grade 10 - A', teacherId }],
        attendance: [],
        grades: [],
        timetable: [],
        fees: []
    };
}

function readStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return getDefaultData();
        const parsed = JSON.parse(raw);
        const merged = { ...getDefaultData(), ...parsed };
        // ensure meta.seq exists and backfill next sequences if missing
        if (!merged.meta) merged.meta = { seq: {} };
        if (!merged.meta.seq) merged.meta.seq = {};
        const backfill = (key) => {
            if (!merged.meta.seq[key] || isNaN(merged.meta.seq[key])) {
                const max = (merged[key] || [])
                    .map(r => String(r.id || ''))
                    .map(id => (/^\d{1,}$/.test(id) ? Number(id) : null))
                    .filter(n => n != null)
                    .reduce((a, b) => Math.max(a, b), 0);
                merged.meta.seq[key] = max + 1;
            }
        };
        ['students','teachers','classes'].forEach(backfill);
        return merged;
    } catch (e) {
        console.error('Failed to read storage', e);
        return getDefaultData();
    }
}

function writeStore(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export const db = {
    getAll(key) {
        const s = readStore();
        return Array.isArray(s[key]) ? s[key] : [];
    },
    upsert(key, item) {
        const s = readStore();
        const list = Array.isArray(s[key]) ? s[key] : [];
        const idx = list.findIndex(x => x.id === item.id);
        if (idx >= 0) list[idx] = item; else list.push(this._withId(s, key, item));
        s[key] = list;
        writeStore(s);
        return item;
    },
    insert(key, item) {
        const s = readStore();
        const list = Array.isArray(s[key]) ? s[key] : [];
        const newItem = this._withId(s, key, item);
        list.push(newItem);
        s[key] = list;
        writeStore(s);
        return newItem;
    },
    update(key, id, fields) {
        const s = readStore();
        const list = Array.isArray(s[key]) ? s[key] : [];
        const idx = list.findIndex(x => x.id === id);
        if (idx === -1) return null;
        list[idx] = { ...list[idx], ...fields };
        s[key] = list;
        writeStore(s);
        return list[idx];
    },
    delete(key, id) {
        const s = readStore();
        const list = Array.isArray(s[key]) ? s[key] : [];
        s[key] = list.filter(x => x.id !== id);
        writeStore(s);
    },
    replaceAll(key, items) {
        const s = readStore();
        s[key] = items;
        writeStore(s);
    },
    export() {
        return readStore();
    },
    import(data) {
        writeStore({ ...getDefaultData(), ...data });
    },
    _withId(state, key, item) {
        if (item.id) return item; // keep provided id
        if (key === 'students' || key === 'teachers' || key === 'classes') {
            const next = state?.meta?.seq?.[key] || 1;
            const id = String(next).padStart(4, '0');
            const updated = { ...item, id };
            // bump sequence
            state.meta = state.meta || { seq: {} };
            state.meta.seq = state.meta.seq || {};
            state.meta.seq[key] = next + 1;
            return updated;
        }
        return { id: uid(key.slice(0,3)), ...item };
    }
};


