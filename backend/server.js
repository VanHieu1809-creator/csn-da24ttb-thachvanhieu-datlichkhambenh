const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
require('dotenv').config({ quiet: true });

const apiRoutes = require('./routes/api');
const { checkDatabaseConnection, pool } = require('./config/db');
const { expirePendingHoldsFromPool } = require('./services/appointmentHoldService');
const { processPendingEmails } = require('./services/appointmentEmailOutbox');

const app = express();
const PORT = Number(process.env.PORT) || 80;
let processingEmailOutbox = false;

const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    cyan: '\x1b[36m',
};

function formatUrl(host, port) {
    return port === 80 ? `http://${host}` : `http://${host}:${port}`;
}

function getLanUrls(port) {
    const interfaces = os.networkInterfaces();
    const urls = [];
    for (const iface of Object.values(interfaces)) {
        for (const config of iface || []) {
            if (config.family === 'IPv4' && !config.internal) {
                urls.push(formatUrl(config.address, port));
            }
        }
    }
    return urls;
}

function isLocalNetworkOrigin(origin) {
    try {
        const { protocol, hostname } = new URL(origin);
        if (protocol !== 'http:' && protocol !== 'https:') return false;
        return (
            hostname === 'localhost' ||
            hostname === '127.0.0.1' ||
            /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
            /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
            /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
        );
    } catch {
        return false;
    }
}

async function dispatchPendingEmails() {
    if (processingEmailOutbox) return;
    processingEmailOutbox = true;
    try {
        await processPendingEmails(pool);
    } catch (error) {
        console.error('Không thể xử lý hàng đợi email đặt lịch:', error.message);
    } finally {
        processingEmailOutbox = false;
    }
}

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost,http://127.0.0.1')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors((req, callback) => {
    const origin = req.header('Origin');
    const host = req.header('Host');
    const isSameHost = host && (origin === `http://${host}` || origin === `https://${host}`);

    if (!origin || allowedOrigins.includes(origin) || isSameHost || isLocalNetworkOrigin(origin)) {
        return callback(null, { origin: true, credentials: true });
    }
    return callback(new Error('Origin không được phép bởi CORS.'));
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Nạp các file giao diện tĩnh từ thư mục frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Khai báo các tuyến đường API
app.use('/api', apiRoutes);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.use((err, req, res, next) => {
    console.error('[Lỗi Server]:', err);
    res.status(500).json({ success: false, message: 'Đã xảy ra lỗi không xác định trên máy chủ.' });
});

const server = app.listen(PORT, '0.0.0.0', async () => {
    const dbCheck = await checkDatabaseConnection();
    const localUrl = formatUrl('localhost', PORT);
    const lanUrls = getLanUrls(PORT);

    console.log(`\n  ${c.green}●${c.reset} ${c.bold}PHÒNG KHÁM ĐA KHOA HIẾU TÂM${c.reset}\n`);
    console.log(`    ${c.green}➜${c.reset}  ${'Máy tính'.padEnd(13)} ${c.cyan}${localUrl}${c.reset}`);

    lanUrls.forEach((url, index) => {
        const label = index === 0 ? 'Điện thoại' : '';
        console.log(`    ${c.green}➜${c.reset}  ${label.padEnd(13)} ${c.cyan}${url}${c.reset}`);
    });

    if (dbCheck.connected) {
        console.log(`\n  ${c.green}✓${c.reset} ${c.dim}MySQL đã kết nối · Email worker đang chạy${c.reset}\n`);
        try {
            await expirePendingHoldsFromPool(pool);
        } catch (error) {
            console.error('Không thể dọn yêu cầu đặt lịch hết hạn:', error.message);
        }
    } else {
        console.log(`\n  ${c.red}✗${c.reset} MySQL kết nối thất bại: ${dbCheck.error}\n`);
    }

    const expiryTimer = setInterval(async () => {
        try {
            await expirePendingHoldsFromPool(pool);
        } catch (error) {
            console.error('Không thể cập nhật yêu cầu đặt lịch hết hạn:', error.message);
        }
    }, 60 * 1000);
    expiryTimer.unref();

    void dispatchPendingEmails();
    const emailTimer = setInterval(dispatchPendingEmails, 10 * 1000);
    emailTimer.unref();
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n  ${c.red}✗${c.reset} Cổng ${PORT} đang bị chiếm (tắt Apache trong XAMPP/Laragon hoặc tắt phiên Node cũ).\n`);
    } else if (err.code === 'EACCES') {
        console.error(`\n  ${c.red}✗${c.reset} Không đủ quyền mở cổng ${PORT} (mở VS Code hoặc PowerShell bằng Run as Administrator).\n`);
    } else {
        console.error(`\n  ${c.red}✗${c.reset} Lỗi khởi động server:`, err.message);
    }
    process.exit(1);
});