// navbar.js (modified)
// util

function safeEl(id){ return document.getElementById(id); }
function show(el){ if(!el) return; el.classList.remove('d-none'); }
function hide(el){ if(!el) return; el.classList.add('d-none'); }

function clearStoredAuth(){
  if (window.AuthSession && typeof window.AuthSession.clearAuthSession === 'function') {
    window.AuthSession.clearAuthSession();
    return;
  }

  ['authSession', 'token', 'username', 'role', 'user'].forEach(function(key){
    localStorage.removeItem(key);
  });
}


// load user info and render navbar
async function loadNavbarUser(){
  const token = localStorage.getItem('token');
  const userNameEl = safeEl('navbarUser');
  const avatarEl = safeEl('navbarAvatar');
  const importerLink = safeEl('importerLink');
  const supplierLink = safeEl('supplierLink');

  // profile removed per request (we keep the element hidden if present)
  const profileLink = safeEl('profileLink');
  const divider = safeEl('dividerAfterProfile');
  const logoutBtn = safeEl('logoutBtn');
  const loginLink = safeEl('loginLink');
  const registerLink = safeEl('registerLink'); // new: register link in dropdown for guests

  // default state: guest -> show login & register
  if (!token) {
    if (userNameEl) userNameEl.innerText = 'Guest';
    if (avatarEl) avatarEl.src = 'assets/img/logo/avatar.jpg';

    hide(importerLink); hide(supplierLink);
    // ensure profile is hidden (we removed profile for logged in)
    hide(profileLink); hide(divider); hide(logoutBtn);

    show(loginLink); if (registerLink) show(registerLink);
    updateCartBadgeFromLocal();
    return;
  }

  // has token -> try fetch /users/me
  try {
    const res = await fetch(API_BASE + '/users/me', {
      headers: { 'Authorization': 'Bearer ' + token }
    });

    if (!res.ok) {
      // token invalid -> treat as guest
      clearStoredAuth();
      if (userNameEl) userNameEl.innerText = 'Guest';
      hide(importerLink); hide(supplierLink); hide(profileLink); hide(divider); hide(logoutBtn);
      show(loginLink); if (registerLink) show(registerLink);
      updateCartBadgeFromLocal();
      return;
    }

    const user = await res.json();

    // display name/avatar
    if (userNameEl) userNameEl.innerText = user.name || user.username || 'User';
    if (avatarEl){
      if (user.avatar) avatarEl.src = (user.avatar.startsWith('http') ? user.avatar : (user.avatar.startsWith('/') ? user.avatar : '/uploads/' + user.avatar));
      else avatarEl.src = 'assets/img/logo/avatar.jpg';
    }

    // keep profile hidden per request
    hide(profileLink);

    // show only divider+logout (profile removed)
    show(divider); show(logoutBtn);
    hide(loginLink); if (registerLink) hide(registerLink);

    // check role (flexible: role may be string or array or field roles)
    const roleRaw = user.role || user.roles || user.role_name || '';
    let roles = [];
    if (Array.isArray(roleRaw)) roles = roleRaw.map(r => String(r).toLowerCase());
    else if (typeof roleRaw === 'string') roles = roleRaw.split(',').map(s => s.trim().toLowerCase());
    else if (typeof roleRaw === 'object') roles = Object.values(roleRaw).map(String).map(s => s.toLowerCase());

    // show importer/supplier links based on role
    if (roles.includes('importer') || roles.includes('buyer-importer') || roles.includes('importer_role')) show(importerLink);
    else hide(importerLink);

    if (roles.includes('supplier') || roles.includes('seller') || roles.includes('producer')) show(supplierLink);
    else hide(supplierLink);

    // attach logout handler
    logoutBtn && (logoutBtn.onclick = logout);

    // update cart badge from server
    updateCartBadgeFromServer();

  } catch (err) {
    console.error('loadNavbarUser', err);
    // fallback to guest
    if (userNameEl) userNameEl.innerText = 'Guest';
    hide(importerLink); hide(supplierLink); hide(profileLink); hide(divider); hide(logoutBtn);
    show(loginLink); if (registerLink) show(registerLink);
    updateCartBadgeFromLocal();
  }
}

// logout: clear token and redirect (or reload)
function logout(e){
  e && e.preventDefault();
  clearStoredAuth();
  window.location.href = '/login.html';
}

// cart badge helpers
function updateCartBadgeFromLocal(){
  try {
    const saved = localStorage.getItem('freshceryCart');
    const items = saved ? JSON.parse(saved) : [];
    const total = items.reduce((s,i)=> s + Number(i.quantity || 0), 0);
    const el = safeEl('cartCount');
    if (el) el.innerText = total;
    // also render mini cart items if you want (reuse your existing updateCartUI)
  } catch(e){ console.error(e); }
}

async function updateCartBadgeFromServer(){
  const token = localStorage.getItem('token');
  if (!token) { updateCartBadgeFromLocal(); return; }
  try {
    const res = await fetch(API_BASE + '/cart', { headers: { 'Authorization':'Bearer ' + token }});
    if (!res.ok) { updateCartBadgeFromLocal(); return; }
    const j = await res.json();
    const items = j && j.items ? j.items : [];
    const total = items.reduce((s,i)=> s + Number(i.quantity || i.qty || 0), 0);
    const el = safeEl('cartCount');
    if (el) el.innerText = total;
    // render mini cart HTML (optional) — if you already have updateCartUI() keep using it
  } catch(err){
    console.error('updateCartBadgeFromServer', err);
    updateCartBadgeFromLocal();
  }
}

// init
document.addEventListener('DOMContentLoaded', loadNavbarUser);
