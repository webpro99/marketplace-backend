/* assets/js/supplier.js (مُحدَّث) */
const API_BASE = 'http://72.60.45.156:5000/api';
const token = localStorage.getItem('token');
if (!token) { window.location.href = 'login.html'; }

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

/* Simple app modal (uses bootstrap modal with id #appModal) — if you don't have it, we'll fallback to alert */
function showAppModal(title, body, type = 'info') {
  // if you want, create a reusable modal in HTML; for now use alert + console
  console.log(title, body);
  try { alert(title + '\n\n' + (typeof body === 'string' ? body : JSON.stringify(body))); } catch(e) {}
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
      let certs = [];
      try { certs = p.certifications ? (typeof p.certifications === 'string' ? (p.certifications || '').split(',').filter(Boolean) : p.certifications) : []; } catch(e) {}
      let images = [];
      try { images = p.images ? (typeof p.images === 'string' ? JSON.parse(p.images) : p.images) : []; } catch(e) {}
      const imgSrc = images.length ? ('/uploads/' + images[0]) : (p.image ? ('/uploads/' + p.image) : 'assets/img/products/placeholder.png');

      const col = $(`
        <div class="col-md-6 col-lg-4 mb-4" data-category="${p.category||''}" data-status="${p.status||''}" data-stock="${(p.stock||0)>0?'in_stock':'out_of_stock'}" data-certification="${certs.join(',')}">
          <div class="product-card dashboard-card h-100">
            <div class="product-image mb-3"><img src="${imgSrc}" class="img-fluid rounded" style="height:200px; width:100%; object-fit:cover;"></div>
            <div class="product-content">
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
                  <button class="btn btn-outline-warning btn-sm create-auction" data-id="${p.id}"><i class="fa fa-gavel"></i> Auction</button>
                  <button class="btn btn-outline-info btn-sm view-stats" data-id="${p.id}"><i class="fa fa-chart-bar"></i> Stats</button>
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
        // open edit modal (not included) OR reuse add modal for editing
        // For now show basic info:
        showAppModal('Edit product', `Product loaded: ${p.title}`);
      } catch (e) { showAppModal('Error', e.message, 'danger'); }
    });

    $('.create-auction').off('click').on('click', function() {
      const id = $(this).data('id');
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
    await loadProducts();
  } catch (e) {
    console.error(e);
    showAppModal('Error', e.message, 'danger');
  }
});

/* CREATE AUCTION */
$('#createAuctionBtn').off('click').on('click', async function() {
  try {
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

/* init: fill createAuction product select, load products and auctions */
$(document).ready(function() {

  // Navigation
  $('.supplier-sidebar .nav-link').click(function(e) {
    e.preventDefault();
    $('.supplier-sidebar .nav-link').removeClass('active');
    $(this).addClass('active');
    const section = $(this).data('section');
    $('.section-content').hide();
    $('#' + section).show();
  });

  // Fill product list for auction modal
  apiFetch('/supplier/products').then(products => {
    const sel = $('#createAuctionModal select[name="product_id"]');
    sel.empty();
    sel.append('<option value="">Choose Product</option>');
    products.forEach(p => sel.append(`<option value="${p.id}">${p.title}</option>`));
  }).catch(err => console.warn('could not load products for select', err));

  // initial loads
  loadProducts();
  loadAuctions();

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
  localStorage.removeItem('token');
  window.location.href = 'login.html';
});

// Wire analytics nav link
$('[data-section="analytics"]').click(() => setTimeout(loadSupplierAnalytics, 100));
// Wire relationships nav link
$('[data-section="relationships"]').click(() => setTimeout(loadRelationships, 100));
// Wire messages nav link
$('[data-section="messages"]').click(() => setTimeout(loadSupplierConversations, 100));
});

/* ============================================================
   SUPPLIER ANALYTICS
============================================================ */
const _sCharts = {};
function destroySChart(id){ if(_sCharts[id]){_sCharts[id].destroy();delete _sCharts[id];} }

function escHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmtCur(n){ return Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }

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
              Message
            </button>
          </td>
        </tr>`).join('') || '<tr><td colspan="6">No business relationships yet</td></tr>';
    }
  } catch(err){ console.error('loadRelationships error:', err); }
}

function openRateImporterModal(importerId, importerName){
  const score = parseInt(prompt(`Rate importer ${importerName} (1-5 stars):`));
  if(!score || score<1 || score>5){ alert('Invalid score'); return; }
  const review = prompt('Leave a short review (optional):') || '';
  apiFetch('/supplier/ratings', {method:'POST',body:{rated_id:importerId,score,review}})
    .then(()=>{ alert('Rating submitted!'); loadRelationships(); })
    .catch(err=>alert('Error: ' + err.message));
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
      <a href="#" class="list-group-item list-group-item-action ${_supplierActiveChatId===c.id?'active':''}"
         onclick="openSupplierChat(${c.id},'${escHtml(c.businessName||c.name)}');return false;">
        <div class="d-flex justify-content-between">
          <strong>${escHtml(c.businessName||c.name)}</strong>
          ${c.unread_count>0?`<span class="badge badge-danger">${c.unread_count}</span>`:''}
        </div>
        <small class="text-truncate d-block">${escHtml(c.last_message||'')}</small>
      </a>`).join('') || '<p class="p-3 text-muted">No conversations yet</p>';
  } catch(err){ console.error('loadSupplierConversations error:', err); }
}

async function openSupplierChat(userId, name){
  _supplierActiveChatId = userId;
  const header = document.getElementById('supplierChatHeader');
  const input  = document.getElementById('supplierChatInput');
  if(header) header.innerHTML = `<strong>${escHtml(name)}</strong>`;
  if(input)  input.style.display = '';
  await fetchSupplierMessages();
  if(_supplierChatPoll) clearInterval(_supplierChatPoll);
  _supplierChatPoll = setInterval(fetchSupplierMessages, 4000);
}

async function fetchSupplierMessages(){
  if(!_supplierActiveChatId) return;
  try {
    const data = await apiFetch('/chat/messages/' + _supplierActiveChatId);
    const box = document.getElementById('supplierChatMessages');
    if(!box) return;
    box.innerHTML = data.messages.map(m=>{
      const mine = m.sender_id !== _supplierActiveChatId;
      return `<div style="text-align:${mine?'right':'left'};margin:4px 0;">
        <span style="display:inline-block;background:${mine?'#2ecc71':'#ecf0f1'};color:${mine?'#fff':'#333'};padding:6px 10px;border-radius:12px;max-width:70%;">${escHtml(m.content)}</span>
        <div style="font-size:0.7rem;color:#aaa;">${new Date(m.created_at).toLocaleTimeString()}</div>
      </div>`;
    }).join('') || '<p class="text-muted text-center">No messages yet</p>';
    box.scrollTop = box.scrollHeight;
  } catch(err){ console.error('fetchSupplierMessages error:', err); }
}

function supplierSendMessage(){
  const input = document.getElementById('supplierMsgInput');
  if(!input || !_supplierActiveChatId) return;
  const content = input.value.trim();
  if(!content) return;
  apiFetch('/chat/messages', {method:'POST',body:{receiver_id:_supplierActiveChatId,content}})
    .then(()=>{ input.value=''; fetchSupplierMessages(); })
    .catch(err=>alert('Send failed: ' + err.message));
}

function openChatWith(userId, name){
  // Navigate to messages section and open chat
  $('[data-section="messages"]').click();
  setTimeout(()=>openSupplierChat(userId, name), 200);
}