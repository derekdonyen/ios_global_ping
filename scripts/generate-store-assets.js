const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "store-assets");
fs.mkdirSync(outDir, { recursive: true });

const W = 1290;
const H = 2796;

const colors = {
  bg1: "#f7f8fb",
  bg2: "#edf3fa",
  navy: "#123c69",
  ink: "#0e1726",
  muted: "#4d5b70",
  border: "#d8e2f0",
  panel: "#ffffff",
  soft: "#f3f6fa",
  orange: "#d94f30",
  cyan: "#0dc5d8"
};

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function text(x, y, body, size = 28, weight = 700, fill = colors.ink, extra = "") {
  return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" ${extra}>${esc(body)}</text>`;
}

function chip(x, y, code, name, active = false) {
  const fill = active ? colors.navy : "#ffffff";
  const stroke = active ? colors.navy : "#cfd8e6";
  const codeColor = active ? "#ffffff" : "#142033";
  const nameColor = active ? "#dfe9f5" : "#59677a";
  return `
    <g transform="translate(${x} ${y})">
      <rect width="290" height="116" rx="18" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      ${text(28, 48, code, 31, 800, codeColor)}
      ${text(28, 86, name, 22, 500, nameColor)}
    </g>`;
}

function appIcon(x, y, size = 112) {
  const s = size / 112;
  return `
    <g transform="translate(${x} ${y}) scale(${s})">
      <rect width="112" height="112" rx="24" fill="url(#icon)"/>
      <circle cx="56" cy="56" r="31" fill="none" stroke="#63e6f5" stroke-width="4"/>
      <ellipse cx="56" cy="56" rx="42" ry="16" fill="none" stroke="#9df6ff" stroke-width="3" opacity="0.78"/>
      <ellipse cx="56" cy="56" rx="16" ry="42" fill="none" stroke="#9df6ff" stroke-width="3" opacity="0.78"/>
      <path d="M25 74 C76 21 91 43 95 32" fill="none" stroke="#ff8a38" stroke-width="7" stroke-linecap="round"/>
      <circle cx="95" cy="32" r="8" fill="#ff8a38"/>
    </g>`;
}

function phoneCard(inner) {
  return `
    <g transform="translate(74 470)" filter="url(#softShadow)">
      <rect width="1142" height="2080" rx="46" fill="${colors.panel}" stroke="${colors.border}" stroke-width="3"/>
      ${inner}
    </g>`;
}

function frame(headline, subhead, inner) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${colors.bg1}"/>
        <stop offset="1" stop-color="${colors.bg2}"/>
      </linearGradient>
      <linearGradient id="icon" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#0f2944"/>
        <stop offset="0.62" stop-color="${colors.navy}"/>
        <stop offset="1" stop-color="${colors.cyan}"/>
      </linearGradient>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="#14314f" flood-opacity="0.14"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <g font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif">
      ${text(72, 124, headline, 54, 850)}
      ${text(72, 184, subhead, 28, 500, colors.muted)}
      ${inner}
    </g>
  </svg>`;
}

const header = `
  <g transform="translate(52 54)">
    ${appIcon(0, 0)}
    ${text(146, 48, "Global Ping", 48, 850)}
    ${text(146, 92, "Ping, route and AS diagnostics", 25, 500, colors.muted)}
  </g>`;

const screenshot1 = frame(
  "Global network checks",
  "Measure latency from JP, KR, and TW for free.",
  phoneCard(`
    ${header}
    <g transform="translate(52 228)">
      ${text(0, 32, "Mode", 24, 800)}
      <rect y="58" width="500" height="120" rx="18" fill="${colors.navy}"/>
      ${text(28, 105, "Ping", 28, 800, "#ffffff")}
      ${text(28, 146, "Latency and packet loss", 22, 500, "#dfe9f5")}
      <rect x="532" y="58" width="500" height="120" rx="18" fill="#ffffff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(560, 105, "Route / AS", 28, 800)}
      ${text(560, 146, "Hops, ASN, loss and RTT", 22, 500, "#59677a")}
    </g>
    <g transform="translate(52 478)">
      <rect width="1038" height="250" rx="20" fill="#f9fbff" stroke="${colors.border}" stroke-width="3"/>
      ${text(28, 50, "Free countries: JP, KR, TW", 29, 850)}
      ${text(28, 94, "Unlock all country probes with a one-time purchase.", 23, 500, "#59677a")}
      <rect x="28" y="132" width="650" height="80" rx="18" fill="${colors.navy}"/>
      <text x="353" y="184" text-anchor="middle" fill="#ffffff" font-size="27" font-weight="800">Unlock All Countries</text>
      <rect x="704" y="132" width="300" height="80" rx="18" fill="#ffffff" stroke="#cfd8e6" stroke-width="3"/>
      <text x="854" y="184" text-anchor="middle" fill="${colors.navy}" font-size="27" font-weight="800">Restore</text>
    </g>
    <g transform="translate(52 800)">
      ${text(0, 32, "IP or domain", 24, 800)}
      <rect y="58" width="1038" height="78" rx="16" fill="#f9fbff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 108, "8.8.8.8", 30, 500)}
    </g>
    <g transform="translate(52 986)">
      ${text(0, 32, "Country", 24, 800)}
      ${text(900, 32, "Japan", 22, 700, "#53657d")}
      ${chip(0, 58, "JP", "Japan", true)}
      ${chip(324, 58, "KR", "South Korea")}
      ${chip(648, 58, "TW", "Taiwan")}
    </g>
    <g transform="translate(52 1220)">
      ${text(0, 32, "Probe count", 24, 800)}
      <rect y="58" width="1038" height="78" rx="16" fill="#f9fbff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 108, "3", 30, 500)}
      ${text(0, 170, "Maximum 5 probes per measurement.", 21, 500, "#687789")}
      <rect y="236" width="1038" height="88" rx="18" fill="${colors.orange}"/>
      <text x="519" y="293" text-anchor="middle" fill="#ffffff" font-size="29" font-weight="800">Run ping</text>
    </g>
    <g transform="translate(52 1648)">
      ${text(0, 40, "Results", 36, 850)}
      ${text(0, 78, "finished · ping · 8.8.8.8", 22, 500, "#627086")}
      <rect y="116" width="1038" height="266" rx="20" fill="#ffffff" stroke="#dde3ee" stroke-width="3"/>
      ${text(28, 166, "Tokyo, Japan", 27, 850)}
      ${text(28, 204, "Globalping probe · AS2516", 21, 500, "#5d6b7d")}
      ${statCards(28, 234)}
    </g>
  `)
);

function statCards(x, y) {
  return ["AVG|3.6 ms", "MIN|3.1 ms", "MAX|4.2 ms", "LOSS|0%"].map((item, index) => {
    const [label, value] = item.split("|");
    const dx = x + index * 254;
    return `
      <g transform="translate(${dx} ${y})">
        <rect width="230" height="76" rx="16" fill="${colors.soft}"/>
        ${text(18, 28, label, 17, 850, "#69778a")}
        ${text(18, 58, value, 23, 850)}
      </g>`;
  }).join("");
}

const screenshot2 = frame(
  "See every route hop",
  "Trace network paths with AS numbers and RTT.",
  phoneCard(`
    ${header}
    <g transform="translate(52 230)">
      ${text(0, 32, "Mode", 24, 800)}
      <rect y="58" width="500" height="120" rx="18" fill="#ffffff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 105, "Ping", 28, 800)}
      ${text(28, 146, "Latency and packet loss", 22, 500, "#59677a")}
      <rect x="532" y="58" width="500" height="120" rx="18" fill="${colors.navy}"/>
      ${text(560, 105, "Route / AS", 28, 800, "#ffffff")}
      ${text(560, 146, "Hops, ASN, loss and RTT", 22, 500, "#dfe9f5")}
    </g>
    <g transform="translate(52 500)">
      ${text(0, 32, "IP or domain", 24, 800)}
      <rect y="58" width="1038" height="78" rx="16" fill="#f9fbff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 108, "example.com", 30, 500)}
      ${text(0, 190, "Country", 24, 800)}
      ${chip(0, 218, "JP", "Japan", true)}
      ${chip(324, 218, "KR", "South Korea")}
      ${chip(648, 218, "TW", "Taiwan")}
      <rect y="404" width="1038" height="88" rx="18" fill="${colors.orange}"/>
      <text x="519" y="461" text-anchor="middle" fill="#ffffff" font-size="29" font-weight="800">Trace route</text>
    </g>
    <g transform="translate(52 1060)">
      ${text(0, 40, "Route / AS results", 36, 850)}
      ${text(0, 78, "finished · mtr · example.com", 22, 500, "#627086")}
      <rect y="116" width="1038" height="700" rx="20" fill="#ffffff" stroke="#dde3ee" stroke-width="3"/>
      ${text(28, 166, "Tokyo, Japan", 27, 850)}
      ${text(28, 204, "Globalping probe · AS2516", 21, 500, "#5d6b7d")}
      ${hop(28, 260, "1", "192.168.1.1", "AS unknown", "Avg 1.2 ms", "Loss 0%")}
      ${hop(28, 366, "2", "203.0.113.9", "AS2516", "Avg 3.8 ms", "Loss 0%")}
      ${hop(28, 472, "3", "198.51.100.24", "AS6453", "Avg 12.1 ms", "Loss 0%")}
      ${hop(28, 578, "4", "93.184.216.34", "AS15133", "Avg 28.4 ms", "Loss 0%")}
    </g>
  `)
);

function hop(x, y, num, addr, asn, rtt, loss) {
  return `
    <g transform="translate(${x} ${y})">
      <rect width="38" height="38" rx="10" fill="#e9f0f8"/>
      <text x="19" y="27" text-anchor="middle" fill="${colors.navy}" font-size="18" font-weight="850">${num}</text>
      ${text(58, 28, addr, 25, 850)}
      <rect x="58" y="52" width="150" height="42" rx="12" fill="${colors.soft}"/>
      ${text(75, 80, asn, 18, 800, "#425168")}
      <rect x="224" y="52" width="190" height="42" rx="12" fill="${colors.soft}"/>
      ${text(241, 80, rtt, 18, 800, "#425168")}
      <rect x="430" y="52" width="150" height="42" rx="12" fill="${colors.soft}"/>
      ${text(447, 80, loss, 18, 800, "#425168")}
    </g>`;
}

const screenshot3 = frame(
  "Unlock all countries",
  "One purchase opens every available probe location.",
  phoneCard(`
    ${header}
    <g transform="translate(52 238)">
      <rect width="1038" height="150" rx="20" fill="#eefbf4" stroke="#bfe8d0" stroke-width="3"/>
      ${text(28, 56, "All countries unlocked", 31, 850)}
      ${text(28, 102, "Every Globalping country in the app is available.", 23, 500, "#59677a")}
    </g>
    <g transform="translate(52 468)">
      ${text(0, 32, "Country", 24, 800)}
      ${text(850, 32, "Singapore", 22, 700, "#53657d")}
      ${chip(0, 58, "US", "United States")}
      ${chip(324, 58, "JP", "Japan")}
      ${chip(648, 58, "TW", "Taiwan")}
      ${chip(0, 204, "SG", "Singapore", true)}
      ${chip(324, 204, "KR", "South Korea")}
      ${chip(648, 204, "HK", "Hong Kong")}
      ${chip(0, 350, "AU", "Australia")}
      ${chip(324, 350, "DE", "Germany")}
      ${chip(648, 350, "GB", "United Kingdom")}
      ${chip(0, 496, "FR", "France")}
      ${chip(324, 496, "NL", "Netherlands")}
      ${chip(648, 496, "IN", "India")}
    </g>
    <g transform="translate(52 1168)">
      ${text(0, 32, "IP or domain", 24, 800)}
      <rect y="58" width="1038" height="78" rx="16" fill="#f9fbff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 108, "1.1.1.1", 30, 500)}
      ${text(0, 208, "Probe count", 24, 800)}
      <rect y="234" width="1038" height="78" rx="16" fill="#f9fbff" stroke="#cfd8e6" stroke-width="3"/>
      ${text(28, 284, "5", 30, 500)}
      <rect y="380" width="1038" height="88" rx="18" fill="${colors.orange}"/>
      <text x="519" y="437" text-anchor="middle" fill="#ffffff" font-size="29" font-weight="800">Run ping</text>
    </g>
    <g transform="translate(52 1740)">
      ${text(0, 40, "Built for quick checks", 36, 850)}
      <rect y="78" width="1038" height="210" rx="20" fill="${colors.soft}"/>
      ${text(28, 132, "Choose a target, select a country, run the test.", 26, 850)}
      ${text(28, 176, "Use ping for latency or Route / AS for path visibility.", 23, 500, "#59677a")}
      ${text(28, 220, "Probe count is limited to 5 for predictable results.", 23, 500, "#59677a")}
    </g>
  `)
);

const files = [
  ["app-store-01-free-countries.png", screenshot1],
  ["app-store-02-route-as.png", screenshot2],
  ["app-store-03-unlocked-countries.png", screenshot3]
];

async function main() {
  for (const [name, svg] of files) {
    const fullSizeBuffer = await sharp(Buffer.from(svg)).png().toBuffer();
    await sharp(fullSizeBuffer).png().toFile(path.join(outDir, name));
    await sharp(fullSizeBuffer)
      .resize(1242, 2688, { fit: "fill" })
      .png()
      .toFile(path.join(outDir, "iphone-6.5", name));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
