// ==================== CONFIG ====================
const API_BASE = 'http://72.60.45.156:5000/api';
let token = localStorage.getItem('token');
const role = localStorage.getItem('role');

if (!token || role !== 'importer') { window.location.href = 'login.html'; }

function clearStoredAuth() {
  ['authSession', 'token', 'username', 'role', 'user'].forEach(function(key) {
    localStorage.removeItem(key);
  });
}

// ==================== GLOBAL STATE ====================
let currentAuctions = [];          // live auctions
let myBids = [];
let myOrders = [];
let myQuotes = [];
let myWatchlist = [];
let myInvoices = [];
let userProfile = {};

// ==================== HELPERS ====================
async function apiFetch(url, options = {}) {
  options.headers = options.headers || {};
  options.headers['Authorization'] = 'Bearer ' + token;
  if (options.body && !(options.body instanceof FormData)) {
    options.headers['Content-Type'] = 'application/json';
    if (typeof options.body !== 'string') {
      options.body = JSON.stringify(options.body);
    }
  } else if (options.body instanceof FormData) {
    delete options.headers['Content-Type'];
  }
  const res = await fetch(API_BASE + url, options);
  if (!res.ok) {
    let errText = 'request failed';
    try { const err = await res.json(); errText = err.message || errText; } catch(e) { /* ignore json parse */ }
    throw new Error(errText);
  }
  return res.json();
}

// improved countdown: clear previous interval to avoid leaks
function startCountdown($element, endTimeISO) {
  if (!endTimeISO) { $element.text('--:--:--'); return; }
  const end = new Date(endTimeISO).getTime();
  if (isNaN(end)) { $element.text('invalid'); return; }

  // clear existing interval if present
  const existing = $element.data('countdownInterval');
  if (existing) clearInterval(existing);

  const interval = setInterval(() => {
    const now = Date.now();
    const diff = end - now;
    if (diff <= 0) {
      clearInterval(interval);
      $element.removeData('countdownInterval');
      $element.text('ENDED').addClass('text-danger');
      return;
    }
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    $element.text(`${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`);
  }, 1000);

  $element.data('countdownInterval', interval);
}

// ==================== GENERIC MODAL HELPER ====================
// helper: show modal (type: 'success' | 'danger' | 'info' | 'warning' )
function showAppModal(title, body, type = 'info', footerHtml = '') {
  const titleEl = $('#appModalTitle');
  const bodyEl = $('#appModalBody');
  const footerEl = $('#appModalFooter');
  const iconWrap = $('#appModalIcon');
  const iconEl = $('#appModalIconSymbol');
  const contentEl = $('#appModalContent');

  const tone = {
    success: { titleClass: 'text-success', iconClass: 'is-success', icon: 'fa-check' },
    danger: { titleClass: 'text-danger', iconClass: 'is-danger', icon: 'fa-times' },
    warning: { titleClass: 'text-warning', iconClass: 'is-warning', icon: 'fa-exclamation' },
    info: { titleClass: 'text-info', iconClass: 'is-info', icon: 'fa-info' }
  }[type] || { titleClass: 'text-info', iconClass: 'is-info', icon: 'fa-info' };

  titleEl.attr('class', 'mb-2 ' + tone.titleClass).text(title || 'Notice');
  bodyEl.html(escHtml(typeof body === 'string' ? body : JSON.stringify(body || {})).replace(/\n/g, '<br>'));
  iconWrap.attr('class', 'app-feedback-icon ' + tone.iconClass);
  iconEl.attr('class', 'fa ' + tone.icon);
  contentEl.removeClass('tone-success tone-danger tone-warning tone-info').addClass('tone-' + type);
  if (footerHtml) footerEl.html(footerHtml);
  else footerEl.html('<button type="button" class="btn btn-app-feedback-close btn-sm" data-dismiss="modal">Close</button>');

  $('#appModal').modal('show');
}

function importerDocumentTypeLabel(type) {
  const labels = {
    business_license: 'Business License',
    company_registration: 'Company Registration',
    tax_certificate: 'Tax Certificate'
  };
  return labels[type] || type || 'Document';
}

function importerDocumentStatusMeta(status) {
  if (status === 'approved') return { badge: 'success', icon: 'fa-check-circle text-success', stepClass: 'completed', label: 'Approved' };
  if (status === 'rejected') return { badge: 'danger', icon: 'fa-times-circle text-danger', stepClass: 'pending', label: 'Rejected' };
  if (status === 'pending') return { badge: 'warning', icon: 'fa-clock text-warning', stepClass: 'pending', label: 'Pending Review' };
  return { badge: 'secondary', icon: 'fa-file text-muted', stepClass: 'pending', label: 'Pending Upload' };
}

function importerDocumentLink(fileName) {
  if (!fileName) return '';
  return '/uploads/importer-documents/' + encodeURIComponent(fileName);
}

// ==================== SECTION LOADERS ====================
async function loadDashboard() {
  try {
    const [bids, orders, quotes] = await Promise.all([
      apiFetch('/bids/mine'), apiFetch('/orders/mine'), apiFetch('/quotes/mine')
    ]);
    const activeBids = bids.filter(b => new Date(b.end_time) > new Date());
    const leading = activeBids.filter(b => parseFloat(b.amount) === parseFloat(b.current_price)).length;
    const pendingQuotes = quotes.filter(q => q.status === 'pending').length;
    const totalBidValue = activeBids.reduce((sum, b) => sum + (parseFloat(b.amount) * parseInt(b.quantity || 0)), 0);

    document.getElementById('dashboard-stats').innerHTML = `
      <div class="col-md-3"><div class="dashboard-card text-center"><div class="stat-number text-primary">${activeBids.length}</div><div class="stat-label">Active Bids</div></div></div>
      <div class="col-md-3"><div class="dashboard-card text-center"><div class="stat-number text-success">${leading}</div><div class="stat-label">Leading Bids</div></div></div>
      <div class="col-md-3"><div class="dashboard-card text-center"><div class="stat-number text-warning">${pendingQuotes}</div><div class="stat-label">Pending Quotes</div></div></div>
      <div class="col-md-3"><div class="dashboard-card text-center"><div class="stat-number text-info">$${totalBidValue.toFixed(2)}</div><div class="stat-label">Total Bid Value</div></div></div>
    `;

    // recent activity (last 3 bids)
    let recentHtml = '<div class="dashboard-card"><h5>Recent Auction Activity</h5>';
    bids.slice(0,3).forEach(b => {
      const statusClass = parseFloat(b.amount) === parseFloat(b.current_price) ? 'status-leading' : 'status-outbid';
      recentHtml += `
        <div class="auction-card"><div class="d-flex justify-content-between align-items-start">
          <div><h6>${b.product_title || 'Product'}</h6>
          <p class="mb-1"><strong>Your Bid:</strong> $${b.amount}/kg</p>
          <p class="mb-1"><strong>Status:</strong> <span class="bid-status ${statusClass}">${statusClass === 'status-leading' ? 'Leading' : 'Outbid'}</span></p>
          <small class="text-muted">Ends in: <span class="countdown-timer" data-end="${b.end_time}">--:--:--</span></small></div>
          <div><button class="btn btn-sm bid-btn" onclick="showBidModal('${b.auction_id}')">Increase Bid</button></div>
        </div></div>
      `;
    });
    recentHtml += '</div>';
    document.getElementById('dashboard-recent-activity').innerHTML = recentHtml;

    document.getElementById('dashboard-quick').innerHTML = `
      <div class="dashboard-card"><h5>Quick Stats</h5><div class="row text-center">
        <div class="col-6"><div class="border rounded p-2"><div class="h6 mb-0">${((leading/activeBids.length)*100 || 0).toFixed(0)}%</div><small>Win Rate</small></div></div>
        <div class="col-6"><div class="border rounded p-2"><div class="h6 mb-0">${orders.filter(o => o.auction_id).length}</div><small>Total Wins</small></div></div>
      </div></div>
    `;
    $('.countdown-timer').each((i,el) => startCountdown($(el), $(el).data('end')));
  } catch (e) {
    console.error('dashboard error', e);
    showAppModal('Error', 'Failed to load dashboard: ' + (e.message || ''), 'danger');
  }
}

async function loadLiveAuctions() {
  try {
    const auctions = await apiFetch('/auctions');
    currentAuctions = (auctions || []).filter(a => {
      const endTime = new Date(a.end_time).getTime();
      return !Number.isNaN(endTime) && endTime > Date.now();
    });
    const grid = document.getElementById('auctionsGrid');
    grid.innerHTML = '';
    if (!currentAuctions.length) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="dashboard-card text-center py-4">
            <p class="text-muted mb-0">No live auctions available right now.</p>
          </div>
        </div>
      `;
      return;
    }
    currentAuctions.forEach(a => {
      grid.innerHTML += `
        <div class="col-md-6">
          <div class="auction-card">
            <div class="d-flex justify-content-between align-items-start mb-3"><h5>${a.title}</h5><span class="auction-badge">LIVE</span></div>
            <div class="row mb-3"><div class="col-6"><small>Quantity</small><div class="quantity-badge d-inline-block ml-1">${a.quantity || '?'} kg</div></div><div class="col-6 text-right"><i class="fa fa-users"></i> ${a.bidder_count || 0}</div></div>
            <div class="bid-info p-3 mb-3 rounded"><div class="current-bid text-center">$${a.current_price}/kg</div><small class="d-block text-center">Current Bid</small><div class="countdown-timer text-center mt-2" data-end="${a.end_time}">--:--:--</div></div>
            <div class="d-flex gap-2">
              <button class="btn bid-btn flex-fill" onclick="showBidModal('${a.id}')"><i class="fa fa-gavel"></i> Place Bid</button>
              <a class="btn btn-outline-secondary" href="auction-details.html?auctionId=${encodeURIComponent(a.id)}"><i class="fa fa-eye"></i> Watch</a>
            </div>
            <small class="d-block text-center mt-2">Min increment: $${a.min_increment || 0.05}/kg</small>
          </div>
        </div>
      `;
    });
    $('.countdown-timer').each((i,el) => startCountdown($(el), $(el).data('end')));
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load live auctions: ' + (e.message || ''), 'danger');
  }
}

async function loadMyBids() {
  try {
    myBids = await apiFetch('/bids/mine');
    let html = '<table class="table table-striped"><thead><tr><th>Product</th><th>My Bid</th><th>Current</th><th>Status</th><th>Time Left</th><th>Actions</th></tr></thead><tbody>';
    myBids.forEach(b => {
      const status = parseFloat(b.amount) === parseFloat(b.current_price) ? 'leading' : 'outbid';
      html += `<tr><td><strong>${b.product_title}</strong><br><small>${b.quantity || ''} kg</small></td><td>$${b.amount}</td><td>$${b.current_price}</td><td><span class="bid-status status-${status}">${status}</span></td><td class="countdown-timer" data-end="${b.end_time}">--:--:--</td><td><button class="btn btn-sm bid-btn" onclick="showBidModal('${b.auction_id}')">Rebid</button></td></tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('myBidsTable').innerHTML = html;
    $('.countdown-timer').each((i,el) => startCountdown($(el), $(el).data('end')));
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load your bids: ' + (e.message || ''), 'danger');
  }
}

async function loadWonAuctions() {
  try {
    const orders = await apiFetch('/orders/mine');
    const won = orders.filter(o => o.auction_id);
    if (!won.length) {
      document.getElementById('wonAuctionsTable').innerHTML = '<div class="text-center text-muted py-3">No won auction orders yet</div>';
      return;
    }
    let html = '<table class="table table-striped"><thead><tr><th>Product</th><th>Order Ref</th><th>Total</th><th>Won Date</th><th>Status</th></tr></thead><tbody>';
    won.forEach(o => {
      html += `<tr><td><strong>${o.product_title || 'Auction Order'}</strong></td><td>${o.order_ref || o.id}</td><td>$${o.amount}</td><td>${o.created_at?.slice(0,10)}</td><td><span class="badge badge-${o.status==='delivered'?'success':o.status==='shipped'?'primary':'warning'}">${o.status || 'pending'}</span></td></tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('wonAuctionsTable').innerHTML = html;
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load won auctions: ' + (e.message || ''), 'danger');
  }
}

async function loadQuoteRequests() {
  try {
    myQuotes = await apiFetch('/quotes/mine');
    let html = '<table class="table table-striped"><thead><tr><th>Product</th><th>Quantity</th><th>Supplier</th><th>Requested</th><th>Status</th><th>Quote</th></tr></thead><tbody>';
    myQuotes.forEach(q => {
      html += `<tr><td>${q.product_title || '—'}</td><td>${q.quantity || ''} kg</td><td>${q.supplier || ''}</td><td>${q.created_at?.slice(0,10)}</td><td><span class="quote-badge" style="background:${q.status==='pending'?'#9b59b6':'#27ae60'}">${q.status}</span></td><td>${q.quote_price || '—'}</td></tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('quoteRequestsTable').innerHTML = html;
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load quote requests: ' + (e.message || ''), 'danger');
  }
}

async function loadWatchlist() {
  try {
    myWatchlist = await apiFetch('/watchlist/mine');
    const grid = document.getElementById('watchlistGrid');
    grid.innerHTML = '';
    myWatchlist.forEach(w => {
      grid.innerHTML += `
        <div class="col-md-6"><div class="auction-card"><h5>${w.product_title}</h5><div class="current-bid text-center">$${w.current_price}/kg</div><div class="countdown-timer text-center mb-3" data-end="${w.end_time}">--:--:--</div><button class="btn bid-btn btn-block" onclick="showBidModal('${w.auction_id}')">Place Bid</button></div></div>
      `;
    });
    $('.countdown-timer').each((i,el) => startCountdown($(el), $(el).data('end')));
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load watchlist: ' + (e.message || ''), 'danger');
  }
}

async function loadOrderTracking() {
  try {
    myOrders = await apiFetch('/orders/mine');
    let html = '';
    myOrders.forEach(o => {
      const progress = o.progress || 0;
      const stepClass = (step) => progress >= step ? 'completed' : (progress >= step-25 ? 'current' : 'pending');
      const deliverBtn = o.status === 'shipped'
        ? `<button class="btn btn-sm btn-success mt-2" onclick="importerConfirmDelivery(${o.id})"><i class="fa fa-check"></i> Confirm Delivery</button>`
        : '';
      html += `
        <div class="order-item mb-4 p-3 border rounded">
          <div class="d-flex justify-content-between align-items-start"><div><h5>Order #${o.order_ref || o.id}</h5><p>${o.product_title} - ${o.quantity}kg</p><p><strong>Total: $${o.amount}</strong></p>${deliverBtn}</div><span class="badge badge-${o.status==='delivered'?'success':o.status==='shipped'?'primary':'warning'}">${o.status}</span></div>
          <div class="tracking-progress"><div class="progress mb-3 mt-2" style="height:8px;"><div class="progress-bar bg-success" style="width:${progress}%"></div></div>
          <div class="d-flex justify-content-between text-center">
            <div class="step ${stepClass(25)}"><i class="fa fa-check-circle"></i><small>Confirmed</small></div>
            <div class="step ${stepClass(50)}"><i class="fa fa-cog"></i><small>Processing</small></div>
            <div class="step ${stepClass(75)}"><i class="fa fa-ship"></i><small>Shipped</small></div>
            <div class="step ${stepClass(100)}"><i class="fa fa-home"></i><small>Delivered</small></div>
          </div></div>
        </div>`;
    });
    document.getElementById('orderTrackingList').innerHTML = html;
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load order tracking: ' + (e.message || ''), 'danger');
  }
}

async function importerConfirmDelivery(orderId) {
  if (!confirm('Confirm that you received this order?')) return;
  try {
    await apiFetch(`/orders/${orderId}/deliver`, { method: 'PUT' });
    showAppModal('Success', 'Delivery confirmed. Thank you!', 'success');
    loadOrderTracking();
  } catch (err) {
    showAppModal('Error', 'Failed to confirm delivery: ' + (err.message || ''), 'danger');
  }
}

async function loadInvoices() {
  try {

    myInvoices = await apiFetch('/invoices/mine');

    let html = `
    <table class="table table-striped">
    <thead>
      <tr>
        <th>Invoice #</th>
        <th>Order</th>
        <th>Product</th>
        <th>Amount</th>
        <th>Due</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
    `;

    let totalPaid = 0;
    let totalPending = 0;

    myInvoices.forEach(i => {

      const amount = parseFloat(i.amount || 0);

      if (i.status === 'paid') {
        totalPaid += amount;
      } else {
        totalPending += amount;
      }

      html += `
      <tr>
        <td>${i.invoice_ref}</td>
        <td>${i.order_ref}</td>
        <td>${i.product_title}</td>
        <td>$${amount.toFixed(2)}</td>
        <td>${i.due_date}</td>
        <td>
          <span class="badge badge-${i.status === 'paid' ? 'success' : 'warning'}">
            ${i.status}
          </span>
        </td>
        <td>
          <button class="btn btn-sm btn-outline-primary"
            onclick="showInvoice('${i.id}')">
            View
          </button>
        </td>
      </tr>
      `;
    });

    html += `</tbody></table>`;

    document.getElementById('invoicesTable').innerHTML = html;

    document.getElementById('invoiceStats').innerHTML = `
      <div class="col-md-3">
        <div class="dashboard-card text-center">
          <div class="stat-number text-success">$${totalPaid.toFixed(2)}</div>
          <div>Total Paid</div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="dashboard-card text-center">
          <div class="stat-number text-warning">$${totalPending.toFixed(2)}</div>
          <div>Pending</div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="dashboard-card text-center">
          <div class="stat-number text-info">$${(totalPaid + totalPending).toFixed(2)}</div>
          <div>Total Volume</div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="dashboard-card text-center">
          <div class="stat-number text-primary">${myInvoices.length}</div>
          <div>Total Invoices</div>
        </div>
      </div>
    `;

  } catch (e) {

    console.error(e);

    showAppModal(
      'Error',
      'Failed to load invoices: ' + (e.message || ''),
      'danger'
    );
  }
}

// === new function to add below (or anywhere after helpers) ===
window.showInvoice = async (invoiceId) => {
  if (!invoiceId) {
    showAppModal('Error', 'Invoice identifier missing', 'danger');
    return;
  }

  // try two common endpoint patterns: /invoices/:id and /invoices/ref/:invoice_ref
  // adjust if your API expects different path (e.g., /invoices/by-ref/:ref)
  const tryPaths = [
    `/invoices/${invoiceId}`,
    `/invoices/by-ref/${invoiceId}`,
    `/invoices/ref/${invoiceId}`
  ];

  let invoice = null;
  for (let p of tryPaths) {
    try {
      invoice = await apiFetch(p);
      if (invoice) break;
    } catch (err) {
      // ignore and try next
      // console.warn('try path', p, 'failed', err.message);
    }
  }

  if (!invoice) {
    showAppModal('Not found', 'Could not load invoice details. Check console for errors or verify backend route.', 'danger');
    return;
  }

  // build invoice html
  const items = invoice.items || invoice.line_items || [];
  let itemsHtml = '';
  if (items.length) {
    itemsHtml += `<table class="table table-sm"><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Price</th><th>Total</th></tr></thead><tbody>`;
    items.forEach(it => {
      const qty = it.quantity || it.qty || 1;
      const unit = it.unit || 'kg';
      const price = parseFloat(it.unit_price || it.price || it.amount || 0);
      itemsHtml += `<tr><td>${it.title || it.description || '—'}</td><td>${qty}</td><td>${unit}</td><td>$${price.toFixed(2)}</td><td>$${(qty * price).toFixed(2)}</td></tr>`;
    });
    itemsHtml += `</tbody></table>`;
  } else {
    itemsHtml = `<p class="text-muted">No line items available.</p>`;
  }

  const html = `
    <div>
      <div class="d-flex justify-content-between mb-3">
        <div>
          <h5>Invoice ${invoice.invoice_ref || invoice.id}</h5>
          <small>Order: ${invoice.order_ref || '—'}</small><br>
          <small>Issued: ${invoice.created_at?.slice(0,10) || invoice.date || '—'}</small>
        </div>
        <div class="text-right">
          <strong>Total: $${parseFloat(invoice.amount || 0).toFixed(2)}</strong><br>
          <small>Due: ${invoice.due_date || '—'}</small><br>
          <small>Status: <span class="badge badge-${invoice.status === 'paid' ? 'success' : 'warning'}">${invoice.status}</span></small>
        </div>
      </div>
      <div class="mb-3">${itemsHtml}</div>
      <div>
        <p><strong>Billing To:</strong><br>${invoice.billing_name || invoice.customer_name || '—'}<br>${invoice.billing_address || invoice.customer_address || ''}</p>
        <p><strong>Notes:</strong><br>${invoice.notes || '—'}</p>
      </div>
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary btn-sm" data-dismiss="modal">Close</button>
    ${invoice.status !== 'paid' ? `<button class="btn btn-primary btn-sm" onclick="payInvoice('${invoiceId}')">Pay Invoice</button>` : ''}
    <button class="btn btn-outline-dark btn-sm" onclick="window.print();">Print</button>
  `;

  showAppModal('Invoice Details', html, 'info', footer);
};
window.showInvoice = async (invoiceId) => {

  try {

    const invoice = await apiFetch('/invoices/' + invoiceId);

    const html = `
      <p><strong>Invoice:</strong> ${invoice.invoice_ref}</p>
      <p><strong>Order:</strong> ${invoice.order_ref}</p>
      <p><strong>Product:</strong> ${invoice.product_title}</p>
      <p><strong>Amount:</strong> $${invoice.amount}</p>
      <p><strong>Status:</strong> ${invoice.status}</p>
      <p><strong>Due Date:</strong> ${invoice.due_date}</p>
    `;

    showAppModal('Invoice Details', html);

  } catch (e) {

    console.error(e);

    showAppModal(
      'Error',
      'Could not load invoice details',
      'danger'
    );

  }
};

// optional: implement a simple payInvoice handler (calls backend) 
window.payInvoice = async (invoiceId) => {
  try {
    await apiFetch(`/invoices/${invoiceId}/pay`, { method: 'POST' });
    showAppModal('Success', 'Payment initiated or marked paid.', 'success', '<button class="btn btn-sm btn-secondary" data-dismiss="modal">Close</button>');
    // refresh invoices view
    if ($('#invoices').hasClass('active')) loadInvoices();
  } catch (err) {
    showAppModal('Error', 'Failed to pay invoice: ' + (err.message || ''), 'danger');
  }
};

async function loadProfile() {
  try {
    const [user, docsData] = await Promise.all([
      apiFetch('/users/me'),
      apiFetch('/importer/profile/documents')
    ]);
    userProfile = user;
    const documents = docsData.documents || [];
    const requiredTypes = docsData.requiredTypes || ['business_license', 'company_registration', 'tax_certificate'];
    const documentsByType = {};

    documents.forEach(function(doc) {
      documentsByType[doc.type] = doc;
    });

    const verificationSteps = requiredTypes.map(function(type) {
      const doc = documentsByType[type];
      const meta = importerDocumentStatusMeta(doc && doc.status);
      const helperText = doc
        ? meta.label
        : 'Pending upload';

      return `
        <div class="verification-step ${meta.stepClass}">
          <i class="fa ${meta.icon}"></i>
          <div class="verification-step-copy">
            <strong>${importerDocumentTypeLabel(type)}</strong>
            <small class="d-block text-muted">${helperText}</small>
          </div>
        </div>
      `;
    }).join('');

    const uploadedDocumentsRows = documents.map(function(doc) {
      const meta = importerDocumentStatusMeta(doc.status);
      return `
        <tr>
          <td>${importerDocumentTypeLabel(doc.type)}</td>
          <td><span class="badge badge-${meta.badge}">${meta.label}</span></td>
          <td>${doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '—'}</td>
          <td>${doc.file ? `<a href="${importerDocumentLink(doc.file)}" target="_blank">View file</a>` : '—'}</td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="4" class="text-center text-muted">No documents uploaded yet</td></tr>';

    document.getElementById('profileContainer').innerHTML = `
      <div class="col-md-8">
        <div class="dashboard-card mb-4">
          <div class="row">
            <div class="col-md-6 mb-3 mb-md-0">
              <label>Company Name</label>
              <p class="mb-0">${escHtml(userProfile.companyName || userProfile.businessName || userProfile.username || '—')}</p>
            </div>
            <div class="col-md-6">
              <label>Contact</label>
              <p class="mb-0">${escHtml(userProfile.email || '—')}</p>
            </div>
          </div>
          <div class="row mt-3">
            <div class="col-md-6 mb-3 mb-md-0">
              <label>Import License</label>
              <p class="mb-0">${escHtml(userProfile.importLicenseNumber || '—')}</p>
            </div>
            <div class="col-md-6">
              <label>Countries Of Interest</label>
              <p class="mb-0">${escHtml(userProfile.countriesOfInterest || '—')}</p>
            </div>
          </div>
        </div>
        <div class="dashboard-card mb-4">
          <h5>Verification Status</h5>
          <div class="verification-steps">
            <div class="verification-step completed">
              <i class="fa fa-check-circle text-success"></i>
              <div class="verification-step-copy">
                <strong>Basic Information</strong>
                <small class="d-block text-muted">Profile information saved</small>
              </div>
            </div>
            ${verificationSteps}
          </div>
        </div>
        <div class="dashboard-card">
          <h5>Uploaded Documents</h5>
          <div class="table-responsive">
            <table class="table table-sm table-striped mb-0">
              <thead>
                <tr><th>Document Type</th><th>Status</th><th>Uploaded</th><th>File</th></tr>
              </thead>
              <tbody>${uploadedDocumentsRows}</tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="dashboard-card importer-upload-card">
          <h5>Required Documents</h5>
          <p class="text-muted small mb-3">Upload the required company papers here. Re-uploading the same type will replace the old file and reset it to pending review.</p>
          <div class="form-group">
            <label>Document Type</label>
            <select class="form-control" id="importerDocType">
              <option value="business_license">Business License</option>
              <option value="company_registration">Company Registration</option>
              <option value="tax_certificate">Tax Certificate</option>
            </select>
          </div>
          <div class="form-group">
            <label>Choose File</label>
            <input type="file" class="form-control-file" id="importerDocFile" accept=".pdf,.jpg,.jpeg,.png,.webp">
          </div>
          <button class="btn btn-success btn-block" onclick="uploadImporterDocument()">
            <i class="fa fa-upload"></i> Upload Document
          </button>
        </div>
      </div>
    `;
  } catch (e) {
    console.error(e);
    showAppModal('Error', 'Failed to load profile: ' + (e.message || ''), 'danger');
  }
}

window.uploadImporterDocument = async () => {
  const typeInput = document.getElementById('importerDocType');
  const fileInput = document.getElementById('importerDocFile');

  if (!typeInput || !fileInput || !fileInput.files || !fileInput.files[0]) {
    showAppModal('Missing File', 'Please choose a document file first.', 'warning');
    return;
  }

  try {
    const formData = new FormData();
    formData.append('type', typeInput.value);
    formData.append('document', fileInput.files[0]);

    await apiFetch('/importer/profile/documents', {
      method: 'POST',
      body: formData
    });

    fileInput.value = '';
    showAppModal('Document Uploaded', 'Document uploaded successfully and sent for review.', 'success');
    await loadProfile();
  } catch (err) {
    showAppModal('Upload Failed', err.message || 'Upload failed', 'danger');
  }
};

// ==================== ACTIONS ====================
window.showBidModal = async (auctionId) => {
let auction = currentAuctions.find(a => a.id == auctionId);

if (!auction) {
   try {
      auction = await apiFetch('/auctions/' + auctionId);
   } catch(e){
      showAppModal('Error','Auction not found','danger');
      return;
   }
}
  $('#bidModalContent').html(`
    <h4>${auction.title}</h4><p class="text-muted">${auction.quantity || ''} kg</p>
    <div class="current-bid mb-3">Current Bid: $${auction.current_price}/kg</div>
    <div class="form-group"><label>Your Bid ($/kg)</label><input type="number" id="bidAmount" class="form-control" value="${parseFloat(auction.current_price)+0.05}" step="${auction.min_increment || 0.05}" min="${parseFloat(auction.current_price)+0.05}"></div>
    <button class="btn btn-warning btn-lg" onclick="placeBid('${auctionId}')">Place Bid</button>
  `);
  $('#bidModal').modal('show');
};

window.placeBid = async (auctionId) => {
  const amount = $('#bidAmount').val();
  try {
    await apiFetch('/auctions/bid', { method: 'POST', body: JSON.stringify({ auction_id: auctionId, bid_amount: amount }) });
    showAppModal('Success', 'Bid placed successfully!', 'success', '<button class="btn btn-primary btn-sm" data-dismiss="modal">OK</button>');
    $('#bidModal').modal('hide');
    await Promise.all([loadLiveAuctions(), loadMyBids(), loadDashboard()]);
  } catch (e) {
    showAppModal('Error', e.message || 'Request failed', 'danger');
  }
};

window.toggleWatchlist = async (auctionId) => {
  try {
    await apiFetch('/auctions/watch', { method: 'POST', body: JSON.stringify({ auction_id: auctionId }) });
    showAppModal('Watchlist', 'Added to watchlist', 'success');
    loadWatchlist();
  } catch (e) {
    showAppModal('Error', e.message || 'Request failed', 'danger');
  }
};

window.showQuoteModal = async (auctionId) => {
  // Find auction data (either from currentAuctions or fetch)
  let auction = currentAuctions.find(a => a.id == auctionId);
  if (!auction) {
    try {
      auction = await apiFetch(`/auctions/${auctionId}`);
    } catch (e) {
      showAppModal('Error', 'Could not load auction details: ' + (e.message || ''), 'danger');
      return;
    }
  }

  const modalContent = `
    <div class="row">
      <div class="col-md-6">
        <h4>${auction.title}</h4>
        <p class="text-muted">Request a custom quote for larger quantities or special requirements</p>
        <div class="product-info p-3 rounded mb-3 bg-light">
          <h6>Product Specifications</h6>
          <p><strong>Current Auction:</strong> ${auction.quantity || '?'} kg</p>
          <p><strong>Current Price:</strong> $${auction.current_price}/kg</p>
          <p><strong>Supplier:</strong> ${auction.supplier || 'N/A'}</p>
        </div>
      </div>
      <div class="col-md-6">
        <form id="quoteRequestForm">
          <input type="hidden" id="quoteAuctionId" value="${auction.id}">
          <div class="form-group">
            <label>Required Quantity *</label>
            <div class="input-group">
              <input type="number" class="form-control" id="quoteQuantity" value="${auction.quantity || 1000}" min="500" step="100" required>
              <div class="input-group-append"><span class="input-group-text">kg</span></div>
            </div>
          </div>
          <div class="form-group">
            <label>Delivery Timeline *</label>
            <select class="form-control" id="deliveryTimeline" required>
              <option value="urgent">Urgent (1-2 weeks)</option>
              <option value="standard" selected>Standard (3-4 weeks)</option>
              <option value="flexible">Flexible (5-8 weeks)</option>
              <option value="custom">Custom Date</option>
            </select>
          </div>
          <div class="form-group" id="customDateGroup" style="display: none;">
            <label>Custom Delivery Date</label>
            <input type="date" class="form-control" id="customDeliveryDate">
          </div>
          <div class="form-group">
            <label>Destination Port *</label>
            <select class="form-control" id="destinationPort" required>
              <option value="">Select Port</option>
              <option value="rotterdam">Rotterdam, Netherlands</option>
              <option value="hamburg">Hamburg, Germany</option>
              <option value="antwerp">Antwerp, Belgium</option>
              <option value="felixstowe">Felixstowe, UK</option>
              <option value="barcelona">Barcelona, Spain</option>
              <option value="genoa">Genoa, Italy</option>
              <option value="other">Other (specify in notes)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Packaging Preferences</label>
            <select class="form-control" id="packagingType">
              <option value="standard">Standard (10kg cartons)</option>
              <option value="bulk">Bulk (500kg bags)</option>
              <option value="custom">Custom Packaging</option>
            </select>
          </div>
          <div class="form-group">
            <label>Special Requirements & Notes</label>
            <textarea class="form-control" id="specialRequirements" rows="2" placeholder="Any special requirements..."></textarea>
          </div>
          <div class="form-group">
            <label>Target Price Range (Optional)</label>
            <div class="row">
              <div class="col-6"><input type="number" class="form-control" placeholder="Min $" step="0.05" id="targetMinPrice"></div>
              <div class="col-6"><input type="number" class="form-control" placeholder="Max $" step="0.05" id="targetMaxPrice"></div>
            </div>
          </div>
          <div class="alert alert-info small">
            <i class="fa fa-info-circle"></i> Supplier will respond within 24-48 hours.
          </div>
          <div class="d-grid gap-2">
            <button type="button" class="btn btn-warning btn-lg" onclick="submitQuoteRequest()">
              <i class="fa fa-paper-plane"></i> Send Quote Request
            </button>
          </div>
        </form>
      </div>
    </div>
  `;

  $('#quoteModalContent').html(modalContent);
  // Show/hide custom date field
  $('#deliveryTimeline').off('change').on('change', function() {
    if ($(this).val() === 'custom') $('#customDateGroup').show();
    else $('#customDateGroup').hide();
  });
  $('#quoteModal').modal('show');
};

window.showNewQuoteModal = () => {
  const modalContent = `
    <div class="alert alert-info">
      <i class="fa fa-info-circle"></i> Create a new custom quote request for products not available in current auctions.
    </div>
    <form id="newQuoteForm">
      <div class="row">
        <div class="col-md-6">
          <div class="form-group">
            <label>Product Category *</label>
            <select class="form-control" id="newProductCategory" required>
              <option value="">Select Category</option>
              <option value="vegetables">Vegetables</option>
              <option value="fruits">Fruits</option>
              <option value="dates">Dates & Specialties</option>
              <option value="frozen">Frozen Products</option>
              <option value="grains">Grains & Legumes</option>
            </select>
          </div>
        </div>
        <div class="col-md-6">
          <div class="form-group">
            <label>Specific Product *</label>
            <input type="text" class="form-control" id="newProductTitle" placeholder="e.g., Organic Strawberries" required>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Product Description & Specifications</label>
        <textarea class="form-control" id="newProductDescription" rows="2" placeholder="Describe the product, quality requirements..."></textarea>
      </div>
      <div class="row">
        <div class="col-md-4">
          <div class="form-group">
            <label>Required Quantity *</label>
            <div class="input-group">
              <input type="number" class="form-control" id="newQuantity" min="100" required>
              <div class="input-group-append"><span class="input-group-text">kg</span></div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="form-group">
            <label>Target Price Range</label>
            <input type="text" class="form-control" id="newTargetPrice" placeholder="e.g., $2.50 - $3.00/kg">
          </div>
        </div>
        <div class="col-md-4">
          <div class="form-group">
            <label>Delivery Deadline</label>
            <input type="date" class="form-control" id="newDeliveryDeadline">
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Destination Port *</label>
        <select class="form-control" id="newDestinationPort" required>
          <option value="">Select Port</option>
          <option value="rotterdam">Rotterdam, Netherlands</option>
          <option value="hamburg">Hamburg, Germany</option>
          <option value="antwerp">Antwerp, Belgium</option>
          <option value="felixstowe">Felixstowe, UK</option>
          <option value="barcelona">Barcelona, Spain</option>
          <option value="genoa">Genoa, Italy</option>
          <option value="other">Other (specify in notes)</option>
        </select>
      </div>
      <div class="form-group">
        <label>Packaging Preferences</label>
        <select class="form-control" id="newPackagingType">
          <option value="standard">Standard (10kg cartons)</option>
          <option value="bulk">Bulk (500kg bags)</option>
          <option value="custom">Custom Packaging</option>
        </select>
      </div>
      <div class="form-group">
        <label>Additional Requirements</label>
        <textarea class="form-control" id="newSpecialRequirements" rows="2" placeholder="Any special requirements..."></textarea>
      </div>
      <div class="d-grid gap-2">
        <button type="button" class="btn btn-warning btn-lg" onclick="submitNewQuoteRequest()">
          <i class="fa fa-paper-plane"></i> Submit Quote Request
        </button>
      </div>
    </form>
  `;

  $('#newQuoteModalContent').html(modalContent);
  $('#newQuoteModal').modal('show');
};

window.submitNewQuoteRequest = async () => {
  // Gather data (similar structure, but without auction_id)
  const formData = {
    product_category: $('#newProductCategory').val(),
    product_title: $('#newProductTitle').val(),
    description: $('#newProductDescription').val(),
    quantity: $('#newQuantity').val(),
    target_price_range: $('#newTargetPrice').val(),
    delivery_deadline: $('#newDeliveryDeadline').val(),
    destination_port: $('#newDestinationPort').val(),
    packaging_type: $('#newPackagingType').val(),
    special_requirements: $('#newSpecialRequirements').val()
  };

  if (!formData.product_category || !formData.product_title || !formData.quantity || !formData.destination_port) {
    showAppModal('Warning', 'Please fill in all required fields.', 'warning');
    return;
  }

  try {
    await apiFetch('/quotes', {
      method: 'POST',
      body: JSON.stringify(formData)
    });
    showAppModal('Success', 'New quote request submitted!', 'success');
    $('#newQuoteModal').modal('hide');
    if ($('#quote-requests').hasClass('active')) loadQuoteRequests();
  } catch (error) {
    showAppModal('Error', 'Error: ' + (error.message || ''), 'danger');
  }
};

window.logout = () => { clearStoredAuth(); window.location.href = 'login.html'; };

// ==================== NAVIGATION & INIT ====================
$(document).ready(function() {
  document.getElementById('importerName').innerText = localStorage.getItem('username') || 'Importer';

  // load default dashboard
  loadDashboard();

  $('.importer-sidebar .nav-link').click(function(e) {
    const section = $(this).data('section');
    if (!section) {
      return;
    }
    e.preventDefault();
    $('.importer-sidebar .nav-link').removeClass('active');
    $(this).addClass('active');
    $('.section-content').removeClass('active');
    $('#' + section).addClass('active');

    // load corresponding data
    if (section === 'live-auctions') loadLiveAuctions();
    else if (section === 'my-bids') loadMyBids();
    else if (section === 'won-auctions') loadWonAuctions();
    else if (section === 'quote-requests') loadQuoteRequests();
    else if (section === 'watchlist') loadWatchlist();
    else if (section === 'order-tracking') loadEnhancedTracking();
    else if (section === 'supplier-network') loadSupplierNetwork();
    else if (section === 'importer-chat') loadImporterConversations();
    else if (section === 'invoices') loadInvoices();
    else if (section === 'profile') loadProfile();
    else if (section === 'dashboard') loadDashboard();
  });
});

window.submitQuoteRequest = async () => {
  // Gather form data
  const formData = {
    auction_id: $('#quoteAuctionId').val() || null,
    quantity: $('#quoteQuantity').val(),
    delivery_timeline: $('#deliveryTimeline').val(),
    custom_delivery_date: $('#customDeliveryDate').val() || null,
    destination_port: $('#destinationPort').val(),
    packaging_type: $('#packagingType').val(),
    special_requirements: $('#specialRequirements').val(),
    target_min_price: $('#targetMinPrice').val() || null,
    target_max_price: $('#targetMaxPrice').val() || null
  };

  // Basic validation
  if (!formData.quantity || !formData.delivery_timeline || !formData.destination_port) {
    showAppModal('Warning', 'Please fill in all required fields (quantity, delivery timeline, destination port).', 'warning');
    return;
  }

  try {
    // POST to your backend endpoint (adjust URL as needed)
    await apiFetch('/quotes', {
      method: 'POST',
      body: JSON.stringify(formData)
    });
    showAppModal('Success', 'Quote request submitted successfully!', 'success', '<button class="btn btn-primary btn-sm" data-dismiss="modal">OK</button>');
    $('#quoteModal').modal('hide');
    // Optionally refresh the quote requests list if visible
    if ($('#quote-requests').hasClass('active')) loadQuoteRequests();
  } catch (error) {
    showAppModal('Error', 'Error submitting quote: ' + (error.message || ''), 'danger');
  }
};
document.getElementById("editProfileBtn").onclick = async () => {

  try{

    const user = await apiFetch("/users/me");

    $("#companyName").val(user.companyName || "");
    $("#email").val(user.email || "");
    $("#phone").val(user.phone || "");
    $("#businessName").val(user.businessName || "");
    $("#importLicenseNumber").val(user.importLicenseNumber || "");
    $("#countriesOfInterest").val(user.countriesOfInterest || "");

    $("#editProfileModal").modal("show");

  }catch(err){

    showAppModal("Error","Failed to load profile","danger");

  }

};
window.saveProfile = async () => {

  const data = {

    companyName: $("#companyName").val(),
    email: $("#email").val(),
    phone: $("#phone").val(),
    businessName: $("#businessName").val(),
    importLicenseNumber: $("#importLicenseNumber").val(),
    countriesOfInterest: $("#countriesOfInterest").val()

  };

  try{

    await apiFetch("/users/update",{
      method:"PUT",
      body:data
    });

    $("#editProfileModal").modal("hide");

    showAppModal("Success","Profile updated successfully","success");

    loadProfile();

  }catch(err){

    showAppModal("Error","Update failed","danger");

  }

};

/* ============================================================
   ENHANCED ORDER TRACKING
============================================================ */
function statusLabel(s){
  const map = {order_placed:'Order Placed',processing:'Processing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled',quality_flag:'Quality Flag'};
  return map[s] || s;
}
function statusColor(s){
  const map = {order_placed:'#3498db',processing:'#e67e22',shipped:'#9b59b6',delivered:'#2ecc71',cancelled:'#e74c3c',quality_flag:'#e74c3c'};
  return map[s] || '#95a5a6';
}
function progressColor(p){ return p===100?'#2ecc71':p>=70?'#9b59b6':p>=40?'#e67e22':'#3498db'; }
function negotiationStatusClass(status){
  if(status === 'accepted') return 'success';
  if(status === 'rejected') return 'danger';
  return 'warning';
}
function negotiationDecisionLabel(decision){
  if(decision === 'accepted') return 'Accepted';
  if(decision === 'rejected') return 'Rejected';
  return 'Pending';
}

async function loadEnhancedTracking(){
  const container = document.getElementById('enhancedTrackingList');
  if(!container) return;
  container.innerHTML = '<p class="text-center"><i class="fa fa-spinner fa-spin"></i> Loading…</p>';
  try {
    const orders = await apiFetch('/importer/tracking');
    if(!orders.length){
      container.innerHTML = '<div class="dashboard-card text-center py-4"><p class="text-muted">No orders found</p></div>';
      return;
    }
    container.innerHTML = orders.map(o => `
      <div class="dashboard-card mb-3">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <div>
            <h6>#ORD-${o.id} — ${escHtml(o.product_title||'—')}</h6>
            <small class="text-muted">Supplier: ${escHtml(o.businessName||o.seller_name||'—')} &nbsp;|&nbsp; Qty: ${o.quantity} &nbsp;|&nbsp; $${fmtCur(o.amount)}</small>
          </div>
          <div class="text-right">
            <span class="badge" style="background:${statusColor(o.status)};color:#fff;padding:5px 10px;">${statusLabel(o.status)}</span>
            <br><small class="text-muted">${o.created_at?new Date(o.created_at).toLocaleDateString():''}</small>
          </div>
        </div>
        <!-- Progress bar -->
        <div class="progress mb-3" style="height:8px;">
          <div class="progress-bar" style="width:${o.progress}%;background:${progressColor(o.progress)};"></div>
        </div>
        <!-- Tracking Timeline -->
        <div class="mt-2">
          ${(o.tracking_events||[]).map(ev=>`
            <div class="d-flex align-items-start mb-2">
              <div style="width:12px;height:12px;border-radius:50%;background:${statusColor(ev.status)};flex-shrink:0;margin-top:3px;"></div>
              <div class="ml-2">
                <strong style="font-size:0.85rem;">${statusLabel(ev.status)}</strong>
                <span class="text-muted ml-2" style="font-size:0.78rem;">${ev.created_at?new Date(ev.created_at).toLocaleString():''}</span>
                ${ev.location?`<span class="ml-2 text-info" style="font-size:0.78rem;"><i class="fa fa-map-marker"></i> ${escHtml(ev.location)}</span>`:''}
                <div style="font-size:0.82rem;color:#555;">${escHtml(ev.description||'')}</div>
              </div>
            </div>`).join('')}
        </div>
        <!-- Actions -->
        <div class="mt-2">
          ${o.status==='delivered'?`<button class="btn btn-sm btn-outline-warning" onclick="rateSupplierFromOrder(${o.seller_id},${o.id},'${escHtml(o.seller_name||'')}')">★ Rate Supplier</button> `:''}
          <button class="btn btn-sm btn-outline-danger" onclick="flagQualityIssue(${o.id})">⚑ Flag Quality Issue</button>
          <button class="btn btn-sm btn-outline-primary" onclick="chatWithSupplier(${o.seller_id},'${escHtml(o.seller_name||'')}')"><i class="fa fa-comment"></i> Negotiate</button>
        </div>
      </div>`).join('');
  } catch(err){
    container.innerHTML = '<div class="alert alert-danger">Failed to load tracking data</div>';
    console.error('loadEnhancedTracking error:', err);
  }
}

function flagQualityIssue(orderId){
  const desc = prompt('Describe the quality issue:');
  if(!desc) return;
  apiFetch('/importer/tracking/' + orderId + '/quality-flag', {method:'POST',body:JSON.stringify({description:desc}),headers:{'Content-Type':'application/json'}})
    .then(()=>{ alert('Quality flag submitted!'); loadEnhancedTracking(); })
    .catch(err=>alert('Error: ' + err.message));
}

function rateSupplierFromOrder(supplierId, orderId, supplierName){
  const score = parseInt(prompt(`Rate supplier ${supplierName} (1-5 stars):`));
  if(!score || score<1 || score>5){ alert('Invalid score'); return; }
  const review = prompt('Leave a short review (optional):') || '';
  apiFetch('/importer/suppliers/rate', {method:'POST',body:JSON.stringify({rated_id:supplierId,order_id:orderId,score,review}),headers:{'Content-Type':'application/json'}})
    .then(()=>alert('Rating submitted!'))
    .catch(err=>alert('Error: ' + err.message));
}

/* ============================================================
   SUPPLIER NETWORK
============================================================ */
function escHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmtCur(n){ return Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }

async function loadSupplierNetwork(){
  const grid = document.getElementById('supplierNetworkGrid');
  if(!grid) return;
  grid.innerHTML = '<p class="text-center col-12"><i class="fa fa-spinner fa-spin"></i> Loading…</p>';
  const search   = (document.getElementById('supplierSearchInput')||{}).value || '';
  const category = (document.getElementById('supplierCategoryFilter')||{}).value || '';
  let url = '/importer/suppliers';
  const params = [];
  if(search)   params.push('search='   + encodeURIComponent(search));
  if(category) params.push('category=' + encodeURIComponent(category));
  if(params.length) url += '?' + params.join('&');
  try {
    const suppliers = await apiFetch(url);
    if(!suppliers.length){
      grid.innerHTML = '<div class="col-12 text-center py-4"><p class="text-muted">No suppliers found</p></div>';
      return;
    }
    grid.innerHTML = suppliers.map(s => {
      const stars = Math.round(Number(s.avg_rating));
      const starsHtml = '<span style="color:#f39c12">' + '★'.repeat(stars) + '☆'.repeat(5-stars) + '</span>';
      return `<div class="col-md-4 mb-3">
        <div class="dashboard-card h-100">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h6 class="mb-0">${escHtml(s.businessName||s.name)}</h6>
              <small class="text-muted">${escHtml(s.productCategory||'General')}</small>
            </div>
            <span class="badge badge-success">Verified</span>
          </div>
          <div class="my-2">
            ${starsHtml}
            <small class="text-muted">(${s.rating_count} reviews)</small>
          </div>
          <div class="row text-center mt-2 mb-3">
            <div class="col-6"><strong>${s.product_count}</strong><br><small>Products</small></div>
            <div class="col-6"><strong>${s.auction_count}</strong><br><small>Live Auctions</small></div>
          </div>
          <div class="d-flex">
            <button class="btn btn-sm btn-primary flex-fill mr-1" onclick="viewSupplierProfile(${s.id})">View Profile</button>
            <button class="btn btn-sm btn-success flex-fill" onclick="chatWithSupplier(${s.id},'${escHtml(s.businessName||s.name)}')"><i class="fa fa-comment"></i></button>
          </div>
        </div>
      </div>`;
    }).join('');
  } catch(err){
    grid.innerHTML = '<div class="col-12"><div class="alert alert-danger">Failed to load suppliers</div></div>';
    console.error('loadSupplierNetwork error:', err);
  }
}

async function viewSupplierProfile(supplierId){
  try {
    const data = await apiFetch('/importer/suppliers/' + supplierId);
    const { supplier, products, auctions, ratingsSummary, reviews } = data;
    const stars = Math.round(Number(ratingsSummary.avg));
    const starsHtml = '★'.repeat(stars) + '☆'.repeat(5-stars);
    const content = `
      <div>
        <h5>${escHtml(supplier.businessName||supplier.name)}</h5>
        <p class="text-muted">${escHtml(supplier.productCategory||'')}</p>
        <p><strong>Rating:</strong> <span style="color:#f39c12">${starsHtml}</span> (${ratingsSummary.cnt} reviews)</p>
        <hr>
        <h6>Active Products (${products.length})</h6>
        ${products.slice(0,5).map(p=>`<div class="d-flex justify-content-between border-bottom py-1"><span>${escHtml(p.title)}</span><span>$${fmtCur(p.price)}</span></div>`).join('')}
        <hr>
        <h6>Live Auctions (${auctions.length})</h6>
        ${auctions.slice(0,3).map(a=>`<div class="d-flex justify-content-between border-bottom py-1"><span>${escHtml(a.title||'—')}</span><span>$${fmtCur(a.current_price)}</span></div>`).join('')}
        <hr>
        <h6>Reviews</h6>
        ${reviews.slice(0,3).map(r=>`<div class="mb-2"><strong>${escHtml(r.reviewer_name)}</strong> <span style="color:#f39c12">${'★'.repeat(r.score)}</span><p class="mb-0 text-muted small">${escHtml(r.review||'')}</p></div>`).join('')||'<p class="text-muted">No reviews</p>'}
      </div>`;
    showAppModal('Supplier Profile', content);
  } catch(err){
    showAppModal('Error', 'Failed to load supplier profile');
  }
}

function chatWithSupplier(supplierId, supplierName){
  $('.importer-sidebar .nav-link').removeClass('active');
  $('[data-section="importer-chat"]').addClass('active');
  $('.section-content').removeClass('active');
  $('#importer-chat').addClass('active');
  setTimeout(()=>openImporterChat(supplierId, supplierName||'Supplier'), 200);
  loadImporterConversations();
}

/* ============================================================
   IMPORTER CHAT
============================================================ */
let _importerActiveChatId = null;
let _importerChatPoll = null;

async function loadImporterConversations(){
  try {
    const convos = await apiFetch('/chat/conversations');
    const list = document.getElementById('importerConvoList');
    if(!list) return;
    list.innerHTML = convos.map(c=>`
      <a href="#" class="list-group-item list-group-item-action ${_importerActiveChatId===c.id?'active':''}"
         onclick="openImporterChat(${c.id},'${escHtml(c.businessName||c.name)}');return false;">
        <div class="d-flex justify-content-between">
          <strong>${escHtml(c.businessName||c.name)}</strong>
          ${c.unread_count>0?`<span class="badge badge-danger">${c.unread_count}</span>`:''}
        </div>
        <small class="text-truncate d-block">${escHtml(c.last_message||'')}</small>
      </a>`).join('') || '<p class="p-3 text-muted">No negotiation threads yet.<br>Open a supplier and send your first offer.</p>';
  } catch(err){ console.error('loadImporterConversations error:', err); }
}

async function openImporterChat(userId, name){
  _importerActiveChatId = userId;
  const header = document.getElementById('importerChatHeader');
  const input  = document.getElementById('importerChatInput');
  if(header) header.innerHTML = `<strong><i class="fa fa-building"></i> ${escHtml(name)}</strong><div class="small text-muted">Send a commercial offer or respond to incoming supplier offers.</div>`;
  if(input)  input.style.display = '';
  await fetchImporterMessages();
  if(_importerChatPoll) clearInterval(_importerChatPoll);
  _importerChatPoll = setInterval(fetchImporterMessages, 4000);
  loadImporterConversations();
}

function renderImporterNegotiationMessage(m){
  const mine = m.sender_id !== _importerActiveChatId;
  const sideStyle = mine ? 'text-align:right;' : 'text-align:left;';

  if(m.message_type === 'offer'){
    const meta = m.meta || {};
    const pendingIncoming = !mine && meta.status === 'pending';

    return `<div style="${sideStyle} margin:8px 0;">
      <div style="display:inline-block;background:${mine?'#27ae60':'#f6f7f9'};color:${mine?'#fff':'#333'};padding:12px;border-radius:12px;max-width:80%;min-width:280px;text-align:left;">
        <div class="d-flex justify-content-between align-items-center">
          <strong>${mine ? 'Your Offer' : 'Supplier Offer'}</strong>
          <span class="badge badge-${negotiationStatusClass(meta.status)}">${escHtml(negotiationDecisionLabel(meta.status))}</span>
        </div>
        <div class="mt-2"><strong>Price:</strong> $${fmtCur(meta.price)}/kg</div>
        <div><strong>Quantity:</strong> ${Number(meta.quantity || 0)} kg</div>
        <div><strong>Note:</strong> ${escHtml(meta.note || 'No note')}</div>
        <div style="font-size:0.75rem;opacity:0.8;margin-top:6px;">${new Date(m.created_at).toLocaleString()}</div>
        ${pendingIncoming ? `
          <div class="mt-2 d-flex">
            <button class="btn btn-sm btn-light mr-2" onclick="respondToImporterOffer(${m.id},'accepted')">Accept</button>
            <button class="btn btn-sm btn-outline-light" onclick="respondToImporterOffer(${m.id},'rejected')">Reject</button>
          </div>` : ''}
      </div>
    </div>`;
  }

  if(m.message_type === 'response'){
    const meta = m.meta || {};
    return `<div style="${sideStyle} margin:8px 0;">
      <div style="display:inline-block;background:${mine?'#145a32':'#eef2f7'};color:${mine?'#fff':'#333'};padding:10px 12px;border-radius:12px;max-width:75%;">
        <strong>${mine ? 'Your Response' : 'Supplier Response'}:</strong> Offer ${escHtml(negotiationDecisionLabel(meta.decision))}
        ${meta.order_id ? `<div class="mt-1 small">Order created: ORD-${meta.order_id}</div>` : ''}
        <div style="font-size:0.75rem;opacity:0.8;margin-top:6px;">${new Date(m.created_at).toLocaleString()}</div>
      </div>
    </div>`;
  }

  return `<div style="${sideStyle} margin:8px 0;">
    <div style="display:inline-block;background:#f8f9fa;color:#333;padding:10px 12px;border-radius:12px;max-width:75%;">
      Legacy record
    </div>
  </div>`;
}

async function fetchImporterMessages(){
  if(!_importerActiveChatId) return;
  try {
    const data = await apiFetch('/chat/messages/' + _importerActiveChatId);
    const box = document.getElementById('importerChatMessages');
    if(!box) return;
    box.innerHTML = data.messages.map(renderImporterNegotiationMessage).join('') || '<p class="text-muted text-center">No commercial offers yet</p>';
    box.scrollTop = box.scrollHeight;
  } catch(err){ console.error('fetchImporterMessages error:', err); }
}

function importerSendOffer(){
  const price = document.getElementById('importerOfferPrice');
  const quantity = document.getElementById('importerOfferQuantity');
  const note = document.getElementById('importerOfferNote');
  if(!_importerActiveChatId || !price || !quantity) return;

  apiFetch('/chat/offers', {
    method:'POST',
    body: JSON.stringify({
      receiver_id:_importerActiveChatId,
      price: price.value,
      quantity: quantity.value,
      note: note ? note.value : ''
    })
  })
    .then(()=>{
      price.value = '';
      quantity.value = '';
      if(note) note.value = '';
      fetchImporterMessages();
      loadImporterConversations();
    })
    .catch(err=>alert('Offer send failed: ' + err.message));
}

function respondToImporterOffer(offerId, decision){
  apiFetch('/chat/offers/' + offerId + '/respond', {
    method:'POST',
    body: JSON.stringify({ decision })
  })
    .then((result)=>{
      fetchImporterMessages();
      loadImporterConversations();
      loadWonAuctions();
      loadEnhancedTracking();
      showAppModal(
        decision === 'accepted' && result && result.order
          ? 'Order Created'
          : 'Response Submitted',
        decision === 'accepted' && result && result.order
          ? `Offer accepted successfully. Order ${result.order.orderRef} was created.`
          : `Offer ${decision === 'accepted' ? 'accepted' : 'rejected'} successfully.`,
        'success'
      );
    })
    .catch(err=>showAppModal('Response Failed', err.message, 'danger'));
}
