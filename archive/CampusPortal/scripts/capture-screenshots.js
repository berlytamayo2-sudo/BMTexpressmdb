const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { promisify } = require('node:util');
const { execFile } = require('node:child_process');
const app = require('../server');

const run = promisify(execFile);

async function captureScreenshots() {
    const browser = [
        process.env.BROWSER_PATH,
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    ].find((file) => file && fs.existsSync(file));
    if (!browser) {
        throw new Error('Set BROWSER_PATH to a Chrome or Edge executable.');
    }

    const output = path.join(__dirname, '..', 'screenshots');
    fs.mkdirSync(output, { recursive: true });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const cases = [
        ['Part 2/student-dashboard', 'student', false, '/student/dashboard', 200],
        ['Part 2/admin-dashboard', 'admin', false, '/admin/dashboard', 200],
        ['Part 2/staff-dashboard', 'staff', false, '/staff/dashboard', 200],
        ['Part 2/teacher-dashboard', 'teacher', false, '/teacher/dashboard', 200],
        ['Part 4/student-access-denied', 'student', false, '/admin/dashboard', 403],
        ['Part 5/maintenance-enabled', 'student', true, '/student/dashboard', 503],
        ['Part 5/maintenance-disabled', 'student', false, '/student/dashboard', 200],
    ];
    const selectedCases = process.argv.includes('--part2')
        ? cases.filter(([name]) => name.startsWith('Part 2/'))
        : cases;
    for (let part = 1; part <= 5; part++) {
        fs.mkdirSync(path.join(output, 'Part ' + part), { recursive: true });
    }
    const results = [];

    try {
        for (const [name, role, maintenance, url, expectedStatus, size = '1280,900'] of selectedCases) {
            app.set('simulatedRole', role);
            app.set('maintenanceMode', maintenance);
            const response = await fetch(baseUrl + url);
            await response.text();
            if (response.status !== expectedStatus) {
                throw new Error(`${name}: expected ${expectedStatus}, got ${response.status}`);
            }
            const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-portal-browser-'));
            try {
                await run(browser, [
                    '--headless', '--disable-gpu', '--no-first-run',
                    '--no-default-browser-check', '--hide-scrollbars',
                    `--user-data-dir=${profile}`, `--window-size=${size}`,
                    `--screenshot=${path.join(output, `${name}.png`)}`, baseUrl + url,
                ], { windowsHide: true, timeout: 30000 });
            } finally {
                if (path.dirname(path.resolve(profile)) !== path.resolve(os.tmpdir()) || !path.basename(profile).startsWith('campus-portal-browser-')) {
                    throw new Error('Unexpected temporary profile location');
                }
                fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
            }
            results.push({ name, role, maintenance, url, status: response.status });
            console.log(`${name}.png: HTTP ${response.status}`);
        }
        const resultsFile = path.join(output, 'results.json');
        const previous = process.argv.includes('--part2') && fs.existsSync(resultsFile)
            ? JSON.parse(fs.readFileSync(resultsFile, 'utf8')).filter((entry) => !entry.name.startsWith('Part 2/'))
            : [];
        fs.writeFileSync(resultsFile, JSON.stringify([...previous, ...results], null, 2) + '\n');
    } finally {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
}

captureScreenshots().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
