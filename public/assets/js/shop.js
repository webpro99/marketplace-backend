// marketplace.js
// لا تنسى: غيّر API_BASE إذا لزم
const API_BASE = 'http://72.60.45.156:5000/api'; // -> نقطة دخول الـ API (مثال: '/api')

// ENDPOINTS (يمكن تستخدم apiFetch('/products') بدل PRODUCTS_ENDPOINT)
const PRODUCTS_ENDPOINT = API_BASE + '/products';
const QUOTES_ENDPOINT = API_BASE + '/quotes';

let marketplaceAccess = {
  isGuest: true,
  role: '',
  showCommerceActions: true,
  canUseCommerceActions: false
};

// ----------------- helpers / API -----------------
async function apiFetch(path, options = {}) {
  // path should start with '/' e.g. '/products' or '/cart'
  const token = localStorage.getItem('token');
  options.headers = options.headers || {};

  if (token) options.headers['Authorization'] = 'Bearer ' + token;

  if (options.body && !(options.body instanceof FormData)) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(API_BASE + path, options);

  // إذا 401/403 نعرض modal تسجيل الدخول بدل throw generic error
  if (res.status === 401 || res.status === 403) {
    $('#loginRequiredModal').modal('show');
    const text = await res.text().catch(()=>null);
    throw new Error(text || 'Unauthorized');
  }

  if (!res.ok) {
    const text = await res.text().catch(()=>null);
    throw new Error(text || 'Request failed');
  }

  try {
    return await res.json();
  } catch (e) {
    return null;
  }
}

function escapeHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"\\'"); }
function formatMoney(n){ return '$' + (Number(n||0)).toFixed(2); }

function readStoredSession() {
  try {
    const raw = localStorage.getItem('authSession');
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function getCurrentRole() {
  const session = readStoredSession();
  if (session && session.role) return String(session.role).toLowerCase();
  const legacyRole = localStorage.getItem('role');
  return String(legacyRole || '').toLowerCase();
}

function isImporterRole(role) {
  return ['importer', 'buyer-importer', 'importer_role'].includes(String(role || '').toLowerCase());
}

function isSupplierRole(role) {
  return ['supplier', 'seller', 'producer'].includes(String(role || '').toLowerCase());
}

function refreshMarketplaceAccess() {
  const token = localStorage.getItem('token');
  const role = getCurrentRole();
  const isGuest = !token;

  marketplaceAccess = {
    isGuest: isGuest,
    role: role,
    showCommerceActions: isGuest || isImporterRole(role),
    canUseCommerceActions: Boolean(token) && isImporterRole(role)
  };

  return marketplaceAccess;
}

function applyMarketplaceAccessUI() {
  const access = refreshMarketplaceAccess();
  const cartDropdown = document.getElementById('cartDropdown');
  if (cartDropdown && cartDropdown.closest('.nav-item')) {
    cartDropdown.closest('.nav-item').style.display = access.showCommerceActions ? '' : 'none';
  }
}

function showMarketplaceAccessModal(mode) {
  const titleEl = document.getElementById('accessModalTitle');
  const messageEl = document.getElementById('accessModalMessage');
  const loginBtn = document.getElementById('accessModalLoginBtn');
  const registerBtn = document.getElementById('accessModalRegisterBtn');
  const closeBtn = document.getElementById('accessModalCloseBtn');

  if (!titleEl || !messageEl || !loginBtn || !registerBtn || !closeBtn) {
    if (mode === 'restricted') {
      alert('Cart and quote are available for importer accounts only.');
    } else {
      $('#loginRequiredModal').modal('show');
    }
    return;
  }

  if (mode === 'restricted') {
    titleEl.innerHTML = '<i class="fa fa-ban text-warning"></i> Importer Access Only';
    messageEl.textContent = 'Cart and quote are available for importer accounts only. Supplier accounts cannot use these actions.';
    loginBtn.classList.add('d-none');
    registerBtn.classList.add('d-none');
    closeBtn.classList.remove('d-none');
  } else {
    titleEl.innerHTML = '<i class="fa fa-exclamation-circle text-warning"></i> Importer Login Required';
    messageEl.textContent = 'Please log in or register as an importer to use quotes and cart.';
    loginBtn.classList.remove('d-none');
    registerBtn.classList.remove('d-none');
    closeBtn.classList.add('d-none');
  }

  $('#loginRequiredModal').modal('show');
}

// ----------------- CART -----------------
let cart = [];

function saveCart(){ localStorage.setItem('freshceryCart', JSON.stringify(cart)); }

function initCart(){
  try {
    const saved = localStorage.getItem('freshceryCart');
    if (saved) cart = JSON.parse(saved);
  } catch(e){ cart = []; }
  updateCartUI();
}

async function loadCartFromServer(){
  try {
    const access = refreshMarketplaceAccess();
    if (!access.canUseCommerceActions) {
      cart = [];
      updateCartUI();
      return;
    }
    const resp = await apiFetch('/cart'); // يفترض GET /api/cart
    if (resp && resp.items) {
      cart = resp.items.map(it => ({
        id: String(it.product_id || it.id),
        name: it.title || it.name || it.product_title || 'Item',
        price: Number(it.unit_price || it.price || 0),
        image: it.image || '',
        quantity: Number(it.quantity||1)
      }));
      saveCart();
      updateCartUI();
    } else {
      initCart();
    }
  } catch(e) {
    console.error('loadCartFromServer', e);
    initCart(); // fallback
  }
}

function showAddedModal(nameOrObj, items){
  // unified modal for both local/server additions
  const title = typeof nameOrObj === 'string' ? nameOrObj : (nameOrObj.title || nameOrObj.name || 'Item');
  const qty = (typeof nameOrObj === 'object' && (nameOrObj.quantity||nameOrObj.qty)) ? (nameOrObj.quantity||nameOrObj.qty) : '';
  const subline = qty ? `Qty: ${qty}` : '';
  const html = `
    <div class="modal fade" id="addedModal" tabindex="-1">
      <div class="modal-dialog modal-sm modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-body text-center">
            <h5><i class="fa fa-check-circle text-success"></i> Added to cart</h5>
            <p class="mb-1">${escapeHtml(title)} added successfully.</p>
            <p class="small text-muted">${escapeHtml(subline)}</p>
            <div class="d-flex justify-content-between mt-3">
              <button class="btn btn-light" data-dismiss="modal">Continue</button>
              <a href="/cart.html" class="btn btn-primary">View Cart</a>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  $('body').append(html);
  $('#addedModal').modal('show');
  $('#addedModal').on('hidden.bs.modal', function(){ $(this).remove(); });
}

async function addToCart(productId, name, price, image) {
  const access = refreshMarketplaceAccess();
  if (access.isGuest) {
    showMarketplaceAccessModal('guest');
    return;
  }

  if (!access.canUseCommerceActions) {
    showMarketplaceAccessModal('restricted');
    return;
  }

  try {
    const payload = { product_id: productId, quantity: 1 };
    const resp = await apiFetch('/cart', { method: 'POST', body: payload });

    if (resp && resp.items) {
      cart = resp.items.map(it => ({
        id: String(it.product_id || it.id),
        name: it.title || it.name || name || 'Item',
        price: Number(it.unit_price || it.price || price || 0),
        image: it.image || image || '',
        quantity: Number(it.quantity || 1)
      }));
      saveCart();
      updateCartUI();
    } else {
      // fallback: reload from server or local
      await loadCartFromServer().catch(()=>{});
    }

    showAddedModal(name);
  } catch (err) {
    console.error('addToCart error', err);
    alert(err.message || 'Error adding to cart');
  }
}

function removeFromCart(id){ cart = cart.filter(i=>i.id!==id); saveCart(); updateCartUI(); }

function updateQuantity(id, qty){
  const item = cart.find(i=>i.id===id);
  if (!item) return;
  if (qty < 1){ removeFromCart(id); return; }
  item.quantity = qty; saveCart(); updateCartUI();
}

function updateCartUI(){
  const totalItems = cart.reduce((s,i)=>s+Number(i.quantity||0),0);
  const countEl = document.getElementById('cartCount');
  if (countEl) countEl.innerText = totalItems;
  const container = document.getElementById('cartItems');
  const total = cart.reduce((s,i)=>s + (Number(i.price||0)*Number(i.quantity||0)),0);
  const totalEl = document.getElementById('cartTotal');
  if (!container) {
    if (totalEl) totalEl.innerText = formatMoney(total);
    return;
  }
  if (cart.length === 0){
    container.innerHTML = `<div class="empty-cart"><i class="fa fa-shopping-cart fa-2x"></i><p>Your cart is empty</p></div>`;
    if (totalEl) totalEl.innerText = formatMoney(0);
    return;
  }
  let html = '';
  cart.forEach(item=>{
    html += `
      <div class="media cart-item mb-2">
        <img class="mr-2" src="${escapeHtml(item.image)}" style="width:60px;height:60px;object-fit:cover;border-radius:8px">
        <div class="media-body">
          <h6 class="mt-0 mb-1">${escapeHtml(item.name)}</h6>
          <small class="text-muted">${formatMoney(item.price)}/kg</small>
          <div class="mt-1 d-flex align-items-center">
            <button class="btn btn-sm btn-light" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
            <input type="number" min="1" value="${item.quantity}" onchange="updateQuantity('${item.id}', parseInt(this.value))" style="width:60px;margin:0 6px;text-align:center">
            <button class="btn btn-sm btn-light" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
            <button class="btn btn-sm btn-outline-danger ml-2" onclick="removeFromCart('${item.id}')"><i class="fa fa-trash"></i></button>
          </div>
        </div>
        <div class="text-right">
          <strong>${formatMoney(item.price * item.quantity)}</strong>
        </div>
      </div>`;
  });
  container.innerHTML = html;
  if (totalEl) totalEl.innerText = formatMoney(total);
}

// ----------------- PRODUCTS render & fetch -----------------
function productCardHtml(p){
  const access = marketplaceAccess;
  const images = (function(){
    if (!p) return [];
    if (p.images){
      try { return JSON.parse(p.images); } catch(e){ return Array.isArray(p.images)?p.images:[]; }
    }
    return [];
  })();
  const img = (images.length && images[0]) ? (images[0].startsWith('http') ? images[0] : '/uploads/' + images[0]) : 'assets/img/vegetables.jpg';
  const certs = (p.certifications || '').split(',').filter(Boolean).map(c => `<span class="certification-badge">${escapeHtml(c)}</span>`).join(' ');
  const minPrice = (p.min_price || p.price) ? Number(p.min_price || p.price).toFixed(2) : '—';
  const maxPrice = (p.max_price || p.price) ? Number(p.max_price || p.price).toFixed(2) : '—';
  const status = (p.status || '').toUpperCase() || 'AVAILABLE';
  return `
    <div class="product-card position-relative" data-id="${p.id}">
      <div style="position:relative">
        <div class="product-badge">${escapeHtml(status)}</div>
<img class="card-img-top" src="${escapeHtml(img)}" alt="${escapeHtml(p.title)}">
      </div>
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <h5 class="card-title mb-0">${escapeHtml(p.title)}</h5>
          <span class="supplier-badge">${escapeHtml(p.supplier_name || p.businessName || '')}</span>
        </div>
        <div class="mb-2">${certs}</div>
        <p class="text-muted small mb-2">${escapeHtml((p.description||'').slice(0,140))}</p>

        <div class="product-stats mb-3">
          <div class="row text-center">
            <div class="col-4"><small>Min</small><div class="font-weight-bold">${p.min_order || '—'}</div></div>
            <div class="col-4"><small>Lead</small><div class="font-weight-bold">${p.lead_time || '—'}</div></div>
            <div class="col-4"><small>Stock</small><div class="font-weight-bold">${p.stock || 0}</div></div>
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center mb-2">
          <div><strong>${formatMoney(minPrice)} - ${formatMoney(maxPrice)}/kg</strong><br><small class="text-muted">Based on qty</small></div>
          <div class="text-success"><i class="fa fa-check-circle"></i></div>
        </div>

        <div class="product-actions d-flex">
          ${access.showCommerceActions ? `<button class="btn quote-btn btn-sm mr-1" data-action="quote" data-id="${p.id}"><i class="fa fa-file-invoice"></i> Quote</button>` : ''}
          ${access.showCommerceActions ? `<button class="btn cart-btn btn-sm mr-1" data-action="cart" data-id="${p.id}" data-name="${escapeHtml(p.title)}" data-price="${p.price||p.min_price||0}" data-img="${escapeHtml(img)}"><i class="fa fa-cart-plus"></i> Cart</button>` : ''}
          <button class="btn btn-outline-secondary btn-sm" data-action="view" data-id="${p.id}"><i class="fa fa-eye"></i></button>
        </div>
      </div>
    </div>
  `;
}

async function fetchProducts(params = {}){
  const usp = new URLSearchParams(params);
  const path = '/products' + (usp.toString() ? '?' + usp.toString() : '');
  return await apiFetch(path);
}

async function loadAndRenderProducts(filters = {}){
  try {
    refreshMarketplaceAccess();
    applyMarketplaceAccessUI();
    const grid = document.getElementById('productsGrid');
    if (grid) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:30px">Loading...</div>';
    const products = await fetchProducts(filters);
    if (!products || products.length === 0) {
      if (grid) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:30px">No products found</div>';
      return;
    }
    if (grid) grid.innerHTML = products.map(p => productCardHtml(p)).join('');
  } catch(e){
    console.error(e);
    const grid = document.getElementById('productsGrid');
    if (grid) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:30px;color:#c00">Error loading products</div>';
  }
}

// ----------------- QUICK VIEW & QUOTE -----------------
async function openQuickView(id){
  try {
    const access = refreshMarketplaceAccess();
    const p = await apiFetch('/products/' + id);
    if (!p) return alert('Product not found');
    const images = (p.images ? (function(){ try{return JSON.parse(p.images);}catch(e){return Array.isArray(p.images)?p.images:[]; } })() : []);
    const img = (images[0] ? (images[0].startsWith('http') ? images[0] : '/uploads/' + images[0]) : 'assets/img/vegetables.jpg');
    const html = `
      <div class="row">
        <div class="col-md-6"><img src="${escapeHtml(img)}" class="img-fluid rounded mb-2"><div>${(p.certifications||'').split(',').map(c=>`<span class="certification-badge">${escapeHtml(c)}</span>`).join(' ')}</div></div>
        <div class="col-md-6">
          <h4>${escapeHtml(p.title)}</h4>
          <p class="text-muted">Supplier: ${escapeHtml(p.supplier_name || p.businessName || '')}</p>
          <div class="mb-3"><h5 class="text-success">${formatMoney(p.min_price || p.price)} - ${formatMoney(p.max_price || p.price)}/kg</h5><small class="text-muted">Price varies by qty</small></div>
          <p><strong>Min order:</strong> ${p.min_order||'—'} kg</p>
          <p><strong>Lead time:</strong> ${p.lead_time||'—'}</p>
          <div class="d-flex">
            ${access.showCommerceActions ? '<button class="btn quote-btn mr-2" id="quickQuoteBtn">Request Quote</button>' : ''}
            ${access.showCommerceActions ? '<button class="btn cart-btn" id="quickAddBtn">Add to Cart</button>' : ''}
          </div>
        </div>
      </div>
    `;
    const container = document.getElementById('quickViewContent');
    if (container) container.innerHTML = html;
    $('#quickViewModal').modal('show');

    const quoteBtn = document.getElementById('quickQuoteBtn');
    const addBtn = document.getElementById('quickAddBtn');
    if (quoteBtn) quoteBtn.onclick = ()=>{ $('#quickViewModal').modal('hide'); openQuoteModal(p.id); };
    if (addBtn) addBtn.onclick = ()=>{ $('#quickViewModal').modal('hide'); addToCart(String(p.id), p.title, p.price||p.min_price||0, img); };
  } catch(e){ console.error(e); alert('Error'); }
}

function openQuoteModal(p){
  (async ()=>{
    const access = refreshMarketplaceAccess();
    if (access.isGuest) {
      showMarketplaceAccessModal('guest');
      return;
    }

    if (!access.canUseCommerceActions) {
      showMarketplaceAccessModal('restricted');
      return;
    }

    let product;
    if (typeof p === 'number' || typeof p === 'string') {
      product = await apiFetch('/products/' + p);
      if (!product) return alert('product not found');
    } else product = p;

    const html = `
      <form id="quoteFormApi">
        <input type="hidden" name="product_id" value="${escapeHtml(product.id)}">
        <div class="form-row">
          <div class="form-group col-md-6"><label>Product</label><input class="form-control" name="product" value="${escapeHtml(product.title)}" readonly></div>
          <div class="form-group col-md-6"><label>Supplier</label><input class="form-control" value="${escapeHtml(product.supplier_name||product.businessName||'')}" readonly></div>
        </div>
        <div class="form-row">
          <div class="form-group col-md-6"><label>Quantity (kg)</label><input class="form-control" name="quantity" type="number" min="1" value="${product.min_order||100}" required></div>
          <div class="form-group col-md-6"><label>Delivery timeline</label><input class="form-control" name="delivery_timeline"></div>
        </div>
        <div class="form-group"><label>Destination port</label><input class="form-control" name="destination_port" required></div>
        <div class="form-group"><label>Contact Email</label><input class="form-control" name="contact_email" type="email" required></div>
        <button class="btn btn-warning btn-block" type="submit"><i class="fa fa-paper-plane"></i> Submit Quote Request</button>
      </form>
    `;
    const container = document.getElementById('quoteModalContent');
    if (container) container.innerHTML = html;
    $('#quoteModal').modal('show');

    document.getElementById('quoteFormApi').onsubmit = async function(e){
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      try {
        const j = await apiFetch('/quotes', { method:'POST', body: payload });
        alert('Quote request submitted — suppliers will respond');
        $('#quoteModal').modal('hide');
      } catch(err){ console.error(err); alert(err.message || 'Error submitting quote'); }
    };
  })();
}

// ----------------- FILTERS -----------------
function applyFiltersUI(){
  const category = (document.getElementById('categoryFilter') || {}).value;
  const certification = (document.getElementById('certificationFilter') || {}).value;
  const quantity = (document.getElementById('quantityFilter') || {}).value;
  const search = (document.getElementById('searchFilter') || {}).value.trim();
  const params = {};
  if (category) params.category = category;
  if (certification) params.certification = certification;
  if (search) params.search = search;
  if (quantity) params.quantity = quantity;
  loadAndRenderProducts(params);
}
function clearFiltersUI(){
  if (document.getElementById('categoryFilter')) document.getElementById('categoryFilter').value = '';
  if (document.getElementById('certificationFilter')) document.getElementById('certificationFilter').value = '';
  if (document.getElementById('quantityFilter')) document.getElementById('quantityFilter').value = '';
  if (document.getElementById('searchFilter')) document.getElementById('searchFilter').value = '';
  applyFiltersUI();
}

// ----------------- EVENT DELEGATION -----------------
document.addEventListener('click', function(e){
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.getAttribute('data-action');
  const id = el.getAttribute('data-id');
  if (action === 'cart'){
    addToCart(id, el.getAttribute('data-name'), el.getAttribute('data-price'), el.getAttribute('data-img'));
  } else if (action === 'view'){
    openQuickView(id);
  } else if (action === 'quote'){
    openQuoteModal(id);
  }
});

// ----------------- jQuery small API helper & badge updater (compat) -----------------
$(function(){
  // deprecated authFetch replaced by apiFetch; wrapper kept for compatibility
  function authFetch(path, opts = {}) {
    return apiFetch(path, opts);
  }

  // API addToCart wrapper usable from templates
  window.addToCartApi = async function(productId, qty = 1) {
    try {
      const res = await authFetch('/cart', {
        method: 'POST',
        body: { product_id: productId, quantity: qty }
      });
      if (res && res.items) {
        updateCartBadge(res.items);
        showAddedModal({ title: res.items.find(i=>i.product_id == productId)?.title || 'Item', quantity: qty });
      } else {
        // fallback: reload local copy
        await loadCartFromServer();
        showAddedModal('Item');
      }
    } catch (err) {
      console.error(err);
      alert('خطأ في إضافة المنتج للكارت');
    }
  };

  function updateCartBadge(items) {
    const total = (items || []).reduce((s,i)=> s + Number(i.quantity || 0), 0);
    $('.badge#cartCount, .badge[data-badge="cart"]').text(total);
  }
});

// ----------------- INIT on DOM ready -----------------
document.addEventListener('DOMContentLoaded', function(){
  refreshMarketplaceAccess();
  applyMarketplaceAccessUI();
  initCart();
  // حاول تحمل السلة من السيرفر لو كان token موجود
  loadCartFromServer().catch(()=>{});
  loadAndRenderProducts();

  const applyBtn = document.getElementById('applyFiltersBtn');
  const clearBtn = document.getElementById('clearFiltersBtn');
  const searchInput = document.getElementById('searchFilter');
  if (applyBtn) applyBtn.addEventListener('click', applyFiltersUI);
  if (clearBtn) clearBtn.addEventListener('click', clearFiltersUI);
  if (searchInput) searchInput.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); applyFiltersUI(); } });
});
