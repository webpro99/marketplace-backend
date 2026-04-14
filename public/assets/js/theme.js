$(document).ready(function(){
    const navState = {
        apiBase: 'http://72.60.45.156:5000/api'
    };

    function isPublicPage() {
        const path = window.location.pathname.toLowerCase();
        return path.endsWith('.html') || path === '/' || path === '';
    }

    function getCurrentPage() {
        const path = window.location.pathname.split('/').pop() || 'index.html';
        return path.toLowerCase();
    }

    function setActiveLink(page) {
        document.querySelectorAll('[data-nav-link]').forEach((el) => {
            const target = (el.getAttribute('href') || '').toLowerCase();
            if (target === page) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }
        });
    }

    function renderUnifiedHeader() {
        if (!isPublicPage()) return;
        const body = document.body;
        if (!body) return;
        if (document.getElementById('page-navigation') && document.getElementById('navbarUser') && document.getElementById('cartCount')) {
            return;
        }

        const existingHeaderWrapper = document.querySelector('.page-header');
        const existingNav = document.querySelector('nav.navbar');
        const preserveExistingHeader =
            (existingHeaderWrapper && existingHeaderWrapper.getAttribute('data-preserve-nav') === '1') ||
            (existingNav && existingNav.getAttribute('data-preserve-nav') === '1');

        if (preserveExistingHeader) {
            return;
        }

        const mount = existingHeaderWrapper || existingNav;
        if (!mount) return;

        const page = getCurrentPage();
        const headerHtml = `
            <nav class="navbar navbar-expand-md navbar-light bg-white border-bottom" id="page-navigation" data-unified-header="1">
                <div class="container">
                    <a href="index.html" class="navbar-brand">
                        <img src="assets/img/logo/logo.png" alt="Tradcod" style="height:36px">
                    </a>
                    <button class="navbar-toggler" type="button" data-toggle="collapse" data-target="#navbarcollapse" aria-controls="navbarcollapse" aria-expanded="false" aria-label="Toggle navigation">
                        <span class="navbar-toggler-icon"></span>
                    </button>
                    <div class="collapse navbar-collapse" id="navbarcollapse">
                        <ul class="navbar-nav ml-auto align-items-center">
                            <li class="nav-item mr-2"><a href="shop.html" class="nav-link" data-nav-link="1">Product Marketplace</a></li>
                            <li class="nav-item mr-2"><a href="auction.html" class="nav-link" data-nav-link="1">B2B Auctions</a></li>
                            <li class="nav-item mr-2"><a href="about.html" class="nav-link" data-nav-link="1">About</a></li>
                            <li class="nav-item mr-2"><a href="faq.html" class="nav-link" data-nav-link="1">FAQ</a></li>
                            <li class="nav-item dropdown mr-2">
                                <a class="nav-link dropdown-toggle" href="#" id="userDropdown" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
                                    <img id="navbarAvatar" src="assets/img/logo/avatar.jpg" alt="User" style="height:28px;width:28px;border-radius:50%;margin-right:8px;object-fit:cover;">
                                    <span id="navbarUser">Guest</span>
                                </a>
                                <div class="dropdown-menu dropdown-menu-right" aria-labelledby="userDropdown">
                                    <a class="dropdown-item d-none" id="importerLink" href="importer.html">Importer Portal</a>
                                    <a class="dropdown-item d-none" id="supplierLink" href="supplier.html">Supplier Portal</a>
                                    <a class="dropdown-item d-none" id="profileLink" href="setting.html">Settings</a>
                                    <a class="dropdown-item d-none" id="transactionLink" href="transaction.html">Transactions</a>
                                    <div class="dropdown-divider d-none" id="dividerAfterProfile"></div>
                                    <a class="dropdown-item d-none text-danger" id="logoutBtn" href="#">Logout</a>
                                    <a class="dropdown-item d-none" id="loginLink" href="login.html">Login</a>
                                    <a class="dropdown-item d-none" id="registerLink" href="register.html">Register</a>
                                </div>
                            </li>
                            <li class="nav-item dropdown">
                                <a href="#" class="nav-link dropdown-toggle" data-toggle="dropdown" id="cartDropdown" aria-haspopup="true" aria-expanded="false">
                                    <i class="fa fa-shopping-cart"></i> <span class="badge badge-warning" id="cartCount">0</span>
                                </a>
                                <div class="dropdown-menu dropdown-menu-right shopping-cart p-3" style="min-width:350px;">
                                    <div class="drop-title">Your Cart</div>
                                    <div id="cartItems" class="mt-2"></div>
                                    <div class="drop-title d-flex justify-content-between mt-2">
                                        <span>Total:</span><span id="cartTotal">$0.00</span>
                                    </div>
                                    <div class="d-flex mt-2">
                                        <a href="cart.html" class="btn btn-secondary btn-sm flex-fill mr-1">View Cart</a>
                                        <a href="checkout.html" class="btn btn-warning btn-sm flex-fill ml-1">Checkout</a>
                                    </div>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>
            </nav>
        `;

        if (existingHeaderWrapper) {
            existingHeaderWrapper.innerHTML = headerHtml;
        } else if (existingNav) {
            existingNav.outerHTML = headerHtml;
        }

        setActiveLink(page);
    }

    function safeEl(id){ return document.getElementById(id); }
    function show(el){ if(el) el.classList.remove('d-none'); }
    function hide(el){ if(el) el.classList.add('d-none'); }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatMoney(value) {
        return '$' + Number(value || 0).toFixed(2);
    }

    function normalizeCartItems(items) {
        if (!Array.isArray(items)) return [];

        return items.map(function(item) {
            return {
                id: String(item.product_id || item.id || ''),
                title: item.title || item.name || item.product_title || 'Item',
                image: item.image || 'assets/img/vegetables.jpg',
                price: Number(item.unit_price || item.price || 0),
                quantity: Number(item.quantity || item.qty || 0)
            };
        }).filter(function(item) {
            return item.quantity > 0;
        });
    }

    function renderCartPreview(items) {
        const normalized = normalizeCartItems(items);
        const count = normalized.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        const total = normalized.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 0)), 0);
        const countEl = safeEl('cartCount');
        const itemsEl = safeEl('cartItems');
        const totalEl = safeEl('cartTotal');

        if (countEl) countEl.innerText = String(count);
        if (totalEl) totalEl.innerText = formatMoney(total);
        if (!itemsEl) return;

        if (!normalized.length) {
            itemsEl.innerHTML = '<div class="empty-cart text-center text-muted py-3"><i class="fa fa-shopping-cart fa-2x mb-2"></i><p class="mb-0">Your cart is empty</p></div>';
            return;
        }

        itemsEl.innerHTML = normalized.map(function(item) {
            const image = String(item.image || '').startsWith('http') || String(item.image || '').startsWith('/')
                ? item.image
                : item.image;

            return `
                <div class="media mb-2">
                    <img class="mr-2" src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;">
                    <div class="media-body">
                        <div class="small font-weight-bold">${escapeHtml(item.title)}</div>
                        <div class="small text-muted">Qty: ${item.quantity}</div>
                    </div>
                    <div class="small font-weight-bold">${formatMoney(item.price * item.quantity)}</div>
                </div>
            `;
        }).join('');
    }

    function clearStoredAuth(){
        if (window.AuthSession && typeof window.AuthSession.clearAuthSession === 'function') {
            window.AuthSession.clearAuthSession();
            return;
        }

        ['authSession', 'token', 'username', 'role', 'user'].forEach(function(key){
            localStorage.removeItem(key);
        });
    }

    function updateCartBadgeFromLocal(){
        try {
            const saved = localStorage.getItem('freshceryCart');
            const items = saved ? JSON.parse(saved) : [];
            renderCartPreview(items);
        } catch(e) {
            renderCartPreview([]);
        }
    }

    async function updateCartBadgeFromServer(){
        const token = localStorage.getItem('token');
        if (!token) { updateCartBadgeFromLocal(); return; }
        try {
            const res = await fetch(navState.apiBase + '/cart', {
                headers: { Authorization: 'Bearer ' + token }
            });
            if (!res.ok) { updateCartBadgeFromLocal(); return; }
            const data = await res.json();
            const items = data && Array.isArray(data.items) ? data.items : [];
            renderCartPreview(items);
        } catch (e) {
            updateCartBadgeFromLocal();
        }
    }

    function logout(e){
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        clearStoredAuth();
        window.location.href = 'login.html';
    }

    async function loadNavbarUser(){
        const token = localStorage.getItem('token');
        const userNameEl = safeEl('navbarUser');
        const avatarEl = safeEl('navbarAvatar');
        const importerLink = safeEl('importerLink');
        const supplierLink = safeEl('supplierLink');
        const profileLink = safeEl('profileLink');
        const transactionLink = safeEl('transactionLink');
        const divider = safeEl('dividerAfterProfile');
        const logoutBtn = safeEl('logoutBtn');
        const loginLink = safeEl('loginLink');
        const registerLink = safeEl('registerLink');

        if (!token) {
            if (userNameEl) userNameEl.innerText = 'Guest';
            if (avatarEl) avatarEl.src = 'assets/img/logo/avatar.jpg';
            hide(importerLink); hide(supplierLink); hide(profileLink); hide(transactionLink); hide(divider); hide(logoutBtn);
            show(loginLink); show(registerLink);
            updateCartBadgeFromLocal();
            return;
        }

        try {
            const res = await fetch(navState.apiBase + '/users/me', {
                headers: { Authorization: 'Bearer ' + token }
            });
            if (!res.ok) {
                clearStoredAuth();
                if (userNameEl) userNameEl.innerText = 'Guest';
                hide(importerLink); hide(supplierLink); hide(profileLink); hide(transactionLink); hide(divider); hide(logoutBtn);
                show(loginLink); show(registerLink);
                updateCartBadgeFromLocal();
                return;
            }

            const user = await res.json();
            if (userNameEl) userNameEl.innerText = user.name || user.username || 'User';
            if (avatarEl) {
                if (user.avatar) {
                    avatarEl.src = user.avatar.startsWith('http') ? user.avatar : (user.avatar.startsWith('/') ? user.avatar : '/uploads/' + user.avatar);
                } else {
                    avatarEl.src = 'assets/img/logo/avatar.jpg';
                }
            }

            const roleRaw = user.role || user.roles || user.role_name || '';
            let roles = [];
            if (Array.isArray(roleRaw)) roles = roleRaw.map(r => String(r).toLowerCase());
            else if (typeof roleRaw === 'string') roles = roleRaw.split(',').map(s => s.trim().toLowerCase());
            else if (roleRaw && typeof roleRaw === 'object') roles = Object.values(roleRaw).map(String).map(s => s.toLowerCase());

            if (roles.includes('importer') || roles.includes('buyer-importer') || roles.includes('importer_role')) show(importerLink);
            else hide(importerLink);

            if (roles.includes('supplier') || roles.includes('seller') || roles.includes('producer')) show(supplierLink);
            else hide(supplierLink);

            show(profileLink); show(transactionLink); show(divider); show(logoutBtn);
            hide(loginLink); hide(registerLink);
            if (logoutBtn) logoutBtn.onclick = logout;

            updateCartBadgeFromServer();
        } catch (e) {
            if (userNameEl) userNameEl.innerText = 'Guest';
            hide(importerLink); hide(supplierLink); hide(profileLink); hide(transactionLink); hide(divider); hide(logoutBtn);
            show(loginLink); show(registerLink);
            updateCartBadgeFromLocal();
        }
    }

    renderUnifiedHeader();
    loadNavbarUser();

    $(function () {
        $(".preloader").fadeOut();
    });

    $(window).scroll(function(){
        if ($('#page-navigation').attr('data-unified-header') === '1') {
            return;
        }
        var scroll = $(window).scrollTop();
        if (scroll > 200) {
            $('#page-navigation').addClass('bg-white').removeClass('bg-transparent');
            $('#page-navigation').addClass('navbar-light').removeClass('navbar-dark');
        }else{
            $('#page-navigation').addClass('bg-transparent').removeClass('bg-white');
            $('#page-navigation').addClass('navbar-dark').removeClass('navbar-light');
        }
    });

    $('.landing-categories').owlCarousel({
        loop: true,
        items: 4,
        margin: 0,
        autoplay: true,
        dots:false,
        autoplayTimeout: 8000,
        rewindSpeed : 8000,
        nav: true,
        navText : ['<i class="fa fa-angle-left" aria-hidden="true"></i>','<i class="fa fa-angle-right" aria-hidden="true"></i>'],
        responsive: {
            0: {
                items: 1
            },
            768: {
                items: 2
            },
            990: {
                items: 4
            },
            1170: {
                items: 4
            }
        }

    });

    $('.shop-categories').owlCarousel({
        loop: true,
        items: 4,
        margin: 5,
        autoplay: false,
        dots:false,
        autoplayTimeout: 8000,
        rewindSpeed : 8000,
        nav: true,
        navText : ['<i class="fa fa-angle-left" aria-hidden="true"></i>','<i class="fa fa-angle-right" aria-hidden="true"></i>'],
        responsive: {
            0: {
                items: 1
            },
            768: {
                items: 2
            },
            990: {
                items: 4
            },
            1170: {
                items: 4
            }
        }

    });

    $('.product-carousel').owlCarousel({
        loop: true,
        items: 4,
        margin: 15,
        autoplay: false,
        dots:false,
        autoplayTimeout: 8000,
        rewindSpeed : 8000,
        nav: true,
        navText : ['<i class="fa fa-angle-left" aria-hidden="true"></i>','<i class="fa fa-angle-right" aria-hidden="true"></i>'],
        responsive: {
            0: {
                items: 1
            },
            768: {
                items: 2
            },
            990: {
                items: 3
            },
            1170: {
                items: 4
            }
        }

    });

    $(".vertical-spin").TouchSpin({
        verticalbuttons: true,
        verticalupclass: 'fa fa-plus',
        verticaldownclass: 'fa fa-minus',
        max: 50
    });

});
