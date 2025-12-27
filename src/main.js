import './style.css';

document.querySelector('#app').innerHTML = `
  <div class="container">
    <header style="text-align: center; margin-bottom: 3rem;">
        <h1 class="glitch-text" data-text="SITE PREVIEW" style="font-size: 3.5rem; letter-spacing: -2px;">SITE PREVIEW</h1>
        <p class="mono text-accent" style="opacity: 0.8;">:: DNS PROPAGATION BYPASS TOOL ::</p>
    </header>

    <div class="card">
        <form id="preview-form">
            <div class="input-group">
                <label for="domain">DOMAIN NAME</label>
                <input type="text" id="domain" placeholder="example.com" required autocomplete="off">
            </div>
            
            <div class="input-group">
                <label for="ip">SERVER IP ADDRESS</label>
                <input type="text" id="ip" placeholder="192.168.1.1" required autocomplete="off">
            </div>

            <button type="submit" class="btn-primary" id="check-btn">
                Check Now
            </button>
        </form>
    </div>

    <div id="result-area" class="terminal-output">
        <div id="terminal-content"></div>
    </div>

    <footer style="text-align: center; margin-top: 4rem; opacity: 0.5; font-size: 0.8rem;" class="mono">
        <p>&copy; 2024 SitePreview Clone. Theme: Tiga Masa.</p>
    </footer>
  </div>
`;

const form = document.querySelector('#preview-form');
const resultArea = document.querySelector('#result-area');
const terminalContent = document.querySelector('#terminal-content');
const btn = document.querySelector('#check-btn');

function typeWriter(element, text, speed = 30) {
    return new Promise(resolve => {
        let i = 0;
        element.innerHTML = '';
        function type() {
            if (i < text.length) {
                element.innerHTML += text.charAt(i);
                i++;
                setTimeout(type, speed);
            } else {
                resolve();
            }
        }
        type();
    });
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const printLog = async (text, type = '') => {
    const line = document.createElement('div');
    line.className = `terminal-line ${type}`;
    terminalContent.appendChild(line);
    // Optional typewriter effect for logs? maybe too slow. Simple fade in is defined in CSS via animation.
    line.innerText = text; // CSS handles fade in
    // Scroll to bottom
    resultArea.scrollTop = resultArea.scrollHeight;
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const domain = document.querySelector('#domain').value.trim();
    const ip = document.querySelector('#ip').value.trim();

    if (!domain || !ip) return;

    // Reset UI
    resultArea.style.display = 'block';
    terminalContent.innerHTML = '';
    btn.disabled = true;
    const originalBtnText = btn.innerText;
    btn.innerText = 'INITIALIZING...';
    btn.style.opacity = '0.7';

    // Open Proxy URL
    const proxyUrl = `http://localhost:3000/preview?domain=${encodeURIComponent(domain)}&ip=${encodeURIComponent(ip)}`;
    window.open(proxyUrl, '_blank');

    // Restore UI immediately (or after a small delay if preferred, but immediate is fine)

    btn.disabled = false;
    btn.innerText = originalBtnText;
    btn.style.opacity = '1';
});
