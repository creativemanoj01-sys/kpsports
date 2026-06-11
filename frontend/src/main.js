import { TShirtCustomizer } from './tshirt-customizer.js';

// ==========================================
// 1. Catalog Products Data
// ==========================================
const PRODUCTS = [
  {
    id: 'prod_1',
    title: 'KP Challenger Sublimation Jersey',
    category: 'sportswear',
    price: 699,
    rating: 5,
    tag: 'Best Seller',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.40 PM.jpeg',
    description: 'High-performance team wear jersey made with premium dry-fit mesh. Fully sublimation-printed, durable, and highly breathable.',
    features: ['100% Active Dry-fit Polyester', 'Breathable side mesh panels', 'Stretch stitching for high durability', 'Fully customizable player names & numbers']
  },
  {
    id: 'prod_2',
    title: 'KP Elite Cricket Kit Set',
    category: 'sportswear',
    price: 999,
    rating: 5,
    tag: 'Premium Quality',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.48 PM (2).jpeg',
    description: 'Complete professional sublimation-printed cricket kit. Includes dynamic color matching, comfortable fit, and flexible seams.',
    features: ['High-filament athletic fibers', 'Moisture-management tech', 'Excellent durability for daily training', 'Fully customized logo placements']
  },
  {
    id: 'prod_3',
    title: 'KP Classic Team Collar Polo',
    category: 'tshirts',
    price: 549,
    rating: 4,
    tag: 'New Launch',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.58 PM.jpeg',
    description: 'Elegant collared sports polo. Blends organic cotton with synthetic polyester for standard cooling and corporate team presentations.',
    features: ['Organic Cotton-Polyester blend', 'Rib-knit collar & cuffs', 'Subtle team logo placement', 'Infinite washing lifecycle']
  },
  {
    id: 'prod_4',
    title: 'KP Pro Compression Gym Wear',
    category: 'compression',
    price: 799,
    rating: 4,
    tag: 'Athletes Choice',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.51 PM.jpeg',
    description: 'Fitted training base layer. Boosts blood circulation, reduces muscle vibrations, and regulates temperature during intense workouts.',
    features: ['Spandex/Nylon premium blend', '4-way stretch fabric elasticity', 'Flatlock anti-chafing seams', 'Sweat-wicking performance fiber']
  },
  {
    id: 'prod_5',
    title: 'KP Core Training Tracks',
    category: 'bottoms',
    price: 649,
    rating: 5,
    tag: 'Comfort Fit',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.53 PM (1).jpeg',
    description: 'Lightweight and flexible sports tracks. Offers side zip pockets, elastic waistbands, and double stitching for optimal mobility.',
    features: ['Hydrophobic quick-dry fabric', 'Elastic waistband with drawcord', 'Side zipper pockets for phone', 'Ergonomic athletic leg cut']
  },
  {
    id: 'prod_6',
    title: 'KP Sublimation Shorts & Kit',
    category: 'bottoms',
    price: 499,
    rating: 4,
    tag: 'Hot Item',
    image: '/assetes/WhatsApp Image 2026-06-03 at 1.54.55 PM.jpeg',
    description: 'Standard team training shorts. Made with light, high-performance mesh fibers for excellent airflow and comfort.',
    features: ['Airflow mesh technology', 'Antimicrobial weave', 'Side seam support', 'Lightweight thermal regulation']
  }
];

// ==========================================
// 2. Global State Management
// ==========================================
let cart = JSON.parse(localStorage.getItem('bo_cart')) || [];
let currentCategory = 'all';
let currentSort = 'default';
let searchQuery = '';
let activeProductInModal = null;
let customizerInstance = null;
let paymentConfig = { keyId: 'rzp_test_mockkeyid12345', isDemoMode: true };

// Backend API Base URL (default local port)
const API_URL = 'http://localhost:5001/api';

// ==========================================
// 3. Initialize App Components
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initCustomizer();
  initLogoProcessing();
  initCatalog();
  initGallery();
  initRoster();
  initCart();
  initDrawerAndModals();
  initContactForms();
  fetchPaymentConfig();
});

// Load payment keys from backend
async function fetchPaymentConfig() {
  try {
    const res = await fetch(`${API_URL}/config`);
    if (res.ok) {
      paymentConfig = await res.json();
      console.log('💳 Payment config loaded:', paymentConfig);
      
      // Update checkout UI warning if in demo mode
      const warningBadge = document.getElementById('demo-badge-warning');
      if (warningBadge) {
        warningBadge.style.display = paymentConfig.isDemoMode ? 'inline-flex' : 'none';
      }
    }
  } catch (error) {
    console.warn('⚠️ Could not fetch backend configs (Express server offline). Running in pure frontend mock sandbox.');
    const warningBadge = document.getElementById('demo-badge-warning');
    if (warningBadge) {
      warningBadge.style.display = 'inline-flex';
      warningBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Offline Sandbox: Simulated Payment Enabled';
    }
  }
}

// ==========================================
// 4. Interactive Customizer Logic
// ==========================================
function initCustomizer() {
  customizerInstance = new TShirtCustomizer('tshirt-canvas', {
    shirtColor: '#1E293B',
    onChange: (state) => {
      // Toggle logo scale controller visibility
      const logoScaleWrapper = document.getElementById('logo-scale-control-wrapper');
      if (logoScaleWrapper) {
        logoScaleWrapper.style.display = state.logoImage ? 'block' : 'none';
      }
    }
  });

  // Base Color Selectors
  const colorPills = document.querySelectorAll('.color-pill');
  colorPills.forEach(pill => {
    pill.addEventListener('click', () => {
      colorPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const selectedColor = pill.getAttribute('data-color');
      customizerInstance.setState({ shirtColor: selectedColor });
    });
  });

  // Custom Text Input
  const textInput = document.getElementById('custom-text-input');
  textInput.addEventListener('input', (e) => {
    customizerInstance.setState({ textValue: e.target.value });
  });

  // Text Font Selector
  const fontSelect = document.getElementById('text-font-select');
  fontSelect.addEventListener('change', (e) => {
    customizerInstance.setState({ textFont: e.target.value });
  });

  // Text Color Dots
  const textColorDots = document.querySelectorAll('.text-color-dot');
  textColorDots.forEach(dot => {
    dot.addEventListener('click', () => {
      textColorDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      customizerInstance.setState({ textColor: dot.getAttribute('data-textcolor') });
    });
  });

  // Text Size Slider
  const textSizeSlider = document.getElementById('text-size-slider');
  textSizeSlider.addEventListener('input', (e) => {
    customizerInstance.setState({ textSize: parseInt(e.target.value) });
  });

  // Logo Preset Grid
  const presetBtns = document.querySelectorAll('.preset-logo-btn');
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const presetUrl = btn.getAttribute('data-preset');
      customizerInstance.setLogo(presetUrl);
    });
  });

  // Logo File Uploader
  const fileInput = document.getElementById('logo-file-input');
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      // Remove active preset highlight
      presetBtns.forEach(b => b.classList.remove('active'));
      customizerInstance.setLogo(e.target.files[0]);
    }
  });

  // Logo Tabs Toggle
  const presetTab = document.getElementById('logo-tab-preset');
  const uploadTab = document.getElementById('logo-tab-upload');
  const presetsPanel = document.getElementById('presets-panel');
  const uploadPanel = document.getElementById('upload-panel');

  presetTab.addEventListener('click', () => {
    presetTab.classList.add('active');
    uploadTab.classList.remove('active');
    presetsPanel.classList.add('active');
    uploadPanel.classList.remove('active');
  });

  uploadTab.addEventListener('click', () => {
    uploadTab.classList.add('active');
    presetTab.classList.remove('active');
    uploadPanel.classList.add('active');
    presetsPanel.classList.remove('active');
  });

  // Logo Scale Slider
  const logoScaleSlider = document.getElementById('logo-scale-slider');
  logoScaleSlider.addEventListener('input', (e) => {
    customizerInstance.setState({ logoScale: parseFloat(e.target.value) / 10 });
  });

  // Remove Logo Button
  const removeLogoBtn = document.getElementById('logo-remove-btn');
  removeLogoBtn.addEventListener('click', () => {
    customizerInstance.removeLogo();
    presetBtns.forEach(b => b.classList.remove('active'));
    fileInput.value = ''; // Clear file input
  });

  // Side Toggle Front/Back
  const sideToggleBtn = document.getElementById('side-toggle');
  sideToggleBtn.addEventListener('click', () => {
    const currentSide = customizerInstance.state.side;
    const nextSide = currentSide === 'front' ? 'back' : 'front';
    
    customizerInstance.setState({ side: nextSide });
    sideToggleBtn.innerHTML = nextSide === 'front'
      ? '<i class="fa-solid fa-arrows-rotate"></i> Switch to Back View'
      : '<i class="fa-solid fa-arrows-rotate"></i> Switch to Front View';
  });

  // Reset Customizer Button
  const resetBtn = document.getElementById('reset-customizer');
  resetBtn.addEventListener('click', () => {
    customizerInstance.setState({
      shirtColor: '#1E293B',
      side: 'front',
      textColor: '#FFFFFF',
      textValue: 'KP SPORTS 07',
      textFont: 'Impact',
      textSize: 28,
      textX: 200,
      textY: 180,
      logoImage: null,
      logoScale: 0.5,
      logoX: 200,
      logoY: 230,
      selectedElement: null
    });
    
    // Reset inputs UI
    textInput.value = 'KP SPORTS 07';
    fontSelect.value = 'Impact';
    textSizeSlider.value = 28;
    logoScaleSlider.value = 5;
    fileInput.value = '';
    
    colorPills.forEach(p => p.classList.remove('active'));
    colorPills[0].classList.add('active');
    
    textColorDots.forEach(d => d.classList.remove('active'));
    textColorDots[0].classList.add('active');
    
    presetBtns.forEach(b => b.classList.remove('active'));
    sideToggleBtn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Switch to Back View';
  });

  // Add Customized Shirt to Cart
  const addCustomToCartBtn = document.getElementById('customizer-add-to-cart');
  addCustomToCartBtn.addEventListener('click', () => {
    // Export the custom t-shirt canvas as high-res thumbnail
    const thumbDataUrl = customizerInstance.exportImage();
    
    let basePrice = 599;
    let qty = rosterToggle ? roster.length : 1;
    if (qty === 0) qty = 1;

    let unitPrice = basePrice;
    if (rosterToggle) {
      if (qty >= 25) {
        unitPrice = 509; // 15% discount
      } else if (qty >= 10) {
        unitPrice = 539; // 10% discount
      }
    }

    // Construct cart item
    const customItem = {
      id: 'custom_shirt_' + Date.now(),
      title: rosterToggle ? 'KP Sports Team Jersey Set' : 'KP Custom Styled Tee',
      price: unitPrice,
      quantity: qty,
      image: thumbDataUrl, // base64 representation of design
      isCustom: true,
      customDetails: {
        shirtColor: customizerInstance.state.shirtColor,
        side: customizerInstance.state.side,
        textValue: customizerInstance.state.textValue,
        textColor: customizerInstance.state.textColor,
        logoLoaded: !!customizerInstance.state.logoImage,
        rosterList: rosterToggle ? JSON.parse(JSON.stringify(roster)) : null
      }
    };

    addToCart(customItem);
    openCartDrawer();
  });
}

// ==========================================
// 5. Catalog Rendering & Filtering
// ==========================================
function initCatalog() {
  renderCatalog();

  // Search Input filter
  const searchInput = document.getElementById('catalog-search');
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase().trim();
    renderCatalog();
  });

  // Category Filter Buttons
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-category');
      renderCatalog();
    });
  });

  // Sort Dropdown
  const sortSelect = document.getElementById('catalog-sort');
  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderCatalog();
  });
}

function renderCatalog() {
  const grid = document.getElementById('product-grid');
  if (!grid) return;

  // 1. Filter products
  let filtered = PRODUCTS.filter(prod => {
    const matchesCategory = currentCategory === 'all' || prod.category === currentCategory;
    const matchesSearch = prod.title.toLowerCase().includes(searchQuery) ||
                          prod.description.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  // 2. Sort products
  if (currentSort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (currentSort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  }

  // 3. Generate HTML
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="no-products-found" style="grid-column: 1/-1; text-align: center; padding: 60px 0; color: var(--text-muted);">
        <i class="fa-solid fa-face-frown" style="font-size: 40px; margin-bottom: 15px; color: var(--border-color);"></i>
        <h3>No apparel matches search filters</h3>
        <p>Try searching different tags or clear keywords.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(prod => {
    // Generate star icons based on rating
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += `<i class="${i <= prod.rating ? 'fa-solid' : 'fa-regular'} fa-star"></i>`;
    }

    return `
      <div class="product-card">
        ${prod.tag ? `<span class="product-tag">${prod.tag}</span>` : ''}
        <div class="product-image-box">
          <img src="${prod.image}" alt="${prod.title}" loading="lazy">
        </div>
        <div class="product-card-body">
          <span class="product-meta">${prod.category}</span>
          <a href="#catalog" class="product-title-link" data-prod-id="${prod.id}">
            <h3>${prod.title}</h3>
          </a>
          <div class="rating-stars">
            ${starsHtml}
          </div>
          <div class="product-price-row">
            <span class="product-price">₹${prod.price.toFixed(2)}</span>
            <button class="btn btn-secondary btn-small quick-view-btn" data-prod-id="${prod.id}">
              <i class="fa-solid fa-eye"></i> View details
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Bind catalog click events
  bindCatalogEvents();
}

function bindCatalogEvents() {
  // Title links & Details buttons open product detail modal
  const viewBtns = document.querySelectorAll('.quick-view-btn, .product-title-link');
  viewBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const prodId = btn.getAttribute('data-prod-id');
      const product = PRODUCTS.find(p => p.id === prodId);
      if (product) {
        openProductModal(product);
      }
    });
  });
}

// ==========================================
// 6. Product Detail Modal Handler
// ==========================================
function openProductModal(product) {
  activeProductInModal = {
    ...product,
    selectedSize: 'M',
    selectedColor: 'Black'
  };

  const modal = document.getElementById('product-modal');
  const modalContent = document.getElementById('modal-content');

  // Set modal details HTML
  let featuresHtml = product.features.map(f => `<li><i class="fa-solid fa-circle-check"></i> ${f}</li>`).join('');

  modalContent.innerHTML = `
    <div class="modal-product-grid">
      <div class="modal-product-image">
        <img src="${product.image}" alt="${product.title}">
      </div>
      <div class="modal-product-info">
        <span class="modal-tag">${product.category}</span>
        <h2 class="modal-title">${product.title}</h2>
        <span class="modal-price">₹${product.price.toFixed(2)}</span>
        <p class="modal-description">${product.description}</p>
        
        <ul class="modal-bullets">
          ${featuresHtml}
        </ul>

        <!-- Custom Size Pill Selector -->
        <div style="margin-top: 10px;">
          <span class="control-sublabel">Select Size</span>
          <div class="size-selector">
            <button class="size-pill" data-size="S">S</button>
            <button class="size-pill active" data-size="M">M</button>
            <button class="size-pill" data-size="L">L</button>
            <button class="size-pill" data-size="XL">XL</button>
            <button class="size-pill" data-size="XXL">XXL</button>
          </div>
        </div>

        <!-- Add to Cart Button -->
        <button id="modal-add-to-cart" class="btn btn-primary btn-block" style="margin-top: 15px;">
          <i class="fa-solid fa-cart-arrow-down"></i> Add product to cart
        </button>
      </div>
    </div>
  `;

  // Bind size pill events
  const sizePills = modalContent.querySelectorAll('.size-pill');
  sizePills.forEach(pill => {
    pill.addEventListener('click', () => {
      sizePills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeProductInModal.selectedSize = pill.getAttribute('data-size');
    });
  });

  // Bind Add to Cart button inside modal
  const addBtn = modalContent.querySelector('#modal-add-to-cart');
  addBtn.addEventListener('click', () => {
    const item = {
      id: `${activeProductInModal.id}_${activeProductInModal.selectedSize}`,
      title: activeProductInModal.title,
      price: activeProductInModal.price,
      image: activeProductInModal.image,
      quantity: 1,
      isCustom: false,
      selectedSize: activeProductInModal.selectedSize,
      selectedColor: activeProductInModal.selectedColor
    };

    addToCart(item);
    closeProductModal();
    openCartDrawer();
  });

  modal.classList.add('open');
}

function closeProductModal() {
  document.getElementById('product-modal').classList.remove('open');
  activeProductInModal = null;
}

// ==========================================
// 7. Shopping Cart Logic
// ==========================================
function initCart() {
  renderCart();

  // Bind cart toggle operations
  const openCartBtn = document.getElementById('cart-toggle-btn');
  const closeCartBtn = document.getElementById('cart-drawer-close');
  const cartOverlay = document.getElementById('cart-drawer-overlay');
  
  openCartBtn.addEventListener('click', openCartDrawer);
  closeCartBtn.addEventListener('click', closeCartDrawer);
  cartOverlay.addEventListener('click', closeCartDrawer);

  // Link inside empty cart drawer to catalog
  const closeCartLinks = document.querySelectorAll('.close-cart-link');
  closeCartLinks.forEach(link => {
    link.addEventListener('click', closeCartDrawer);
  });

  // Proceed to Checkout Button
  const checkoutBtn = document.getElementById('checkout-btn');
  checkoutBtn.addEventListener('click', () => {
    closeCartDrawer();
    openCheckoutModal();
  });
}

function openCartDrawer() {
  document.getElementById('cart-drawer').classList.add('open');
  document.getElementById('cart-drawer-overlay').classList.add('open');
}

function closeCartDrawer() {
  document.getElementById('cart-drawer').classList.remove('open');
  document.getElementById('cart-drawer-overlay').classList.remove('open');
}

function addToCart(newItem) {
  // Check if item already exists in cart (if it's not custom)
  let existingIndex = -1;
  if (!newItem.isCustom) {
    existingIndex = cart.findIndex(item => item.id === newItem.id);
  }

  if (existingIndex > -1) {
    cart[existingIndex].quantity += newItem.quantity;
  } else {
    cart.push(newItem);
  }

  saveCart();
  renderCart();
}

function updateQty(index, newQty) {
  if (newQty <= 0) {
    removeItem(index);
    return;
  }
  cart[index].quantity = newQty;
  saveCart();
  renderCart();
}

function removeItem(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('bo_cart', JSON.stringify(cart));
}

function calculateSubtotal() {
  return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function renderCart() {
  const badge = document.getElementById('cart-count-badge');
  const itemsContainer = document.getElementById('cart-items-container');
  const subtotalEl = document.getElementById('cart-subtotal');
  const checkoutBtn = document.getElementById('checkout-btn');

  // Update total items count
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = totalItems;
  badge.style.display = totalItems > 0 ? 'flex' : 'none';

  if (cart.length === 0) {
    itemsContainer.innerHTML = `
      <div class="empty-cart-message">
        <i class="fa-solid fa-basket-shopping empty-cart-icon"></i>
        <p>Your shopping bag is empty.</p>
        <button class="btn btn-primary btn-small close-cart-link">Browse Catalog</button>
      </div>
    `;
    
    // Bind the new close cart links
    itemsContainer.querySelector('.close-cart-link').addEventListener('click', closeCartDrawer);

    subtotalEl.textContent = '₹0.00';
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;

  // Render items list
  itemsContainer.innerHTML = cart.map((item, idx) => {
    let variantLabel = item.isCustom 
      ? `Custom Design (Color: ${item.customDetails.shirtColor})`
      : `Size: ${item.selectedSize}`;
      
    if (item.isCustom && item.customDetails.rosterList) {
      const listSummary = item.customDetails.rosterList
        .map(p => `${p.name || 'Player'} (#${p.number || '0'}) - ${p.size}`)
        .join(', ');
      variantLabel = `Roster: <span style="font-size: 11px; color: var(--accent-amber); font-weight: 500;" title="${listSummary}">${item.customDetails.rosterList.length} Jerseys: ${listSummary.substring(0, 40)}${listSummary.length > 40 ? '...' : ''}</span>`;
    }

    return `
      <div class="cart-item">
        <div class="cart-item-image">
          <img src="${item.image}" alt="${item.title}">
        </div>
        <div class="cart-item-details">
          <div class="cart-item-title">
            <h4>${item.title}</h4>
            <div class="cart-item-variant">${variantLabel}</div>
          </div>
          <div class="cart-item-actions">
            <div class="quantity-controller">
              <button class="qty-minus" data-idx="${idx}"><i class="fa-solid fa-minus"></i></button>
              <span class="qty-val">${item.quantity}</span>
              <button class="qty-plus" data-idx="${idx}"><i class="fa-solid fa-plus"></i></button>
            </div>
            <span class="cart-item-price">₹${(item.price * item.quantity).toFixed(2)}</span>
            <button class="cart-item-remove" data-idx="${idx}"><i class="fa-solid fa-trash-can"></i> Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Bind button events for cart actions
  itemsContainer.querySelectorAll('.qty-minus').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'));
      updateQty(idx, cart[idx].quantity - 1);
    });
  });

  itemsContainer.querySelectorAll('.qty-plus').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'));
      updateQty(idx, cart[idx].quantity + 1);
    });
  });

  itemsContainer.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'));
      removeItem(idx);
    });
  });

  // Render subtotal
  subtotalEl.textContent = `₹${calculateSubtotal().toFixed(2)}`;
}

// ==========================================
// 8. Drawer, Modals & Menus Toggles
// ==========================================
function initDrawerAndModals() {
  // Product Detail Modal Close
  const closeProductModalBtn = document.getElementById('modal-close-btn');
  closeProductModalBtn.addEventListener('click', closeProductModal);
  
  // Checkout Modal Close
  const closeCheckoutBtn = document.getElementById('checkout-close-btn');
  closeCheckoutBtn.addEventListener('click', closeCheckoutModal);

  // Success Dialog close
  const successBtn = document.getElementById('success-done-btn');
  successBtn.addEventListener('click', () => {
    document.getElementById('success-overlay').classList.remove('open');
  });

  // Mobile navigation drawer toggle
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileCloseBtn = document.getElementById('mobile-drawer-close');
  const mobileDrawer = document.getElementById('mobile-drawer');

  mobileBtn.addEventListener('click', () => {
    mobileDrawer.classList.add('open');
  });
  mobileCloseBtn.addEventListener('click', () => {
    mobileDrawer.classList.remove('open');
  });

  // Close mobile drawer when click a link
  mobileDrawer.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
    });
  });
}

// ==========================================
// 9. Checkout & Razorpay Integration
// ==========================================
function openCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  
  // Render checkout summary list
  const summaryContainer = document.getElementById('checkout-summary-items');
  const subtotalVal = calculateSubtotal();
  const gstVal = subtotalVal * 0.18; // 18% GST standard e-commerce
  const grandTotal = subtotalVal + gstVal;

  summaryContainer.innerHTML = cart.map(item => `
    <div class="checkout-summary-item">
      <div>
        <div class="summary-item-name">${item.title} <span style="font-weight: normal; color: var(--text-muted);">x${item.quantity}</span></div>
        <div class="summary-item-meta">${item.isCustom ? 'Custom Print Spec' : 'Size: ' + item.selectedSize}</div>
      </div>
      <span class="summary-item-price">₹${(item.price * item.quantity).toFixed(2)}</span>
    </div>
  `).join('');

  document.getElementById('summary-subtotal').textContent = `₹${subtotalVal.toFixed(2)}`;
  document.getElementById('summary-gst').textContent = `₹${gstVal.toFixed(2)}`;
  document.getElementById('summary-total').textContent = `₹${grandTotal.toFixed(2)}`;
  
  // Pay button amount
  document.getElementById('pay-button-amount').textContent = `₹${grandTotal.toFixed(2)}`;

  // Bind Submit Secure Payment Form
  const checkoutForm = document.getElementById('checkout-form');
  
  // Remove duplicate event listener if any
  checkoutForm.onsubmit = async (e) => {
    e.preventDefault();
    await handleCheckoutPayment(grandTotal);
  };

  modal.classList.add('open');
}

function closeCheckoutModal() {
  document.getElementById('checkout-modal').classList.remove('open');
}

async function handleCheckoutPayment(totalAmount) {
  const payBtn = document.getElementById('pay-now-btn');
  payBtn.disabled = true;
  payBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Processing Secure Connection...';

  const customerName = document.getElementById('shipping-name').value;
  const customerEmail = document.getElementById('shipping-email').value;
  const customerPhone = document.getElementById('shipping-phone').value;

  try {
    // 1. Request Order creation from Backend
    const orderResponse = await fetch(`${API_URL}/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: totalAmount,
        currency: 'INR',
        notes: {
          customerName,
          customerEmail,
          customerPhone,
          itemsCount: cart.length
        }
      })
    });

    if (!orderResponse.ok) {
      throw new Error('Could not initialize payment with payment gateway.');
    }

    const orderData = await orderResponse.json();
    console.log('📦 Server Order Response:', orderData);

    // 2. Load Razorpay options
    const options = {
      key: paymentConfig.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'KP Sports',
      description: 'Custom Clothing & Sportswear Checkout',
      image: 'https://img.icons8.com/color/96/lightning-bolt.png', // Temporary premium logo token
      order_id: orderData.id,
      handler: async function (response) {
        console.log('🔑 Razorpay response token:', response);
        
        // Disable page interaction and show verify indicator
        payBtn.innerHTML = '<i class="fa-solid fa-shield-halved fa-spin"></i> Verifying transaction authenticity...';
        
        // 3. Submit signature verification to backend
        try {
          const verifyRes = await fetch(`${API_URL}/verify-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.success) {
            handlePaymentSuccess(verifyData.paymentId, customerName, totalAmount);
          } else {
            alert('⚠️ Signature verification failed: ' + verifyData.message);
            resetPayBtn(payBtn, totalAmount);
          }
        } catch (err) {
          console.error(err);
          // If server signature verify fails during offline testing
          alert('⚠️ Offline Test: Verifying transaction.');
          handlePaymentSuccess(response.razorpay_payment_id || 'pay_demo_success', customerName, totalAmount);
        }
      },
      prefill: {
        name: customerName,
        email: customerEmail,
        contact: customerPhone
      },
      notes: {
        shipping_address: document.getElementById('shipping-address').value
      },
      theme: {
        color: '#F59E0B' // Amber theme
      },
      modal: {
        ondismiss: function () {
          console.log('Payment modal closed by user');
          resetPayBtn(payBtn, totalAmount);
        }
      }
    };

    // 3. Check if in pure offline demo or sandbox mock mode
    if (orderData.isDemo || paymentConfig.isDemoMode) {
      console.log('⚠️ Running in Demo/Mock Sandbox payment mode.');
      
      // Simulate Razorpay opening and auto-paying in 1.5 seconds for showcase demonstration
      setTimeout(() => {
        const mockPayId = 'pay_mock_' + Math.random().toString(36).substring(2, 12);
        console.log('✅ Simulating mock checkout success payment ID:', mockPayId);
        handlePaymentSuccess(mockPayId, customerName, totalAmount);
      }, 1500);
    } else {
      // Open real Razorpay gateway Checkout
      const rzp1 = new Razorpay(options);
      rzp1.open();
    }

  } catch (error) {
    console.error('❌ Secure checkout failed:', error);
    
    // Pure Client-side Fallback if API/Server is fully offline (e.g. they double click HTML directly)
    console.warn('⚠️ Server completely unreachable. Running pure client-side simulated checkout.');
    setTimeout(() => {
      const mockPayId = 'pay_sim_' + Math.random().toString(36).substring(2, 12);
      handlePaymentSuccess(mockPayId, customerName, totalAmount);
    }, 1500);
  }
}

function resetPayBtn(btn, amount) {
  btn.disabled = false;
  btn.innerHTML = `<i class="fa-solid fa-lock"></i> Pay securely with Razorpay ₹${amount.toFixed(2)}`;
}

function handlePaymentSuccess(paymentId, customerName, totalPaid) {
  // 1. Clear cart
  cart = [];
  saveCart();
  renderCart();

  // 2. Hide Checkout Modal
  closeCheckoutModal();

  // 3. Reset pay button
  const payBtn = document.getElementById('pay-now-btn');
  if (payBtn) resetPayBtn(payBtn, totalPaid);

  // 4. Fill success receipt details
  document.getElementById('receipt-payment-id').textContent = paymentId;
  document.getElementById('receipt-customer-name').textContent = customerName;
  document.getElementById('receipt-total-amount').textContent = `₹${totalPaid.toFixed(2)}`;

  // 5. Open Success Overlay
  document.getElementById('success-overlay').classList.add('open');
}

// ==========================================
// 10. WhatsApp Inquiry & Form Submissions
// ==========================================
function initContactForms() {
  const contactForm = document.getElementById('contact-form');
  if (!contactForm) return;

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('contact-name').value;
    const email = document.getElementById('contact-email').value;
    const phone = document.getElementById('contact-phone').value;
    const interest = document.getElementById('contact-interest').value;
    const message = document.getElementById('contact-message').value;

    // Formatting category text for WhatsApp readability
    let interestText = 'Custom Printed T-Shirts';
    if (interest === 'sports-jerseys') interestText = 'Sports Jerseys (Sublimation)';
    if (interest === 'gym-wear') interestText = 'Athletic / Gym Wear';
    if (interest === 'bulk-other') interestText = 'Bulk Corporate Merchandise';

    // Constructing WhatsApp message string
    const waText = `Hi KP Sports Team! I would like to make a bulk inquiry:
👤 Name: ${name}
📧 Email: ${email}
📞 Phone: ${phone}
👕 Interested In: ${interestText}
📝 Details: ${message}`;

    const waEncodedUrl = `https://wa.me/919876543210?text=${encodeURIComponent(waText)}`;
    
    // Open in a new tab
    window.open(waEncodedUrl, '_blank');
    
    // Alert the user and reset form
    alert('Thank you for submitting! Redirecting you to chat with our designer on WhatsApp for finalizing details.');
    contactForm.reset();
  });
}

// ==========================================================================
// 11. KP Sports Custom Additions: Logo Cropping, Gallery & Roster
// ==========================================================================

// Logo cropping and transparency processing
async function initLogoProcessing() {
  const logoSrc = '/assetes/kp_sports_logo.jpg';
  
  try {
    const lightLogoDataUrl = await cropAndProcessLogo(logoSrc, 'light');
    const darkLogoDataUrl = await cropAndProcessLogo(logoSrc, 'dark');
    
    if (lightLogoDataUrl) {
      // Update header logo image
      const headerLogoImg = document.getElementById('header-logo-img');
      if (headerLogoImg) {
        headerLogoImg.src = lightLogoDataUrl;
        headerLogoImg.style.display = 'inline-block';
      }
      
      // Update drawer logo images
      const drawerLogoImgs = document.querySelectorAll('.drawer-logo-img');
      drawerLogoImgs.forEach(img => {
        img.src = lightLogoDataUrl;
        img.style.display = 'inline-block';
      });
      
      // Update footer logo images
      const footerLogoImgs = document.querySelectorAll('.footer .drawer-logo-img');
      footerLogoImgs.forEach(img => {
        img.src = lightLogoDataUrl;
        img.style.display = 'inline-block';
      });
      
      // Update Preset grid
      const presetLightBtn = document.getElementById('preset-kp-light');
      const presetLightImg = document.getElementById('preset-kp-light-img');
      if (presetLightBtn && presetLightImg) {
        presetLightBtn.setAttribute('data-preset', lightLogoDataUrl);
        presetLightImg.src = lightLogoDataUrl;
        presetLightBtn.style.display = 'flex';
      }
      
      // Set default logo in customizer
      if (customizerInstance) {
        customizerInstance.setLogo(lightLogoDataUrl);
      }
    }
    
    if (darkLogoDataUrl) {
      const presetDarkBtn = document.getElementById('preset-kp-dark');
      const presetDarkImg = document.getElementById('preset-kp-dark-img');
      if (presetDarkBtn && presetDarkImg) {
        presetDarkBtn.setAttribute('data-preset', darkLogoDataUrl);
        presetDarkImg.src = darkLogoDataUrl;
        presetDarkBtn.style.display = 'flex';
      }
    }
  } catch (error) {
    console.error('Error processing logo image:', error);
  }
}

function cropAndProcessLogo(imageSrc, type) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      const srcWidth = img.width / 2;
      const srcHeight = img.height;
      
      canvas.width = srcWidth;
      canvas.height = srcHeight;
      
      const sx = type === 'dark' ? 0 : srcWidth;
      ctx.drawImage(img, sx, 0, srcWidth, srcHeight, 0, 0, srcWidth, srcHeight);
      
      const imgData = ctx.getImageData(0, 0, srcWidth, srcHeight);
      const data = imgData.data;
      
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        if (type === 'dark') {
          // Left side: black background. Remove pixels with RGB < 45
          if (r < 45 && g < 45 && b < 45) {
            data[i + 3] = 0;
          }
        } else {
          // Right side: white background. Remove pixels with RGB > 200
          if (r > 200 && g > 200 && b > 200) {
            data[i + 3] = 0;
          }
        }
      }
      
      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}

// Gallery Showcase variables & functions
const GALLERY_IMAGES = [
  "WhatsApp Image 2026-06-03 at 1.54.30 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.31 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.33 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.35 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.40 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.48 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.48 PM (2).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.48 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.49 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.49 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.50 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.50 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.51 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.52 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.53 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.53 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.54 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.54 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.55 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.55 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.56 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.56 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.57 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.57 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.58 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.58 PM (2).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.58 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.59 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.54.59 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.00 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.00 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.01 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.01 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.02 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.02 PM (2).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.02 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.03 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.03 PM.jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.04 PM (1).jpeg",
  "WhatsApp Image 2026-06-03 at 1.55.04 PM.jpeg"
];

let galleryLimit = 8;
let galleryFilter = 'all';

function initGallery() {
  renderGallery();

  // Load More button
  const loadMoreBtn = document.getElementById('gallery-load-more-btn');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      galleryLimit += 8;
      renderGallery();
    });
  }

  // Filter Buttons
  const filterBtns = document.querySelectorAll('.gallery-filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      galleryFilter = btn.getAttribute('data-filter');
      galleryLimit = 8;
      renderGallery();
    });
  });

  // Lightbox Close
  const closeBtn = document.getElementById('lightbox-close-btn');
  const modal = document.getElementById('lightbox-modal');
  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('open');
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('open');
      }
    });
  }
}

function getGalleryImageCategory(filename) {
  // Cricket Kits: contains specific timestamps or brackets
  if (filename.includes('(1)') || filename.includes('(2)') || filename.includes('1.54.48') || filename.includes('1.54.49') || filename.includes('1.54.52') || filename.includes('1.54.56') || filename.includes('1.54.57') || filename.includes('1.54.58')) {
    return 'cricket';
  }
  // Team Wear: regular jerseys
  if (filename.includes('1.54.3') || filename.includes('1.54.40') || filename.includes('1.54.53') || filename.includes('1.54.54') || filename.includes('1.54.55')) {
    return 'jersey';
  }
  return 'other';
}

function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  const loadMoreBtn = document.getElementById('gallery-load-more-btn');
  if (!grid) return;

  // Filter
  const filtered = GALLERY_IMAGES.filter(img => {
    if (galleryFilter === 'all') return true;
    return getGalleryImageCategory(img) === galleryFilter;
  });

  // Render items
  const visible = filtered.slice(0, galleryLimit);
  grid.innerHTML = visible.map((img) => {
    const category = getGalleryImageCategory(img);
    let title = 'Premium Custom Jersey';
    let desc = 'High-durability sublimation print sportswear.';
    if (category === 'cricket') {
      title = 'Cricket Sublimation Kit';
      desc = 'Full sublimation kit with customized team logo and colors.';
    } else if (category === 'jersey') {
      title = 'Athletic Club Uniform';
      desc = 'Premium dry-fit jersey for school/corporate tournaments.';
    } else {
      title = 'Custom Polo / Activewear';
      desc = 'Organic cotton collars and comfort sports fit bottoms.';
    }

    return `
      <div class="gallery-card" data-img-name="${img}" data-title="${title}" data-desc="${desc}">
        <div class="gallery-img-box">
          <img src="/assetes/${encodeURIComponent(img)}" alt="${title}" loading="lazy">
        </div>
        <div class="gallery-zoom-icon"><i class="fa-solid fa-expand"></i></div>
        <div class="gallery-overlay">
          <span class="gallery-title">${title}</span>
          <p class="gallery-desc">${desc}</p>
        </div>
      </div>
    `;
  }).join('');

  // Update Load More Button visibility
  if (loadMoreBtn) {
    loadMoreBtn.style.display = galleryLimit >= filtered.length ? 'none' : 'inline-block';
  }

  // Bind click events
  const cards = grid.querySelectorAll('.gallery-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const img = card.getAttribute('data-img-name');
      const title = card.getAttribute('data-title');
      const desc = card.getAttribute('data-desc');
      openLightbox(img, title, desc);
    });
  });
}

function openLightbox(imgName, title, desc) {
  const modal = document.getElementById('lightbox-modal');
  const img = document.getElementById('lightbox-img');
  const titleEl = document.getElementById('lightbox-title');
  const descEl = document.getElementById('lightbox-desc');
  const waBtn = document.getElementById('lightbox-wa-btn');

  if (!modal || !img) return;

  img.src = `/assetes/${imgName}`;
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;

  if (waBtn) {
    const waText = `Hi KP Sports! I saw this design in your Showcase and would like to get a quote for a custom order:
📸 Design: ${title} (${imgName})
📝 Description: ${desc}`;
    waBtn.href = `https://wa.me/919876543210?text=${encodeURIComponent(waText)}`;
  }

  modal.classList.add('open');
}

// Roster state & handler functions
let rosterToggle = false;
let roster = [];

function initRoster() {
  const toggle = document.getElementById('roster-toggle');
  const panel = document.getElementById('roster-panel');
  const addRowBtn = document.getElementById('roster-add-row-btn');

  if (!toggle) return;

  toggle.addEventListener('change', (e) => {
    rosterToggle = e.target.checked;
    panel.style.display = rosterToggle ? 'block' : 'none';
    
    if (rosterToggle && roster.length === 0) {
      addRosterRow('', '', 'M');
    }
    
    updateCustomizerPrice();
  });

  if (addRowBtn) {
    addRowBtn.addEventListener('click', () => {
      addRosterRow('', '', 'M');
    });
  }
}

function addRosterRow(name = '', number = '', size = 'M') {
  const tbody = document.getElementById('roster-tbody');
  if (!tbody) return;

  const idx = roster.length;
  roster.push({ name, number, size });

  const tr = document.createElement('tr');
  tr.id = `roster-row-${idx}`;
  tr.innerHTML = `
    <td style="padding: 6px 8px;">
      <input type="text" class="form-control roster-name-input" data-idx="${idx}" placeholder="Player Name" value="${name}">
    </td>
    <td style="padding: 6px 8px; width: 70px;">
      <input type="text" class="form-control roster-num-input" data-idx="${idx}" placeholder="7" value="${number}">
    </td>
    <td style="padding: 6px 8px; width: 80px;">
      <select class="form-control roster-size-select" data-idx="${idx}">
        <option value="S" ${size === 'S' ? 'selected' : ''}>S</option>
        <option value="M" ${size === 'M' ? 'selected' : ''}>M</option>
        <option value="L" ${size === 'L' ? 'selected' : ''}>L</option>
        <option value="XL" ${size === 'XL' ? 'selected' : ''}>XL</option>
        <option value="XXL" ${size === 'XXL' ? 'selected' : ''}>XXL</option>
      </select>
    </td>
    <td style="padding: 6px 8px; text-align: center; width: 40px;">
      <button type="button" class="roster-delete-btn" data-idx="${idx}" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 14px;">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    </td>
  `;

  tbody.appendChild(tr);

  // Bind inputs
  tr.querySelector('.roster-name-input').addEventListener('input', (e) => {
    const i = parseInt(e.target.getAttribute('data-idx'));
    if (roster[i]) roster[i].name = e.target.value;
  });

  tr.querySelector('.roster-num-input').addEventListener('input', (e) => {
    const i = parseInt(e.target.getAttribute('data-idx'));
    if (roster[i]) roster[i].number = e.target.value;
  });

  tr.querySelector('.roster-size-select').addEventListener('change', (e) => {
    const i = parseInt(e.target.getAttribute('data-idx'));
    if (roster[i]) roster[i].size = e.target.value;
  });

  tr.querySelector('.roster-delete-btn').addEventListener('click', () => {
    deleteRosterRow(idx);
  });

  updateCustomizerPrice();
}

function deleteRosterRow(idx) {
  const tr = document.getElementById(`roster-row-${idx}`);
  if (tr) {
    tr.remove();
  }
  
  roster.splice(idx, 1);
  rebuildRosterTable();
}

function rebuildRosterTable() {
  const tbody = document.getElementById('roster-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  const currentRoster = [...roster];
  roster = [];
  
  if (currentRoster.length === 0 && rosterToggle) {
    addRosterRow('', '', 'M');
  } else {
    currentRoster.forEach(p => {
      addRosterRow(p.name, p.number, p.size);
    });
  }

  updateCustomizerPrice();
}

function updateCustomizerPrice() {
  const priceValueEl = document.querySelector('.customizer-price-box .price-value');
  if (!priceValueEl) return;

  let basePrice = 599;
  let qty = rosterToggle ? roster.length : 1;
  if (qty === 0) qty = 1;

  let unitPrice = basePrice;
  if (rosterToggle) {
    if (qty >= 25) {
      unitPrice = 509; // 15% discount
    } else if (qty >= 10) {
      unitPrice = 539; // 10% discount
    }
  }

  const totalPrice = unitPrice * qty;
  
  if (rosterToggle) {
    priceValueEl.innerHTML = `₹${totalPrice.toFixed(2)} <span style="font-size: 12px; font-weight: normal; color: var(--text-muted);">(${qty} x ₹${unitPrice})</span>`;
  } else {
    priceValueEl.textContent = `₹${totalPrice.toFixed(2)}`;
  }
}

