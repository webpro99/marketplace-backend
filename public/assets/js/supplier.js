/* assets/js/supplier.js (مُحدَّث) */
const API_BASE = 'http://72.60.45.156:5000/api';
const token = localStorage.getItem('token');
if (!token) { window.location.href = 'login.html'; }

function clearStoredAuth() {
  ['authSession', 'token', 'username', 'role', 'user'].forEach(function(key) {
    localStorage.removeItem(key);
  });
}

let supplierVerificationState = {
  isVerified: false,
  message: 'You must upload and get approval for all required company documents before adding products or auctions.'
};

function getCheckedValues(selector) {
  return Array.from(document.querySelectorAll(selector))
    .filter(function(input) { return input.checked; })
    .map(function(input) { return input.value; });
}

function setCheckedValues(selector, values) {
  const normalized = Array.isArray(values) ? values.map(String) : [];
  document.querySelectorAll(selector).forEach(function(input) {
    input.checked = normalized.includes(String(input.value));
  });
}

function normalizeProductStatus(status) {
  const normalized = String(status || 'pending').trim().toLowerCase();

  if (!normalized) return 'pending';
  if (['approved', 'active', 'published'].includes(normalized)) return 'approved';
  if (['pending', 'under_review', 'under review', 'review', 'in_review'].includes(normalized)) return 'pending';
  if (['rejected', 'disabled', 'inactive', 'blocked'].includes(normalized)) return 'rejected';

  return normalized;
}

function getProductStatusMeta(status) {
  const normalized = normalizeProductStatus(status);

  if (normalized === 'approved') {
    return {
      key: normalized,
      label: 'Approved',
      badgeClass: 'approved',
      hint: 'Ready for auction publishing'
    };
  }

  if (normalized === 'pending') {
    return {
      key: normalized,
      label: 'Pending Review',
      badgeClass: 'pending',
      hint: 'Admin approval is required before creating an auction'
    };
  }

  if (normalized === 'rejected') {
    return {
      key: normalized,
      label: 'Needs Attention',
      badgeClass: 'rejected',
      hint: 'This product must be reviewed again before auction publishing'
    };
  }

  return {
    key: normalized,
    label: normalized.replace(/[_-]+/g, ' ').replace(/\b\w/g, function(chr) { return chr.toUpperCase(); }),
    badgeClass: 'neutral',
    hint: 'Check product eligibility before auction publishing'
  };
}

function isAuctionEligible(product) {
  return getProductStatusMeta(product && product.status).key === 'approved';
}

function getAuctionBlockedReason(product) {
  if (!supplierVerificationState.isVerified) {
    return supplierVerificationState.message;
  }
  const meta = getProductStatusMeta(product && product.status);
  if (meta.key === 'approved') return '';
  return meta.hint;
}

function syncSupplierVerificationState(data) {
  if (!data || !data.summary) return;
  supplierVerificationState = {
    isVerified: Boolean(data.summary.isVerified),
    message: data.summary.message || supplierVerificationState.message
  };
}

function updateSupplierVerificationUI() {
  const canPublish = Boolean(supplierVerificationState.isVerified);
  const message = supplierVerificationState.message;

  $('[data-target="#addProductModal"], [data-target="#createAuctionModal"]').each(function() {
    $(this)
      .toggleClass('disabled', !canPublish)
      .attr('aria-disabled', canPublish ? 'false' : 'true')
      .attr('title', canPublish ? '' : message);
  });
}

function guardSupplierPublishing(event) {
  if (supplierVerificationState.isVerified) return true;
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  if (event && typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
  showAppModal('Verification Required', supplierVerificationState.message, 'warning');
  return false;
}

async function refreshSupplierVerificationState() {
  try {
    const data = await apiFetch('/supplier/profile/documents');
    syncSupplierVerificationState(data);
    updateSupplierVerificationUI();
    return data;
  } catch (err) {
    console.warn('refreshSupplierVerificationState error:', err);
    updateSupplierVerificationUI();
    return null;
  }
}

async function loadAuctionProductSelect() {
  try {
    const products = await apiFetch('/supplier/products');
    const sel = $('#createAuctionModal select[name="product_id"]');
    const approvedProducts = products.filter(function(product) {
      return supplierVerificationState.isVerified && isAuctionEligible(product);
    });
    sel.empty();
    if (!approvedProducts.length) {
      sel.append(`<option value="">${supplierVerificationState.isVerified ? 'No approved products available' : 'Verification approval required first'}</option>`);
      return;
    }
    sel.append('<option value="">Choose Approved Product</option>');
    approvedProducts.forEach(function(product) {
      sel.append(`<option value="${product.id}">${escHtml(product.title)}</option>`);
    });
  } catch (err) {
    console.warn('could not load products for select', err);
  }
}

async function apiFetch(url, options = {}) {
  options.headers = options.headers || {};
  options.headers['Authorization'] = 'Bearer ' + token;
  // If sending plain object and not FormData, convert to JSON
  if (options.body && !(options.body instanceof FormData)) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(API_BASE + url, options);
  if (!res.ok) {
    const txt = await res.text();
    let json = {};
    try { json = JSON.parse(txt); } catch(e) { json = { message: txt }; }
    throw new Error(json.message || 'request failed');
  }
  return res.json();
}

/* Countdown helper (stores interval in element data) */
function startCountdown($el, endTimeISO) {
  if (!endTimeISO) { $el.text('--:--:--'); return; }
  const end = new Date(endTimeISO).getTime();
  if (isNaN(end)) { $el.text('invalid'); return; }

  const existing = $el.data('countdownInterval');
  if (existing) clearInterval(existing);

  const interval = setInterval(() => {
    const now = Date.now();
    const diff = end - now;
    if (diff <= 0) {
      clearInterval(interval);
      $el.removeData('countdownInterval');
      $el.text('ENDED').addClass('text-danger');
      return;
    }
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    $el.text(`${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`);
  }, 1000);

  $el.data('countdownInterval', interval);
}

function showAppModal(title, body, type = 'info') {
  const modal = document.getElementById('appFeedbackModal');
  const titleEl = document.getElementById('appFeedbackTitle');
  const bodyEl = document.getElementById('appFeedbackBody');
  const iconWrap = document.getElementById('appFeedbackIcon');
  const iconEl = document.getElementById('appFeedbackIconSymbol');

  const tone = {
    success: { icon: 'fa-check', className: 'is-success' },
    danger: { icon: 'fa-times', className: 'is-danger' },
    warning: { icon: 'fa-exclamation', className: 'is-warning' },
    info: { icon: 'fa-info', className: 'is-info' }
  }[type] || { icon: 'fa-info', className: 'is-info' };

  const safeBody = escHtml(typeof body === 'string' ? body : JSON.stringify(body || {})).replace(/\n/g, '<br>');

  if (!modal || !titleEl || !bodyEl || !iconWrap || !iconEl || typeof $ === 'undefined') {
    console.log(title, body);
    try { alert(title + '\n\n' + (typeof body === 'string' ? body : JSON.stringify(body))); } catch(e) {}
    return;
  }

  titleEl.textContent = title || 'Notice';
  bodyEl.innerHTML = safeBody;
  iconWrap.className = 'app-feedback-icon ' + tone.className;
  iconEl.className = 'fa ' + tone.icon;

  $(modal).modal('show');
}

/* RENDER PRODUCTS */
async function loadProducts() {
  try {
    const products = await apiFetch('/supplier/products');
    const grid = $('#productsGrid');
    grid.empty();
    if (!products || products.length === 0) {
      $('#noProductsMessage').show();
      $('#stat-products').text(0);
      return;
    }
    $('#noProductsMessage').hide();
    $('#stat-products').text(products.length);

    products.forEach(p => {
      const statusMeta = getProductStatusMeta(p.status);
      const productApprovedForAuction = isAuctionEligible(p);
      const auctionAllowed = supplierVerificationState.isVerified && productApprovedForAuction;
      const auctionHint = auctionAllowed ? 'Approved for auction publishing' : getAuctionBlockedReason(p);
      let certs = [];
      try { certs = p.certifications ? (typeof p.certifications === 'string' ? (p.certifications || '').split(',').filter(Boolean) : p.certifications) : []; } catch(e) {}
      let images = [];
      try { images = p.images ? (typeof p.images === 'string' ? JSON.parse(p.images) : p.images) : []; } catch(e) {}
      const imgSrc = images.length ? ('/uploads/' + images[0]) : (p.image ? ('/uploads/' + p.image) : 'assets/img/products/placeholder.png');

      const col = $(`
        <div class="col-md-6 col-lg-4 mb-4" data-category="${p.category||''}" data-status="${statusMeta.key}" data-stock="${(p.stock||0)>0?'in_stock':'out_of_stock'}" data-certification="${certs.join(',')}">
          <div class="product-card dashboard-card h-100">
            <div class="product-image mb-3"><img src="${imgSrc}" class="img-fluid rounded" style="height:200px; width:100%; object-fit:cover;"></div>
            <div class="product-content">
              <div class="product-status-row">
                <span class="product-status-badge ${statusMeta.badgeClass}">${statusMeta.label}</span>
                <span class="product-status-hint">${auctionHint}</span>
              </div>
              <h5 class="product-title">${p.title||'Untitled'}</h5>
              <p class="product-supplier text-muted small">${p.businessName || p.supplier || ''}</p>
              <div class="product-certifications mb-2">${certs.map(c=>`<span class="badge badge-secondary mr-1">${c}</span>`).join('')}</div>
              <p class="product-description small text-muted">${p.description||''}</p>
              <div class="product-specs">
                <div class="row text-center">
                  <div class="col-6"><small>Min Order</small><div class="font-weight-bold">${p.min_order||'-'} kg</div></div>
                  <div class="col-6"><small>Lead Time</small><div class="font-weight-bold">${p.lead_time||'-'} days</div></div>
                </div>
              </div>
<div class="price-range mt-2 text-center">
<strong>$${Number(p.min_price || 0).toFixed(2)} - $${Number(p.max_price || 0).toFixed(2)}/kg</strong>
</div>              <div class="product-actions mt-3">
                <div class="btn-group w-100">
                  <button class="btn btn-outline-primary btn-sm edit-product" data-id="${p.id}"><i class="fa fa-edit"></i> Edit</button>
                  <button class="btn btn-outline-warning btn-sm create-auction ${auctionAllowed ? '' : 'disabled'}" data-id="${p.id}" ${supplierVerificationState.isVerified && !productApprovedForAuction ? 'disabled' : ''} title="${escHtml(auctionHint)}"><i class="fa fa-gavel"></i> ${auctionAllowed ? 'Auction' : (supplierVerificationState.isVerified ? 'Await Approval' : 'Verification Required')}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `);
      grid.append(col);
    });

    // handlers
    $('.edit-product').off('click').on('click', async function() {
      const id = $(this).data('id');
      try {
        const p = await apiFetch('/supplier/products/' + id);
        $('#editProductId').val(p.id);
        $('#editTitle').val(p.title || '');
        $('#editCategory').val(p.category || '');
        $('#editDescription').val(p.description || '');
        $('#editMinOrder').val(p.min_order || '');
        $('#editLeadTime').val(p.lead_time || '');
        $('#editStock').val(p.stock || 0);
        $('#editMinPrice').val(p.min_price || p.price || '');
        $('#editMaxPrice').val(p.max_price || p.price || '');
        $('#editGrade').val(p.grade || '');
        $('#editPackaging').val(p.packaging || '');
        $('#editStorage').val(p.storage || '');
        $('#editAdditionalNotes').val(p.additional_notes || '');
        setCheckedValues('.edit-certification', p.certifications || []);
        $('#editProductModal').modal('show');
      } catch (e) { showAppModal('Error', e.message, 'danger'); }
    });

    $('.create-auction').off('click').on('click', function() {
      const id = $(this).data('id');
      const product = products.find(function(item) { return String(item.id) === String(id); });
      if (!supplierVerificationState.isVerified) {
        showAppModal('Verification Required', supplierVerificationState.message, 'warning');
        return;
      }
      if (!product || !isAuctionEligible(product)) {
        showAppModal('Auction Not Available', getAuctionBlockedReason(product || {}), 'warning');
        return;
      }
      $('#createAuctionModal select[name="product_id"]').val(id);
      $('#createAuctionModal').modal('show');
    });

  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
}

/* SAVE NEW PRODUCT (FormData to support images) */
$('#saveProductBtn').off('click').on('click', async function() {
  try {
    if (!supplierVerificationState.isVerified) {
      return showAppModal('Verification Required', supplierVerificationState.message, 'warning');
    }
    const formEl = document.getElementById('addProductForm');
    const formData = new FormData(formEl);

    // certifications: multiple checkboxes -> collect manually (browser FormData will include multiple 'certifications' fields)
    // backend should accept array or comma string
    // if you want comma string:
    if (!formData.get('title') || !formData.get('description')) {
      return showAppModal('Validation', 'Please fill required fields', 'warning');
    }

    await apiFetch('/supplier/products', { method: 'POST', body: formData });
    showAppModal('Success', 'Product saved — under review', 'success');
    $('#addProductModal').modal('hide');
    await loadAuctionProductSelect();
    await loadProducts();
  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
});

$('#updateProductBtn').off('click').on('click', async function() {
  const productId = $('#editProductId').val();
  const payload = {
    title: $('#editTitle').val().trim(),
    category: $('#editCategory').val(),
    description: $('#editDescription').val().trim(),
    min_order: $('#editMinOrder').val(),
    lead_time: $('#editLeadTime').val(),
    stock: $('#editStock').val(),
    min_price: $('#editMinPrice').val(),
    max_price: $('#editMaxPrice').val(),
    certifications: getCheckedValues('.edit-certification'),
    grade: $('#editGrade').val(),
    packaging: $('#editPackaging').val().trim(),
    storage: $('#editStorage').val(),
    additional_notes: $('#editAdditionalNotes').val().trim()
  };

  if (!productId || !payload.title || !payload.category || !payload.description) {
    return showAppModal('Validation', 'Please fill product name, category and description.', 'warning');
  }

  try {
    await apiFetch('/supplier/products/' + productId, {
      method: 'PUT',
      body: payload
    });

    $('#editProductModal').modal('hide');
    showAppModal('Success', 'Product updated successfully.', 'success');
    await loadProducts();
  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
});

/* CREATE AUCTION */
$('#createAuctionBtn').off('click').on('click', async function() {
  try {
    if (!supplierVerificationState.isVerified) {
      return showAppModal('Verification Required', supplierVerificationState.message, 'warning');
    }
    const modal = $('#createAuctionModal');
    const product_id = modal.find('select[name="product_id"]').val();
    const quantity = modal.find('input[name="quantity"]').val();
    const start_price = modal.find('input[name="start_price"]').val();
    const reserve_price = modal.find('input[name="reserve_price"]').val();
    const duration_hours = modal.find('select[name="duration_hours"]').val();
    const min_increment = modal.find('input[name="min_increment"]').val() || 0.05;

    if (!product_id || !quantity || !start_price) {
      return showAppModal('Validation', 'Please fill product, quantity and starting price', 'warning');
    }

    const payload = { product_id, quantity, start_price, reserve_price, duration_hours, min_increment };
    await apiFetch('/supplier/auctions', { method: 'POST', body: payload });
    showAppModal('Success', 'Auction created', 'success');
    $('#createAuctionModal').modal('hide');
    await loadAuctions();
    await loadAuctionProductSelect();
  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
});

/* LOAD AUCTIONS */
async function loadAuctions() {
  try {
    const auctions = await apiFetch('/supplier/auctions');
    $('#myAuctionsRow').empty();
    if (!auctions || auctions.length === 0) {
      $('#myAuctionsRow').html('<div class="col-12"><div class="dashboard-card">No auctions found</div></div>');
      $('#stat-auctions').text(0);
      return;
    }
    $('#stat-auctions').text(auctions.filter(a=>a.status==='live').length || 0);

    auctions.forEach(a => {
      const html = $(`
        <div class="col-md-6 mb-3">
          <div class="auction-lot dashboard-card">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <h6>${a.product_title || a.title || 'Auction'}</h6>
                <p class="mb-1"><strong>Quantity:</strong> ${a.quantity} kg</p>
                <p class="mb-1"><strong>Current Bid:</strong> $${a.current_price}</p>
                <small class="text-muted">Bids: ${a.bid_count || 0}</small>
              </div>
              <div class="text-right">
                <span class="bid-status ${a.status === 'live' ? 'status-live' : 'status-'+(a.status||'pending')}">${(a.status||'').toUpperCase()}</span>
                <div class="countdown-timer mt-1" data-end="${a.end_time}">--:--:--</div>
              </div>
            </div>
            <div class="mt-3 d-flex">
              <a href="auction-details.html?auctionId=${a.id}" class="btn btn-outline-primary btn-sm">
                <i class="fa fa-external-link"></i> Open Auction Page
              </a>
            </div>
          </div>
        </div>
      `);
      $('#myAuctionsRow').append(html);
    });

    $('.countdown-timer').each((i,el) => startCountdown($(el), $(el).data('end')));
  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
}

function orderStatusClass(status) {
  if (status === 'delivered') return 'success';
  if (status === 'shipped') return 'primary';
  if (status === 'cancelled') return 'danger';
  if (status === 'processing') return 'info';
  return 'warning';
}

function orderSourceLabel(source) {
  if (source === 'auction') return 'Auction';
  if (source === 'marketplace') return 'Marketplace';
  if (source === 'negotiation') return 'Negotiation';
  return source || 'Order';
}

async function loadSupplierOrders() {
  try {
    const orders = await apiFetch('/orders/supplier');
    const tbody = document.getElementById('supplierOrdersTable');
    if (!tbody) return;

    tbody.innerHTML = orders.map((order) => {
      const status = order.status || 'pending';
      const shipBtn = (status === 'paid' || status === 'pending')
        ? `<button class="btn btn-sm btn-warning mr-1" onclick="supplierShipOrder(${order.id})">Mark Shipped</button>`
        : '';
      return `
      <tr>
        <td>${escHtml(order.order_ref || ('ORD-' + order.id))}</td>
        <td>${escHtml(order.companyName || order.buyer_name || 'Buyer')}</td>
        <td>${escHtml(order.product_title || 'Negotiated Order')}</td>
        <td>${escHtml(orderSourceLabel(order.order_source))}</td>
        <td>${Number(order.quantity || 0)} kg</td>
        <td>$${fmtCur(order.amount)}</td>
        <td><span class="badge badge-${orderStatusClass(status)}">${escHtml(status)}</span></td>
        <td>${order.created_at ? new Date(order.created_at).toLocaleDateString() : '—'}</td>
        <td>${shipBtn}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="9" class="text-center text-muted">No orders found yet</td></tr>';
  } catch (err) {
    console.error('loadSupplierOrders error:', err);
    showAppModal('Error', 'Failed to load supplier orders.', 'danger');
  }
}

async function supplierShipOrder(orderId) {
  if (!confirm('Mark this order as shipped?')) return;
  try {
    await apiFetch(`/orders/${orderId}/ship`, { method: 'PUT' });
    showAppModal('Success', 'Order marked as shipped.', 'success');
    loadSupplierOrders();
  } catch (err) {
    showAppModal('Error', 'Failed to update order: ' + (err.message || ''), 'danger');
  }
}

/* init: fill createAuction product select, load products and auctions */
$(document).ready(function() {

  // Navigation
  $('.supplier-sidebar .nav-link').click(function(e) {
    const section = $(this).data('section');
    if (!section) {
      return;
    }
    e.preventDefault();
    $('.supplier-sidebar .nav-link').removeClass('active');
    $(this).addClass('active');
    $('.section-content').hide();
    $('#' + section).show();
  });

  $('[data-target="#addProductModal"], [data-target="#createAuctionModal"]').on('click', function(event) {
    guardSupplierPublishing(event);
  });

  // initial loads
  refreshSupplierVerificationState().then(function() {
    loadAuctionProductSelect();
    loadProducts();
    loadAuctions();
  });

  // filters
  $('#categoryFilter, #statusFilter, #stockFilter, #certificationFilter').change(function() {
    const category = $('#categoryFilter').val();
    const status = $('#statusFilter').val();
    const stock = $('#stockFilter').val();
    const cert = $('#certificationFilter').val();
    let visible = 0;
    $('#productsGrid > div').each(function() {
      const $this = $(this);
      let ok = true;
      if (category && $this.data('category') !== category) ok = false;
      if (status && $this.data('status') !== status) ok = false;
      if (stock && $this.data('stock') !== stock) ok = false;
      if (cert && ($this.data('certification')||'').indexOf(cert) === -1) ok = false;
      if (ok) { $this.show(); visible++; } else { $this.hide(); }
    });
    if (visible === 0) $('#noProductsMessage').show(); else $('#noProductsMessage').hide();
  });
$('#logoutBtn').click(function(e){
  e.preventDefault();
  clearStoredAuth();
  window.location.href = 'login.html';
});

// Wire analytics nav link
$('[data-section="analytics"]').click(() => setTimeout(loadSupplierAnalytics, 100));
// Wire orders nav link
$('[data-section="orders"]').click(() => setTimeout(loadSupplierOrders, 100));
  // Wire verification nav link
  $('[data-section="verification"]').click(() => setTimeout(loadSupplierDocuments, 100));
  // Wire profile nav link
  $('[data-section="profile"]').click(() => setTimeout(loadSupplierProfile, 100));
  // Wire relationships nav link
  $('[data-section="relationships"]').click(() => setTimeout(loadRelationships, 100));
  // Wire messages nav link
  $('[data-section="messages"]').click(() => setTimeout(loadSupplierConversations, 100));

  $('#editSupplierProfileBtn').on('click', openSupplierProfileEditor);
  $('#saveSupplierProfileBtn').on('click', saveSupplierProfile);
});

/* ============================================================
   SUPPLIER ANALYTICS
============================================================ */
const _sCharts = {};
function destroySChart(id){ if(_sCharts[id]){_sCharts[id].destroy();delete _sCharts[id];} }

function escHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmtCur(n){ return Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }
function docTypeLabel(type){
  const labels = {
    business_license: 'Business License',
    company_registration: 'Company Registration',
    tax_certificate: 'Tax Certificate'
  };
  return labels[type] || type || 'Document';
}
function offerStatusClass(status){
  if(status === 'approved') return 'success';
  if(status === 'accepted') return 'success';
  if(status === 'declined') return 'danger';
  if(status === 'rejected') return 'danger';
  return 'warning';
}
function decisionLabel(decision){
  if(decision === 'approved') return 'Approved';
  if(decision === 'accepted') return 'Accepted';
  if(decision === 'declined') return 'Declined';
  if(decision === 'rejected') return 'Rejected';
  return 'Pending';
}

/* ============================================================
   SUPPLIER VERIFICATION DOCUMENTS
============================================================ */
async function loadSupplierDocuments(){
  try {
    const data = await apiFetch('/supplier/profile/documents');
    syncSupplierVerificationState(data);
    updateSupplierVerificationUI();
    const tbody = document.getElementById('supplierDocumentsTable');
    if(!tbody) return;

    tbody.innerHTML = (data.documents || []).map(doc => `
      <tr>
        <td>${escHtml(docTypeLabel(doc.type))}</td>
        <td><span class="badge badge-${offerStatusClass(doc.status)}">${escHtml(decisionLabel(doc.status))}</span></td>
        <td>${doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '—'}</td>
        <td>${doc.file ? `<a href="/uploads/supplier-documents/${encodeURIComponent(doc.file)}" target="_blank">View file</a>` : '—'}</td>
      </tr>
    `).join('') || '<tr><td colspan="4">No documents uploaded yet</td></tr>';
  } catch(err) {
    console.error('loadSupplierDocuments error:', err);
  }
}

async function uploadSupplierDocument(){
  const type = document.getElementById('supplierDocType');
  const fileInput = document.getElementById('supplierDocFile');

  if(!type || !fileInput || !fileInput.files || !fileInput.files[0]){
    return showAppModal('Missing File', 'Please choose a document file first.', 'warning');
  }

  try {
    const formData = new FormData();
    formData.append('type', type.value);
    formData.append('document', fileInput.files[0]);

    await apiFetch('/supplier/profile/documents', {
      method: 'POST',
      body: formData
    });

    fileInput.value = '';
    showAppModal('Document Uploaded', 'Document uploaded successfully and sent for review.', 'success');
    await loadSupplierDocuments();
    await loadSupplierProfile();
    await loadAuctionProductSelect();
    await loadProducts();
  } catch(err) {
    showAppModal('Upload Failed', err.message, 'danger');
  }
}

/* ============================================================
   SUPPLIER PROFILE
============================================================ */
async function loadSupplierProfile(){
  try {
    const [profile, docsData] = await Promise.all([
      apiFetch('/supplier/profile'),
      apiFetch('/supplier/profile/documents')
    ]);
    syncSupplierVerificationState(docsData);
    updateSupplierVerificationUI();

    const docs = docsData.documents || [];
    const approvedDocs = docs.filter(function(doc) { return doc.status === 'approved'; }).length;
    const pendingDocs = docs.filter(function(doc) { return doc.status === 'pending'; }).length;
    const rejectedDocs = docs.filter(function(doc) { return doc.status === 'rejected'; }).length;
    const container = document.getElementById('supplierProfileContainer');

    if (!container) return;

    container.innerHTML = `
      <div class="col-md-8">
        <div class="dashboard-card supplier-profile-card mb-4">
          <div class="row">
            <div class="col-md-6 mb-3 mb-md-0">
              <label>Business Name</label>
              <p class="mb-0">${escHtml(profile.businessName || profile.username || '—')}</p>
            </div>
            <div class="col-md-6">
              <label>Email</label>
              <p class="mb-0">${escHtml(profile.email || '—')}</p>
            </div>
          </div>
          <div class="row mt-3">
            <div class="col-md-6 mb-3 mb-md-0">
              <label>Phone</label>
              <p class="mb-0">${escHtml(profile.phone || '—')}</p>
            </div>
            <div class="col-md-6">
              <label>Address</label>
              <p class="mb-0">${escHtml(profile.address || '—')}</p>
            </div>
          </div>
          <div class="row mt-3">
            <div class="col-md-6 mb-3 mb-md-0">
              <label>Business Registration Number</label>
              <p class="mb-0">${escHtml(profile.businessRegistrationNumber || '—')}</p>
            </div>
            <div class="col-md-6">
              <label>Tax Number</label>
              <p class="mb-0">${escHtml(profile.taxNumber || '—')}</p>
            </div>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="dashboard-card supplier-profile-summary">
          <h5>Verification Summary</h5>
          <div class="profile-summary-item">
            <span>Total Documents</span>
            <strong>${docs.length}</strong>
          </div>
          <div class="profile-summary-item">
            <span>Approved</span>
            <strong class="text-success">${approvedDocs}</strong>
          </div>
          <div class="profile-summary-item">
            <span>Pending Review</span>
            <strong class="text-warning">${pendingDocs}</strong>
          </div>
          <div class="profile-summary-item">
            <span>Needs Attention</span>
            <strong class="text-danger">${rejectedDocs}</strong>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    console.error('loadSupplierProfile error:', err);
    showAppModal('Error', 'Failed to load supplier profile.', 'danger');
  }
}

async function openSupplierProfileEditor(){
  try {
    const profile = await apiFetch('/supplier/profile');
    $('#supplierBusinessName').val(profile.businessName || '');
    $('#supplierEmail').val(profile.email || '');
    $('#supplierPhone').val(profile.phone || '');
    $('#supplierAddress').val(profile.address || '');
    $('#supplierBusinessRegistrationNumber').val(profile.businessRegistrationNumber || '');
    $('#supplierTaxNumber').val(profile.taxNumber || '');
    $('#editSupplierProfileModal').modal('show');
  } catch (err) {
    showAppModal('Error', 'Failed to load profile details.', 'danger');
  }
}

async function saveSupplierProfile(){
  const payload = {
    businessName: $('#supplierBusinessName').val().trim(),
    email: $('#supplierEmail').val().trim(),
    phone: $('#supplierPhone').val().trim(),
    address: $('#supplierAddress').val().trim(),
    businessRegistrationNumber: $('#supplierBusinessRegistrationNumber').val().trim(),
    taxNumber: $('#supplierTaxNumber').val().trim()
  };

  try {
    await apiFetch('/supplier/profile', {
      method: 'PUT',
      body: payload
    });

    $('#editSupplierProfileModal').modal('hide');
    showAppModal('Profile Updated', 'Supplier profile updated successfully.', 'success');
    await loadSupplierProfile();
  } catch (err) {
    showAppModal('Update Failed', err.message || 'Could not update profile.', 'danger');
  }
}

async function loadSupplierAnalytics(){
  try {
    const [ov, sales, market] = await Promise.all([
      apiFetch('/supplier/analytics/overview'),
      apiFetch('/supplier/analytics/sales'),
      apiFetch('/supplier/analytics/market')
    ]);
    // KPIs
    document.getElementById('san-revenue').textContent = '$' + fmtCur(ov.totalRevenue);
    document.getElementById('san-orders').textContent  = ov.totalOrders;
    document.getElementById('san-bids').textContent    = ov.totalBids;
    document.getElementById('san-rating').textContent  = ov.avgRating + ' ★';

    // Monthly revenue chart
    destroySChart('supplierSalesChart');
    const ctx = document.getElementById('supplierSalesChart');
    if(ctx){
      _sCharts['supplierSalesChart'] = new Chart(ctx.getContext('2d'), {
        type:'bar',
        data:{
          labels: sales.monthly.map(r=>r.month),
          datasets:[
            {label:'Revenue ($)',data:sales.monthly.map(r=>Number(r.revenue)),backgroundColor:'rgba(46,204,113,0.7)',yAxisID:'y'},
            {label:'Orders',data:sales.monthly.map(r=>r.order_count),type:'line',borderColor:'#3498db',backgroundColor:'rgba(52,152,219,0.1)',yAxisID:'y1'}
          ]
        },
        options:{responsive:true,scales:{y:{position:'left'},y1:{position:'right',grid:{drawOnChartArea:false}}}}
      });
    }

    // Top products
    const tp = document.getElementById('supplierTopProducts');
    if(tp){
      tp.innerHTML = sales.topProducts.map(p=>`
        <div class="d-flex justify-content-between border-bottom py-1">
          <span>${escHtml(p.title||'—')}</span>
          <span class="text-success">$${fmtCur(p.revenue)}</span>
        </div>`).join('') || '<p class="text-muted">No data</p>';
    }

    // Recent orders
    const ro = document.getElementById('supplierRecentOrders');
    if(ro){
      ro.innerHTML = sales.recentOrders.map(o=>`
        <tr>
          <td>#${o.id}</td>
          <td>${escHtml(o.product_title||'—')}</td>
          <td>${escHtml(o.buyer_name||'—')}</td>
          <td>$${fmtCur(o.amount)}</td>
          <td><span class="badge badge-${o.status==='delivered'?'success':o.status==='shipped'?'primary':'secondary'}">${escHtml(o.status)}</span></td>
          <td>${o.created_at?new Date(o.created_at).toLocaleDateString():''}</td>
        </tr>`).join('') || '<tr><td colspan="6">No orders yet</td></tr>';
    }

    // Market demand chart
    destroySChart('marketDemandChart');
    const ctx2 = document.getElementById('marketDemandChart');
    if(ctx2 && market.marketDemand.length){
      _sCharts['marketDemandChart'] = new Chart(ctx2.getContext('2d'), {
        type:'bar',
        data:{
          labels:market.marketDemand.map(r=>r.category),
          datasets:[{label:'Bid Count',data:market.marketDemand.map(r=>r.bid_count),backgroundColor:'rgba(52,152,219,0.7)'}]
        },
        options:{responsive:true,indexAxis:'y'}
      });
    }

    // Avg prices chart
    destroySChart('avgPricesChart');
    const ctx3 = document.getElementById('avgPricesChart');
    if(ctx3 && market.avgPrices.length){
      _sCharts['avgPricesChart'] = new Chart(ctx3.getContext('2d'), {
        type:'bar',
        data:{
          labels:market.avgPrices.map(r=>r.category),
          datasets:[
            {label:'Avg Price',data:market.avgPrices.map(r=>Number(r.avg_price)),backgroundColor:'rgba(231,76,60,0.7)'},
            {label:'Min Price',data:market.avgPrices.map(r=>Number(r.min_price)),backgroundColor:'rgba(46,204,113,0.5)'},
            {label:'Max Price',data:market.avgPrices.map(r=>Number(r.max_price)),backgroundColor:'rgba(230,126,34,0.5)'}
          ]
        },
        options:{responsive:true}
      });
    }
  } catch(err){ console.error('loadSupplierAnalytics error:', err); }
}

/* ============================================================
   SUPPLIER RELATIONSHIP MANAGEMENT
============================================================ */
async function loadRelationships(){
  try {
    const [importers, ratingsMine] = await Promise.all([
      apiFetch('/supplier/ratings/importers'),
      apiFetch('/supplier/ratings/mine')
    ]);

    // Summary
    document.getElementById('rel-avg-rating').textContent = Number(ratingsMine.summary.avg_score).toFixed(1) + ' ★';
    document.getElementById('rel-rating-count').textContent = ratingsMine.summary.total + ' reviews';
    const stars = document.getElementById('rel-rating-stars');
    if(stars){
      const score = Math.round(Number(ratingsMine.summary.avg_score));
      stars.innerHTML = '★'.repeat(score) + '☆'.repeat(5-score);
    }

    // Reviews list
    const rl = document.getElementById('rel-reviews-list');
    if(rl){
      rl.innerHTML = ratingsMine.ratings.slice(0,5).map(r=>`
        <div class="border-bottom py-2">
          <div class="d-flex justify-content-between">
            <strong>${escHtml(r.rater_name)}</strong>
            <span style="color:#f39c12">${'★'.repeat(r.score)}${'☆'.repeat(5-r.score)}</span>
          </div>
          <small class="text-muted">${r.review||''}</small>
        </div>`).join('') || '<p class="text-muted">No reviews yet</p>';
    }

    // Importer table
    const tbody = document.getElementById('importersRelTable');
    if(tbody){
      tbody.innerHTML = importers.map(im=>`
        <tr>
          <td>${escHtml(im.companyName||im.name)}</td>
          <td>${escHtml(im.countriesOfInterest||'—')}</td>
          <td>${im.total_orders}</td>
          <td>$${fmtCur(im.total_spent)}</td>
          <td>${im.rating_count>0?'★'.repeat(Math.round(im.avg_rating)):'-'}</td>
          <td>
            <button class="btn btn-xs btn-outline-warning" onclick="openRateImporterModal(${im.id},'${escHtml(im.companyName||im.name)}')">
              Rate
            </button>
            <button class="btn btn-xs btn-outline-primary" onclick="openChatWith(${im.id},'${escHtml(im.companyName||im.name)}')">
              Negotiate
            </button>
          </td>
        </tr>`).join('') || '<tr><td colspan="6">No business relationships yet</td></tr>';
    }
  } catch(err){ console.error('loadRelationships error:', err); }
}

function openRateImporterModal(importerId, importerName){
  const score = parseInt(prompt(`Rate importer ${importerName} (1-5 stars):`));
  if(!score || score<1 || score>5){ showAppModal('Invalid Rating', 'Please enter a number between 1 and 5.', 'warning'); return; }
  const review = prompt('Leave a short review (optional):') || '';
  apiFetch('/supplier/ratings', {method:'POST',body:{rated_id:importerId,score,review}})
    .then(()=>{ showAppModal('Rating Submitted', 'Your rating was submitted successfully.', 'success'); loadRelationships(); })
    .catch(err=>showAppModal('Error', err.message, 'danger'));
}

/* ============================================================
   SUPPLIER CHAT / MESSAGES
============================================================ */
let _supplierActiveChatId = null;
let _supplierChatPoll = null;

async function loadSupplierConversations(){
  try {
    const convos = await apiFetch('/chat/conversations');
    const list = document.getElementById('supplierConvoList');
    if(!list) return;
    list.innerHTML = convos.map(c=>`
      <a href="#" class="negotiation-thread ${_supplierActiveChatId===c.id?'active':''}"
         onclick="openSupplierChat(${c.id},'${escHtml(c.businessName||c.name)}');return false;">
        <div class="negotiation-thread-avatar">${getInitials(c.businessName||c.name)}</div>
        <div class="negotiation-thread-copy">
          <div class="d-flex justify-content-between align-items-center">
            <strong>${escHtml(c.businessName||c.name)}</strong>
            ${c.unread_count>0?`<span class="badge badge-danger">${c.unread_count}</span>`:''}
          </div>
          <small class="text-truncate d-block text-muted">${escHtml(c.last_message||'No recent commercial activity')}</small>
        </div>
      </a>`).join('') || '<p class="p-3 text-muted">No negotiation threads yet</p>';
  } catch(err){ console.error('loadSupplierConversations error:', err); }
}

async function openSupplierChat(userId, name){
  _supplierActiveChatId = userId;
  const header = document.getElementById('supplierChatHeader');
  const input  = document.getElementById('supplierChatInput');
  if(header) header.innerHTML = `
    <div class="negotiation-header-main">
      <div class="negotiation-thread-avatar large">${getInitials(name)}</div>
      <div>
        <strong>${escHtml(name)}</strong>
        <div class="small text-muted">Review pending offers or submit a new structured offer below.</div>
      </div>
    </div>
  `;
  if(input)  input.style.display = '';
  await fetchSupplierMessages();
  if(_supplierChatPoll) clearInterval(_supplierChatPoll);
  _supplierChatPoll = setInterval(fetchSupplierMessages, 4000);
  loadSupplierConversations();
}

function renderSupplierNegotiationMessage(m){
  const mine = m.sender_id !== _supplierActiveChatId;
  const alignment = mine ? 'mine' : 'theirs';

  if(m.message_type === 'offer'){
    const meta = m.meta || {};
    const pendingIncoming = !mine && meta.status === 'pending';

    return `<div class="negotiation-message ${alignment}">
      <div class="negotiation-bubble offer-card ${mine ? 'offer-card-mine' : 'offer-card-theirs'}">
        <div class="offer-card-header">
          <strong>${mine ? 'Your Offer' : 'Importer Offer'}</strong>
          <span class="badge badge-${offerStatusClass(meta.status)}">${escHtml(decisionLabel(meta.status))}</span>
        </div>
        <div class="offer-metrics">
          <div class="offer-metric">
            <span>Price</span>
            <strong>$${fmtCur(meta.price)}/kg</strong>
          </div>
          <div class="offer-metric">
            <span>Quantity</span>
            <strong>${Number(meta.quantity || 0)} kg</strong>
          </div>
        </div>
        <div class="offer-note">${escHtml(meta.note || 'No commercial note added.')}</div>
        <div class="offer-timestamp">${new Date(m.created_at).toLocaleString()}</div>
        ${pendingIncoming ? `
          <div class="offer-actions">
            <button class="btn btn-sm btn-success mr-2" onclick="respondToSupplierOffer(${m.id},'accepted')">Accept</button>
            <button class="btn btn-sm btn-outline-secondary" onclick="respondToSupplierOffer(${m.id},'rejected')">Reject</button>
          </div>` : ''}
      </div>
    </div>`;
  }

  if(m.message_type === 'response'){
    const meta = m.meta || {};
    return `<div class="negotiation-message ${alignment}">
      <div class="negotiation-bubble response-card ${mine ? 'response-card-mine' : 'response-card-theirs'}">
        <strong>${mine ? 'Your Response' : 'Importer Response'}</strong>
        <div class="mt-1">Offer ${escHtml(decisionLabel(meta.decision))}</div>
        ${meta.order_id ? `<div class="mt-1 small">Order created: ORD-${meta.order_id}</div>` : ''}
        <div class="offer-timestamp">${new Date(m.created_at).toLocaleString()}</div>
      </div>
    </div>`;
  }

  return `<div class="negotiation-message ${alignment}">
    <div class="negotiation-bubble response-card response-card-theirs">
      Legacy record
    </div>
  </div>`;
}

async function fetchSupplierMessages(){
  if(!_supplierActiveChatId) return;
  try {
    const data = await apiFetch('/chat/messages/' + _supplierActiveChatId);
    const box = document.getElementById('supplierChatMessages');
    if(!box) return;
    box.innerHTML = data.messages.map(renderSupplierNegotiationMessage).join('') || '<div class="negotiation-empty-state">No commercial offers yet</div>';
    box.scrollTop = box.scrollHeight;
  } catch(err){ console.error('fetchSupplierMessages error:', err); }
}

function supplierSendOffer(){
  const price = document.getElementById('supplierOfferPrice');
  const quantity = document.getElementById('supplierOfferQuantity');
  const note = document.getElementById('supplierOfferNote');
  if(!_supplierActiveChatId || !price || !quantity) return;

  apiFetch('/chat/offers', {
    method:'POST',
    body:{
      receiver_id:_supplierActiveChatId,
      price: price.value,
      quantity: quantity.value,
      note: note ? note.value : ''
    }
  })
    .then(()=>{
      price.value = '';
      quantity.value = '';
      if(note) note.value = '';
      fetchSupplierMessages();
      loadSupplierConversations();
      showAppModal('Offer Sent', 'Your commercial offer was sent successfully.', 'success');
    })
    .catch(err=>showAppModal('Offer Failed', err.message, 'danger'));
}

function respondToSupplierOffer(offerId, decision){
  apiFetch('/chat/offers/' + offerId + '/respond', {
    method:'POST',
    body:{ decision }
  })
    .then((result)=>{
      fetchSupplierMessages();
      loadSupplierConversations();
      loadSupplierOrders();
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

function openChatWith(userId, name){
  $('[data-section="messages"]').click();
  setTimeout(()=>openSupplierChat(userId, name), 200);
}

function getInitials(name){
  const words = String(name || 'U').trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map(function(word){ return word.charAt(0).toUpperCase(); }).join('') || 'U';
}
