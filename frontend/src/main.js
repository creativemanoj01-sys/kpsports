import { PRODUCTS as STATIC_PRODUCTS } from './products.js';

const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5001/api'
  : 'https://kpsports-rrfp.onrender.com/api';

// Global State
let allProducts = [];   // products from DB or static fallback
let cart = JSON.parse(localStorage.getItem('bo_cart')) || [];
let currentCategory = 'all';
let currentSort = 'default';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', async () => {
  await loadProducts();
  initCatalog();
  setupCartBadge();
  setupMobileDrawer();
  initContactForms();
});

// ─────────────────────────────────────────
// 1. Load Products (DB first, static fallback)
// ─────────────────────────────────────────
async function loadProducts() {
  try {
    const res = await fetch(`${API_URL}/products`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = await res.json();
      if (data.products && data.products.length > 0) {
        // Map MongoDB products to same shape as static products
        allProducts = data.products.map(p => ({
          id: p._id,
          title: p.title,
          category: p.category,
          basePrice: p.basePrice,
          rating: p.rating,
          tag: p.tag,
          image: p.image.startsWith('/uploads/') ? `${API_URL.replace('/api', '')}${p.image}` : p.image,
          description: p.description,
          features: p.features
        }));
        console.log(`✅ Loaded ${allProducts.length} products from MongoDB.`);
        return;
      }
    }
  } catch (err) {
    // Backend offline or no products in DB — use static fallback silently
  }

  // Static fallback
  allProducts = STATIC_PRODUCTS;
  console.log(`📦 Using ${allProducts.length} static products (MongoDB unavailable or empty).`);
}

// ─────────────────────────────────────────
// 2. Catalog Rendering & Filtering
// ─────────────────────────────────────────
function initCatalog() {
  renderCatalog();

  // Search Input filter
  const searchInput = document.getElementById('catalog-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderCatalog();
    });
  }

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
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      renderCatalog();
    });
  }
}

function renderCatalog() {
  const grid = document.getElementById('product-grid');
  if (!grid) return;

  // Filter
  let filtered = allProducts.filter(prod => {
    const matchesCat = currentCategory === 'all' || prod.category === currentCategory;
    const matchesSearch = prod.title.toLowerCase().includes(searchQuery) ||
                          (prod.description || '').toLowerCase().includes(searchQuery);
    return matchesCat && matchesSearch;
  });

  // Sort
  if (currentSort === 'price-asc') filtered.sort((a, b) => a.basePrice - b.basePrice);
  else if (currentSort === 'price-desc') filtered.sort((a, b) => b.basePrice - a.basePrice);

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="no-products-found" style="grid-column:1/-1; text-align:center; padding:60px 0; color:var(--text-muted);">
        <i class="fa-solid fa-face-frown" style="font-size:40px; margin-bottom:15px; display:block; color:#334155;"></i>
        <h3 style="color:#475569;">No products match your filters</h3>
        <p style="color:#334155; margin-top:6px;">Try a different category or clear your search.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(prod => {
    const stars = Array.from({ length: 5 }, (_, i) =>
      `<i class="${i < (prod.rating || 5) ? 'fa-solid' : 'fa-regular'} fa-star"></i>`
    ).join('');

    // Build detail URL — works for both MongoDB _id and static string id
    const detailUrl = `product-detail.html?id=${prod.id}`;

    return `
      <div class="product-card">
        ${prod.tag ? `<span class="product-tag">${prod.tag}</span>` : ''}
        <a href="${detailUrl}" class="product-image-link" style="display: block;">
          <div class="product-image-box">
            <img src="${prod.image}" alt="${prod.title}" loading="lazy"
              onerror="this.style.opacity='0.3'">
          </div>
        </a>
        <div class="product-card-body">
          <span class="product-meta">${prod.category.toUpperCase()} WEAR</span>
          <a href="${detailUrl}" class="product-title-link">
            <h3>${prod.title}</h3>
          </a>
          <div class="rating-stars">${stars}</div>
          <div class="product-price-row">
            <span class="product-price">From ₹${prod.basePrice} <span class="price-suffix">/pc</span></span>
            <a href="${detailUrl}" class="btn btn-secondary btn-small config-btn">
              <i class="fa-solid fa-gears"></i> Configure
            </a>
          </div>
        </div>
      </div>`;
  }).join('');
}

// ─────────────────────────────────────────
// 3. Cart Badge
// ─────────────────────────────────────────
function setupCartBadge() {
  const badge = document.getElementById('cart-count-badge');
  if (!badge) return;
  const total = cart.reduce((s, item) => s + item.quantity, 0);
  badge.textContent = total;
  badge.style.display = total > 0 ? 'flex' : 'none';
}

// ─────────────────────────────────────────
// 4. Mobile Drawer
// ─────────────────────────────────────────
function setupMobileDrawer() {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const closeBtn = document.getElementById('mobile-drawer-close');
  const drawer = document.getElementById('mobile-drawer');
  if (mobileBtn && drawer) mobileBtn.addEventListener('click', () => drawer.classList.add('open'));
  if (closeBtn && drawer) closeBtn.addEventListener('click', () => drawer.classList.remove('open'));
}

// ─────────────────────────────────────────
// 5. Contact / Bulk Inquiry Form
// ─────────────────────────────────────────
function initContactForms() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name    = document.getElementById('contact-name').value;
    const email   = document.getElementById('contact-email').value;
    const phone   = document.getElementById('contact-phone').value;
    const interest = document.getElementById('contact-interest').value;
    const qty     = document.getElementById('contact-qty').value;
    const message = document.getElementById('contact-message').value;

    const interestMap = {
      cricket: 'Cricket Jerseys (Full Sublimation)',
      football: 'Football Jerseys & Kits',
      polo: 'Polo Custom Shirts',
      activewear: 'Gym Wear / Tracksuits'
    };

    const waText = `Hi KP Sports! I'd like a bulk order quote:
👤 Name: ${name}
📧 Email: ${email}
📞 Phone: ${phone}
👕 Category: ${interestMap[interest] || interest}
📦 Quantity: ${qty} pieces
📝 Details: ${message}

Please share your booking terms and production timeline.`;

    window.open(`https://wa.me/919756293395?text=${encodeURIComponent(waText)}`, '_blank');
    form.reset();
  });
}
