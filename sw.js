const CACHE_NAME = 'royal-school-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/js/app.js',
  '/js/storage.js',
  '/js/router.js',
  '/js/utils.js',
  '/js/modules/dashboard.js',
  '/js/modules/students.js',
  '/js/modules/teachers.js',
  '/js/modules/classes.js',
  '/js/modules/attendance.js',
  '/js/modules/teacher-attendance.js',
  '/js/modules/grades.js',
  '/js/modules/timetable.js',
  '/js/modules/fees.js',
  '/js/modules/viewers.js',
  '/js/modules/reports.js',
  '/js/modules/advanced-reports.js',
  '/assets/logo.svg',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];

// Install event - cache resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
