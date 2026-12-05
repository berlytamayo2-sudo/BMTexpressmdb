const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../server');

test('portal routes, role restrictions, and maintenance mode', async (t) => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
    }));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const groups = {
        admin: ['dashboard', 'users', 'settings'],
        student: ['dashboard', 'grades', 'enrollment'],
        teacher: ['dashboard', 'classes', 'grades'],
        staff: ['dashboard', 'records', 'services'],
    };
    app.set('maintenanceMode', false);

    await t.test('each role can open its pages and is denied every other group', async () => {
        for (const role of Object.keys(groups)) {
            app.set('simulatedRole', role);
            for (const [group, pages] of Object.entries(groups)) {
                for (const page of pages) {
                    const response = await fetch(`${baseUrl}/${group}/${page}`);
                    assert.equal(response.status, role === group ? 200 : 403);
                    const body = await response.text();
                    if (role === group) {
                        assert.match(body, /<h1>/);
                        const links = [...body.matchAll(/<a href="([^"]+)"/g)];
                        assert.equal(links.length, 3);
                        for (const [, link] of links) {
                            assert.ok(pages.some((name) => link === `/${group}/${name}`));
                        }
                    } else {
                        assert.equal(body, 'Access Denied');
                    }
                }
            }
        }
    });

    await t.test('student cannot impersonate admin or fetch protected files directly', async () => {
        app.set('simulatedRole', 'student');
        for (const url of ['/admin/dashboard?role=admin', '/admin/dashboard.html?role=admin', '/public/admin/dashboard.html']) {
            const response = await fetch(`${baseUrl}${url}`, { headers: { 'x-role': 'admin' } });
            assert.ok([403, 404].includes(response.status));
        }
        const response = await fetch(`${baseUrl}/?role=admin`, { redirect: 'manual' });
        assert.equal(response.status, 302);
        assert.equal(response.headers.get('location'), '/student/dashboard');
    });

    await t.test('maintenance blocks all roles, then normal access resumes', async () => {
        app.set('maintenanceMode', true);
        for (const role of Object.keys(groups)) {
            app.set('simulatedRole', role);
            const response = await fetch(`${baseUrl}/${role}/dashboard`);
            assert.equal(response.status, 503);
            const body = await response.text();
            assert.match(body, /Campus Portal — Down for Maintenance/);
            assert.match(body, /The system is temporarily unavailable\. Please try again later\./);
        }
        assert.equal((await fetch(`${baseUrl}/`)).status, 503);
        assert.equal((await fetch(`${baseUrl}/styles.css`)).status, 200);
        app.set('maintenanceMode', false);
        app.set('simulatedRole', 'student');
        assert.equal((await fetch(`${baseUrl}/student/dashboard`)).status, 200);
        assert.equal((await fetch(`${baseUrl}/admin/dashboard`)).status, 403);
    });

    await t.test('invalid URLs return 404 and HTML cannot bypass the routers', async () => {
        for (const role of Object.keys(groups)) {
            app.set('simulatedRole', role);
            for (const url of ['/missing-page', `/${role}/missing-page`, `/${role}/dashboard.html`, `/public/${role}/dashboard.html`]) {
                const response = await fetch(`${baseUrl}${url}`);
                assert.equal(response.status, 404);
                assert.equal(await response.text(), '404 Not Found');
            }
        }
    });

    await t.test('unknown roles fail closed', async () => {
        app.set('simulatedRole', 'unknown');
        assert.equal((await fetch(`${baseUrl}/student/dashboard`)).status, 403);
        assert.equal((await fetch(`${baseUrl}/`)).status, 403);
    });
});
