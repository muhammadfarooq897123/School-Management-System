import { db } from '../storage.js';
import { html } from '../utils.js';
import { registerRoute } from '../router.js';

// Reuse the print wrapper from the regular reports module
function wrapPrintable(inner) {
    const div = document.createElement('div');
    div.className = 'grid';
    div.innerHTML = html`
        <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                <h3 style="margin:0">${inner.title}</h3>
                <div style="display:flex; gap:8px;">
                    ${inner.showExport ? '<button class="btn" id="exportBtn">Export CSV</button>' : ''}
                    <button class="btn" id="printBtn">Print</button>
                </div>
            </div>
            ${inner.body}
        </div>
    `;
    div.querySelector('#printBtn')?.addEventListener('click', () => window.print());
    div.querySelector('#exportBtn')?.addEventListener('click', () => {
        if (typeof inner.exportData === 'function') {
            const data = inner.exportData();
            downloadCSV(data.rows, data.filename);
        }
    });
    return div;
}

// Helper function to download CSV
function downloadCSV(rows, filename) {
    const processRow = row => {
        return row.map(value => {
            const escaped = ('' + (value || '')).replace(/"/g, '""');
            return `"${escaped}"`;
        }).join(',');
    };
    
    const csvContent = rows.map(processRow).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename || 'export.csv');
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Helper to create simple charts
function createBarChart(container, data, options = {}) {
    const { labels, datasets, title } = data;
    const maxValue = Math.max(...datasets.flatMap(d => d.data)) * 1.1;
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];
    
    const chartHtml = html`
        <div class="chart-container" style="padding: 10px 0;">
            ${title ? `<h4 style="text-align: center; margin: 0 0 10px 0;">${title}</h4>` : ''}
            <div class="chart" style="display: flex; height: ${options.height || 300}px; align-items: flex-end; gap: 2px;">
                ${datasets.map((dataset, datasetIndex) => html`
                    <div class="chart-dataset" style="flex: 1; display: flex; height: 100%; align-items: flex-end; gap: ${datasets.length > 1 ? '2px' : '8px'};">
                        ${dataset.data.map((value, index) => {
                            const heightPercent = (value / maxValue) * 100;
                            const barColor = dataset.backgroundColor || colors[datasetIndex % colors.length];
                            return html`
                                <div class="chart-bar" style="flex: 1; height: ${heightPercent}%; background-color: ${barColor}; position: relative;">
                                    <div class="chart-value" style="position: absolute; top: -20px; left: 0; right: 0; text-align: center; font-size: 12px;">${value}</div>
                                    ${datasets.length === 1 ? `
                                        <div class="chart-label" style="position: absolute; bottom: -25px; left: 0; right: 0; text-align: center; font-size: 12px; overflow: hidden; text-overflow: ellipsis;">
                                            ${labels[index]}
                                        </div>
                                    ` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `).join('')}
            </div>
            ${datasets.length > 1 ? html`
                <div class="chart-labels" style="display: flex; margin-top: 30px; justify-content: space-around; text-align: center; font-size: 12px;">
                    ${labels.map(label => html`<div style="flex: 1;">${label}</div>`).join('')}
                </div>
            ` : ''}
            ${datasets.length > 1 ? html`
                <div class="chart-legend" style="display: flex; margin-top: 15px; justify-content: center; gap: 20px;">
                    ${datasets.map((dataset, i) => html`
                        <div style="display: flex; align-items: center; gap: 5px;">
                            <div style="width: 12px; height: 12px; background-color: ${dataset.backgroundColor || colors[i % colors.length]};"></div>
                            <span>${dataset.label}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;
    
    container.innerHTML = chartHtml;
    return container;
}

// 1. Student Performance Report
registerRoute('report-student-performance', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const grades = db.getAll('grades');
    
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    <option value="">All Classes</option>
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>Student</label>
                <select id="student" class="input" disabled>
                    <option value="">Select Class First</option>
                </select>
            </div>
        </div>
        
        <div id="studentDetails" style="display:none; margin-bottom:20px;">
            <h4 id="studentName" style="margin-bottom:10px;"></h4>
            <div class="form-row inline">
                <div id="attendanceChart" style="flex:1;"></div>
                <div id="gradesChart" style="flex:1;"></div>
            </div>
        </div>
        
        <table>
            <thead><tr><th>Subject</th><th>Exam</th><th>Score</th><th>Class Avg</th><th>Comparison</th></tr></thead>
            <tbody id="tbody"></tbody>
        </table>
    `;
    
    const el = wrapPrintable({ 
        title: 'Student Performance Report', 
        body,
        showExport: true,
        exportData: () => {
            const studentId = studentEl.value;
            const studentData = getStudentData(studentId);
            
            const rows = [
                ['Student', 'Subject', 'Exam', 'Score', 'Class Average', 'Difference'],
                ...studentData.grades.map(g => [
                    studentData.name,
                    g.subject,
                    g.exam,
                    g.score + '%',
                    g.classAvg + '%',
                    (g.score - g.classAvg) + '%'
                ])
            ];
            
            return {
                rows,
                filename: `performance_${studentData.name.replace(/\s+/g, '_')}.csv`
            };
        }
    });
    
    const clsEl = el.querySelector('#cls');
    const studentEl = el.querySelector('#student');
    const tbody = el.querySelector('#tbody');
    const studentDetails = el.querySelector('#studentDetails');
    const studentNameEl = el.querySelector('#studentName');
    const attendanceChartEl = el.querySelector('#attendanceChart');
    const gradesChartEl = el.querySelector('#gradesChart');
    
    function getStudentData(studentId) {
        const student = students.find(s => s.id === studentId);
        if (!student) return null;
        
        const name = `${student.firstName} ${student.lastName}`;
        const studentGrades = grades.filter(g => g.studentId === studentId);
        
        const attendance = db.getAll('attendance')
            .filter(a => a.studentId === studentId)
            .reduce((acc, curr) => {
                acc[curr.status] = (acc[curr.status] || 0) + 1;
                return acc;
            }, { present: 0, absent: 0, late: 0 });
        
        // Process grades with class averages
        const processedGrades = studentGrades.map(g => {
            const classGrades = grades.filter(cg => 
                cg.classId === g.classId && 
                cg.subject === g.subject && 
                cg.exam === g.exam);
            
            const classAvg = classGrades.length > 0
                ? Math.round(classGrades.reduce((sum, curr) => sum + curr.score, 0) / classGrades.length)
                : 0;
            
            return {
                ...g,
                classAvg,
                difference: g.score - classAvg
            };
        });
        
        return {
            student,
            name,
            grades: processedGrades,
            attendance
        };
    }
    
    function refreshStudentList() {
        const classId = clsEl.value;
        const filteredStudents = classId 
            ? students.filter(s => s.classId === classId)
            : students;
        
        studentEl.innerHTML = filteredStudents.length 
            ? filteredStudents.map(s => `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`).join('')
            : '<option value="">No students found</option>';
        
        studentEl.disabled = filteredStudents.length === 0;
        
        if (filteredStudents.length) {
            studentEl.value = filteredStudents[0].id;
            refreshStudentData();
        } else {
            studentDetails.style.display = 'none';
            tbody.innerHTML = '<tr><td colspan="5">No data available</td></tr>';
        }
    }
    
    function refreshStudentData() {
        const studentId = studentEl.value;
        if (!studentId) {
            studentDetails.style.display = 'none';
            tbody.innerHTML = '<tr><td colspan="5">No student selected</td></tr>';
            return;
        }
        
        const data = getStudentData(studentId);
        if (!data) {
            studentDetails.style.display = 'none';
            tbody.innerHTML = '<tr><td colspan="5">No data available</td></tr>';
            return;
        }
        
        // Show student details
        studentDetails.style.display = 'block';
        studentNameEl.textContent = data.name;
        
        // Create attendance chart
        createBarChart(attendanceChartEl, {
            title: 'Attendance Overview',
            labels: ['Present', 'Late', 'Absent'],
            datasets: [{
                data: [
                    data.attendance.present || 0,
                    data.attendance.late || 0, 
                    data.attendance.absent || 0
                ],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
            }]
        }, { height: 200 });
        
        // Create grades chart if there are any grades
        if (data.grades.length > 0) {
            const subjects = [...new Set(data.grades.map(g => g.subject))];
            
            createBarChart(gradesChartEl, {
                title: 'Grade Performance',
                labels: subjects,
                datasets: [{
                    label: 'Student Score',
                    data: subjects.map(subj => {
                        const subjectGrades = data.grades.filter(g => g.subject === subj);
                        return subjectGrades.length 
                            ? Math.round(subjectGrades.reduce((sum, g) => sum + g.score, 0) / subjectGrades.length) 
                            : 0;
                    }),
                    backgroundColor: '#3b82f6'
                }, {
                    label: 'Class Average',
                    data: subjects.map(subj => {
                        const subjectGrades = data.grades.filter(g => g.subject === subj);
                        return subjectGrades.length 
                            ? Math.round(subjectGrades.reduce((sum, g) => sum + g.classAvg, 0) / subjectGrades.length)
                            : 0;
                    }),
                    backgroundColor: '#8b5cf6'
                }]
            }, { height: 200 });
        } else {
            gradesChartEl.innerHTML = '<div style="text-align:center;padding:20px;">No grade data available</div>';
        }
        
        // Populate detailed grades table
        tbody.innerHTML = data.grades.length 
            ? data.grades.map(g => {
                let comparisonCell;
                
                if (g.difference > 0) {
                    comparisonCell = `<span style="color:#10b981">+${g.difference}% above average</span>`;
                } else if (g.difference < 0) {
                    comparisonCell = `<span style="color:#ef4444">${g.difference}% below average</span>`;
                } else {
                    comparisonCell = '<span style="color:#9aa4b2">At class average</span>';
                }
                
                return `<tr>
                    <td>${g.subject || '-'}</td>
                    <td>${g.exam || '-'}</td>
                    <td>${g.score}%</td>
                    <td>${g.classAvg}%</td>
                    <td>${comparisonCell}</td>
                </tr>`;
            }).join('')
            : '<tr><td colspan="5">No grade data available</td></tr>';
    }
    
    clsEl.addEventListener('change', refreshStudentList);
    studentEl.addEventListener('change', refreshStudentData);
    
    // Initial load
    refreshStudentList();
    
    return el;
});

// 2. Attendance Trends Report
registerRoute('report-attendance-trends', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const attendance = db.getAll('attendance');
    
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    <option value="">All Classes</option>
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>Date Range</label>
                <select id="dateRange" class="input">
                    <option value="7">Last 7 Days</option>
                    <option value="30" selected>Last 30 Days</option>
                    <option value="90">Last 90 Days</option>
                    <option value="all">All Time</option>
                </select>
            </div>
        </div>
        
        <div id="chartContainer" style="margin-bottom:20px;"></div>
        
        <div class="form-row" style="margin-bottom:12px;">
            <h4 style="margin:0">Student Attendance Details</h4>
            <div style="color:var(--muted);font-size:13px;">Attendance records for all students in selected period</div>
        </div>
        
        <table>
            <thead>
                <tr><th>Student</th><th>Class</th><th>Present</th><th>Absent</th><th>Late</th><th>Attendance %</th></tr>
            </thead>
            <tbody id="tbody"></tbody>
        </table>
    `;
    
    const el = wrapPrintable({ 
        title: 'Attendance Trends Report',
        body,
        showExport: true,
        exportData: () => {
            const classId = clsEl.value;
            const data = processAttendanceData(classId);
            
            const rows = [
                ['Student', 'Class', 'Present Days', 'Absent Days', 'Late Days', 'Attendance %', 'Status'],
                ...data.studentData.map(s => [
                    s.name,
                    s.className,
                    s.present,
                    s.absent,
                    s.late,
                    s.percentage + '%',
                    s.percentage < 70 ? 'Requires Attention' : 'Good Standing'
                ])
            ];
            
            const className = classId ? classes.find(c => c.id === classId)?.name || 'Selected Class' : 'All Classes';
            return {
                rows,
                filename: `attendance_trends_${className.replace(/\s+/g, '_')}.csv`
            };
        }
    });
    
    const clsEl = el.querySelector('#cls');
    const dateRangeEl = el.querySelector('#dateRange');
    const chartContainer = el.querySelector('#chartContainer');
    const tbody = el.querySelector('#tbody');
    
    function processAttendanceData(classId) {
        const daysInRange = parseInt(dateRangeEl.value) || 30;
        const today = new Date();
        const startDate = daysInRange === 'all' 
            ? new Date(0) // Beginning of time
            : new Date(today.getTime() - (daysInRange * 24 * 60 * 60 * 1000));
        
        // Filter relevant attendance records
        const filteredAttendance = attendance.filter(a => {
            const recordDate = new Date(a.date);
            const isInDateRange = daysInRange === 'all' || recordDate >= startDate;
            const isInClass = !classId || a.classId === classId;
            return isInDateRange && isInClass;
        });
        
        // Group attendance by date for the chart
        const attendanceByDate = filteredAttendance.reduce((acc, curr) => {
            if (!acc[curr.date]) {
                acc[curr.date] = { present: 0, absent: 0, late: 0, total: 0 };
            }
            acc[curr.date][curr.status]++;
            acc[curr.date].total++;
            return acc;
        }, {});
        
        // Process attendance by student
        const studentAttendance = {};
        filteredAttendance.forEach(a => {
            if (!studentAttendance[a.studentId]) {
                const student = students.find(s => s.id === a.studentId);
                const studentClass = classes.find(c => c.id === a.classId);
                studentAttendance[a.studentId] = {
                    studentId: a.studentId,
                    name: student ? `${student.firstName} ${student.lastName}` : `Unknown (${a.studentId})`,
                    classId: a.classId,
                    className: studentClass?.name || 'Unknown',
                    present: 0,
                    absent: 0,
                    late: 0,
                    total: 0
                };
            }
            
            studentAttendance[a.studentId][a.status]++;
            studentAttendance[a.studentId].total++;
        });
        
        // Calculate percentages and sort by attendance rate
        const studentData = Object.values(studentAttendance).map(s => {
            const present = s.present;
            const total = s.total;
            const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
            return { ...s, percentage };
        }).sort((a, b) => a.percentage - b.percentage);
        
        // Prepare chart data - use the last 7 entries for readability
        const sortedDates = Object.keys(attendanceByDate).sort();
        const chartDates = sortedDates.slice(-7); // Last 7 dates with data
        
        const chartData = {
            labels: chartDates.map(date => {
                const d = new Date(date);
                return `${d.getMonth()+1}/${d.getDate()}`;
            }),
            datasets: [
                {
                    label: 'Present %',
                    data: chartDates.map(date => {
                        const day = attendanceByDate[date];
                        return day.total > 0 ? Math.round((day.present / day.total) * 100) : 0;
                    }),
                    backgroundColor: '#10b981'
                },
                {
                    label: 'Late %',
                    data: chartDates.map(date => {
                        const day = attendanceByDate[date];
                        return day.total > 0 ? Math.round((day.late / day.total) * 100) : 0;
                    }),
                    backgroundColor: '#f59e0b'
                },
                {
                    label: 'Absent %',
                    data: chartDates.map(date => {
                        const day = attendanceByDate[date];
                        return day.total > 0 ? Math.round((day.absent / day.total) * 100) : 0;
                    }),
                    backgroundColor: '#ef4444'
                }
            ]
        };
        
        return { studentData, chartData };
    }
    
    function refreshReport() {
        const classId = clsEl.value;
        const { studentData, chartData } = processAttendanceData(classId);
        
        // Create chart
        createBarChart(chartContainer, {
            title: 'Daily Attendance Trends',
            ...chartData
        });
        
        // Show all students attendance data
        tbody.innerHTML = studentData.length 
            ? studentData.map(s => `
                <tr>
                    <td>${s.name}</td>
                    <td>${s.className}</td>
                    <td>${s.present}</td>
                    <td>${s.absent}</td>
                    <td>${s.late}</td>
                    <td>
                        <span style="color:${s.percentage < 70 ? '#ef4444' : s.percentage < 90 ? '#f59e0b' : '#10b981'}">
                            ${s.percentage}%
                        </span>
                    </td>
                </tr>
            `).join('')
            : '<tr><td colspan="6">No student attendance data available</td></tr>';
    }
    
    clsEl.addEventListener('change', refreshReport);
    dateRangeEl.addEventListener('change', refreshReport);
    
    // Initial load
    refreshReport();
    
    return el;
});


// Student Report Card
registerRoute('report-student-card', () => {
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const grades = db.getAll('grades');
    const teachers = db.getAll('teachers');
    
    const today = new Date();
    const formattedDate = `${today.getMonth()+1}/${today.getDate()}/${today.getFullYear()}`;
    
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>Student</label>
                <select id="student" class="input">
                    <option value="">Select student...</option>
                </select>
            </div>
            <div>
                <label>Term/Period</label>
                <input id="term" class="input" placeholder="e.g. Fall 2025" value="Fall 2025">
            </div>
        </div>
        
        <div id="reportCard" style="display:none; margin-top:20px; border:2px solid #d0d5dd; background-color: #ffffff; border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,0.15); overflow:hidden; color:#000;">
            <!-- Header Section with gradient background - More compact -->
            <div style="text-align:center; background: linear-gradient(45deg, #1a237e, #283593, #3949ab); color:white; padding:15px 20px; position:relative;">
                <!-- School Emblem/Badge with golden border - Smaller -->
                <div style="position:absolute; top:10px; left:10px; background: white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.3); border:2px solid #ffd700;">
                    <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                </div>
                
                <!-- Title Section - More compact -->
                <div style="padding:0 50px;">
                    <h2 style="margin:0; text-transform:uppercase; letter-spacing:1px; font-size:20px; font-weight:800; text-shadow: 0 2px 4px rgba(0,0,0,0.3); color:#ffffff;">STUDENT REPORT CARD</h2>
                    <div style="font-size:16px; margin-top:4px; font-weight:500; color:#ffffff;" id="schoolName">The Royal School System</div>
                    <div style="margin-top:4px; font-size:13px; opacity:0.9; color:#ffffff;" id="termDisplay"></div>
                </div>
            </div>
            
            <!-- Student Information Section - More compact -->
            <div style="padding:15px 20px 5px 20px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px; padding:10px; border-radius:6px; background:#f0f4ff; border-left:4px solid #3949ab;">
                    <div>
                            <div style="margin-bottom:4px;"><span style="color:#333; font-size:13px; font-weight:500;">Student Name:</span> <span style="font-weight:600; font-size:14px; color:#000;" id="studentName"></span></div>
                            <div style="margin-bottom:4px;"><span style="color:#333; font-size:13px; font-weight:500;">Class:</span> <span style="font-weight:600; font-size:14px; color:#000;" id="className"></span></div>
                            <div style="margin-bottom:4px;"><span style="color:#333; font-size:13px; font-weight:500;">Contact:</span> <span style="font-weight:600; font-size:14px; color:#000;" id="studentPhone"></span></div>
                        </div>
                        <div>
                            <div style="margin-bottom:4px;"><span style="color:#333; font-size:13px; font-weight:500;">Date:</span> <span style="font-weight:600; font-size:14px; color:#000;">${formattedDate}</span></div>
                            <div style="margin-bottom:4px;"><span style="color:#333; font-size:13px; font-weight:500;">Roll No:</span> <span style="font-weight:600; font-size:14px; color:#000;" id="rollNo"></span></div>
                            <div><span style="color:#333; font-size:13px; font-weight:500;">Email:</span> <span style="font-weight:600; font-size:14px; color:#000;" id="studentEmail"></span></div>
                    </div>
                </div>
            
            <div style="display:flex; justify-content:flex-end; margin-bottom:8px;">
                <label style="display:flex; align-items:center; gap:5px; background:#f0f7ff; border-radius:16px; padding:4px 10px; border:1px solid #d0e1fd;">
                    <input type="checkbox" id="manualGradesToggle"> 
                    <span style="font-size:12px; color:#1a56db; font-weight:500;">Manual grades</span>
                </label>
            </div>
            
            <!-- Academic Performance Table - More compact -->
            <div style="background:white; border-radius:6px; border:1px solid #d0d5dd; overflow:hidden; margin-bottom:15px;">
                <div style="background:#f8faff; padding:8px 12px; border-bottom:1px solid #d0d5dd;">
                    <h3 style="margin:0; color:#3949ab; font-size:14px; font-weight:600;">Academic Performance</h3>
                </div>
                
                <table style="width:100%; border-collapse:collapse; color:#333;">
                    <thead>
                        <tr style="background:#eef1f8;">
                            <th style="width:25%; padding:8px 10px; text-align:left; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">Subject</th>
                            <th style="padding:8px 10px; text-align:left; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">Exam</th>
                            <th style="padding:8px 10px; text-align:center; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">Obtained</th>
                            <th style="padding:8px 10px; text-align:center; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">Total</th>
                            <th style="padding:8px 10px; text-align:center; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">%</th>
                            <th style="padding:8px 10px; text-align:center; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:12px;">Grade</th>
                        </tr>
                    </thead>
                    <tbody id="gradesTable"></tbody>
                    <tfoot>
                        <tr style="background:#eef1f8;">
                            <td colspan="4" style="text-align:right; font-weight:600; padding:8px 10px; border-top:2px solid #c7d1e6; color:#333; font-size:12px;">Overall Average:</td>
                            <td style="text-align:center; font-weight:600; padding:8px 10px; border-top:2px solid #c7d1e6; color:#333; font-size:12px;" id="overallAvgCell"></td>
                            <td style="text-align:center; font-weight:600; padding:8px 10px; border-top:2px solid #c7d1e6; color:#333;" id="overallGradeCell">
                                <span id="autoGrade" style="font-size:14px; font-weight:700;"></span>
                                <input type="text" id="manualOverallGrade" class="input" style="display:none; width:40px; text-align:center; font-weight:700; color:#333; background:white; border:1px solid #c7d1e6;" maxlength="2">
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            <!-- Remarks and Signatures Section - More compact -->
            <div style="display:flex; justify-content:space-between; margin-top:15px; margin-bottom:15px; gap:10px;">
                <div style="flex:1; background:white; border-radius:6px; padding:8px; border:1px solid #d0d5dd;">
                    <div style="font-weight:600; color:#3949ab; margin-bottom:5px; border-bottom:1px solid #d0d5dd; padding-bottom:5px; font-size:12px;">Teacher's Remarks:</div>
                    <div style="height:40px; border-bottom:1px dashed #ccc; margin-bottom:10px;"></div>
                    <div style="width:70%; margin:0 auto; border-bottom:1px solid #000;"></div>
                    <div style="text-align:center; margin-top:3px; font-size:11px; color:#333;">Teacher's Signature</div>
                </div>
                <div style="flex:1; background:white; border-radius:6px; padding:8px; border:1px solid #d0d5dd;">
                    <div style="font-weight:600; color:#3949ab; margin-bottom:5px; border-bottom:1px solid #d0d5dd; padding-bottom:5px; font-size:12px;">Parent's Remarks:</div>
                    <div style="height:40px; border-bottom:1px dashed #ccc; margin-bottom:10px;"></div>
                    <div style="width:70%; margin:0 auto; border-bottom:1px solid #000;"></div>
                    <div style="text-align:center; margin-top:3px; font-size:11px; color:#333;">Parent's Signature</div>
                </div>
            </div>
            
            <!-- Footer Section - More compact -->
            <div style="text-align:center; padding:8px; background:#f5f7fa; border-radius:6px; border:1px solid #d0d5dd;">
                <div style="font-style:italic; color:#333; font-size:10px;">
                    <span style="font-weight:600; color:#3949ab;">The Royal School System</span> - This is a computer-generated report.
                </div>
            </div>
        </div>
        
        <div id="noStudentSelected" style="text-align:center; padding:30px; background:#f8f9fb; border-radius:8px; border:1px solid #d0d5dd; color:#333; box-shadow:0 2px 10px rgba(0,0,0,0.05); margin-top:20px;">
            <img src="assets/logo.svg" alt="School logo" width="60" height="60" style="display:block; margin:0 auto 15px auto; opacity:0.6;">
            <div style="font-size:16px; font-weight:500;">Please select a class and student to view the report card.</div>
        </div>
    `;
    
    const el = wrapPrintable({ 
        title: 'Student Report Card',
        body
    });
    
    const clsEl = el.querySelector('#cls');
    const studentEl = el.querySelector('#student');
    const termEl = el.querySelector('#term');
    const reportCard = el.querySelector('#reportCard');
    const noStudentSelected = el.querySelector('#noStudentSelected');
    const gradesTable = el.querySelector('#gradesTable');
    const studentNameEl = el.querySelector('#studentName');
    const classNameEl = el.querySelector('#className');
    const rollNoEl = el.querySelector('#rollNo');
    const studentPhoneEl = el.querySelector('#studentPhone');
    const studentEmailEl = el.querySelector('#studentEmail');
    const termDisplayEl = el.querySelector('#termDisplay');
    const overallAvgCell = el.querySelector('#overallAvgCell');
    const autoGradeEl = el.querySelector('#autoGrade');
    const manualOverallGradeEl = el.querySelector('#manualOverallGrade');
    const manualGradesToggle = el.querySelector('#manualGradesToggle');
    
    function getLetterGrade(percentage) {
        if (percentage >= 90) return 'A+';
        if (percentage >= 80) return 'A';
        if (percentage >= 70) return 'B';
        if (percentage >= 60) return 'C';
        if (percentage >= 50) return 'D';
        return 'F';
    }
    
    function updateStudentOptions() {
        const classId = clsEl.value;
        const classStudents = students.filter(s => s.classId === classId);
        studentEl.innerHTML = '<option value="">Select student...</option>' + 
            classStudents.map(s => `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`).join('');
    }
    
    function refreshReport() {
        const classId = clsEl.value;
        const studentId = studentEl.value;
        const term = termEl.value.trim();
        
        if (!studentId) {
            reportCard.style.display = 'none';
            noStudentSelected.style.display = 'block';
            return;
        }
        
        // Show report card and hide message
        reportCard.style.display = 'block';
        noStudentSelected.style.display = 'none';
        
        // Fill in student details
        const student = students.find(s => s.id === studentId);
        const className = classes.find(c => c.id === classId)?.name || '-';
        
        studentNameEl.textContent = student ? `${student.firstName} ${student.lastName}` : '-';
        classNameEl.textContent = className;
        rollNoEl.textContent = student?.id || '-';
        termDisplayEl.textContent = term;
        studentPhoneEl.textContent = student?.phone || '-';
        studentEmailEl.textContent = student?.email || '-';
        
        // Get all grades for this student
        const studentGrades = grades.filter(g => g.studentId === studentId && g.classId === classId);
        
        // Group grades by subject
        const subjectGrades = {};
        studentGrades.forEach(g => {
            if (!g.subject) return;
            
            if (!subjectGrades[g.subject]) {
                subjectGrades[g.subject] = [];
            }
            subjectGrades[g.subject].push(g);
        });
        
        // Generate table rows
        let totalPercentage = 0;
        let subjectCount = 0;
        let rows = '';
        
        if (Object.keys(subjectGrades).length === 0) {
            rows = '<tr><td colspan="6" style="text-align:center;">No grades available for this student</td></tr>';
        } else {
            Object.entries(subjectGrades).forEach(([subject, subjectGradeList]) => {
                subjectGradeList.forEach((g, index) => {
                    const percentage = g.total > 0 ? Math.round((g.obtained / g.total) * 100) : 0;
                    const letterGrade = getLetterGrade(percentage);
                    
                    // Track for overall average
                    totalPercentage += percentage;
                    subjectCount++;
                    
                    // Removed teacher name display as per requirements
                    
                    // Determine color based on grade
                    let gradeColor;
                    if (letterGrade === 'A+' || letterGrade === 'A') gradeColor = '#10b981'; // Green
                    else if (letterGrade === 'B') gradeColor = '#3b82f6'; // Blue
                    else if (letterGrade === 'C') gradeColor = '#f59e0b'; // Yellow/Orange
                    else if (letterGrade === 'D') gradeColor = '#ef4444'; // Red
                    else gradeColor = '#ef4444'; // Red for F
                    
                    rows += `<tr style="${index % 2 === 0 ? 'background:#fcfcff;' : 'background:#ffffff;'}">
                        <td style="padding:6px 10px; border-bottom:1px solid #d0d5dd; font-weight:${index === 0 ? '600' : '400'}; color:${index === 0 ? '#3949ab' : '#333'}; font-size:12px;">
                            ${index === 0 ? subject : ''}
                        </td>
                        <td style="padding:6px 10px; border-bottom:1px solid #d0d5dd; color:#333; font-size:12px;">${g.exam || '-'}</td>
                        <td style="padding:6px 10px; border-bottom:1px solid #d0d5dd; text-align:center; font-weight:500; color:#333; font-size:12px;">${g.obtained}</td>
                        <td style="padding:6px 10px; border-bottom:1px solid #d0d5dd; text-align:center; color:#333; font-size:12px;">${g.total}</td>
                        <td style="padding:6px 10px; border-bottom:1px solid #d0d5dd; text-align:center; color:#333; font-size:12px;">${percentage}%</td>
                        <td class="grade-cell" style="padding:6px 10px; border-bottom:1px solid #d0d5dd; text-align:center;">
                            <span class="auto-grade" style="display:inline-block; min-width:24px; background:${gradeColor}; color:white; border-radius:3px; padding:1px 5px; font-weight:700; font-size:12px;">${letterGrade}</span>
                            <input type="text" class="manual-grade input" 
                                style="display:none; width:35px; text-align:center; font-weight:600; background:white; color:#333; border:1px solid #c7d1e6; font-size:12px;" 
                                data-subject="${subject}" 
                                data-exam="${g.exam || ''}" 
                                data-auto="${letterGrade}" 
                                maxlength="2">
                        </td>
                    </tr>`;
                });
                
                // Add a spacer row between subjects
                rows += '<tr><td colspan="6" style="border:none; height:8px;"></td></tr>';
            });
        }
        
        gradesTable.innerHTML = rows;
        
        // Calculate and display overall average
        if (subjectCount > 0) {
            const overallAvg = Math.round(totalPercentage / subjectCount);
            const overallGrade = getLetterGrade(overallAvg);
            
            // Determine color based on grade
            let gradeColor;
            if (overallGrade === 'A+' || overallGrade === 'A') gradeColor = '#10b981'; // Green
            else if (overallGrade === 'B') gradeColor = '#3b82f6'; // Blue
            else if (overallGrade === 'C') gradeColor = '#f59e0b'; // Yellow/Orange
            else if (overallGrade === 'D') gradeColor = '#ef4444'; // Red
            else gradeColor = '#ef4444'; // Red for F
            
            overallAvgCell.textContent = `${overallAvg}%`;
            autoGradeEl.innerHTML = `<span style="display:inline-block; min-width:35px; background:${gradeColor}; color:white; border-radius:4px; padding:3px 10px; font-weight:700; font-size:16px;">${overallGrade}</span>`;
            manualOverallGradeEl.value = overallGrade;
            manualOverallGradeEl.dataset.auto = overallGrade;
        } else {
            overallAvgCell.textContent = '-';
            autoGradeEl.textContent = '-';
            manualOverallGradeEl.value = '';
        }
    }
    
    // Toggle between auto-grade and manual grade
    manualGradesToggle.addEventListener('change', () => {
        const manualMode = manualGradesToggle.checked;
        
        // Toggle visibility of grade elements
        document.querySelectorAll('.auto-grade').forEach(el => {
            el.style.display = manualMode ? 'none' : '';
        });
        
        document.querySelectorAll('.manual-grade').forEach(el => {
            el.style.display = manualMode ? '' : 'none';
            // Pre-fill manual grades with auto grades if empty
            if (manualMode && !el.value) {
                el.value = el.dataset.auto || '';
            }
        });
        
        // Toggle overall grade field
        autoGradeEl.style.display = manualMode ? 'none' : '';
        manualOverallGradeEl.style.display = manualMode ? '' : 'none';
        
        // When enabling manual mode, pre-fill with auto values
        if (manualMode && !manualOverallGradeEl.value) {
            manualOverallGradeEl.value = manualOverallGradeEl.dataset.auto || '';
        }
    });
    
    // When printing, ensure proper display
    document.querySelector('#printBtn')?.addEventListener('click', () => {
        // If in manual grade mode, apply those grades before printing
        if (manualGradesToggle.checked) {
            // Apply manual grades before print
            document.querySelectorAll('.auto-grade').forEach(el => {
                const input = el.closest('.grade-cell').querySelector('.manual-grade');
                if (input.value) {
                    el.textContent = input.value;
                }
            });
            
            // Apply manual overall grade
            if (manualOverallGradeEl.value) {
                autoGradeEl.textContent = manualOverallGradeEl.value;
            }
            
            // Temporarily show all auto grades for printing
            document.querySelectorAll('.auto-grade').forEach(el => {
                el.style.display = '';
            });
            document.querySelectorAll('.manual-grade').forEach(el => {
                el.style.display = 'none';
            });
            autoGradeEl.style.display = '';
            manualOverallGradeEl.style.display = 'none';
        }
    });
    
    clsEl.addEventListener('change', () => {
        updateStudentOptions();
        refreshReport();
    });
    studentEl.addEventListener('change', refreshReport);
    termEl.addEventListener('input', refreshReport);
    
    // Initial setup
    updateStudentOptions();
    refreshReport();
    
    return el;
});

// Advanced Timetable Report
registerRoute('report-advanced-timetable', () => {
    const el = document.createElement('div');
    const classes = db.getAll('classes');
    const teachers = db.getAll('teachers');
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const periods = [
        { id: 'P1', name: '08:00 - 09:00' },
        { id: 'P2', name: '09:00 - 10:00' },
        { id: 'P3', name: '10:15 - 11:15' },
        { id: 'P4', name: '11:15 - 12:15' },
        { id: 'P5', name: '13:15 - 14:15' },
        { id: 'P6', name: '14:15 - 15:15' }
    ];
    
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Class</label>
                <select id="cls" class="input">
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>View Style</label>
                <select id="viewStyle" class="input">
                    <option value="compact">Compact</option>
                    <option value="detailed">Detailed</option>
                </select>
            </div>
        </div>
        <div id="timetableContainer"></div>
    `;
    
    const el2 = wrapPrintable({ title: 'Advanced Timetable', body });
    const clsEl = el2.querySelector('#cls');
    const viewStyleEl = el2.querySelector('#viewStyle');
    const timetableContainer = el2.querySelector('#timetableContainer');
    
    function refreshTimetable() {
        const classId = clsEl.value;
        const viewStyle = viewStyleEl.value;
        const className = classes.find(c => c.id === classId)?.name || '-';
        const timetableRecords = db.getAll('timetable').filter(t => t.classId === classId);
        
        // Get all teachers for this class
        const classTeachers = new Set();
        timetableRecords.forEach(t => {
            if (t.teacherId) classTeachers.add(t.teacherId);
        });
        
        // Create timetable HTML based on view style
        if (viewStyle === 'compact') {
            timetableContainer.innerHTML = html`
                <div class="timetable-report" style="background:white; border-radius:8px; overflow:hidden; border:1px solid #d0d5dd; margin-bottom:15px;">
                    <div style="background:#f0f4ff; padding:10px 15px; border-bottom:1px solid #d0d5dd; display:flex; justify-content:space-between; align-items:center;">
                        <h3 style="margin:0; color:#1a56db; font-size:16px;">Class Timetable: ${className}</h3>
                        <div style="font-size:13px; color:#4b5563;">Academic Year 2025-2026</div>
                    </div>
                    
                    <table style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr style="background:#eef1f8;">
                                <th style="padding:8px 10px; text-align:left; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:13px;">Period</th>
                                ${DAYS.map(day => `
                                    <th style="padding:8px 10px; text-align:center; border-bottom:2px solid #c7d1e6; color:#333; font-weight:600; font-size:13px;">${day}</th>
                                `).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${periods.map(period => {
                                return `
                                    <tr style="border-bottom:1px solid #e5e7eb;">
                                        <td style="padding:8px 10px; font-weight:500; color:#333; font-size:13px; background:#f8faff; border-right:1px solid #e5e7eb;">
                                            ${period.name}
                                        </td>
                                        ${DAYS.map(day => {
                                            const record = timetableRecords.find(r => r.day === day && r.periodId === period.id);
                                            const teacher = record ? teachers.find(t => t.id === record.teacherId) : null;
                                            const teacherName = teacher ? `${teacher.firstName} ${teacher.lastName}` : '-';
                                            const subject = record?.subject || '-';
                                            
                                            return `
                                                <td style="padding:8px 10px; text-align:center; color:#333; font-size:13px; ${record ? 'background:#f0f7ff;' : ''}">
                                                    ${record ? `
                                                        <div style="font-weight:500; color:#1a56db;">${subject}</div>
                                                        <div style="font-size:12px; color:#4b5563; margin-top:2px;">${teacherName}</div>
                                                    ` : '-'}
                                                </td>
                                            `;
                                        }).join('')}
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            // Detailed view with teacher information
            timetableContainer.innerHTML = html`
                <div class="timetable-report" style="background:white; border-radius:8px; overflow:hidden; border:1px solid #d0d5dd; margin-bottom:15px;">
                    <div style="background:linear-gradient(45deg, #1a237e, #283593, #3949ab); padding:15px 20px; color:white; text-align:center;">
                        <h2 style="margin:0; text-transform:uppercase; letter-spacing:1px; font-size:18px; font-weight:700;">Class Timetable</h2>
                        <div style="font-size:16px; margin-top:4px;">${className}</div>
                        <div style="margin-top:4px; font-size:13px; opacity:0.9;">Academic Year 2025-2026</div>
                    </div>
                    
                    <div style="padding:15px;">
                        <table style="width:100%; border-collapse:collapse; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                            <thead>
                                <tr style="background:linear-gradient(to right, #e8eaf6, #c5cae9);">
                                    <th style="padding:10px 12px; text-align:left; border-bottom:2px solid #7986cb; color:#283593; font-weight:600; font-size:14px;">Period</th>
                                    ${DAYS.map(day => `
                                        <th style="padding:10px 12px; text-align:center; border-bottom:2px solid #7986cb; color:#283593; font-weight:600; font-size:14px;">${day}</th>
                                    `).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${periods.map((period, idx) => {
                                    return `
                                        <tr style="border-bottom:1px solid #e5e7eb; ${idx % 2 === 0 ? 'background:#f8faff;' : 'background:#ffffff;'}">
                                            <td style="padding:12px; font-weight:500; color:#333; font-size:14px; border-right:1px solid #e5e7eb;">
                                                <div style="font-weight:600;">${period.name}</div>
                                            </td>
                                            ${DAYS.map(day => {
                                                const record = timetableRecords.find(r => r.day === day && r.periodId === period.id);
                                                const teacher = record ? teachers.find(t => t.id === record.teacherId) : null;
                                                const teacherName = teacher ? `${teacher.firstName} ${teacher.lastName}` : '-';
                                                const subject = record?.subject || '-';
                                                
                                                return `
                                                    <td style="padding:12px; text-align:center; ${record ? 'background:#e8f4ff; border:1px solid #bbd6fb;' : ''}">
                                                        ${record ? `
                                                            <div style="font-weight:600; color:#1a56db; font-size:15px;">${subject}</div>
                                                            <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #bbd6fb;">
                                                                <div style="font-weight:500; color:#333;">${teacherName}</div>
                                                                <div style="font-size:12px; color:#4b5563; margin-top:2px;">${teacher?.subject || ''}</div>
                                                            </div>
                                                        ` : '<div style="color:#9ca3af; font-style:italic;">No Class</div>'}
                                                    </td>
                                                `;
                                            }).join('')}
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                    
                    <!-- Teacher Legend -->
                    <div style="padding:0 15px 15px 15px;">
                        <div style="background:#f0f4ff; border-radius:6px; padding:10px 15px; margin-top:15px;">
                            <h4 style="margin:0 0 8px 0; color:#1a56db; font-size:14px; border-bottom:1px solid #bbd6fb; padding-bottom:6px;">Teachers</h4>
                            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:10px;">
                                ${Array.from(classTeachers).map(teacherId => {
                                    const teacher = teachers.find(t => t.id === teacherId);
                                    if (!teacher) return '';
                                    return `
                                        <div style="font-size:13px;">
                                            <span style="font-weight:500;">${teacher.firstName} ${teacher.lastName}</span>
                                            <span style="color:#4b5563; margin-left:4px;">(${teacher.subject || 'No Subject'})</span>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    }
    
    clsEl.addEventListener('change', refreshTimetable);
    viewStyleEl.addEventListener('change', refreshTimetable);
    refreshTimetable();
    
    return el2;
});

// Attendance Sheet Report
registerRoute('report-attendance-sheet', () => {
    const el = document.createElement('div');
    const classes = db.getAll('classes');
    const students = db.getAll('students');
    const today = new Date().toISOString().slice(0,10);
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Get days in month (for the calendar view)
    function getDaysInMonth(month, year) {
        return new Date(year, month + 1, 0).getDate();
    }
    
    // Format date as YYYY-MM-DD
    function formatDate(year, month, day) {
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    
    // Get day of week (0 = Sunday, 1 = Monday, etc.)
    function getDayOfWeek(year, month, day) {
        return new Date(year, month, day).getDay();
    }
    
    const body = html`
        <div class="form-row inline" style="margin-bottom:12px;">
            <div>
                <label>Attendance Type</label>
                <select id="attendanceType" class="input">
                    <option value="student">Student Attendance</option>
                    <option value="teacher">Teacher Attendance</option>
                </select>
            </div>
            <div id="classDiv">
                <label>Class</label>
                <select id="cls" class="input">
                    ${classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label>Month</label>
                <input id="month" type="month" class="input" value="${currentYear}-${String(currentMonth + 1).padStart(2, '0')}">
            </div>
        </div>
        <div id="attendanceSheetContainer"></div>
    `;
    
    const el2 = wrapPrintable({ title: 'Attendance Sheet', body, showExport: true });
    const attendanceTypeEl = el2.querySelector('#attendanceType');
    const classDiv = el2.querySelector('#classDiv');
    const clsEl = el2.querySelector('#cls');
    const monthEl = el2.querySelector('#month');
    const container = el2.querySelector('#attendanceSheetContainer');
    const exportBtn = el2.querySelector('#exportBtn');
    const teachers = db.getAll('teachers');
    
    function refreshAttendanceSheet() {
        const attendanceType = attendanceTypeEl.value;
        const classId = clsEl.value;
        const className = classes.find(c => c.id === classId)?.name || '-';
        const [year, month] = monthEl.value.split('-').map(Number);
        const daysInMonth = getDaysInMonth(month - 1, year);
        
        // Generate dates for the month
        const dates = [];
        for (let day = 1; day <= daysInMonth; day++) {
            const date = formatDate(year, month - 1, day);
            const dayOfWeek = getDayOfWeek(year, month - 1, day);
            // Skip weekends (0 = Sunday, 6 = Saturday)
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                dates.push(date);
            }
        }
        
        const formattedMonth = new Date(year, month - 1, 1).toLocaleString('default', { month: 'long' });
        
        if (attendanceType === 'student') {
            // Student attendance logic
            const classStudents = students.filter(s => s.classId === classId);
            const attendanceRecords = db.getAll('attendance').filter(a => {
                const [aYear, aMonth] = a.date.split('-').map(Number);
                return a.classId === classId && aYear === year && aMonth === month;
            });
            
            const attendanceMap = new Map();
            attendanceRecords.forEach(record => {
                const key = `${record.date}_${record.studentId}`;
                attendanceMap.set(key, record.status);
            });
            
            container.innerHTML = html`
                <div class="attendance-sheet" style="background:white; border-radius:8px; overflow:hidden; border:1px solid #d0d5dd; margin-bottom:15px;">
                    <div style="background:linear-gradient(45deg, #1a237e, #283593, #3949ab); padding:15px 20px; color:white; text-align:center; position:relative;">
                        <div style="position:absolute; top:10px; left:10px; background: white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.3); border:2px solid #ffd700;">
                            <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                        </div>
                        <h2 style="margin:0; text-transform:uppercase; letter-spacing:1px; font-size:20px; font-weight:800; text-shadow: 0 2px 4px rgba(0,0,0,0.3); color:#ffffff;">STUDENT ATTENDANCE SHEET</h2>
                        <div style="font-size:16px; margin-top:4px; font-weight:500; color:#ffffff;">${className}</div>
                        <div style="margin-top:4px; font-size:13px; opacity:0.9; color:#ffffff;">${formattedMonth} ${year}</div>
                    </div>
                    
                    <div style="padding:15px;">
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                                <thead>
                                    <tr style="background:linear-gradient(to right, #e8eaf6, #c5cae9);">
                                        <th style="padding:10px 12px; text-align:left; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; position:sticky; left:0; background:#c5cae9; min-width:180px;">Student Name</th>
                                        ${dates.map((date, index) => {
                                            const day = date.split('-')[2];
                                            return `<th style="padding:8px 4px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:36px; ${index % 2 === 0 ? 'background:#e8eaf6;' : 'background:#c5cae9;'}">${day}</th>`;
                                        }).join('')}
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Present</th>
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Absent</th>
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Late</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${classStudents.length ? classStudents.map((student, studentIndex) => {
                                        let presentCount = 0;
                                        let absentCount = 0;
                                        let lateCount = 0;
                                        
                                        const dateColumns = dates.map((date, dateIndex) => {
                                            const key = `${date}_${student.id}`;
                                            const status = attendanceMap.get(key) || '';
                                            
                                            if (status === 'present') presentCount++;
                                            else if (status === 'absent') absentCount++;
                                            else if (status === 'late') lateCount++;
                                            
                                            let statusColor = '#e5e7eb';
                                            let statusSymbol = '';
                                            if (status === 'present') {
                                                statusColor = '#10b981';
                                                statusSymbol = '✓';
                                            } else if (status === 'absent') {
                                                statusColor = '#ef4444';
                                                statusSymbol = '✗';
                                            } else if (status === 'late') {
                                                statusColor = '#f59e0b';
                                                statusSymbol = 'L';
                                            }
                                            
                                            return `<td style="padding:8px 4px; text-align:center; border:1px solid #d0d5dd; ${dateIndex % 2 === 0 ? 'background:#f8faff;' : 'background:#ffffff;'}">
                                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:${statusColor}; color:white; font-weight:bold; line-height:24px; text-align:center;">${statusSymbol}</span>
                                            </td>`;
                                        }).join('');
                                        
                                        return `<tr style="${studentIndex % 2 === 0 ? 'background:#fcfcff;' : 'background:#ffffff;'}">
                                            <td style="padding:10px 12px; text-align:left; border:1px solid #d0d5dd; font-weight:500; color:#333; font-size:14px; position:sticky; left:0; ${studentIndex % 2 === 0 ? 'background:#fcfcff;' : 'background:#ffffff;'}">
                                                ${student.firstName} ${student.lastName}
                                            </td>
                                            ${dateColumns}
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#10b981;">${presentCount}</td>
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#ef4444;">${absentCount}</td>
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#f59e0b;">${lateCount}</td>
                                        </tr>`;
                                    }).join('') : `<tr><td colspan="${dates.length + 4}" style="padding:20px; text-align:center; border:1px solid #d0d5dd;">No students found in this class</td></tr>`}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    
                    <div style="padding:0 15px 15px 15px;">
                        <div style="display:flex; gap:15px; margin-top:15px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#10b981; color:white; font-weight:bold; line-height:24px; text-align:center;">✓</span>
                                <span style="font-size:14px; color:#333;">Present</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#ef4444; color:white; font-weight:bold; line-height:24px; text-align:center;">✗</span>
                                <span style="font-size:14px; color:#333;">Absent</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#f59e0b; color:white; font-weight:bold; line-height:24px; text-align:center;">L</span>
                                <span style="font-size:14px; color:#333;">Late</span>
                            </div>
                        </div>
                    </div>
                    
                    <div style="text-align:center; padding:8px; background:#f5f7fa; border-top:1px solid #d0d5dd;">
                        <div style="font-style:italic; color:#333; font-size:10px;">
                            <span style="font-weight:600; color:#3949ab;">The Royal School System</span> - Student Attendance Sheet for ${formattedMonth} ${year}
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Teacher attendance logic
            const teacherAttendanceRecords = db.getAll('teacherAttendance').filter(a => {
                const [aYear, aMonth] = a.date.split('-').map(Number);
                return aYear === year && aMonth === month;
            });
            
            const teacherAttendanceMap = new Map();
            teacherAttendanceRecords.forEach(record => {
                const key = `${record.date}_${record.teacherId}`;
                teacherAttendanceMap.set(key, record.status);
            });
            
            container.innerHTML = html`
                <div class="attendance-sheet" style="background:white; border-radius:8px; overflow:hidden; border:1px solid #d0d5dd; margin-bottom:15px;">
                    <div style="background:linear-gradient(45deg, #1a237e, #283593, #3949ab); padding:15px 20px; color:white; text-align:center; position:relative;">
                        <div style="position:absolute; top:10px; left:10px; background: white; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow: 0 3px 6px rgba(0,0,0,0.3); border:2px solid #ffd700;">
                            <img src="assets/logo.svg" alt="School logo" width="35" height="35">
                        </div>
                        <h2 style="margin:0; text-transform:uppercase; letter-spacing:1px; font-size:20px; font-weight:800; text-shadow: 0 2px 4px rgba(0,0,0,0.3); color:#ffffff;">TEACHER ATTENDANCE SHEET</h2>
                        <div style="font-size:16px; margin-top:4px; font-weight:500; color:#ffffff;">All Teachers</div>
                        <div style="margin-top:4px; font-size:13px; opacity:0.9; color:#ffffff;">${formattedMonth} ${year}</div>
                    </div>
                    
                    <div style="padding:15px;">
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                                <thead>
                                    <tr style="background:linear-gradient(to right, #e8eaf6, #c5cae9);">
                                        <th style="padding:10px 12px; text-align:left; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; position:sticky; left:0; background:#c5cae9; min-width:180px;">Teacher Name</th>
                                        <th style="padding:10px 12px; text-align:left; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:120px;">Subject</th>
                                        ${dates.map((date, index) => {
                                            const day = date.split('-')[2];
                                            return `<th style="padding:8px 4px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:36px; ${index % 2 === 0 ? 'background:#e8eaf6;' : 'background:#c5cae9;'}">${day}</th>`;
                                        }).join('')}
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Present</th>
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Absent</th>
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Late</th>
                                        <th style="padding:10px 12px; text-align:center; border:1px solid #7986cb; color:#283593; font-weight:600; font-size:14px; min-width:60px;">Leave</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${teachers.length ? teachers.map((teacher, teacherIndex) => {
                                        let presentCount = 0;
                                        let absentCount = 0;
                                        let lateCount = 0;
                                        let leaveCount = 0;
                                        
                                        const dateColumns = dates.map((date, dateIndex) => {
                                            const key = `${date}_${teacher.id}`;
                                            const status = teacherAttendanceMap.get(key) || '';
                                            
                                            if (status === 'present') presentCount++;
                                            else if (status === 'absent') absentCount++;
                                            else if (status === 'late') lateCount++;
                                            else if (status === 'leave') leaveCount++;
                                            
                                            let statusColor = '#e5e7eb';
                                            let statusSymbol = '';
                                            if (status === 'present') {
                                                statusColor = '#10b981';
                                                statusSymbol = '✓';
                                            } else if (status === 'absent') {
                                                statusColor = '#ef4444';
                                                statusSymbol = '✗';
                                            } else if (status === 'late') {
                                                statusColor = '#f59e0b';
                                                statusSymbol = 'L';
                                            } else if (status === 'leave') {
                                                statusColor = '#8b5cf6';
                                                statusSymbol = 'LV';
                                            }
                                            
                                            return `<td style="padding:8px 4px; text-align:center; border:1px solid #d0d5dd; ${dateIndex % 2 === 0 ? 'background:#f8faff;' : 'background:#ffffff;'}">
                                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:${statusColor}; color:white; font-weight:bold; line-height:24px; text-align:center; font-size:10px;">${statusSymbol}</span>
                                            </td>`;
                                        }).join('');
                                        
                                        return `<tr style="${teacherIndex % 2 === 0 ? 'background:#fcfcff;' : 'background:#ffffff;'}">
                                            <td style="padding:10px 12px; text-align:left; border:1px solid #d0d5dd; font-weight:500; color:#333; font-size:14px; position:sticky; left:0; ${teacherIndex % 2 === 0 ? 'background:#fcfcff;' : 'background:#ffffff;'}">
                                                ${teacher.firstName} ${teacher.lastName}
                                            </td>
                                            <td style="padding:10px 12px; text-align:left; border:1px solid #d0d5dd; color:#666; font-size:14px;">
                                                ${teacher.subject || '-'}
                                            </td>
                                            ${dateColumns}
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#10b981;">${presentCount}</td>
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#ef4444;">${absentCount}</td>
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#f59e0b;">${lateCount}</td>
                                            <td style="padding:10px 12px; text-align:center; border:1px solid #d0d5dd; font-weight:600; color:#8b5cf6;">${leaveCount}</td>
                                        </tr>`;
                                    }).join('') : `<tr><td colspan="${dates.length + 5}" style="padding:20px; text-align:center; border:1px solid #d0d5dd;">No teachers found</td></tr>`}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    
                    <div style="padding:0 15px 15px 15px;">
                        <div style="display:flex; gap:15px; margin-top:15px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#10b981; color:white; font-weight:bold; line-height:24px; text-align:center;">✓</span>
                                <span style="font-size:14px; color:#333;">Present</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#ef4444; color:white; font-weight:bold; line-height:24px; text-align:center;">✗</span>
                                <span style="font-size:14px; color:#333;">Absent</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#f59e0b; color:white; font-weight:bold; line-height:24px; text-align:center;">L</span>
                                <span style="font-size:14px; color:#333;">Late</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="display:inline-block; width:24px; height:24px; border-radius:50%; background:#8b5cf6; color:white; font-weight:bold; line-height:24px; text-align:center; font-size:10px;">LV</span>
                                <span style="font-size:14px; color:#333;">Leave</span>
                            </div>
                        </div>
                    </div>
                    
                    <div style="text-align:center; padding:8px; background:#f5f7fa; border-top:1px solid #d0d5dd;">
                        <div style="font-style:italic; color:#333; font-size:10px;">
                            <span style="font-weight:600; color:#3949ab;">The Royal School System</span> - Teacher Attendance Sheet for ${formattedMonth} ${year}
                        </div>
                    </div>
                </div>
            `;
        }
    }
    
    attendanceTypeEl.addEventListener('change', () => {
        // Show/hide class selection based on attendance type
        classDiv.style.display = attendanceTypeEl.value === 'student' ? 'block' : 'none';
        refreshAttendanceSheet();
    });
    clsEl.addEventListener('change', refreshAttendanceSheet);
    monthEl.addEventListener('change', refreshAttendanceSheet);
    
    // Handle export to Excel
    exportBtn?.addEventListener('click', () => {
        const attendanceType = attendanceTypeEl.value;
        const classId = clsEl.value;
        const className = classes.find(c => c.id === classId)?.name || 'Class';
        const [year, month] = monthEl.value.split('-').map(Number);
        const formattedMonth = new Date(year, month - 1, 1).toLocaleString('default', { month: 'long' });
        
        // Generate dates for the month
        const dates = [];
        const daysInMonth = getDaysInMonth(month - 1, year);
        for (let day = 1; day <= daysInMonth; day++) {
            const date = formatDate(year, month - 1, day);
            const dayOfWeek = getDayOfWeek(year, month - 1, day);
            // Skip weekends (0 = Sunday, 6 = Saturday)
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                dates.push(date);
            }
        }
        
        let excelData = [];
        let sheetName = '';
        let fileName = '';
        
        if (attendanceType === 'student') {
            // Student attendance export
            const classStudents = students.filter(s => s.classId === classId);
            const attendanceRecords = db.getAll('attendance').filter(a => {
                const [aYear, aMonth] = a.date.split('-').map(Number);
                return a.classId === classId && aYear === year && aMonth === month;
            });
            
            const attendanceMap = new Map();
            attendanceRecords.forEach(record => {
                const key = `${record.date}_${record.studentId}`;
                attendanceMap.set(key, record.status);
            });
            
            excelData = classStudents.map(student => {
                const row = {
                    'Student Name': `${student.firstName} ${student.lastName}`,
                };
                
                let presentCount = 0;
                let absentCount = 0;
                let lateCount = 0;
                
                // Add date columns
                dates.forEach(date => {
                    const day = date.split('-')[2];
                    const key = `${date}_${student.id}`;
                    const status = attendanceMap.get(key) || '';
                    
                    // Update counts
                    if (status === 'present') presentCount++;
                    else if (status === 'absent') absentCount++;
                    else if (status === 'late') lateCount++;
                    
                    row[`Day ${day}`] = status.charAt(0).toUpperCase() + status.slice(1);
                });
                
                // Add summary columns
                row['Present'] = presentCount;
                row['Absent'] = absentCount;
                row['Late'] = lateCount;
                row['Attendance %'] = dates.length ? Math.round((presentCount / dates.length) * 100) : 0;
                
                return row;
            });
            
            sheetName = `${className} Student Attendance`;
            fileName = `${className}_Student_Attendance_${formattedMonth}_${year}.xlsx`;
        } else {
            // Teacher attendance export
            const teacherAttendanceRecords = db.getAll('teacherAttendance').filter(a => {
                const [aYear, aMonth] = a.date.split('-').map(Number);
                return aYear === year && aMonth === month;
            });
            
            const teacherAttendanceMap = new Map();
            teacherAttendanceRecords.forEach(record => {
                const key = `${record.date}_${record.teacherId}`;
                teacherAttendanceMap.set(key, record.status);
            });
            
            excelData = teachers.map(teacher => {
                const row = {
                    'Teacher Name': `${teacher.firstName} ${teacher.lastName}`,
                    'Subject': teacher.subject || '-',
                };
                
                let presentCount = 0;
                let absentCount = 0;
                let lateCount = 0;
                let leaveCount = 0;
                
                // Add date columns
                dates.forEach(date => {
                    const day = date.split('-')[2];
                    const key = `${date}_${teacher.id}`;
                    const status = teacherAttendanceMap.get(key) || '';
                    
                    // Update counts
                    if (status === 'present') presentCount++;
                    else if (status === 'absent') absentCount++;
                    else if (status === 'late') lateCount++;
                    else if (status === 'leave') leaveCount++;
                    
                    row[`Day ${day}`] = status.charAt(0).toUpperCase() + status.slice(1);
                });
                
                // Add summary columns
                row['Present'] = presentCount;
                row['Absent'] = absentCount;
                row['Late'] = lateCount;
                row['Leave'] = leaveCount;
                row['Attendance %'] = dates.length ? Math.round((presentCount / dates.length) * 100) : 0;
                
                return row;
            });
            
            sheetName = 'Teacher Attendance';
            fileName = `Teacher_Attendance_${formattedMonth}_${year}.xlsx`;
        }
        
        // Create workbook and add sheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);
        
        // Add title to the worksheet
        const title = attendanceType === 'student' 
            ? `${className} - Student Attendance Sheet - ${formattedMonth} ${year}`
            : `Teacher Attendance Sheet - ${formattedMonth} ${year}`;
        XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: "A1" });
        
        // Add the worksheet to the workbook
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
        
        // Save the workbook
        XLSX.writeFile(wb, fileName);
    });
    
    refreshAttendanceSheet();
    return el2;
});

export default {
    studentPerformance: 'report-student-performance',
    attendanceTrends: 'report-attendance-trends',
    attendanceSheet: 'report-attendance-sheet',
    studentCard: 'report-student-card',
    advancedTimetable: 'report-advanced-timetable'
};
