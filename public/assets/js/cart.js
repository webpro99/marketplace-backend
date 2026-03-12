// cart.js (محدّث)
// لا تنسى تغيّر API_BASE إلى endpoint ديالك إلى بغيتي
const API_BASE = "http://72.60.45.156:5000/api";

// ----------------- util -----------------
function escapeHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"\\'"); }
function formatMoney(n){ return '€' + (Number(n||0)).toFixed(2); }

// ----------------- API helper -----------------
async function apiFetch(path, options = {}) {
  options = options || {};
  options.headers = options.headers || {};

  const token = localStorage.getItem("token");
  if (token) options.headers["Authorization"] = "Bearer " + token;

  // if body is a plain object and not FormData -> JSON
  if (options.body && !(options.body instanceof FormData)) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(API_BASE + path, options);

  if (res.status === 401 || res.status === 403) {
    // show login modal (bootstrap/jQuery)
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
  } catch(e) {
    return null;
  }
}

// ----------------- state -----------------
let cart = []; // local representation of cart (for dropdown / badge)
function saveCart(){ localStorage.setItem('freshceryCart', JSON.stringify(cart)); }
function loadCartLocal(){ 
  try {
    const saved = localStorage.getItem('freshceryCart');
    if (saved) cart = JSON.parse(saved) || [];
  } catch(e){ cart = []; }
}
function updateCartBadge(items){
  const total = (items || cart || []).reduce((s,i)=> s + Number(i.quantity || 0), 0);
  const countEls = document.querySelectorAll('#cartCount, .badge[data-badge="cart"], .badge#cartCount');
  countEls.forEach(el => el.innerText = total);
}

// ----------------- show modal (added) -----------------
function showAddedModal(nameOrObj){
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

// ----------------- load cart from server (and update local copy) -----------------
async function loadCartFromServer(){
  try {
    const resp = await apiFetch('/cart'); // GET /api/cart
    if (resp && resp.items) {
      // normalize items to local shape
      cart = resp.items.map(it => ({
        // some APIs return item.id (cart row id) and product_id; keep both if present
        cart_item_id: it.id || null,
        id: String(it.product_id || it.id || ''),
        title: it.title || it.name || it.product_title || 'Item',
        price: Number(it.unit_price || it.price || 0),
        image: it.image || '',
        quantity: Number(it.quantity || 1)
      }));
      saveCart();
      updateCartBadge(cart);
      renderCartDropdown(); // refresh dropdown preview if present
    } else {
      // empty cart -> clear local
      cart = [];
      saveCart();
      updateCartBadge([]);
      renderCartDropdown();
    }
  } catch(e){
    console.error('loadCartFromServer', e);
    // fallback to local copy
    loadCartLocal();
    updateCartBadge(cart);
    renderCartDropdown();
  }
}

// ----------------- add to cart -----------------
async function addToCart(productId, qty = 1, name = '', price = 0, image = '') {
  const token = localStorage.getItem('token');
  if (!token) {
    $('#loginRequiredModal').modal('show');
    return;
  }
  try {
    const payload = { product_id: productId, quantity: qty };
    const resp = await apiFetch('/cart', { method: 'POST', body: payload });
    if (resp && resp.items) {
      // sync local cart
      cart = resp.items.map(it => ({
        cart_item_id: it.id || null,
        id: String(it.product_id || it.id || ''),
        title: it.title || it.name || name || 'Item',
        price: Number(it.unit_price || it.price || price || 0),
        image: it.image || image || '',
        quantity: Number(it.quantity || 1)
      }));
      saveCart();
      updateCartBadge(cart);
      renderCartDropdown();
    } else {
      // fallback: try to reload from server
      await loadCartFromServer().catch(()=>{});
    }

    showAddedModal(name || 'Item');
  } catch (err) {
    console.error('addToCart error', err);
    alert(err.message || 'Error adding to cart');
  }
}

// make window API available for templates
window.addToCartApi = addToCart;

// ----------------- render cart dropdown (compact) -----------------
function renderCartDropdown(){
  const container = document.getElementById('cartItems'); // used in marketplace layout
  const totalEl = document.getElementById('cartTotal'); // used in both dropdown and cart page
  const countEl = document.getElementById('cartCount');

  const total = cart.reduce((s,i)=> s + (Number(i.price||0) * Number(i.quantity||0)), 0);

  if (countEl) countEl.innerText = cart.reduce((s,i)=> s + Number(i.quantity||0), 0);
  if (!container) {
    if (totalEl) totalEl.innerText = formatMoney(total);
    return;
  }

  if (cart.length === 0){
    container.innerHTML = `<div class="empty-cart text-center"><i class="fa fa-shopping-cart fa-2x"></i><p>Your cart is empty</p></div>`;
    if (totalEl) totalEl.innerText = formatMoney(0);
    return;
  }

  let html = '';
  cart.forEach(item=>{
    html += `
      <div class="media cart-item mb-2" data-id="${escapeHtml(String(item.id))}">
        <img class="mr-2" src="${escapeHtml(item.image || 'assets/img/vegetables.jpg')}" style="width:60px;height:60px;object-fit:cover;border-radius:8px">
        <div class="media-body">
          <h6 class="mt-0 mb-1">${escapeHtml(item.title)}</h6>
          <small class="text-muted">${formatMoney(item.price)}</small>
          <div class="mt-1 d-flex align-items-center">
            <button class="btn btn-sm btn-light" onclick="decreaseCartItem('${escapeHtml(String(item.id))}')">-</button>
            <input type="number" min="1" value="${item.quantity}" onchange="changeCartItemQty('${escapeHtml(String(item.id))}', parseInt(this.value))" style="width:60px;margin:0 6px;text-align:center">
            <button class="btn btn-sm btn-light" onclick="increaseCartItem('${escapeHtml(String(item.id))}')">+</button>
            <button class="btn btn-sm btn-outline-danger ml-2 remove-from-dropdown" onclick="removeCartItem('${escapeHtml(String(item.id))}')"><i class="fa fa-trash"></i></button>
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

// helpers used by dropdown buttons
window.increaseCartItem = async function(productId){
  // find cart item (we need cart_item_id if API expects cart row id)
  const row = cart.find(i => i.id === String(productId));
  if (!row) return;
  await apiFetch('/cart', { method:'POST', body: { product_id: productId, quantity: (row.quantity + 1) } })
    .then(()=> loadCartFromServer())
    .catch(err=>console.error(err));
};

window.decreaseCartItem = async function(productId){
  const row = cart.find(i => i.id === String(productId));
  if (!row) return;
  const newQty = Math.max(1, row.quantity - 1);
  if (newQty === 0) {
    await removeCartItem(productId);
    return;
  }
  await apiFetch('/cart/item/' + (row.cart_item_id || row.id), { method:'PUT', body: { quantity: newQty } })
    .then(()=> loadCartFromServer())
    .catch(err=>console.error(err));
};

window.changeCartItemQty = async function(productId, qty){
  if (!qty || qty < 1) return;
  const row = cart.find(i => i.id === String(productId));
  if (!row) return;
  await apiFetch('/cart/item/' + (row.cart_item_id || row.id), { method:'PUT', body: { quantity: qty } })
    .then(()=> loadCartFromServer())
    .catch(err=>console.error(err));
};

window.removeCartItem = async function(productId){
  const row = cart.find(i => i.id === String(productId));
  if (!row) return;
  try {
    await apiFetch('/cart/item/' + (row.cart_item_id || row.id), { method:'DELETE' });
    // reload cart from server
    await loadCartFromServer();
    // if cart page table row exists, remove it visually (loadCart will also refresh)
    const tr = document.querySelector(`tr[data-id="${escapeHtml(String(row.cart_item_id || row.id))}"]`);
    if (tr) tr.remove();
  } catch(e){
    console.error(e);
  }
};

// ----------------- CART PAGE (table) rendering -----------------
async function loadCart(){
  // This function fills the cart page table (#cartTableBody) and total (#cartTotal)
  try {
    const data = await apiFetch("/cart");
    const tbody = document.getElementById("cartTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (!data || !data.items || data.items.length === 0){
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center">Your cart is empty</td>
        </tr>
      `;
      const totalEl = document.getElementById("cartTotal");
      if (totalEl) totalEl.innerText = "€0.00";
      return;
    }

    let total = 0;
    data.items.forEach(item => {
      const itemIdForRow = item.id || item.product_id || '';
      const subtotal = Number(item.unit_price || item.price || 0) * Number(item.quantity || 0);
      total += subtotal;

      tbody.innerHTML += `
        <tr data-id="${escapeHtml(String(itemIdForRow))}">
          <td><img src="${escapeHtml(item.image || 'assets/img/vegetables.jpg')}" width="60"></td>
          <td>${escapeHtml(item.title || item.name || 'Product')}</td>
          <td>€${Number(item.unit_price || item.price || 0).toFixed(2)}</td>
          <td>
            <input type="number" value="${escapeHtml(String(item.quantity || 1))}" min="1" class="form-control qty-input" data-cart-item-id="${escapeHtml(String(itemIdForRow))}">
          </td>
          <td class="subtotal">€${subtotal.toFixed(2)}</td>
          <td><a href="#" class="remove-item text-danger"><i class="fa fa-times"></i></a></td>
        </tr>
      `;
    });

// داخل renderCartDropdown() أو أي دالة تعرض المجموع
// داخل الدالة loadCart() — بعد ما تحسب المتغير `total`:
const totalEl = document.getElementById("cartTotal");
if (totalEl) totalEl.innerText = "€" + total.toFixed(2);

// ----- أضف السطر التالي لتحديث الـ Order summary في صفحة الكارت -----
const totalPageEl = document.getElementById("cartTotalPage");
if (totalPageEl) totalPageEl.innerText = "€" + total.toFixed(2);

    // update local snapshot and badges
    await loadCartFromServer();
  } catch(e){
    console.error('loadCart error', e);
  }
}

// ----------------- event delegation for qty changes and remove on cart page -----------------
document.addEventListener("change", async function(e){
  // qty change on cart page (input.qty-input)
  const el = e.target;
  if (el.classList && el.classList.contains("qty-input")) {
    const tr = el.closest("tr");
    if (!tr) return;
    const id = tr.dataset.id; // this is cart row id or product id depending API
    const qty = parseInt(el.value) || 1;
    try {
      await apiFetch("/cart/item/" + id, { method: "PUT", body: { quantity: qty } });
      // reload the cart table to refresh subtotals
      await loadCart();
    } catch(err){
      console.error(err);
      alert('خطأ ف تحديث الكمية');
    }
  }
});

document.addEventListener("click", async function(e){
  // remove item on cart page
  if (e.target.closest(".remove-item")) {
    e.preventDefault();
    const tr = e.target.closest("tr");
    if (!tr) return;
    const id = tr.dataset.id;
    try {
      await apiFetch("/cart/item/" + id, { method: "DELETE" });
      tr.remove();
      await loadCart();
      await loadCartFromServer();
    } catch(err){
      console.error(err);
      alert('خطأ ف حذف العنصر');
    }
  }
});

// ----------------- INIT -----------------
document.addEventListener("DOMContentLoaded", function(){
  // load local snapshot first (fast)
  loadCartLocal();
  updateCartBadge(cart);
  renderCartDropdown();

  // then try to sync with server
  loadCartFromServer().catch(()=>{});

  // fill cart page table if present
  loadCart().catch(()=>{});
});