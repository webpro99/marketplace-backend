(function() {
  function getAuctionId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('auctionId');
  }

  function getToken() {
    return localStorage.getItem('token');
  }

  function getRole() {
    return String(localStorage.getItem('role') || '').toLowerCase();
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return String(value).split(',').map(function(item) {
        return item.trim();
      }).filter(Boolean);
    }
  }

  function formatMoney(value) {
    return '$' + Number(value || 0).toFixed(2);
  }

  function getAuctionImage(auction) {
    const images = parseList(auction.images);
    if (images.length && images[0]) {
      return '/uploads/' + images[0];
    }

    const categoryImages = {
      vegetables: 'assets/img/vegetables.jpg',
      fruits: 'assets/img/fruits.jpg',
      grains: 'assets/img/package.jpg'
    };

    return categoryImages[auction.category] || 'assets/img/vegetables.jpg';
  }

  function getAuctionImages(auction) {
    const images = parseList(auction.images);
    if (!images.length) {
      return [getAuctionImage(auction)];
    }

    return images.map(function(image) {
      return image.startsWith('http') ? image : '/uploads/' + image;
    });
  }

  function renderError(message) {
    const root = document.getElementById('auctionDetailsRoot');
    if (!root) return;
    root.innerHTML = `
      <div class="page-error">
        <h3 class="mb-3">Auction unavailable</h3>
        <p class="text-muted mb-4">${escapeHtml(message || 'We could not load this auction right now.')}</p>
        <a href="auction.html" class="btn btn-outline-primary">Back to Auctions</a>
      </div>
    `;
  }

  function renderAuction(auction) {
    const root = document.getElementById('auctionDetailsRoot');
    if (!root) return;

    const images = getAuctionImages(auction);
    const certs = parseList(auction.certifications);
    const currentPrice = Number(auction.current_price || auction.start_price || 0);
    const minIncrement = Number(auction.min_increment || 0.05);
    const nextBid = currentPrice + minIncrement;
    const bids = Array.isArray(auction.bids) ? auction.bids : [];
    const canBid = Boolean(getToken()) && getRole() === 'importer';
    const title = auction.title || 'Auction';
    const supplier = auction.supplier || 'Unknown supplier';
    const quantity = Number(auction.quantity || 0);
    const endingAt = auction.end_time ? new Date(auction.end_time) : null;

    document.getElementById('heroTitle').textContent = title;
    document.getElementById('heroSubtitle').textContent = supplier + ' • ' + quantity + ' kg lot';

    root.innerHTML = `
      <div class="row">
        <div class="col-lg-7 mb-4 mb-lg-0">
          <img id="auctionMainImage" src="${escapeHtml(images[0])}" alt="${escapeHtml(title)}" class="auction-image-main">
          <div class="thumb-strip">
            ${images.map(function(image, index) {
              return `<img src="${escapeHtml(image)}" alt="${escapeHtml(title)} thumbnail ${index + 1}" class="${index === 0 ? 'active' : ''}" data-thumb-image="${escapeHtml(image)}">`;
            }).join('')}
          </div>
        </div>

        <div class="col-lg-5">
          <div class="d-flex justify-content-between align-items-start mb-3">
            <div>
              <span class="status-pill live">Live Auction</span>
            </div>
            <a href="auction.html" class="btn btn-link text-secondary p-0">Back to all auctions</a>
          </div>

          <h2 class="mb-2" style="font-weight:700;color:#16352a;">${escapeHtml(title)}</h2>
          <p class="text-muted mb-4">${escapeHtml(auction.description || 'No description available for this lot yet.')}</p>

          <div class="mb-3">
            ${certs.map(function(cert) {
              return `<span class="cert-badge">${escapeHtml(cert)}</span>`;
            }).join('')}
          </div>

          <div class="price-panel mb-4">
            <div class="muted-on-dark mb-2">Current bid</div>
            <div class="current-price">${formatMoney(currentPrice)}<span style="font-size:1rem;font-weight:400;">/kg</span></div>
            <div class="muted-on-dark mt-3">Starting bid: ${formatMoney(auction.start_price)}/kg</div>
            <div class="muted-on-dark">Next minimum bid: ${formatMoney(nextBid)}/kg</div>
          </div>

          <div class="metric-grid mb-4">
            <div class="metric-box">
              <div class="metric-label">Supplier</div>
              <div class="metric-value">${escapeHtml(supplier)}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Quantity</div>
              <div class="metric-value">${quantity} kg</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Min Increment</div>
              <div class="metric-value">${formatMoney(minIncrement)}/kg</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Total Bids</div>
              <div class="metric-value">${Number(auction.bid_count || 0)}</div>
            </div>
          </div>

          <div class="surface-card p-4" style="border-radius:18px;background:#f9fcfa;box-shadow:none;">
            <div class="timeline-label mb-2">Auction ends</div>
            <div style="font-weight:700;font-size:1.1rem;color:#18352a;">${endingAt ? endingAt.toLocaleString() : 'Unknown'}</div>

            <div class="auction-actions mt-4">
              ${canBid ? `
                <div class="form-group">
                  <label for="detailBidAmount">Your Bid ($/kg)</label>
                  <input type="number" id="detailBidAmount" class="form-control" value="${nextBid.toFixed(2)}" step="${minIncrement.toFixed(2)}" min="${nextBid.toFixed(2)}">
                  <small class="form-text text-muted">Minimum allowed bid is ${formatMoney(nextBid)}/kg.</small>
                </div>
                <button id="placeDetailBidBtn" class="btn btn-warning btn-block">
                  <i class="fa fa-gavel"></i> Place Bid Now
                </button>
              ` : `
                <a href="login.html?redirect=auctions" class="btn btn-outline-primary btn-block">
                  Login as Importer to Bid
                </a>
              `}
            </div>
          </div>
        </div>
      </div>

      <div class="row mt-4">
        <div class="col-lg-8 mb-4 mb-lg-0">
          <div class="surface-card p-4" style="border-radius:18px;box-shadow:none;background:#fff;">
            <h4 class="mb-3" style="font-weight:700;color:#173229;">Recent Bid Activity</h4>
            ${bids.length ? bids.map(function(bid) {
              return `
                <div class="bid-card">
                  <div class="d-flex justify-content-between align-items-start">
                    <div>
                      <strong>${escapeHtml(bid.username || 'User')}</strong>
                      <div class="text-muted small">${new Date(bid.created_at).toLocaleString()}</div>
                    </div>
                    <div style="font-weight:700;color:#1f7a49;">${formatMoney(bid.amount)}/kg</div>
                  </div>
                </div>
              `;
            }).join('') : '<p class="text-muted mb-0">No bids yet. This lot is still waiting for the first move.</p>'}
          </div>
        </div>

        <div class="col-lg-4">
          <div class="surface-card p-4" style="border-radius:18px;box-shadow:none;background:#fff;">
            <h4 class="mb-3" style="font-weight:700;color:#173229;">Commercial Snapshot</h4>
            <p class="mb-2"><strong>Category:</strong> ${escapeHtml(auction.category || 'Uncategorized')}</p>
            <p class="mb-2"><strong>Product ID:</strong> ${escapeHtml(auction.product_id || 'N/A')}</p>
            <p class="mb-2"><strong>Bidder Count:</strong> ${Number(auction.bidder_count || 0)}</p>
            <p class="mb-0"><strong>Recommended next move:</strong> ${canBid ? 'Place a competitive bid directly from this page.' : 'Sign in as an importer to participate.'}</p>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('[data-thumb-image]').forEach(function(imageEl) {
      imageEl.addEventListener('click', function() {
        const nextImage = imageEl.getAttribute('data-thumb-image');
        document.getElementById('auctionMainImage').src = nextImage;
        document.querySelectorAll('[data-thumb-image]').forEach(function(other) {
          other.classList.remove('active');
        });
        imageEl.classList.add('active');
      });
    });

    const placeBidBtn = document.getElementById('placeDetailBidBtn');
    if (placeBidBtn) {
      placeBidBtn.addEventListener('click', function() {
        placeBid(auction.id, nextBid);
      });
    }
  }

  async function placeBid(auctionId, minimumBid) {
    const token = getToken();
    if (!token) {
      window.location.href = 'login.html?redirect=auctions';
      return;
    }

    const input = document.getElementById('detailBidAmount');
    const amount = Number(input ? input.value : 0);

    if (amount < minimumBid) {
      alert('Minimum allowed bid is ' + formatMoney(minimumBid) + '/kg');
      return;
    }

    try {
      const response = await fetch('/api/auctions/bid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          auction_id: auctionId,
          bid_amount: amount
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Bid failed');
      }

      alert('Bid placed successfully.');
      await loadAuction();
    } catch (error) {
      alert(error.message || 'Bid failed');
    }
  }

  async function loadAuction() {
    const auctionId = getAuctionId();
    if (!auctionId) {
      renderError('Missing auction id in the page URL.');
      return;
    }

    try {
      const response = await fetch('/api/auctions/' + auctionId);
      if (!response.ok) {
        throw new Error('Failed to load auction details');
      }

      const auction = await response.json();
      renderAuction(auction);
    } catch (error) {
      renderError(error.message || 'Failed to load auction details');
    }
  }

  document.addEventListener('DOMContentLoaded', loadAuction);
})();
