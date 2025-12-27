import http from 'http';
import https from 'https';
import url from 'url';
import net from 'net';

const PORT = 3000;

// Fungsi: cek apakah IP adalah private/reserved (untuk keamanan)
function isPrivateIP(ip) {
    return /^(10\.|127\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.|0\.0\.0\.0|::1)/.test(ip);
}

// Fungsi: validasi format IP v4
function isValidIPv4(ip) {
    return net.isIPv4(ip);
}

// Fungsi: ambil konten dari target (IP + Host header)
function fetchFromTarget(ip, host, originalUrl, req, res) {
    // Parse path & query dari URL asli
    const parsed = url.parse(originalUrl);
    const path = parsed.path || '/';

    // Tentukan apakah target pakai HTTP atau HTTPS
    // Untuk kesederhanaan, kita asumsikan HTTP dulu
    const isHttps = false; // Kamu bisa tambahkan deteksi nanti
    const client = isHttps ? https : http;

    const options = {
        hostname: ip,
        port: isHttps ? 443 : 80,
        path: path,
        method: req.method,
        headers: {
            ...req.headers,
            Host: host, // 🔑 Ini kuncinya! Spoof header Host
            'X-Forwarded-For': req.connection.remoteAddress,
            Connection: 'close'
        },
        // Penting: jangan redirect otomatis
        rejectUnauthorized: false // abaikan SSL error (untuk dev)
    };

    const proxyReq = client.request(options, (proxyRes) => {
        // Teruskan status & header dari target ke client
        res.writeHead(proxyRes.statusCode, proxyRes.headers);

        // Stream konten dari target ke browser
        proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', (err) => {
        console.error('Proxy error:', err.message);
        res.statusCode = 502;
        res.end('Bad Gateway: Failed to reach target server');
    });

    // Teruskan body (jika ada, misal POST)
    if (req.method === 'POST' || req.method === 'PUT') {
        req.pipe(proxyReq);
    } else {
        proxyReq.end();
    }
}

// Server utama
const server = http.createServer((req, res) => {
    // Aktifkan CORS agar frontend (localhost:5173) bisa akses
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        return res.end();
    }

    // Hanya izinkan route /preview
    if (req.url.startsWith('/preview')) {
        const parsedUrl = url.parse(req.url, true);
        const { domain, ip } = parsedUrl.query;

        // Validasi input
        if (!domain || !ip) {
            res.statusCode = 400;
            return res.end('Missing domain or ip');
        }

        if (!isValidIPv4(ip)) {
            res.statusCode = 400;
            return res.end('Invalid IP address');
        }

        if (isPrivateIP(ip)) {
            res.statusCode = 403;
            return res.end('Access to private networks is blocked');
        }

        console.log(`[PROXY] Requesting ${domain} via ${ip}`);

        // Ambil path asli (misal /preview?domain=x&ip=y → kita ingin / saja)
        // Tapi untuk preview penuh, kita arahkan ke root
        const targetUrl = `http://${ip}/`;

        // Jalankan proxy
        fetchFromTarget(ip, domain, targetUrl, req, res);
    } else {
        res.statusCode = 404;
        res.end('Not Found');
    }
});

server.listen(PORT, () => {
    console.log(`✅ Proxy server berjalan di http://localhost:${PORT}`);
    console.log(`Contoh: http://localhost:3000/preview?domain=example.com&ip=93.184.216.34`);
});
