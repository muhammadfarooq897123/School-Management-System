import { setActiveNav } from './utils.js';

const routes = {};

export function registerRoute(name, renderFn) {
    routes[name] = renderFn;
}

function getRouteFromHash() {
    const hash = location.hash || '#/dashboard';
    const [, route] = hash.split('/');
    return route || 'dashboard';
}

export function startRouter() {
    function render() {
        const route = getRouteFromHash();
        setActiveNav(route);
        const app = document.getElementById('app');
        const renderFn = routes[route] || routes['dashboard'];
        app.innerHTML = '';
        const el = renderFn?.() || document.createTextNode('Not found');
        if (el instanceof Node) app.appendChild(el); else app.innerHTML = el;
    }
    window.addEventListener('hashchange', render);
    render();
}


