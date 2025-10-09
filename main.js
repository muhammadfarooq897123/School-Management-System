const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');

// Keep a global reference of the window object
let mainWindow;

function createWindow() {
    // Create the browser window
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
            webSecurity: true
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        titleBarStyle: 'default',
        show: false, // Don't show until ready
        backgroundColor: '#f8fafc'
    });

    // Load the app
    mainWindow.loadFile('index.html');
    
    // Sync data from browser storage to desktop app
    mainWindow.webContents.once('dom-ready', () => {
        mainWindow.webContents.executeJavaScript(`
            // Function to sync data from browser storage
            function syncDataFromBrowser() {
                console.log('Syncing data from browser storage...');
                
                // Check if we have data in localStorage
                const hasData = localStorage.getItem('sms-data') || 
                               localStorage.getItem('students') || 
                               localStorage.getItem('teachers') || 
                               localStorage.getItem('classes') || 
                               localStorage.getItem('fees');
                
                if (hasData) {
                    console.log('Found existing data in localStorage');
                    // Data is already available, no need to sync
                    return;
                }
                
                // Try to import data from browser storage if available
                try {
                    // This will be handled by the app's data import system
                    console.log('No existing data found, starting fresh');
                } catch (error) {
                    console.error('Error syncing data:', error);
                }
            }
            
            // Run sync after a short delay to ensure app is loaded
            setTimeout(syncDataFromBrowser, 1000);
        `);
    });

    // Show window when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        
        // Focus the window
        if (process.platform === 'darwin') {
            app.dock.show();
        }
    });

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    // Prevent navigation to external URLs
    mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
        const parsedUrl = new URL(navigationUrl);
        
        if (parsedUrl.origin !== 'file://') {
            event.preventDefault();
            shell.openExternal(navigationUrl);
        }
    });

    // Create application menu
    createMenu();
}

function createMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'New Student',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/students';
                            setTimeout(() => {
                                const addBtn = document.getElementById('addStudentBtn');
                                if (addBtn) addBtn.click();
                            }, 100);
                        `);
                    }
                },
                {
                    label: 'New Teacher',
                    accelerator: 'CmdOrCtrl+T',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/teachers';
                            setTimeout(() => {
                                const addBtn = document.getElementById('addTeacherBtn');
                                if (addBtn) addBtn.click();
                            }, 100);
                        `);
                    }
                },
                { type: 'separator' },
                {
                    label: 'Export Data',
                    accelerator: 'CmdOrCtrl+E',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            const exportBtn = document.getElementById('exportBtn');
                            if (exportBtn) exportBtn.click();
                        `);
                    }
                },
                {
                    label: 'Import Data',
                    accelerator: 'CmdOrCtrl+I',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            const importBtn = document.getElementById('importBtn');
                            if (importBtn) importBtn.click();
                        `);
                    }
                },
                { type: 'separator' },
                {
                    label: 'Exit',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: 'View',
            submenu: [
                {
                    label: 'Dashboard',
                    accelerator: 'CmdOrCtrl+D',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/dashboard';
                        `);
                    }
                },
                {
                    label: 'Students',
                    accelerator: 'CmdOrCtrl+S',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/students';
                        `);
                    }
                },
                {
                    label: 'Teachers',
                    accelerator: 'CmdOrCtrl+R',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/teachers';
                        `);
                    }
                },
                {
                    label: 'Classes',
                    accelerator: 'CmdOrCtrl+L',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/classes';
                        `);
                    }
                },
                {
                    label: 'Fees',
                    accelerator: 'CmdOrCtrl+F',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/fees';
                        `);
                    }
                },
                {
                    label: 'Reports',
                    accelerator: 'CmdOrCtrl+P',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            location.hash = '#/advanced-reports';
                        `);
                    }
                },
                { type: 'separator' },
                {
                    label: 'Reload',
                    accelerator: 'CmdOrCtrl+R',
                    click: () => {
                        mainWindow.reload();
                    }
                },
                {
                    label: 'Toggle Developer Tools',
                    accelerator: process.platform === 'darwin' ? 'Alt+Cmd+I' : 'Ctrl+Shift+I',
                    click: () => {
                        mainWindow.webContents.toggleDevTools();
                    }
                },
                { type: 'separator' },
                {
                    label: 'Actual Size',
                    accelerator: 'CmdOrCtrl+0',
                    click: () => {
                        mainWindow.webContents.setZoomLevel(0);
                    }
                },
                {
                    label: 'Zoom In',
                    accelerator: 'CmdOrCtrl+Plus',
                    click: () => {
                        const currentZoom = mainWindow.webContents.getZoomLevel();
                        mainWindow.webContents.setZoomLevel(currentZoom + 0.5);
                    }
                },
                {
                    label: 'Zoom Out',
                    accelerator: 'CmdOrCtrl+-',
                    click: () => {
                        const currentZoom = mainWindow.webContents.getZoomLevel();
                        mainWindow.webContents.setZoomLevel(currentZoom - 0.5);
                    }
                }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About School Management System',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'About School Management System',
                            message: 'School Management System',
                            detail: 'Version 1.0.0\n\nA comprehensive desktop application for managing school operations including students, teachers, classes, fees, and reports.\n\nBuilt with Electron and modern web technologies.',
                            buttons: ['OK']
                        });
                    }
                },
                {
                    label: 'Keyboard Shortcuts',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'Keyboard Shortcuts',
                            message: 'Keyboard Shortcuts',
                            detail: 'Ctrl+N - New Student\nCtrl+T - New Teacher\nCtrl+D - Dashboard\nCtrl+S - Students\nCtrl+R - Teachers\nCtrl+L - Classes\nCtrl+F - Fees\nCtrl+P - Reports\nCtrl+E - Export Data\nCtrl+I - Import Data\nCtrl+Q - Exit',
                            buttons: ['OK']
                        });
                    }
                }
            ]
        }
    ];

    // macOS specific menu adjustments
    if (process.platform === 'darwin') {
        template.unshift({
            label: app.getName(),
            submenu: [
                {
                    label: 'About ' + app.getName(),
                    role: 'about'
                },
                { type: 'separator' },
                {
                    label: 'Services',
                    role: 'services',
                    submenu: []
                },
                { type: 'separator' },
                {
                    label: 'Hide ' + app.getName(),
                    accelerator: 'Command+H',
                    role: 'hide'
                },
                {
                    label: 'Hide Others',
                    accelerator: 'Command+Shift+H',
                    role: 'hideothers'
                },
                {
                    label: 'Show All',
                    role: 'unhide'
                },
                { type: 'separator' },
                {
                    label: 'Quit',
                    accelerator: 'Command+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        });
    }

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// App event handlers
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
    contents.on('new-window', (event, navigationUrl) => {
        event.preventDefault();
        shell.openExternal(navigationUrl);
    });
});

// Handle certificate errors
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
    if (url.startsWith('file://')) {
        // Ignore certificate errors for local files
        event.preventDefault();
        callback(true);
    } else {
        // Use default behavior for other URLs
        callback(false);
    }
});