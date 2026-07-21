let cart = JSON.parse(localStorage.getItem('bo_cart')) || [];

document.addEventListener('DOMContentLoaded', () => {
  renderCartPage();
  setupCartBadge();
  setupMobileDrawer();
});

function renderCartPage() {
  const container = document.getElementById('cart-split-wrapper');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-cart-view">
        <i class="fa-solid fa-basket-shopping empty-icon"></i>
        <h3>Your Shopping Bag is Empty</h3>
        <p>KP Sports is a bulk-only teamwear manufacturer. Please select a design from our catalog and customize it for your team (MOQ 12 pieces minimum).</p>
        <a href="index.html#catalog" class="btn btn-primary">Browse Catalog Collection</a>
      </div>
    `;
    return;
  }

  // Calculate overall pricing
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gst = subtotal * 0.18;
  const grandTotal = subtotal + gst;
  const bookingAdvance = grandTotal * 0.5;

  // Split layout inner HTML
  container.innerHTML = `
    <!-- Left Side: List of custom teamwear orders -->
    <div class="cart-items-list-column">
      ${cart.map((item, idx) => {
        // Calculate size distribution dynamically from roster
        const sizesCount = {};
        if (item.playerRoster && item.playerRoster.length > 0) {
          item.playerRoster.forEach(p => {
            sizesCount[p.size] = (sizesCount[p.size] || 0) + 1;
          });
        }
        const sizeString = Object.entries(sizesCount)
          .map(([sz, qty]) => `${sz}: ${qty}`)
          .join(', ');

        return `
          <div class="cart-item-card">
            <div class="cart-item-visual">
              <img src="${item.image}" alt="${item.title}">
            </div>
            <div class="cart-item-details">
              <div class="item-header-row">
                <h4>${item.title}</h4>
                <button type="button" class="remove-item-btn" data-idx="${idx}"><i class="fa-solid fa-trash-can"></i> Remove</button>
              </div>
              
              <div class="item-specs-grid">
                <div class="spec-cell">
                  <span class="spec-lbl">Team Name</span>
                  <span class="spec-val">${item.teamName || 'N/A'}</span>
                </div>
                <div class="spec-cell">
                  <span class="spec-lbl">Sponsor Logo</span>
                  <span class="spec-val">${item.sponsorLogo || 'None'}</span>
                </div>
                <div class="spec-cell" style="grid-column: span 2;">
                  <span class="spec-lbl">Sizes Distribution</span>
                  <span class="spec-val">${sizeString || 'S: 0, M: 0, L: 0'}</span>
                </div>
              </div>

              <div class="item-price-stepper-row">
                <div class="item-stepper-info">
                  <span class="lbl">Quantity:</span>
                  <strong>${item.quantity} jerseys</strong>
                  <span class="unit-p">(₹${item.price.toFixed(0)} / piece)</span>
                </div>
                <div class="item-subtotal-price">
                  ₹${(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Right Side: Order checkout billing -->
    <div class="cart-billing-sidebar-column">
      <div class="billing-card">
        <h3><i class="fa-solid fa-file-invoice-dollar"></i> Order Estimate</h3>
        
        <div class="bill-breakdown" style="margin-top: 15px;">
          <div class="bill-row">
            <span>Items Subtotal:</span>
            <strong>₹${subtotal.toFixed(2)}</strong>
          </div>
          <div class="bill-row">
            <span>GST (18%):</span>
            <strong>₹${gst.toFixed(2)}</strong>
          </div>
          <div class="bill-row">
            <span>Shipping & Setup Fee:</span>
            <strong class="text-green">FREE</strong>
          </div>
          <hr class="bill-divider">
          <div class="bill-row grand-total-row">
            <span>Grand Total (Final Bill):</span>
            <strong>₹${grandTotal.toFixed(2)}</strong>
          </div>
          
          <div class="advance-payment-box">
            <div class="advance-title">
              <span>50% Advance Booking Deposit</span>
              <span class="badge-advance">Pay Now</span>
            </div>
            <p class="advance-desc">As per our Terms & Conditions, 50% advance booking payment is mandatory to start custom fabrication.</p>
            <div class="advance-value">₹${bookingAdvance.toFixed(2)}</div>
            <p class="balance-text">Remaining 50% (₹${bookingAdvance.toFixed(2)}) is collected upon order dispatch.</p>
          </div>
        </div>

        <a href="checkout.html" class="btn btn-primary btn-block" style="margin-top: 20px;">
          Proceed to Secure Checkout <i class="fa-solid fa-shield-halved"></i>
        </a>
        
        <a href="index.html#catalog" class="btn btn-outline btn-block" style="margin-top: 10px;">
          Add More Designs
        </a>
      </div>
      
      <div class="cart-guidelines-box">
        <h4><i class="fa-solid fa-circle-info"></i> Production Guidelines</h4>
        <ul>
          <li>Digital layouts will be shared on WhatsApp for approval.</li>
          <li>Manufacturing takes 7-10 working days after layout approval.</li>
          <li>For special support, call our Hotline: <strong>+91 97562 93395</strong>.</li>
        </ul>
      </div>
    </div>
  `;

  // Bind remove buttons
  container.querySelectorAll('.remove-item-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.getAttribute('data-idx'));
      removeItem(idx);
    });
  });
}

function removeItem(idx) {
  if (confirm('Are you sure you want to remove this teamwear order from your cart?')) {
    cart.splice(idx, 1);
    localStorage.setItem('bo_cart', JSON.stringify(cart));
    renderCartPage();
    setupCartBadge();
  }
}

function setupCartBadge() {
  const badge = document.getElementById('cart-count-badge');
  if (!badge) return;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = totalItems;
  badge.style.display = totalItems > 0 ? 'flex' : 'none';
}

function setupMobileDrawer() {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileCloseBtn = document.getElementById('mobile-drawer-close');
  const mobileDrawer = document.getElementById('mobile-drawer');

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => mobileDrawer.classList.add('open'));
  }
  if (mobileCloseBtn && mobileDrawer) {
    mobileCloseBtn.addEventListener('click', () => mobileDrawer.classList.remove('open'));
  }
}
