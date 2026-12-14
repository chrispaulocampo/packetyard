// UI only: collects choices, calls the API, and displays what COBOL returns.
const $ = (id) => document.getElementById(id);
const quantities = new Map(); // product code -> text typed by the customer
let products = [];
let category = 'All';
let latest = 0;
let quoted; // last totals COBOL returned // ignores replies that arrive out of date
let timer;

const peso = (value) =>
  '₱' + Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Small drawings for each product (original artwork, fixed text only)
const PICTURES = {
  'SW-24G': '<rect x="10" y="22" width="100" height="28" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="17" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="27" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="37" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="47" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="57" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="67" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="77" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="87" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="97" y="28" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="17" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="27" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="37" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="47" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="57" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="67" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="77" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="87" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="97" y="39" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/>',
  'SW-48P': '<rect x="10" y="14" width="100" height="44" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="17" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="27" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="37" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="47" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="57" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="67" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="77" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="87" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="97" y="21" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="17" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="27" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="37" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="47" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="57" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="67" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="77" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="87" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="97" y="32" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="17" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="27" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="37" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="47" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="57" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="67" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="77" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="87" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="97" y="43" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><path d="M106 25l-4 9h6l-4 9" fill="none" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>',
  'RT-EDGE': '<path d="M30 36V12M90 36V12" fill="none" stroke="#93a3c2" stroke-width="3" stroke-linecap="round"/><rect x="18" y="36" width="84" height="22" rx="6" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><circle cx="30" cy="47" r="2.5" fill="#22d3a6"/><circle cx="40" cy="47" r="2.5" fill="#22d3a6"/><rect x="62" y="44" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="73" y="44" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="84" y="44" width="6" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/>',
  'FW-100': '<path d="M60 8l28 10v18c0 16-12 25-28 29-16-4-28-13-28-29V18z" fill="none" stroke="#22d3a6" stroke-width="2.5" stroke-linecap="round"/><path d="M48 36l9 9 16-18" fill="none" stroke="#22d3a6" stroke-width="2.5" stroke-linecap="round"/>',
  'AP-AX': '<ellipse cx="60" cy="50" rx="34" ry="12" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><circle cx="60" cy="49" r="3" fill="#22d3a6"/><path d="M48 32q12-10 24 0M40 23q20-17 40 0M32 14q28-23 56 0" fill="none" stroke="#22d3a6" stroke-width="2.5" stroke-linecap="round"/>',
  'CB-C6': '<rect x="30" y="14" width="50" height="48" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><path d="M80 38c22 0 8 22 28 18" fill="none" stroke="#22d3a6" stroke-width="3" stroke-linecap="round"/><circle cx="55" cy="38" r="12" fill="#0b1220" stroke="#22d3a6" stroke-width="3"/>',
  'SFP-10G': '<rect x="20" y="25" width="66" height="22" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="86" y="29" width="16" height="14" rx="3" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><path d="M20 30H10v12h10" fill="none" stroke="#93a3c2" stroke-width="2" stroke-linecap="round"/><circle cx="94" cy="36" r="2.5" fill="#22d3a6"/><path d="M32 36h36" fill="none" stroke="#22d3a6" stroke-width="2.5" stroke-linecap="round"/>',
  'PP-24': '<rect x="10" y="20" width="100" height="32" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="18" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="29" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="40" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="51" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="62" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="73" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="84" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="95" y="30" width="8" height="7" rx="1" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><path d="M22 37v14c0 10 14 10 18 12M55 37v24" fill="none" stroke="#22d3a6" stroke-width="2.5" stroke-linecap="round"/>',
  'RK-12U': '<rect x="32" y="6" width="56" height="60" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="39" y="13" width="42" height="9" rx="3" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="39" y="27" width="42" height="9" rx="3" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><rect x="39" y="41" width="42" height="9" rx="3" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><circle cx="76" cy="17.5" r="2" fill="#22d3a6"/><circle cx="76" cy="31.5" r="2" fill="#22d3a6"/><circle cx="76" cy="45.5" r="2" fill="#22d3a6"/>',
  'UPS-1500': '<rect x="14" y="18" width="92" height="38" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><rect x="24" y="27" width="30" height="18" rx="3" fill="#0b1220" stroke="#93a3c2" stroke-width="1.5"/><path d="M39 29l-5 8h9l-5 7" fill="none" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/><circle cx="72" cy="37" r="3" fill="#22d3a6"/><circle cx="84" cy="37" r="3" fill="#22d3a6"/><circle cx="96" cy="37" r="3" fill="#93a3c2"/>',
};
const GENERIC = '<rect x="30" y="20" width="60" height="32" rx="3" fill="#22314f" stroke="#93a3c2" stroke-width="1.5"/><circle cx="60" cy="36" r="5" fill="#22d3a6"/>';

function picture(code) {
  const box = el('div', 'picture');
  box.innerHTML = `<svg viewBox="0 0 120 72" aria-hidden="true">${PICTURES[code] ?? GENERIC}</svg>`;
  return box;
}

// Display-only information. Prices, stock and totals still come from COBOL.
const SPECS = {
  "SW-24G": [
    [
      "Ports",
      "24 × 1G RJ45, 4 × 1G SFP"
    ],
    [
      "Switching capacity",
      "56 Gbps"
    ],
    [
      "Management",
      "Web, CLI, SNMP"
    ],
    [
      "Features",
      "VLAN, LACP, QoS"
    ],
    [
      "Form factor",
      "1U rackmount"
    ]
  ],
  "SW-48P": [
    [
      "Ports",
      "48 × 1G RJ45 PoE+, 4 × 10G SFP+"
    ],
    [
      "Switching capacity",
      "176 Gbps"
    ],
    [
      "PoE",
      "802.3at, up to 30 W per port, 740 W total"
    ],
    [
      "Features",
      "VLAN, LACP, static routing"
    ],
    [
      "Form factor",
      "1U rackmount"
    ]
  ],
  "RT-EDGE": [
    [
      "WAN",
      "2 × 1G RJ45 with failover"
    ],
    [
      "LAN",
      "4 × 1G RJ45"
    ],
    [
      "VPN",
      "IPsec, site-to-site and remote access"
    ],
    [
      "Features",
      "NAT, DHCP, load balancing"
    ]
  ],
  "FW-100": [
    [
      "Ports",
      "8 × 1G RJ45, 2 × 10G SFP+"
    ],
    [
      "Threat protection",
      "Up to 2 Gbps"
    ],
    [
      "Security",
      "IPS, application control, web filtering"
    ],
    [
      "Form factor",
      "1U rackmount"
    ]
  ],
  "AP-AX": [
    [
      "Standard",
      "802.11ax (Wi-Fi 6)"
    ],
    [
      "Bands",
      "2.4 GHz and 5 GHz, 2×2 MU-MIMO"
    ],
    [
      "Maximum link rate",
      "1.8 Gbps combined"
    ],
    [
      "Power",
      "PoE (802.3at)"
    ],
    [
      "Security",
      "WPA3"
    ]
  ],
  "CB-C6": [
    [
      "Type",
      "Cat6 U/UTP, 23 AWG"
    ],
    [
      "Length",
      "305 m"
    ],
    [
      "Bandwidth",
      "250 MHz"
    ],
    [
      "Speed",
      "1G to 100 m; 10G up to 55 m"
    ]
  ],
  "SFP-10G": [
    [
      "Standard",
      "10GBASE-SR"
    ],
    [
      "Wavelength",
      "850 nm"
    ],
    [
      "Connector",
      "Duplex LC, multimode fiber"
    ],
    [
      "Reach",
      "300 m on OM3, 400 m on OM4"
    ]
  ],
  "PP-24": [
    [
      "Ports",
      "24 × RJ45, Cat6"
    ],
    [
      "Termination",
      "110 punch-down, T568A/B"
    ],
    [
      "Form factor",
      "1U, 19-inch"
    ]
  ],
  "RK-12U": [
    [
      "Height",
      "12U, 19-inch"
    ],
    [
      "Depth",
      "450 mm"
    ],
    [
      "Load",
      "Up to 60 kg"
    ],
    [
      "Door",
      "Lockable glass front"
    ]
  ],
  "UPS-1500": [
    [
      "Capacity",
      "1500 VA / 900 W"
    ],
    [
      "Type",
      "Line-interactive, pure sine wave"
    ],
    [
      "Input",
      "230 V"
    ],
    [
      "Form factor",
      "2U rackmount"
    ]
  ]
};

function showSpecs(p) {
  const list = el('dl');
  for (const [name, value] of SPECS[p.code] ?? []) list.append(el('dt', '', name), el('dd', '', value));
  const close = el('button', 'close', 'Close');
  close.onclick = () => $('specs').close();
  $('specs').replaceChildren(
    picture(p.code),
    el('span', 'tag', p.category),
    el('h2', '', p.name),
    el('div', 'price', peso(p.price)),
    el('div', 'stock', p.stock ? `${p.stock} available · ${p.code}` : 'Out of stock'),
    list,
    el('p', 'note', 'Sample specifications for a demo product.'),
    close,
  );
  $('specs').showModal();
}

async function api(url, body) {
  const res = await fetch(url, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json() };
}

const selectedItems = () => [...quantities].map(([code, qty]) => ({ code, qty }));

async function loadProducts() {
  const { ok, data } = await api('/api/products');
  if (!ok) return showMessages(data.errors);
  products = data.products;
  renderFilters();
  renderProducts();
}

function renderFilters() {
  const names = ['All', ...new Set(products.map((p) => p.category))];
  $('filters').replaceChildren(...names.map((name) => {
    const button = el('button', '', name);
    button.setAttribute('aria-pressed', name === category);
    button.onclick = () => { category = name; renderFilters(); renderProducts(); };
    return button;
  }));
}

function renderProducts() {
  const shown = products.filter((p) => category === 'All' || p.category === category);
  $('products').replaceChildren(...shown.map((p) => {
    const card = el('article', quantities.has(p.code) ? 'card selected' : 'card');
    const input = el('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.placeholder = '0';
    input.value = quantities.get(p.code) ?? '';
    input.disabled = p.stock === 0;
    input.oninput = () => {
      const value = input.value.trim();
      if (value === '' || value === '0') quantities.delete(p.code);
      else quantities.set(p.code, value);
      card.classList.toggle('selected', quantities.has(p.code));
      scheduleQuote();
    };
    const view = el('button', 'view', 'View specs');
    view.type = 'button';
    card.onclick = (e) => { if (!e.target.closest('label')) showSpecs(p); };
    const label = el('label', '', 'Quantity');
    label.append(input);
    card.append(
      picture(p.code),
      el('span', 'tag', p.category),
      el('h3', '', p.name),
      el('div', 'price', peso(p.price)),
      el('div', 'stock', p.stock ? `${p.stock} available · ${p.code}` : 'Out of stock'),
      view,
      label,
    );
    return card;
  }));
}

function showMessages(errors = [], success = '') {
  $('messages').replaceChildren(
    ...errors.map((e) => el('p', 'error', e.message)),
    ...(success ? [el('p', 'success', success)] : []),
  );
}

function row(label, value, className = 'row', detail) {
  const node = el('div', className);
  const left = el('span', '', label);
  if (detail) left.append(el('small', '', detail));
  node.append(left, el('span', '', value));
  return node;
}

function renderSummary(s) {
  $('summary').replaceChildren(
    ...s.lines.map((l) => row(l.name, peso(l.total), 'row', `${l.qty} × ${peso(l.price)}`)),
    row('Subtotal', peso(s.subtotal)),
    row(`Discount (${s.discountPercent}%)`, '- ' + peso(s.discount)),
    row('VAT (12%)', peso(s.vat)),
    row('Shipping', peso(s.shipping)),
    row('Total', peso(s.total), 'row total'),
  );
}

function clearSummary() {
  $('summary').replaceChildren(el('p', 'note', 'Enter a quantity to see your total.'));
  $('order').disabled = true;
}

function scheduleQuote() {
  clearTimeout(timer);
  $('order').disabled = true;
  const id = ++latest;
  timer = setTimeout(() => quote(id), 250);
}

async function quote(id) {
  showMessages();
  if (quantities.size === 0) return clearSummary();
  try {
    const { ok, data } = await api('/api/quote', { items: selectedItems() });
    if (id !== latest) return;
    if (!ok) { clearSummary(); return showMessages(data.errors); }
    quoted = data;
    renderSummary(data);
    $('order').disabled = false;
  } catch {
    clearSummary();
    showMessages([{ message: 'Cannot reach the server.' }]);
  }
}

// Clicking the dark area around the window closes it
$('specs').onclick = (e) => { if (e.target === $('specs')) $('specs').close(); };

// Checkout: step 1 shows the QR, step 2 shows the receipt
function totalRows(s) {
  return [
    ...s.lines.map((l) => row(l.name, peso(l.total), 'row', `${l.qty} × ${peso(l.price)}`)),
    row('Subtotal', peso(s.subtotal)),
    row(`Discount (${s.discountPercent}%)`, '- ' + peso(s.discount)),
    row('VAT (12%)', peso(s.vat)),
    row('Shipping', peso(s.shipping)),
    row('Total', peso(s.total), 'row total'),
  ];
}

function showPayment() {
  const qr = el('img', 'qr');
  qr.alt = 'Payment QR code';
  qr.onerror = () => qr.replaceWith(el('p', 'qr-missing', 'No QR yet. Add your image as public/qr.png'));
  qr.src = '/qr';
  const input = el('input', 'ref');
  input.maxLength = 20;
  input.placeholder = 'Reference number';
  const error = el('p', 'error');
  const pay = el('button', 'primary', 'Submit payment reference');
  const back = el('button', 'close', 'Back to store');
  back.onclick = () => $('checkout').close();
  pay.onclick = async () => {
    pay.disabled = true;
    try {
      const { ok, data } = await api('/api/orders', { items: selectedItems(), reference: input.value.trim() });
      if (!ok) {
        error.textContent = data.errors.map((e) => e.message).join('. ');
        pay.disabled = false;
        return;
      }
      showReceipt(data);
      quantities.clear();
      clearSummary();
      await loadProducts();
    } catch {
      error.textContent = 'Cannot reach the server. Check My orders before trying again.';
    }
  };
  $('checkout').replaceChildren(
    el('h2', '', 'Payment'),
    ...totalRows(quoted),
    el('p', 'note demo', 'Class demo: do not send real money.'),
    qr,
    input,
    error,
    pay,
    back,
  );
  $('checkout').showModal();
}

function showReceipt(s) {
  const print = el('button', 'primary', 'Print receipt');
  print.onclick = () => window.print();
  const done = el('button', 'close', 'Done');
  done.onclick = () => $('checkout').close();
  $('checkout').replaceChildren(
    el('h2', '', 'PacketYard receipt'),
    row('Order', `#${s.receipt.number}`),
    row('Date', s.receipt.date),
    row('Payment reference', s.receipt.reference),
    ...totalRows(s),
    el('p', 'note demo', 'Demo receipt, not an official receipt. Payment is not verified.'),
    print,
    done,
  );
}

$('order').onclick = showPayment;

async function showHistory() {
  try {
    const { ok, data } = await api('/api/orders');
    if (!ok) return showMessages(data.errors);
    const close = el('button', 'close', 'Close');
    close.onclick = () => $('history').close();
    const orders = [...data.orders].reverse().map((o) => {
      const box = el('section', 'past');
      box.append(
        el('h3', '', `Order #${o.number} · ${o.date}`),
        ...(o.reference ? [el('p', 'note', `Ref: ${o.reference}`)] : []),
        ...o.items.map((i) => row(`${i.qty} × ${i.name}`, peso(i.total))),
        row('Paid (with discount, VAT, shipping)', peso(o.total), 'row strong'),
      );
      return box;
    });
    $('history').replaceChildren(
      el('h2', '', 'My orders'),
      ...(orders.length ? orders : [el('p', 'note', 'No orders yet.')]),
      row('Orders placed', data.count),
      row('Items bought', data.units),
      row('Grand total', peso(data.spent), 'row total'),
      close,
    );
    $('history').showModal();
  } catch {
    showMessages([{ message: 'Cannot reach the server.' }]);
  }
}

$('history-button').onclick = showHistory;
$('history').onclick = (e) => { if (e.target === $('history')) $('history').close(); };

$('reset').onclick = async () => {
  if (!confirm('Put all stock back to the starting amounts?')) return;
  clearTimeout(timer);
  latest++;
  try {
    const { ok, data } = await api('/api/reset', {});
    if (!ok) return showMessages(data.errors);
    quantities.clear();
    clearSummary();
    showMessages([], 'Stock has been reset.');
    await loadProducts();
  } catch {
    showMessages([{ message: 'Cannot reach the server.' }]);
  }
};

clearSummary();
loadProducts().catch(() => showMessages([{ message: 'Cannot reach the server.' }]));
