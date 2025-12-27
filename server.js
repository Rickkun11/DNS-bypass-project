import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import cors from 'cors';

const app = express();
const PORT = 3000;

app.use(cors());

// Security: Block private IP ranges
function isPrivateIP(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return false; // Basic check, real validation is complex but this catches common stuff for now

    // 10.x.x.x
    if (parts[0] === '10') return true;

    // 172.16.x.x - 172.31.x.x
    if (parts[0] === '172' && (parseInt(parts[1], 10) >= 16 && parseInt(parts[1], 10) <= 31)) return true;

    // 192.168.x.x
    if (parts[0] === '192' && parts[1] === '168') return true;

    // 127.x.x.x (Localhost)
    if (parts[0] === '127') return true;

    return false;
}

// Initialize proxy once to avoid memory leaks
const proxyMiddleware = createProxyMiddleware({
    target: 'http://placeholder.local', // Placeholder, replaced by router
    changeOrigin: true,
    pathRewrite: {
        '^/preview': '',
    },
    router: (req) => {
        const { ip } = req.query;
        return ip ? `http://${ip}` : null;
    },
    on: {
        proxyReq: (proxyReq, req, res) => {
            const { domain } = req.query;
            if (domain) {
                proxyReq.setHeader('Host', domain);
                console.log(`[PROXY] Proxied ${req.path} to Host: ${domain}`);
            }
        },
        proxyRes: (proxyRes, req, res) => {
            delete proxyRes.headers['set-cookie'];
        }
    },
    secure: false
});

app.use('/preview', (req, res, next) => {
    const { domain, ip } = req.query;

    if (!domain || !ip) {
        return res.status(400).send('Missing domain or ip query parameters');
    }

    if (isPrivateIP(ip)) {
        console.warn(`[SECURITY] Blocked attempt to access private IP: ${ip}`);
        return res.status(403).send('Access to private networks denied');
    }

    next();
}, proxyMiddleware);

app.listen(PORT, () => {
    console.log(`Proxy running on http://localhost:${PORT}`);
});
