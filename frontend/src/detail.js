import { getProductById, getProductPriceForQty } from './products.js';

const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5001/api'
  : 'https://kpsports-rrfp.onrender.com/api';

// Global state for product page
let product = null;
let totalQty = 12; // Default starting quantity matching average MOQ
let playerRoster = []; // Holds player details { name: '', number: '', size: 'M' }
let teamName = '';
let sponsorLogo = null;
let cart = JSON.parse(localStorage.getItem('bo_cart')) || [];

document.addEventListener('DOMContentLoaded', () => {
  initProductPage();
  setupCartBadge();
  setupMobileDrawer();
});

async function initProductPage() {
  const params = new URLSearchParams(window.location.search);
  const prodId = params.get('id');

  if (!prodId) {
    window.location.href = 'index.html';
    return;
  }

  // Try MongoDB first (24-char hex _id), then static fallback
  const isMongoId = /^[a-f\d]{24}$/i.test(prodId);

  if (isMongoId) {
    try {
      const res = await fetch(`${API_URL}/products/${prodId}`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const data = await res.json();
        const p = data.product;
        product = {
          id: p._id,
          title: p.title,
          category: p.category,
          basePrice: p.basePrice,
          rating: p.rating,
          tag: p.tag,
          image: p.image.startsWith('/uploads/') ? `${API_URL.replace('/api', '')}${p.image}` : p.image,
          description: p.description,
          features: p.features || []
        };
      }
    } catch (err) {
      // fall through to static
    }
  }

  // Static fallback
  if (!product) {
    product = getProductById(prodId);
  }

  if (!product) {
    window.location.href = 'index.html';
    return;
  }

  // Pre-fill default player list matching starting quantity
  updateRosterLength(totalQty);

  // Render product structure
  renderProductDetails();
}

function updateRosterLength(newLength) {
  if (playerRoster.length < newLength) {
    // Add new entries
    for (let i = playerRoster.length; i < newLength; i++) {
      playerRoster.push({ name: '', number: '', size: 'M' });
    }
  } else if (playerRoster.length > newLength) {
    // Trim list
    playerRoster = playerRoster.slice(0, newLength);
  }
}

function renderProductDetails() {
  const container = document.getElementById('product-detail-wrapper');
  if (!container) return;

  container.innerHTML = `
    <!-- Left Column: Premium Image Showcase -->
    <div class="detail-visual-column">
      <div class="premium-image-frame">
        <img src="${product.image}" alt="${product.title}" id="main-product-img">
        <span class="category-badge">${product.category.toUpperCase()} WEAR</span>
      </div>
      
      <div class="pricing-tiers-card">
        <h4><i class="fa-solid fa-tags text-amber"></i> Bulk Pricing Scale</h4>
        <div class="tier-grid">
          <div class="tier-row header-row">
            <span>Quantity Range</span>
            <span>Unit Price</span>
            <span>Discount</span>
          </div>
          <div class="tier-row">
            <span>12 Pcs (MOQ)</span>
            <span>₹${product.basePrice}</span>
            <span class="tag-default">Base Rate</span>
          </div>
          <div class="tier-row">
            <span>13 - 49 Pcs</span>
            <span>₹${(product.basePrice * 0.95).toFixed(0)}</span>
            <span class="tag-discount">5% OFF</span>
          </div>
          <div class="tier-row">
            <span>50 - 99 Pcs</span>
            <span>₹${(product.basePrice * 0.90).toFixed(0)}</span>
            <span class="tag-discount">10% OFF</span>
          </div>
          <div class="tier-row">
            <span>100+ Pcs</span>
            <span>₹${(product.basePrice * 0.85).toFixed(0)}</span>
            <span class="tag-discount">15% OFF</span>
          </div>
        </div>
        <p class="pricing-tier-note">*Prices exclude 18% GST (Calculated at checkout). Custom prints, player names and numbers are included free of cost.</p>
      </div>
    </div>

    <!-- Right Column: Interactive Configurations -->
    <div class="detail-control-column">
      <div class="product-header-block">
        <span class="best-seller-tag">${product.tag || 'Tournament Edition'}</span>
        <h2>${product.title}</h2>
        <div class="ratings-block">
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <span>(48 orders completed)</span>
        </div>
        <p class="description-text">${product.description}</p>
        
        <ul class="features-list">
          ${product.features.map(f => `<li><i class="fa-solid fa-circle-check"></i> ${f}</li>`).join('')}
        </ul>
      </div>

      <!-- Config Section 1: Team & Branding Details -->
      <div class="config-card">
        <h3><i class="fa-solid fa-shield-halved"></i> 1. Team Branding</h3>
        <div class="form-group" style="margin-top: 15px;">
          <label for="detail-team-name">Team Name / Club Title (Printed on Front)</label>
          <input type="text" id="detail-team-name" class="form-control" placeholder="E.g. MUMBAI WARRIORS" value="${teamName}">
        </div>
        <div class="form-group">
          <label>Upload Team Sponsor Logo (Optional)</label>
          <div class="logo-uploader-box">
            <input type="file" id="sponsor-logo-upload" accept="image/*">
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <span id="logo-upload-status">Select logo image file (PNG/JPG)</span>
          </div>
        </div>
      </div>

      <!-- Config Section 2: Order Quantity and Player Roster -->
      <div class="config-card">
        <h3><i class="fa-solid fa-users"></i> 2. Player Roster & Quantities</h3>
        <div class="qty-setter-row" style="margin-top: 15px; margin-bottom: 20px;">
          <div class="qty-input-group">
            <label for="detail-total-qty">Total Jerseys Required (Min 12)</label>
            <div class="qty-stepper">
              <button type="button" id="qty-decrement-btn" class="stepper-btn"><i class="fa-solid fa-minus"></i></button>
              <input type="number" id="detail-total-qty" min="12" value="${totalQty}" class="qty-number-input">
              <button type="button" id="qty-increment-btn" class="stepper-btn"><i class="fa-solid fa-plus"></i></button>
            </div>
          </div>
          <div class="moq-warning-text" id="moq-warning" style="display: none;">
            <i class="fa-solid fa-circle-exclamation"></i> Minimum order quantity is 12 pieces.
          </div>
        </div>

        <label class="control-label">Define Player Names, Numbers & Sizes</label>
        <p class="roster-desc">Sublimation will print these names/numbers directly on the jersey backs. Choose sizes carefully.</p>
        
        <div class="roster-scroll-container">
          <table class="roster-table">
            <thead>
              <tr>
                <th style="width: 10%;">#</th>
                <th style="width: 50%;">Player Name (On Back)</th>
                <th style="width: 20%;">Number</th>
                <th style="width: 20%;">Size</th>
              </tr>
            </thead>
            <tbody id="roster-tbody">
              <!-- Roster rows generated dynamically -->
            </tbody>
          </table>
        </div>
      </div>

      <!-- Config Section 3: Pricing Summary & T&Cs -->
      <div class="config-card total-checkout-card">
        <h3><i class="fa-solid fa-wallet"></i> 3. Order Pricing Summary</h3>
        
        <div class="bill-breakdown" style="margin-top: 15px;">
          <div class="bill-row">
            <span>Unit Sublimated Jersey Rate:</span>
            <strong id="bill-unit-price">₹${product.basePrice}</strong>
          </div>
          <div class="bill-row">
            <span>Subtotal for <span id="bill-qty-display">${totalQty}</span> pieces:</span>
            <strong id="bill-subtotal">₹0.00</strong>
          </div>
          <div class="bill-row">
            <span>GST (18%):</span>
            <strong id="bill-gst">₹0.00</strong>
          </div>
          <hr class="bill-divider">
          <div class="bill-row grand-total-row">
            <span>Grand Total (Final Bill):</span>
            <strong id="bill-grand-total">₹0.00</strong>
          </div>
          
          <div class="advance-payment-box">
            <div class="advance-title">
              <span>50% Advance Booking Deposit</span>
              <span class="badge-advance">Pay Now</span>
            </div>
            <p class="advance-desc">Required to initiate custom layout drafting and fabric sublimation.</p>
            <div class="advance-value" id="bill-advance-amount">₹0.00</div>
            <p class="balance-text">Remaining 50% will be collected before shipping delivery.</p>
          </div>
        </div>

        <!-- T&C Agreement checkboxes -->
        <div class="tc-checklist">
          <label class="tc-checkbox-label">
            <input type="checkbox" id="tc-check-moq" checked>
            <span>I acknowledge this order meets the MOQ guidelines (12 pieces minimum).</span>
          </label>
          <label class="tc-checkbox-label">
            <input type="checkbox" id="tc-check-pay" checked>
            <span>I agree to pay the 50% booking advance now via secure Razorpay checkout.</span>
          </label>
        </div>

        <!-- Action Buttons -->
        <div class="action-buttons-group">
          <button type="button" id="btn-add-to-cart" class="btn btn-primary btn-block">
            <i class="fa-solid fa-cart-plus"></i> Add Team Order to Cart
          </button>
          
          <button type="button" id="btn-whatsapp-order" class="btn btn-whatsapp">
            <i class="fa-brands fa-whatsapp"></i> Inquiry & Order on WhatsApp
          </button>
        </div>
      </div>
    </div>
  `;

  // Bind dynamic event listeners
  bindPageEvents();
  recalculateOrderBill();
  renderRosterRows();
}

function renderRosterRows() {
  const tbody = document.getElementById('roster-tbody');
  if (!tbody) return;

  tbody.innerHTML = playerRoster.map((player, idx) => {
    return `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <input type="text" class="form-control roster-input roster-name" data-idx="${idx}" placeholder="E.g. ROHIT" value="${player.name}">
        </td>
        <td>
          <input type="text" class="form-control roster-input roster-number" data-idx="${idx}" placeholder="E.g. 18" value="${player.number}">
        </td>
        <td>
          <select class="form-control roster-input roster-size" data-idx="${idx}">
            <option value="S" ${player.size === 'S' ? 'selected' : ''}>S</option>
            <option value="M" ${player.size === 'M' ? 'selected' : ''}>M</option>
            <option value="L" ${player.size === 'L' ? 'selected' : ''}>L</option>
            <option value="XL" ${player.size === 'XL' ? 'selected' : ''}>XL</option>
            <option value="XXL" ${player.size === 'XXL' ? 'selected' : ''}>XXL</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');

  // Bind input listeners inside roster
  tbody.querySelectorAll('.roster-name').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.getAttribute('data-idx'));
      playerRoster[idx].name = e.target.value;
    });
  });

  tbody.querySelectorAll('.roster-number').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.getAttribute('data-idx'));
      playerRoster[idx].number = e.target.value;
    });
  });

  tbody.querySelectorAll('.roster-size').forEach(select => {
    select.addEventListener('change', (e) => {
      const idx = parseInt(e.target.getAttribute('data-idx'));
      playerRoster[idx].size = e.target.value;
    });
  });
}

function bindPageEvents() {
  const qtyInput = document.getElementById('detail-total-qty');
  const decBtn = document.getElementById('qty-decrement-btn');
  const incBtn = document.getElementById('qty-increment-btn');
  const teamNameInput = document.getElementById('detail-team-name');
  const logoUpload = document.getElementById('sponsor-logo-upload');
  const logoStatus = document.getElementById('logo-upload-status');
  
  const addToCartBtn = document.getElementById('btn-add-to-cart');
  const whatsappBtn = document.getElementById('btn-whatsapp-order');

  // Quantity change handlers
  const onQtyChange = (val) => {
    let cleanVal = parseInt(val);
    if (isNaN(cleanVal)) cleanVal = 12;
    if (cleanVal < 12) {
      document.getElementById('moq-warning').style.display = 'block';
      cleanVal = 12;
    } else {
      document.getElementById('moq-warning').style.display = 'none';
    }

    totalQty = cleanVal;
    qtyInput.value = totalQty;
    
    updateRosterLength(totalQty);
    renderRosterRows();
    recalculateOrderBill();
  };

  qtyInput.addEventListener('change', (e) => onQtyChange(e.target.value));

  decBtn.addEventListener('click', () => {
    if (totalQty > 12) {
      onQtyChange(totalQty - 1);
    }
  });

  incBtn.addEventListener('click', () => {
    onQtyChange(totalQty + 1);
  });

  teamNameInput.addEventListener('input', (e) => {
    teamName = e.target.value;
  });

  // Simulated Sponsor logo upload
  logoUpload.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      sponsorLogo = file.name;
      logoStatus.innerHTML = `<i class="fa-solid fa-circle-check text-amber"></i> Loaded: <strong>${file.name}</strong>`;
    }
  });

  // Add to cart click
  addToCartBtn.addEventListener('click', () => {
    if (!verifyAgreements()) return;

    // Build unique ID for cart variant
    const cartItemId = `custom_${product.id}_${Date.now()}`;
    const unitPrice = getProductPriceForQty(product.basePrice, totalQty);

    const cartItem = {
      id: cartItemId,
      productId: product.id,
      title: product.title,
      image: product.image,
      basePrice: product.basePrice,
      price: unitPrice, // Unit price after quantity discount
      quantity: totalQty,
      teamName: teamName,
      sponsorLogo: sponsorLogo,
      playerRoster: [...playerRoster],
      isCustom: true
    };

    cart.push(cartItem);
    localStorage.setItem('bo_cart', JSON.stringify(cart));
    
    setupCartBadge();
    
    alert(`✅ Teamwear Order successfully added to your cart!\nQuantity: ${totalQty} units.\nRedirecting you to the Shopping Cart...`);
    window.location.href = 'cart.html';
  });

  // WhatsApp order click
  whatsappBtn.addEventListener('click', () => {
    if (!verifyAgreements()) return;

    const unitPrice = getProductPriceForQty(product.basePrice, totalQty);
    const subtotal = unitPrice * totalQty;
    const gst = subtotal * 0.18;
    const grandTotal = subtotal + gst;
    const advance = grandTotal * 0.5;

    // Formatting roster list for text message
    const playerTextList = playerRoster.map((p, i) => {
      const name = p.name.trim() || `Player ${i+1}`;
      const num = p.number.trim() || 'N/A';
      return `   ${i+1}. ${name} (Size: ${p.size}, No. ${num})`;
    }).join('\n');

    const message = `Hi KP Sports! I would like to place a custom bulk order:
👕 Jersey Style: ${product.title}
📦 Quantity Ordered: ${totalQty} jerseys
🛡️ Team Name: ${teamName || 'Not specified'}
🎨 Custom Logo: ${sponsorLogo || 'No logo uploaded'}

📋 Player Roster details:
${playerTextList}

💰 Financial Summary:
- Subtotal: ₹${subtotal.toFixed(2)} (Unit Price: ₹${unitPrice.toFixed(2)})
- GST (18%): ₹${gst.toFixed(2)}
- Grand Total: ₹${grandTotal.toFixed(2)}
- 50% Booking Advance: ₹${advance.toFixed(2)}

I agree to the 50% advance booking deposit terms. Please verify mock layouts.`;

    // Encode WhatsApp URL
    const waUrl = `https://wa.me/919756293395?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  });
}

function verifyAgreements() {
  const checkMoq = document.getElementById('tc-check-moq');
  const checkPay = document.getElementById('tc-check-pay');

  if (!checkMoq || !checkMoq.checked) {
    alert('⚠️ You must acknowledge that the minimum order quantity (MOQ) is 12 pieces to place a custom sportswear order.');
    return false;
  }
  if (!checkPay || !checkPay.checked) {
    alert('⚠️ You must agree to the 50% advance payment terms to start customized sublimation fabrication.');
    return false;
  }

  return true;
}

function recalculateOrderBill() {
  const unitPrice = getProductPriceForQty(product.basePrice, totalQty);
  const subtotal = unitPrice * totalQty;
  const gst = subtotal * 0.18;
  const grandTotal = subtotal + gst;
  const advance = grandTotal * 0.5;

  // Update elements
  document.getElementById('bill-unit-price').textContent = `₹${unitPrice.toFixed(2)}`;
  document.getElementById('bill-qty-display').textContent = totalQty;
  document.getElementById('bill-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById('bill-gst').textContent = `₹${gst.toFixed(2)}`;
  document.getElementById('bill-grand-total').textContent = `₹${grandTotal.toFixed(2)}`;
  document.getElementById('bill-advance-amount').textContent = `₹${advance.toFixed(2)}`;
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
