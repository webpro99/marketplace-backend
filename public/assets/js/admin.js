/* assets/js/admin.js */

/* ====== CONFIG ====== */
const API_BASE = "http://72.60.45.156:5000/api/admin";
const token = localStorage.getItem("token");
const role = localStorage.getItem("role");
const REQUIRED_SUPPLIER_DOCUMENT_TYPES = [
  "business_license",
  "company_registration",
  "tax_certificate"
];

/* simple auth check */
if(!token || role !== "admin"){
  alert("Access denied - Admins only");
  window.location.href = "login.html";
}

/* ====== HELPERS ====== */
function safeText(v){ return v === null || v === undefined ? '' : v; }
function formatCurrency(n){ return Number(n || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2}); }
function escapeHtml(unsafe) {
  return String(unsafe || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function formatDateTime(value){
  if(!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}
function formatDocumentType(type){
  return String(type || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, function(char){ return char.toUpperCase(); });
}
function getDocumentUrl(fileName, folder){
  if(!fileName) return "";
  return `/${folder}/${encodeURIComponent(fileName)}`;
}
function getImporterDocumentUrl(fileName){
  if(!fileName) return "";
  if(String(fileName).indexOf("/") !== -1){
    return "/uploads/" + String(fileName).split("/").map(encodeURIComponent).join("/");
  }
  return "/uploads/" + encodeURIComponent(fileName);
}
function buildSupplierVerificationSummary(source, requiredTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES){
  const required = Array.isArray(requiredTypes) && requiredTypes.length
    ? requiredTypes.map(function(type){ return String(type || "").toLowerCase(); })
    : REQUIRED_SUPPLIER_DOCUMENT_TYPES.slice();

  if(Array.isArray(source)){
    const byType = new Map();
    source.forEach(function(doc){
      const type = String(doc.type || "").toLowerCase();
      if(type){
        byType.set(type, doc);
      }
    });

    const approved = required.filter(function(type){
      const doc = byType.get(type);
      return doc && doc.status === "approved";
    }).length;
    const pending = required.filter(function(type){
      const doc = byType.get(type);
      return doc && doc.status === "pending";
    }).length;
    const rejected = required.filter(function(type){
      const doc = byType.get(type);
      return doc && doc.status === "rejected";
    }).length;
    const missing = required.filter(function(type){
      return !byType.has(type);
    }).length;

    return {
      requiredCount: required.length,
      uploadedDocs: byType.size,
      approvedDocs: approved,
      pendingDocs: pending,
      rejectedDocs: rejected,
      missingDocs: missing
    };
  }

  const approved = Number(source.approvedDocs || 0);
  const pending = Number(source.pendingDocs || 0);
  const rejected = Number(source.rejectedDocs || 0);
  const uploaded = Number(source.uploadedDocs || 0);
  const requiredCount = required.length;
  const missing = Math.max(requiredCount - uploaded, 0);

  return {
    requiredCount: requiredCount,
    uploadedDocs: uploaded,
    approvedDocs: approved,
    pendingDocs: pending,
    rejectedDocs: rejected,
    missingDocs: missing
  };
}
function getVerificationMeta(item, requiredTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES){
  const summary = buildSupplierVerificationSummary(item, requiredTypes);
  const rejected = summary.rejectedDocs;
  const pending = summary.pendingDocs;
  const approved = summary.approvedDocs;
  const missing = summary.missingDocs;
  const requiredCount = summary.requiredCount;

  if(rejected > 0) return { label: "Rejected", className: "status-rejected" };
  if(requiredCount > 0 && approved >= requiredCount) return { label: "Approved", className: "status-approved" };
  if(pending > 0) return { label: "Pending Review", className: "status-pending" };
  if(missing > 0 && approved > 0) return { label: "Missing Documents", className: "status-pending" };
  if(summary.uploadedDocs > 0) return { label: "Pending Review", className: "status-pending" };
  return { label: "No Uploads", className: "status-suspended" };
}
function getImporterVerificationMeta(importer){
  const hasFile = Boolean(importer.business_license);
  const hasLicense = Boolean(importer.importLicenseNumber);

  if(importer.status === "active" && (hasFile || hasLicense)){
    return { label: "Approved", className: "status-approved" };
  }
  if(importer.status === "suspended" && (hasFile || hasLicense)){
    return { label: "Rejected", className: "status-rejected" };
  }
  if(hasFile || hasLicense || importer.companyName){
    return { label: "Pending Review", className: "status-pending" };
  }
  return { label: "Incomplete", className: "status-suspended" };
}

/* ====== GLOBAL STATE FOR MODALS ====== */
let selectedUserId = null;
let selectedAction = null;

let selectedSupplierId = null;
let supplierAction = null;

let importerActionId = null;
let importerActionType = null;
let reviewImporterId = null;

/* ====== GENERIC FETCH WRAPPER (adds Authorization header) ====== */
async function apiFetch(path, opts = {}){
  const headers = opts.headers ? {...opts.headers} : {};
  headers.Authorization = "Bearer " + token;
  const final = {...opts, headers};
  const url = path.startsWith("http") ? path : `${API_BASE}${path.startsWith("/") ? path : "/" + path}`;
  return fetch(url, final);
}

/* ====== LOAD USERS ====== */
async function loadUsers(){
  try{
    const res = await apiFetch("/users");
    if(!res.ok){ console.error("users fetch error", res.status); return; }
    const users = await res.json();
    const tbody = document.getElementById("usersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    users.forEach(u => {
      if(u.role === "admin") return;
      tbody.innerHTML += `
<tr>
<td>#USR-${u.id}</td>
<td>${escapeHtml(u.name)}</td>
<td>${escapeHtml(u.email)}</td>
<td>${escapeHtml(u.role)}</td>
<td>
  <span class="status-badge ${
    u.status === 'active' ? 'status-active' :
    u.status === 'pending' ? 'status-pending' :
    u.status === 'suspended' ? 'status-suspended' :
    'status-active'
  }">${escapeHtml(u.status || "active")}</span>
</td>
<td>${u.created_at ? new Date(u.created_at).toLocaleString() : ''}</td>
<td>
  <button class="btn btn-sm btn-info" onclick="viewUser(${u.id})">View</button>
  <button class="btn btn-sm btn-warning" onclick="editUser(${u.id})">Edit</button>
  ${
    u.status === "suspended"
    ? `<button class="btn btn-sm btn-success" onclick="activateUser(${u.id})">Activate</button>`
    : `<button class="btn btn-sm btn-danger" onclick="suspendUser(${u.id})">Suspend</button>`
  }
</td>
</tr>
`;
    });
  }catch(err){
    console.error("loadUsers error", err);
  }
}

/* ====== LOAD SUPPLIERS ====== */
async function loadSuppliers(){
  try{
    const res = await apiFetch("/suppliers");
    if(!res.ok){ console.error("suppliers fetch error", res.status); return; }
    const suppliers = await res.json();
    const tbody = document.getElementById("suppliersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    suppliers.forEach(s => {
      const verification = getVerificationMeta(s);
      const summary = buildSupplierVerificationSummary(s);
      const pendingDocs = Number(s.pendingDocs || 0);
      tbody.innerHTML += `
<tr>
  <td>#SUP-${s.id}</td>
  <td>${escapeHtml(s.businessName || s.name)}</td>
  <td>${escapeHtml(s.name)}</td>
  <td>${summary.uploadedDocs}/${summary.requiredCount}${pendingDocs ? ` <small class="text-warning">(${pendingDocs} pending)</small>` : ""}</td>
  <td><span class="status-badge ${verification.className}">${verification.label}</span></td>
  <td class="text-nowrap">${formatDateTime(s.last_document_at)}</td>
  <td class="approval-actions">
    <button class="btn btn-sm btn-info" onclick="viewSupplier(${s.id})">Review</button>
  </td>
</tr>
`;
    });
    const nb = document.querySelector('.nav-link[data-section="suppliers"] .notification-badge');
    if(nb) { const count = suppliers.filter(s => Number(s.pendingDocs || 0) > 0).length; nb.innerText = count; nb.style.display = count > 0 ? 'flex' : 'none'; }
  }catch(err){
    console.error("loadSuppliers error", err);
  }
}

/* ====== LOAD IMPORTERS ====== */
async function loadImporters(){
  try{
    const res = await apiFetch("/importers");
    if(!res.ok){ console.error("importers fetch error", res.status); return; }
    const importers = await res.json();
    const tbody = document.getElementById("importersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    importers.forEach(i => {
      const verification = getImporterVerificationMeta(i);
      const fileLink = i.business_license
        ? `<a href="${getImporterDocumentUrl(i.business_license)}" target="_blank">View file</a>`
        : '<span class="text-muted">No file</span>';
      tbody.innerHTML += `
<tr>
  <td>#IMP-${i.id}</td>
  <td>${escapeHtml(i.companyName || "-")}</td>
  <td>${escapeHtml(i.name || "-")}</td>
  <td>${escapeHtml(i.importLicenseNumber || "-")}</td>
  <td>${fileLink}</td>
  <td><span class="status-badge ${verification.className}">${verification.label}</span></td>
  <td class="approval-actions">
    <button class="btn btn-sm btn-info" onclick="viewImporter(${i.id})">Review</button>
    <button class="btn btn-sm btn-success" onclick="approveImporterVerification(${i.id})">Approve</button>
    <button class="btn btn-sm btn-danger" onclick="rejectImporterVerification(${i.id})">Reject</button>
  </td>
</tr>
`;
    });
    const nb = document.querySelector('.nav-link[data-section="importers"] .notification-badge');
    if(nb) { const count = importers.filter(i => getImporterVerificationMeta(i).label === "Pending Review").length; nb.innerText = count; nb.style.display = count > 0 ? 'flex' : 'none'; }
  }catch(err){
    console.error("loadImporters error", err);
  }
}

/* ====== LOAD AUCTIONS ====== */
async function loadAuctions(){
  try{
    const res = await apiFetch("/auctions");
    if(!res.ok){ console.error("auctions fetch error", res.status); return; }
    const auctions = await res.json();
    const tbody = document.getElementById("auctionsTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    auctions.forEach(a => {
      const statusClass = a.status === 'live' ? 'status-active' : a.status === 'paused' ? 'status-suspended' : (a.status === 'upcoming' ? 'status-pending' : 'status-suspended');
      tbody.innerHTML += `
<tr>
  <td>#AUC-${a.id}</td>
  <td>${escapeHtml(a.product_title || "-")}</td>
  <td>${escapeHtml(a.supplier_name || "-")}</td>
  <td>${escapeHtml(a.quantity || "-")}</td>
  <td>${a.current_price ? '$' + formatCurrency(a.current_price) : '-'}</td>
  <td><span class="status-badge ${statusClass}">${escapeHtml(a.status || '')}</span></td>
  <td>${a.end_time ? new Date(a.end_time).toLocaleString() : '-'}</td>
  <td>
    <button class="btn btn-sm btn-info" onclick="viewAuction(${a.id})">View</button>
      <button class="btn btn-sm btn-warning" onclick="editAuction(${a.id})">Edit</button>
    <button class="btn btn-sm btn-warning" onclick="pauseAuction(${a.id})">Pause</button>
    <button class="btn btn-sm btn-danger" onclick="cancelAuction(${a.id})">Cancel</button>
  </td>
</tr>
`;
    });
    const liveCount = auctions.filter(x => x.status === 'live').length;
    const liveEl = document.getElementById("liveAuctions");
    if(liveEl) liveEl.innerText = liveCount;
  }catch(err){
    console.error("loadAuctions error", err);
  }
}

/* ====== LOAD PRODUCTS ====== */
async function loadProducts(){
  try{
    const res = await apiFetch("/products");
    if(!res.ok){ console.error("products fetch error", res.status); return; }
    const products = await res.json();
    const tbody = document.getElementById("productsTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    products.forEach(p => {
      tbody.innerHTML += `
<tr>
  <td>#PROD-${p.id}</td>
  <td>${escapeHtml(p.title)}</td>
  <td>${escapeHtml(p.category || '-')}</td>
  <td>${escapeHtml(p.supplier_name || '-')}</td>
  <td>${p.price ? '$' + formatCurrency(p.price) : '-'}</td>
  <td><span class="status-badge ${p.status && (p.status.toLowerCase()==='approved') ? 'status-approved' : p.status === 'pending' ? 'status-pending' : 'status-suspended'}">${escapeHtml(p.status || '-')}</span></td>
  <td>${escapeHtml(p.certifications || '-')}</td>
  <td>
    <button class="btn btn-sm btn-info" onclick="viewProduct(${p.id})">View</button>
    <button class="btn btn-sm btn-warning" onclick="editProduct(${p.id})">Edit</button>
    <button class="btn btn-sm btn-danger" onclick="disableProduct(${p.id})">Disable</button>
  </td>
</tr>
`;
    });
  }catch(err){
    console.error("loadProducts error", err);
  }
}

/* ====== STATS ====== */
async function loadStats(){
  try{
    const res = await apiFetch("/stats");
    if(!res.ok){ console.error("stats fetch error", res.status); return; }
    const stats = await res.json();
    const totalUsersEl = document.getElementById("totalUsers");
    const activeSuppliersEl = document.getElementById("activeSuppliers");
    const liveAuctionsEl = document.getElementById("liveAuctions");
    const revenueEl = document.getElementById("revenue");
    if(totalUsersEl) totalUsersEl.innerText = stats.totalUsers || 0;
    if(activeSuppliersEl) activeSuppliersEl.innerText = stats.activeSuppliers || 0;
    if(liveAuctionsEl) liveAuctionsEl.innerText = stats.liveAuctions || 0;
    if(revenueEl) revenueEl.innerText = "$" + formatCurrency(stats.revenue || 0);
  }catch(err){
    console.error("loadStats error", err);
  }
}

/* ====== LOAD ORDERS ====== */
async function loadOrders(){
  try{
    const res = await apiFetch("/orders");
    if(!res.ok){ console.error("orders fetch error", res.status); return; }
    const orders = await res.json();
    const tbody = document.getElementById("ordersTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";
    orders.forEach(o => {
      tbody.innerHTML += `
<tr>
  <td>${escapeHtml(o.order_ref || ('ORD-' + o.id))}</td>
  <td>${escapeHtml(o.buyer_name || o.buyer_id)}</td>
  <td>${escapeHtml(o.seller_name || o.seller_id)}</td>
  <td>${escapeHtml(o.product_title || o.product_id)}<br><small class="text-muted text-uppercase">${escapeHtml(o.order_source || 'order')}</small></td>
  <td>${escapeHtml(o.quantity)}</td>
  <td>$${formatCurrency(o.unit_price)}</td>
  <td>$${formatCurrency(o.amount)}</td>
  <td><span class="status-badge ${o.status === 'pending' ? 'status-pending' : o.status === 'paid' ? 'status-active' : o.status === 'shipped' ? 'status-approved' : 'status-suspended'}">${escapeHtml(o.status)}</span></td>
  <td>${o.created_at ? new Date(o.created_at).toLocaleString() : ''}</td>
  <td>
    <button class="btn btn-sm btn-info" onclick="viewOrder(${o.id})">View</button>
    <button class="btn btn-sm btn-success" onclick="changeOrderStatus(${o.id}, 'paid')">Mark Paid</button>
    <button class="btn btn-sm btn-warning" onclick="changeOrderStatus(${o.id}, 'shipped')">Mark Shipped</button>
    <button class="btn btn-sm btn-danger" onclick="changeOrderStatus(${o.id}, 'cancelled')">Cancel</button>
  </td>
</tr>
`;
    });
  }catch(err){
    console.error("loadOrders error", err);
  }
}

/* ====== NAV helpers (view/edit entities) ====== */
async function viewUser(id){
  try{
    const res = await apiFetch(`/users/${id}`);
    if(!res.ok){ alert("Failed to load user"); return; }
    const user = await res.json();
    const nameEl = document.getElementById("viewUserName");
    const emailEl = document.getElementById("viewUserEmail");
    const roleEl = document.getElementById("viewUserRole");
    const phoneEl = document.getElementById("viewUserPhone");
    const statusEl = document.getElementById("viewUserStatus");
    if(nameEl) nameEl.value = user.name || "";
    if(emailEl) emailEl.value = user.email || "";
    if(roleEl) roleEl.value = user.role || "";
    if(phoneEl) phoneEl.value = user.phone || "";
    if(statusEl) statusEl.value = user.status || "active";
    $("#userModal").modal("show");
  }catch(err){
    console.error(err);
  }
}

async function editUser(id){
  try{
    const res = await apiFetch(`/users/${id}`);
    if(!res.ok){ alert("Failed to load user for edit"); return; }
    const user = await res.json();
    document.getElementById("editUserId").value = user.id || "";
    document.getElementById("editName").value = user.name || "";
    document.getElementById("editEmail").value = user.email || "";
    document.getElementById("editUsername").value = user.username || "";
    document.getElementById("editPhone").value = user.phone || "";
    document.getElementById("editRole").value = user.role || "user";
    document.getElementById("editStatus").value = user.status || "active";
    $("#editUserModal").modal("show");
  }catch(err){
    console.log(err);
  }
}

/* ====== USER STATUS MODALS (suspend/activate) ====== */
function suspendUser(id){
  selectedUserId = id;
  selectedAction = "suspend";
  const titleEl = document.getElementById("statusModalTitle");
  const textEl = document.getElementById("statusModalText");
  const confirmBtn = document.getElementById("statusModalConfirm");
  if(titleEl) titleEl.innerText = "Suspend User";
  if(textEl) textEl.innerText = "Are you sure you want to suspend this user?";
  if(confirmBtn){ confirmBtn.className = "btn btn-danger"; confirmBtn.innerText = "Suspend"; }
  $("#statusModal").modal("show");
}

function activateUser(id){
  selectedUserId = id;
  selectedAction = "activate";
  const titleEl = document.getElementById("statusModalTitle");
  const textEl = document.getElementById("statusModalText");
  const confirmBtn = document.getElementById("statusModalConfirm");
  if(titleEl) titleEl.innerText = "Activate User";
  if(textEl) textEl.innerText = "Are you sure you want to activate this user?";
  if(confirmBtn){ confirmBtn.className = "btn btn-success"; confirmBtn.innerText = "Activate"; }
  $("#statusModal").modal("show");
}

/* handler for status modal confirm (users) */
async function handleStatusModalConfirm(){
  if(!selectedUserId || !selectedAction) return;
  try{
    let url = selectedAction === "suspend"
      ? `/users/${selectedUserId}/suspend`
      : `/users/${selectedUserId}/activate`;
    const res = await apiFetch(url, { method: "PUT" });
    if(!res.ok){ alert("Operation failed"); return; }
    $("#statusModal").modal("hide");
    selectedUserId = null;
    selectedAction = null;
    await loadUsers();
  }catch(err){
    console.error(err);
  }
}

/* ====== SUPPLIER VIEW/EDIT/SUSPEND/ACTIVATE ====== */
async function viewSupplier(id){
  try{
    const res = await apiFetch(`/suppliers/${id}/documents`);
    if(!res.ok){ alert("Failed to load supplier documents"); return; }
    const data = await res.json();
    const supplier = data.supplier || {};
    const documents = data.documents || [];
    const requiredTypes = Array.isArray(data.requiredTypes) && data.requiredTypes.length
      ? data.requiredTypes
      : REQUIRED_SUPPLIER_DOCUMENT_TYPES;
    const summary = getVerificationMeta(documents, requiredTypes);
    const documentsByType = new Map();
    documents.forEach(function(doc){
      documentsByType.set(String(doc.type || "").toLowerCase(), doc);
    });

    const nameEl = document.getElementById("viewSupplierName");
    const emailEl = document.getElementById("viewSupplierEmail");
    const businessEl = document.getElementById("viewSupplierBusiness");
    const statusEl = document.getElementById("viewSupplierStatus");
    const tbody = document.getElementById("supplierDocumentsTableBody");

    if(nameEl) nameEl.textContent = supplier.name || "-";
    if(emailEl) emailEl.textContent = supplier.email || "-";
    if(businessEl) businessEl.textContent = supplier.businessName || supplier.name || "-";
    if(statusEl){
      statusEl.className = `status-badge ${summary.className}`;
      statusEl.textContent = summary.label;
    }
    if(tbody){
      tbody.innerHTML = requiredTypes.map(function(type){
        const doc = documentsByType.get(String(type || "").toLowerCase());
        if(!doc){
          return `
<tr>
  <td>${escapeHtml(formatDocumentType(type))}</td>
  <td><span class="text-muted">Not uploaded yet</span></td>
  <td><span class="status-badge status-pending">missing</span></td>
  <td>-</td>
  <td><span class="text-muted">Waiting for supplier upload</span></td>
</tr>
`;
        }

        const fileLink = doc.file
          ? `<a href="${getDocumentUrl(doc.file, "uploads/supplier-documents")}" target="_blank">Open file</a>`
          : '<span class="text-muted">No file</span>';
        const statusClass = doc.status === "approved"
          ? "status-approved"
          : doc.status === "rejected"
            ? "status-rejected"
            : "status-pending";
        return `
<tr>
  <td>${escapeHtml(formatDocumentType(doc.type))}</td>
  <td>${fileLink}</td>
  <td><span class="status-badge ${statusClass}">${escapeHtml(doc.status || "pending")}</span></td>
  <td>${formatDateTime(doc.created_at)}</td>
  <td>
    <button class="btn btn-sm btn-success" onclick="updateSupplierDocumentStatus(${supplier.id}, ${doc.id}, 'approved')">Approve</button>
    <button class="btn btn-sm btn-danger" onclick="updateSupplierDocumentStatus(${supplier.id}, ${doc.id}, 'rejected')">Reject</button>
  </td>
</tr>
`;
      }).join("");
    }
    $("#viewSupplierModal").modal("show");
  }catch(err){
    console.log(err);
  }
}

async function updateSupplierDocumentStatus(supplierId, documentId, status){
  try{
    const res = await apiFetch(`/suppliers/${supplierId}/documents/${documentId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if(!res.ok){
      const txt = await res.text().catch(()=>"");
      alert(txt || "Failed to update document status");
      return;
    }
    await viewSupplier(supplierId);
    await loadSuppliers();
  }catch(err){
    console.error("updateSupplierDocumentStatus error", err);
  }
}

async function bulkUpdateSupplierDocuments(supplierId, status){
  try{
    const res = await apiFetch(`/suppliers/${supplierId}/documents`);
    if(!res.ok){ alert("Failed to load supplier documents"); return; }
    const data = await res.json();
    const pendingDocs = (data.documents || []).filter(doc => doc.status === "pending");
    if(!pendingDocs.length){
      alert("No pending documents for this supplier.");
      return;
    }

    for(const doc of pendingDocs){
      await apiFetch(`/suppliers/${supplierId}/documents/${doc.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
    }

    await loadSuppliers();
    if($("#viewSupplierModal").hasClass("show")){
      await viewSupplier(supplierId);
    }
  }catch(err){
    console.error("bulkUpdateSupplierDocuments error", err);
  }
}

async function editSupplier(id){
  try{
    const res = await apiFetch(`/suppliers/${id}`);
    if(!res.ok){ alert("Failed to load supplier for edit"); return; }
    const supplier = await res.json();
    document.getElementById("editSupplierId").value = supplier.id || "";
    document.getElementById("editSupplierName").value = supplier.name || "";
    document.getElementById("editSupplierEmail").value = supplier.email || "";
    document.getElementById("editSupplierBusiness").value = supplier.businessName || "";
    document.getElementById("editSupplierCategory").value = supplier.productCategory || "";
    $("#editSupplierModal").modal("show");
  }catch(err){
    console.log(err);
  }
}

async function saveSupplier(){
  const id = document.getElementById("editSupplierId").value;
  const data = {
    name: document.getElementById("editSupplierName").value,
    email: document.getElementById("editSupplierEmail").value,
    businessName: document.getElementById("editSupplierBusiness").value,
    productCategory: document.getElementById("editSupplierCategory").value
  };
  try{
    const res = await apiFetch(`/suppliers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if(!res.ok){ alert("Update failed"); return; }
    $("#editSupplierModal").modal("hide");
    await loadSuppliers();
  }catch(err){
    console.log(err);
  }
}

/* supplier confirm modal openers */
function suspendSupplier(id){
  selectedSupplierId = id;
  supplierAction = "suspend";
  document.getElementById("supplierStatusTitle").innerText = "Suspend Supplier";
  document.getElementById("supplierStatusText").innerText = "Are you sure you want to suspend this supplier?";
  const btn = document.getElementById("confirmSupplierStatus");
  if(btn){ btn.className = "btn btn-danger"; btn.innerText = "Suspend"; }
  $("#supplierStatusModal").modal("show");
}
function activateSupplier(id){
  selectedSupplierId = id;
  supplierAction = "activate";
  document.getElementById("supplierStatusTitle").innerText = "Activate Supplier";
  document.getElementById("supplierStatusText").innerText = "Are you sure you want to activate this supplier?";
  const btn = document.getElementById("confirmSupplierStatus");
  if(btn){ btn.className = "btn btn-success"; btn.innerText = "Activate"; }
  $("#supplierStatusModal").modal("show");
}

/* supplier confirm handler */
async function handleConfirmSupplierStatus(){
  if(!selectedSupplierId || !supplierAction) return;
  try{
    const url = supplierAction === "suspend"
      ? `/suppliers/${selectedSupplierId}/suspend`
      : `/suppliers/${selectedSupplierId}/activate`;
    const res = await apiFetch(url, { method: "PUT" });
    if(!res.ok){ alert("Operation failed"); return; }
    $("#supplierStatusModal").modal("hide");
    selectedSupplierId = null;
    supplierAction = null;
    await loadSuppliers();
  }catch(err){
    console.error(err);
  }
}

/* ====== IMPORTER VIEW/EDIT/SUSPEND/ACTIVATE (uses unified modal confirm) ====== */
async function viewImporter(id){
  try{
    const res = await apiFetch(`/importers/${id}`);
    if(!res.ok){ alert("Failed to load importer"); return; }
    const importer = await res.json();
    reviewImporterId = id;
    document.getElementById("viewImporterName").value = importer.name || "";
    document.getElementById("viewImporterEmail").value = importer.email || "";
    document.getElementById("viewImporterCompany").value = importer.companyName || "";
    document.getElementById("viewImporterCountry").value = importer.countriesOfInterest || "";
    document.getElementById("viewImporterLicense").value = importer.importLicenseNumber || "";
    document.getElementById("viewImporterStatus").value = getImporterVerificationMeta(importer).label;
    const fileWrap = document.getElementById("viewImporterFileWrap");
    if(fileWrap){
      fileWrap.innerHTML = importer.business_license
        ? `<a href="${getImporterDocumentUrl(importer.business_license)}" target="_blank">Open uploaded file</a>`
        : '<span class="text-muted">No file uploaded</span>';
    }
    $("#viewImporterModal").modal("show");
  }catch(err){
    console.log(err);
  }
}

async function approveImporterVerification(id){
  try{
    const res = await apiFetch(`/importers/${id}/activate`, { method: "PUT" });
    if(!res.ok){ alert("Failed to approve importer"); return; }
    await loadImporters();
    if(reviewImporterId === id && $("#viewImporterModal").hasClass("show")){
      await viewImporter(id);
    }
  }catch(err){
    console.error("approveImporterVerification error", err);
  }
}

async function rejectImporterVerification(id){
  try{
    const res = await apiFetch(`/importers/${id}/suspend`, { method: "PUT" });
    if(!res.ok){ alert("Failed to reject importer"); return; }
    await loadImporters();
    if(reviewImporterId === id && $("#viewImporterModal").hasClass("show")){
      await viewImporter(id);
    }
  }catch(err){
    console.error("rejectImporterVerification error", err);
  }
}

async function editImporter(id){
  try{
    const res = await apiFetch(`/importers/${id}`);
    if(!res.ok){ alert("Failed to load importer for edit"); return; }
    const importer = await res.json();
    document.getElementById("editImporterId").value = importer.id || "";
    document.getElementById("editImporterName").value = importer.name || "";
    document.getElementById("editImporterEmail").value = importer.email || "";
    document.getElementById("editImporterCompany").value = importer.companyName || "";
    document.getElementById("editImporterCountry").value = importer.countriesOfInterest || "";
    $("#editImporterModal").modal("show");
  }catch(err){
    console.log(err);
  }
}

async function saveImporter(){
  const id = document.getElementById("editImporterId").value;
  const data = {
    name: document.getElementById("editImporterName").value,
    email: document.getElementById("editImporterEmail").value,
    companyName: document.getElementById("editImporterCompany").value,
    countriesOfInterest: document.getElementById("editImporterCountry").value
  };
  try{
    const res = await apiFetch(`/importers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if(!res.ok){ alert("Update failed"); return; }
    $("#editImporterModal").modal("hide");
    await loadImporters();
  }catch(err){
    console.log(err);
  }
}

/* importer confirm modal opener */
function confirmImporterStatus(id, type){
  importerActionId = id;
  importerActionType = type;
  if(type === "suspend"){
    document.getElementById("supplierStatusTitle").innerText = "Suspend Importer";
    document.getElementById("supplierStatusText").innerText = "Are you sure you want to suspend this importer?";
    const btn = document.getElementById("confirmSupplierStatus");
    if(btn){ btn.className = "btn btn-danger"; btn.innerText = "Suspend"; }
  } else {
    document.getElementById("supplierStatusTitle").innerText = "Activate Importer";
    document.getElementById("supplierStatusText").innerText = "Are you sure you want to activate this importer?";
    const btn = document.getElementById("confirmSupplierStatus");
    if(btn){ btn.className = "btn btn-success"; btn.innerText = "Activate"; }
  }
  $("#supplierStatusModal").modal("show");
}

/* importer confirm handler */
async function handleConfirmImporterStatus(){
  if(!importerActionId || !importerActionType) return;
  try{
    const url = importerActionType === "suspend"
      ? `/importers/${importerActionId}/suspend`
      : `/importers/${importerActionId}/activate`;
    const res = await apiFetch(url, { method: "PUT" });
    if(!res.ok){ alert("Operation failed"); return; }
    $("#supplierStatusModal").modal("hide");
    importerActionId = null;
    importerActionType = null;
    await loadImporters();
  }catch(err){
    console.error(err);
  }
}

/* ====== ORDER helpers ====== */
async function viewOrder(id){
  try{
    const res = await apiFetch(`/orders/${id}`);
    if(!res.ok){ console.error("order fetch error", res.status); return; }
    const o = await res.json();
    // quick modal/alert (you can replace by proper modal)
    alert(`Order #${o.id}\nBuyer: ${o.buyer_name}\nProduct: ${o.product_title}\nAmount: $${formatCurrency(o.amount)}\nStatus: ${o.status}`);
  }catch(err){
    console.error("viewOrder error", err);
  }
}

async function changeOrderStatus(id, status){
  if(!confirm(`Are you sure you want to set order ${id} -> ${status}?`)) return;
  try{
    const res = await apiFetch(`/orders/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if(!res.ok){ alert("Failed to update status"); return; }
    await loadOrders();
  }catch(err){
    console.error("changeOrderStatus error", err);
  }
}

/* ====== EDIT / SAVE USER ====== */
async function saveUser(){
  const id = document.getElementById("editUserId").value;
  const data = {
    name:document.getElementById("editName").value,
    email:document.getElementById("editEmail").value,
    username:document.getElementById("editUsername").value,
    phone:document.getElementById("editPhone").value,
    role:document.getElementById("editRole").value,
    status:document.getElementById("editStatus").value
  };
  try{
    const res = await apiFetch(`/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if(!res.ok){ alert("Update failed"); return; }
    $("#editUserModal").modal("hide");
    await loadUsers();
  }catch(err){
    console.log(err);
  }
}

/* ====== INIT & EVENT HOOKS ====== */
document.addEventListener('DOMContentLoaded', () => {
  // sidebar navigation
  document.querySelectorAll('.admin-sidebar .nav-link').forEach(el => {
    el.addEventListener('click', function(e){
      e.preventDefault();
      document.querySelectorAll('.admin-sidebar .nav-link').forEach(x => x.classList.remove('active'));
      this.classList.add('active');
      const section = this.getAttribute('data-section');
      document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));
      const target = document.getElementById(section);
      if(target) target.classList.add('active');
    });
  });

  // user status modal confirm
  const statusConfirmBtn = document.getElementById("statusModalConfirm");
  if(statusConfirmBtn){
    statusConfirmBtn.removeEventListener('click', handleStatusModalConfirm);
    statusConfirmBtn.addEventListener('click', handleStatusModalConfirm);
  }

  // supplier/importer confirm button (single modal used for both)
  const confirmSupplierBtn = document.getElementById("confirmSupplierStatus");
  if(confirmSupplierBtn){
    confirmSupplierBtn.removeEventListener('click', handleConfirmSupplierStatus);
    confirmSupplierBtn.removeEventListener('click', handleConfirmImporterStatus);
    // add a wrapper that decides based on current state
    confirmSupplierBtn.addEventListener('click', async function(){
      // priority: importer action if set, otherwise supplier
      if(importerActionId && importerActionType){
        await handleConfirmImporterStatus();
      } else if(selectedSupplierId && supplierAction){
        await handleConfirmSupplierStatus();
      }
    });
  }

  const approveImporterBtn = document.getElementById("approveImporterBtn");
  if(approveImporterBtn){
    approveImporterBtn.addEventListener("click", function(){
      if(reviewImporterId) approveImporterVerification(reviewImporterId);
    });
  }

  const rejectImporterBtn = document.getElementById("rejectImporterBtn");
  if(rejectImporterBtn){
    rejectImporterBtn.addEventListener("click", function(){
      if(reviewImporterId) rejectImporterVerification(reviewImporterId);
    });
  }

  // initial loads
  initializeAdminDashboard();
});

function initializeAdminDashboard(){
  loadUsers();
  loadSuppliers();
  loadImporters();
  loadAuctions();
  loadProducts();
  loadStats();
  loadOrders();
}

/* ====== LOGOUT ====== */
function logout(){
  ["authSession", "token", "username", "role", "user"].forEach(function(key){
    localStorage.removeItem(key);
  });
  window.location.href = "login.html";
}

/* ====== NO-OPs (placeholders to avoid console errors if not implemented) ====== */
function disableProduct(id){
selectedProductId = id;
$("#productDisableModal").modal("show");
}
function editProduct(id){ console.log("editProduct", id); }
function viewProduct(id){ console.log("viewProduct", id); }
let selectedAuctionId = null;
let auctionAction = null;
let selectedProductId = null;
async function viewAuction(id){
  try{
    const res = await apiFetch(`/auctions/${id}`);
    if(!res.ok){ alert("Failed to load auction"); return; }
    const a = await res.json();
    document.getElementById("viewAuctionId").value = a.id || "";
    document.getElementById("viewAuctionProduct").value = a.product_title || "";
    document.getElementById("viewAuctionSupplier").value = a.supplier_name || "";
    document.getElementById("viewAuctionQuantity").value = a.quantity || "";
    document.getElementById("viewAuctionStartPrice").value = a.start_price ? '$' + formatCurrency(a.start_price) : '';
    document.getElementById("viewAuctionCurrentPrice").value = a.current_price ? '$' + formatCurrency(a.current_price) : '';
    document.getElementById("viewAuctionStatus").value = a.status || '';
    document.getElementById("viewAuctionEndTime").value = a.end_time ? new Date(a.end_time).toLocaleString() : '';
    $("#viewAuctionModal").modal("show");

    // wire modal quick buttons
    const modalPauseBtn = document.getElementById("modalPauseBtn");
    const modalActivateBtn = document.getElementById("modalActivateBtn");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    if(modalPauseBtn){
      modalPauseBtn.onclick = () => { pauseAuction(a.id); };
    }
    if(modalActivateBtn){
      modalActivateBtn.onclick = () => { activateAuction(a.id); };
    }
    if(modalCancelBtn){
      modalCancelBtn.onclick = () => { cancelAuction(a.id); };
    }
  }catch(err){
    console.error("viewAuction error", err);
    alert("Error loading auction");
  }
}
// inside DOMContentLoaded or near init hooks
const confirmAuctionBtn = document.getElementById("confirmAuctionStatus");
if(confirmAuctionBtn){
  confirmAuctionBtn.addEventListener('click', async function(){
    if(!selectedAuctionId || !auctionAction) return;
    try{
      let url = "";
      if(auctionAction === "pause") url = `/auctions/${selectedAuctionId}/pause`;
      if(auctionAction === "activate") url = `/auctions/${selectedAuctionId}/activate`;
      if(auctionAction === "cancel") url = `/auctions/${selectedAuctionId}/cancel`;
      const res = await apiFetch(url, { method: "PUT" });
      if(!res.ok){
        const txt = await res.text().catch(()=>"");
        console.error("auction status change failed", res.status, txt);
        alert("Operation failed");
        return;
      }
      $("#auctionStatusModal").modal("hide");
      // reset
      selectedAuctionId = null;
      auctionAction = null;
      await loadAuctions();
    }catch(err){
      console.error(err);
      alert("Network error");
    }
  });
}
/* ====== AUCTION ACTIONS: open confirm modal (like suppliers) ====== */
function pauseAuction(id){
  selectedAuctionId = id;
  auctionAction = "pause";
  const title = document.getElementById("auctionStatusTitle");
  const text = document.getElementById("auctionStatusText");
  const btn = document.getElementById("confirmAuctionStatus");
  if(title) title.innerText = "Pause Auction";
  if(text) text.innerText = "Are you sure you want to pause this auction?";
  if(btn){ btn.className = "btn btn-danger"; btn.innerText = "Pause"; }
  $("#auctionStatusModal").modal("show");
}

function activateAuction(id){
  selectedAuctionId = id;
  auctionAction = "activate";
  const title = document.getElementById("auctionStatusTitle");
  const text = document.getElementById("auctionStatusText");
  const btn = document.getElementById("confirmAuctionStatus");
  if(title) title.innerText = "Activate Auction";
  if(text) text.innerText = "Are you sure you want to activate this auction?";
  if(btn){ btn.className = "btn btn-success"; btn.innerText = "Activate"; }
  $("#auctionStatusModal").modal("show");
}

function cancelAuction(id){
  selectedAuctionId = id;
  auctionAction = "cancel";
  const title = document.getElementById("auctionStatusTitle");
  const text = document.getElementById("auctionStatusText");
  const btn = document.getElementById("confirmAuctionStatus");
  if(title) title.innerText = "Cancel Auction";
  if(text) text.innerText = "Are you sure you want to cancel this auction?";
  if(btn){ btn.className = "btn btn-danger"; btn.innerText = "Confirm Cancel"; }
  $("#auctionStatusModal").modal("show");
}
/* ====== EDIT AUCTION ====== */
async function editAuction(id){
  try{
    const res = await apiFetch(`/auctions/${id}`);
    if(!res.ok){ alert("Failed to load auction for edit"); return; }
    const a = await res.json();
    document.getElementById("editAuctionId").value = a.id || "";
    document.getElementById("editAuctionProduct").value = a.product_title || "";
    document.getElementById("editAuctionQuantity").value = a.quantity || "";
    document.getElementById("editAuctionStartPrice").value = a.start_price || "";
    document.getElementById("editAuctionCurrentPrice").value = a.current_price || "";
    // convert ISO -> datetime-local value (yyyy-MM-ddTHH:mm)
    if(a.end_time){
      const dt = new Date(a.end_time);
      const local = new Date(dt.getTime() - dt.getTimezoneOffset()*60000).toISOString().slice(0,16);
      document.getElementById("editAuctionEndTime").value = local;
    } else {
      document.getElementById("editAuctionEndTime").value = "";
    }
    document.getElementById("editAuctionStatus").value = a.status || "upcoming";

    $("#editAuctionModal").modal("show");
  }catch(err){
    console.error("editAuction error", err);
    alert("Error loading auction");
  }
}

async function saveAuction(){
  const id = document.getElementById("editAuctionId").value;
  const data = {
    quantity: Number(document.getElementById("editAuctionQuantity").value || 0),
    start_price: Number(document.getElementById("editAuctionStartPrice").value || 0),
    current_price: Number(document.getElementById("editAuctionCurrentPrice").value || 0),
    end_time: (function(){
      const v = document.getElementById("editAuctionEndTime").value;
      return v ? new Date(v).toISOString() : null;
    })(),
    status: document.getElementById("editAuctionStatus").value
  };

  try{
    const res = await apiFetch(`/auctions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if(!res.ok){
      const txt = await res.text().catch(()=>"");
      console.error("saveAuction failed", res.status, txt);
      alert("Update failed: " + (txt || res.status));
      return;
    }
    $("#editAuctionModal").modal("hide");
    await loadAuctions();
  }catch(err){
    console.error("saveAuction error", err);
    alert("Network error while saving auction");
  }
}

// wire save button (ensure this runs after DOM loaded)
document.addEventListener('DOMContentLoaded', () => {
  const saveAuctionBtn = document.getElementById("saveAuctionBtn");
  if(saveAuctionBtn){
    saveAuctionBtn.removeEventListener('click', saveAuction);
    saveAuctionBtn.addEventListener('click', saveAuction);
  }
});
/* ====== PRODUCTS: view / edit / create / disable ====== */

async function viewProduct(id){
  try{
    const res = await apiFetch(`/products/${id}`);
    if(!res.ok){ alert("Failed to load product"); return; }
    const p = await res.json();
    document.getElementById("viewProductId").value = p.id || "";
    document.getElementById("viewProductTitle").value = p.title || "";
    document.getElementById("viewProductCategory").value = p.category || "-";
    document.getElementById("viewProductSupplier").value = p.supplier_name || p.supplier_id || "-";
    document.getElementById("viewProductPrice").value = p.price ? '$' + formatCurrency(p.price) : '-';
    document.getElementById("viewProductCerts").value = p.certifications || "-";
    document.getElementById("viewProductDescription").value = p.description || "";
    $("#viewProductModal").modal("show");
  }catch(err){
    console.error("viewProduct error", err);
  }
}

async function editProduct(id){
  try{
    // if id null -> open for add
    if(id){
      const res = await apiFetch(`/products/${id}`);
      if(!res.ok){ alert("Failed to load product for edit"); return; }
      const p = await res.json();
      document.getElementById("editProductId").value = p.id || "";
      document.getElementById("editProductTitle").value = p.title || "";
      document.getElementById("editProductCategory").value = p.category || "";
      document.getElementById("editProductSupplier").value = p.supplier_name || p.supplier_id || "";
      document.getElementById("editProductPrice").value = p.price || "";
      document.getElementById("editProductCerts").value = p.certifications || "";
      document.getElementById("editProductDescription").value = p.description || "";
      document.getElementById("editProductStatus").value = p.status || "pending";
      document.getElementById("editProductModalTitle").innerText = "Edit Product";
    } else {
      // new product
      document.getElementById("editProductId").value = "";
      document.getElementById("editProductTitle").value = "";
      document.getElementById("editProductCategory").value = "";
      document.getElementById("editProductSupplier").value = "";
      document.getElementById("editProductPrice").value = "";
      document.getElementById("editProductCerts").value = "";
      document.getElementById("editProductDescription").value = "";
      document.getElementById("editProductStatus").value = "pending";
      document.getElementById("editProductModalTitle").innerText = "Add Product";
    }
    $("#editProductModal").modal("show");
  }catch(err){
    console.error("editProduct error", err);
    alert("Error opening product editor");
  }
}

async function saveProduct(){
  const id = document.getElementById("editProductId").value;
  const data = {
    title: document.getElementById("editProductTitle").value.trim(),
    category: document.getElementById("editProductCategory").value.trim(),
    supplier_name: document.getElementById("editProductSupplier").value.trim(),
    price: Number(document.getElementById("editProductPrice").value || 0),
    certifications: document.getElementById("editProductCerts").value.trim(),
    description: document.getElementById("editProductDescription").value.trim(),
    status: document.getElementById("editProductStatus").value
  };

  // basic validation
  if(!data.title){
    alert("Product title is required");
    return;
  }

  try{
    let res;
    if(id){
      // update
      res = await apiFetch(`/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    } else {
      // create
      res = await apiFetch(`/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }

    if(!res.ok){
      const txt = await res.text().catch(()=>"");
      console.error("saveProduct failed", res.status, txt);
      alert("Save failed: " + (txt || res.status));
      return;
    }

    $("#editProductModal").modal("hide");
    await loadProducts();
  }catch(err){
    console.error("saveProduct error", err);
    alert("Network error while saving product");
  }
}

async function disableProduct(id){
  if(!confirm("Are you sure you want to disable this product?")) return;
  try{
    const res = await apiFetch(`/products/${id}/disable`, { method: "PUT" });
    if(!res.ok){ alert("Operation failed"); return; }
    await loadProducts();
  }catch(err){
    console.error("disableProduct error", err);
  }
}

/* wire Add/Edit save buttons and Add Product button on DOM ready */
document.addEventListener('DOMContentLoaded', () => {
  // Add product button
  const addBtn = document.getElementById("addProductBtn");
  if(addBtn){
    addBtn.removeEventListener('click', () => editProduct(null));
    addBtn.addEventListener('click', () => editProduct(null));
  }

  // save product
  const saveProductBtn = document.getElementById("saveProductBtn");
  if(saveProductBtn){
    saveProductBtn.removeEventListener('click', saveProduct);
    saveProductBtn.addEventListener('click', saveProduct);
  }
});
const confirmDisableProduct = document.getElementById("confirmDisableProduct");

if(confirmDisableProduct){

confirmDisableProduct.addEventListener("click", async function(){

if(!selectedProductId) return;

try{

const res = await apiFetch(`/products/${selectedProductId}/disable`,{
method:"PUT"
});

if(!res.ok){
alert("Operation failed");
return;
}

$("#productDisableModal").modal("hide");

selectedProductId = null;

await loadProducts();

}catch(err){

console.error(err);

}

});

/* ============================================================
   ANALYTICS DASHBOARD
============================================================ */
const ANALYTICS_BASE = "http://72.60.45.156:5000/api/admin/analytics";
let _charts = {};

function destroyChart(id) {
  if (_charts[id]) { _charts[id].destroy(); delete _charts[id]; }
}

async function loadAnalytics() {
  try {
    const [ovRes, salesRes, usersRes, catRes, aucRes] = await Promise.all([
      apiFetch(ANALYTICS_BASE + "/overview", {}),
      apiFetch(ANALYTICS_BASE + "/sales", {}),
      apiFetch(ANALYTICS_BASE + "/users", {}),
      apiFetch(ANALYTICS_BASE + "/categories", {}),
      apiFetch(ANALYTICS_BASE + "/auctions", {})
    ]);

    if (ovRes.ok) renderAnalyticsOverview(await ovRes.json());
    if (salesRes.ok) renderSalesCharts(await salesRes.json());
    if (usersRes.ok) renderUserCharts(await usersRes.json());
    if (catRes.ok) renderCategoryCharts(await catRes.json());
    if (aucRes.ok) renderAuctionCharts(await aucRes.json());
  } catch (err) {
    console.error("loadAnalytics error:", err);
  }
}

function renderAnalyticsOverview(d) {
  setText("an-revenue",      "$" + formatCurrency(d.totalRevenue));
  setText("an-orders",       d.totalOrders);
  setText("an-users",        d.totalUsers);
  setText("an-auctions",     d.liveAuctions);
  setText("an-suppliers",    d.totalSuppliers);
  setText("an-importers",    d.totalImporters);
  setText("an-pending-orders", d.pendingOrders);
  setText("an-products",     d.activeProducts);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderSalesCharts(d) {
  const labels = d.monthly.map(r => r.month);
  const revenues = d.monthly.map(r => Number(r.revenue));
  const counts = d.monthly.map(r => r.order_count);

  destroyChart("salesChart");
  const ctx = document.getElementById("salesChart");
  if (!ctx) return;
  _charts["salesChart"] = new Chart(ctx.getContext("2d"), {
    type: "bar",
    data: {
      labels,
      datasets: [
        { label: "Revenue ($)", data: revenues, backgroundColor: "rgba(46,204,113,0.7)", yAxisID: "y" },
        { label: "Orders", data: counts, type: "line", borderColor: "#3498db", backgroundColor: "rgba(52,152,219,0.1)", yAxisID: "y1" }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y:  { type: "linear", position: "left",  title: { display: true, text: "Revenue ($)" } },
        y1: { type: "linear", position: "right", title: { display: true, text: "Orders" }, grid: { drawOnChartArea: false } }
      }
    }
  });

  // Order status doughnut
  destroyChart("orderStatusChart");
  const ctx2 = document.getElementById("orderStatusChart");
  if (ctx2 && d.statusBreakdown.length) {
    _charts["orderStatusChart"] = new Chart(ctx2.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: d.statusBreakdown.map(r => r.status),
        datasets: [{ data: d.statusBreakdown.map(r => r.cnt), backgroundColor: ["#2ecc71","#3498db","#e67e22","#e74c3c","#95a5a6"] }]
      },
      options: { responsive: true, plugins: { legend: { position: "bottom" } } }
    });
  }

  // Top products table
  const tbody = document.getElementById("topProductsBody");
  if (tbody) {
    tbody.innerHTML = d.topProducts.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(p.title || "—")}</td>
        <td>${p.order_count}</td>
        <td>$${formatCurrency(p.revenue)}</td>
      </tr>`).join("");
  }
}

function renderUserCharts(d) {
  // Group months by supplier/importer
  const months = [...new Set(d.growth.map(r => r.month))].sort();
  const supplierData = months.map(m => {
    const row = d.growth.find(r => r.month === m && r.role === "supplier");
    return row ? row.cnt : 0;
  });
  const importerData = months.map(m => {
    const row = d.growth.find(r => r.month === m && r.role === "importer");
    return row ? row.cnt : 0;
  });

  destroyChart("userGrowthChart");
  const ctx = document.getElementById("userGrowthChart");
  if (ctx) {
    _charts["userGrowthChart"] = new Chart(ctx.getContext("2d"), {
      type: "line",
      data: {
        labels: months,
        datasets: [
          { label: "Suppliers", data: supplierData, borderColor: "#e74c3c", backgroundColor: "rgba(231,76,60,0.1)", tension: 0.4 },
          { label: "Importers", data: importerData, borderColor: "#8e44ad", backgroundColor: "rgba(142,68,173,0.1)", tension: 0.4 }
        ]
      },
      options: { responsive: true }
    });
  }

  destroyChart("roleDistChart");
  const ctx2 = document.getElementById("roleDistChart");
  if (ctx2 && d.roleDistribution.length) {
    _charts["roleDistChart"] = new Chart(ctx2.getContext("2d"), {
      type: "pie",
      data: {
        labels: d.roleDistribution.map(r => r.role),
        datasets: [{ data: d.roleDistribution.map(r => r.cnt), backgroundColor: ["#e74c3c","#8e44ad","#3498db","#2ecc71"] }]
      },
      options: { responsive: true, plugins: { legend: { position: "bottom" } } }
    });
  }
}

function renderCategoryCharts(d) {
  destroyChart("categoryRevenueChart");
  const ctx = document.getElementById("categoryRevenueChart");
  if (ctx && d.revenueByCategory.length) {
    _charts["categoryRevenueChart"] = new Chart(ctx.getContext("2d"), {
      type: "bar",
      data: {
        labels: d.revenueByCategory.map(r => r.category),
        datasets: [{ label: "Revenue ($)", data: d.revenueByCategory.map(r => Number(r.revenue)), backgroundColor: "rgba(52,152,219,0.7)" }]
      },
      options: { responsive: true, indexAxis: "y" }
    });
  }

  destroyChart("categoryProductsChart");
  const ctx2 = document.getElementById("categoryProductsChart");
  if (ctx2 && d.productsByCategory.length) {
    _charts["categoryProductsChart"] = new Chart(ctx2.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: d.productsByCategory.map(r => r.category),
        datasets: [{ data: d.productsByCategory.map(r => r.product_count), backgroundColor: ["#2ecc71","#3498db","#e67e22","#e74c3c","#9b59b6","#1abc9c","#f1c40f"] }]
      },
      options: { responsive: true, plugins: { legend: { position: "bottom" } } }
    });
  }
}

function renderAuctionCharts(d) {
  destroyChart("auctionStatusChart");
  const ctx = document.getElementById("auctionStatusChart");
  if (ctx && d.statusBreakdown.length) {
    _charts["auctionStatusChart"] = new Chart(ctx.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: d.statusBreakdown.map(r => r.status),
        datasets: [{ data: d.statusBreakdown.map(r => r.cnt), backgroundColor: ["#2ecc71","#e67e22","#e74c3c","#95a5a6"] }]
      },
      options: { responsive: true, plugins: { legend: { position: "bottom" } } }
    });
  }

  const tbody = document.getElementById("topAuctionsBody");
  if (tbody) {
    tbody.innerHTML = d.topAuctions.map(a => `
      <tr>
        <td>${escapeHtml(a.title || "—")}</td>
        <td>${a.bid_count}</td>
        <td>$${formatCurrency(a.current_price)}</td>
        <td><span class="badge badge-${a.status === 'live' ? 'success' : 'secondary'}">${escapeHtml(a.status)}</span></td>
      </tr>`).join("");
  }
}

// Load analytics when the analytics nav link is clicked
document.addEventListener("DOMContentLoaded", () => {
  const analyticsLink = document.querySelector('[data-section="analytics"]');
  if (analyticsLink) {
    analyticsLink.addEventListener("click", () => {
      // small delay so section becomes visible before Chart.js renders
      setTimeout(loadAnalytics, 100);
    });
  }
});;

}
