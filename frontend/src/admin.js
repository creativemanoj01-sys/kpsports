const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5001/api'
  : 'https://kpsports-rrfp.onrender.com/api';

// Cached state
let allAdminProducts = [];
let allAdminOrders = [];
let adminCategoryFilter = 'all';
let adminOrderStatusFilter = 'all';
let editingProductId = null;

// ─────────────────────────────────────────
// Init & Security Gate Check
// ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('kpsports_admin_token');
  if (!token) {
    showLoginScreen();
  } else {
    showDashboard();
    await checkDbStatus();
    await loadDashboardStats();
    await loadManageProducts();
    await loadManageOrders();
    bindAddProductForm();
  }
  bindLoginForm();
  bindLogoutButton();
});

function showLoginScreen() {
  document.getElementById('admin-login-screen').style.display = 'flex';
  document.getElementById('admin-top-bar').style.display = 'none';
  document.getElementById('admin-layout-container').style.display = 'none';
}

function showDashboard() {
  document.getElementById('admin-login-screen').style.display = 'none';
  document.getElementById('admin-top-bar').style.display = 'flex';
  document.getElementById('admin-layout-container').style.display = '';
}

function bindLoginForm() {
  const form = document.getElementById('admin-login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = document.getElementById('login-pin').value;
    const errorMsg = document.getElementById('login-error-msg');
    
    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pin })
      });
      
      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem('kpsports_admin_token', data.token);
        errorMsg.style.display = 'none';
        showDashboard();
        // Load data now
        await checkDbStatus();
        await loadDashboardStats();
        await loadManageProducts();
        await loadManageOrders();
        bindAddProductForm();
      } else {
        errorMsg.style.display = 'block';
        errorMsg.textContent = data.error || 'Incorrect PIN.';
      }
    } catch (err) {
      errorMsg.style.display = 'block';
      errorMsg.textContent = 'Cannot connect to backend server.';
    }
  });
}

function bindLogoutButton() {
  const logoutBtn = document.getElementById('admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('kpsports_admin_token');
      window.location.reload();
    });
  }
}

// ─────────────────────────────────────────
// Tab Switching
// ─────────────────────────────────────────
window.switchTab = function (tabName, btn) {
  // Hide all panels
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
  // Deactivate all nav items
  document.querySelectorAll('.admin-nav-item').forEach(n => n.classList.remove('active'));

  // Show target panel
  const panel = document.getElementById(`tab-${tabName}`);
  if (panel) panel.classList.add('active');

  // Activate button
  if (btn) btn.classList.add('active');

  // Reload when switching
  if (tabName === 'manage-products') loadManageProducts();
  if (tabName === 'manage-orders') loadManageOrders();
  if (tabName === 'dashboard') loadDashboardStats();
};

// ─────────────────────────────────────────
// Check DB connection
// ─────────────────────────────────────────
async function checkDbStatus() {
  const badge = document.getElementById('db-status-badge');
  const infoBlock = document.getElementById('db-info-block');

  try {
    const res = await fetch(`${API_URL}/config`);
    const data = await res.json();

    if (data.dbConnected) {
      badge.innerHTML = `<i class="fa-solid fa-circle" style="font-size:8px; color:#10B981;"></i> MongoDB Connected`;
      badge.style.color = '#10B981';
      if (infoBlock) infoBlock.innerHTML = `
        <span style="color:#10B981;"><i class="fa-solid fa-circle-check"></i></span>
        <strong style="color:#FFFFFF;"> MongoDB Atlas is connected.</strong><br>
        Products and custom customer orders will be saved to and loaded from your database.
      `;
    } else if (data.localFallback) {
      badge.innerHTML = `<i class="fa-solid fa-circle" style="font-size:8px; color:#3B82F6;"></i> Offline Database (JSON)`;
      badge.style.color = '#3B82F6';
      if (infoBlock) infoBlock.innerHTML = `
        <span style="color:#3B82F6;"><i class="fa-solid fa-circle-info"></i></span>
        <strong style="color:#FFFFFF;"> Running on local database fallback.</strong><br>
        MongoDB is offline. Products and custom customer orders are saved locally in the <code style="color:#FFF;">backend/data/</code> folder.
      `;
    } else {
      badge.innerHTML = `<i class="fa-solid fa-circle" style="font-size:8px; color:#EF4444;"></i> DB Not Connected`;
      badge.style.color = '#EF4444';
      if (infoBlock) infoBlock.innerHTML = `
        <span style="color:#EF4444;"><i class="fa-solid fa-circle-xmark"></i></span>
        <strong style="color:#FFFFFF;"> MongoDB is NOT connected.</strong><br>
        <span style="color:#94A3B8;">Please set your <code style="color:var(--accent-amber);">MONGO_URI</code> in <strong style="color:#FFF;">backend/.env</strong> and restart the server.</span>
      `;
    }
  } catch (err) {
    badge.innerHTML = `<i class="fa-solid fa-circle" style="font-size:8px; color:#F59E0B;"></i> Server Offline`;
    badge.style.color = '#F59E0B';
    if (infoBlock) infoBlock.innerHTML = `
      <span style="color:#F59E0B;"><i class="fa-solid fa-triangle-exclamation"></i></span>
      <strong style="color:#FFFFFF;"> Backend server is offline.</strong><br>
      <span style="color:#94A3B8;">Run <code style="color:var(--accent-amber);">node server.js</code> in the <strong style="color:#FFF;">backend/</strong> folder.</span>
    `;
  }
}

// ─────────────────────────────────────────
// Load Dashboard Stats
// ─────────────────────────────────────────
async function loadDashboardStats() {
  try {
    // 1. Fetch Products
    const resProd = await fetch(`${API_URL}/products`);
    if (!resProd.ok) throw new Error('API error fetching products');
    const dataProd = await resProd.json();
    const products = dataProd.products || [];

    document.getElementById('stat-total').textContent = products.length;
    document.getElementById('stat-cricket').textContent = products.filter(p => p.category === 'cricket').length;
    document.getElementById('stat-football').textContent = products.filter(p => p.category === 'football').length;
    document.getElementById('stat-activewear').textContent = products.filter(p => ['activewear', 'polo'].includes(p.category)).length;

    // Recent products (last 5)
    const recent = [...products].slice(0, 5);
    const tbody = document.getElementById('dashboard-recent-tbody');
    if (recent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:40px; color:#475569;">
        No products yet. <button onclick="switchTab('add-product', document.querySelector('[data-tab=add-product]'))" 
        style="color:var(--accent-amber); background:none; border:none; cursor:pointer; font-weight:600;">Add your first product →</button>
      </td></tr>`;
    } else {
      tbody.innerHTML = recent.map(p => `
        <tr>
          <td>
            <div class="product-thumb-cell">
              <img class="product-thumb" src="${getImageSrc(p.image)}" alt="${p.title}" onerror="this.style.display='none'">
              <div class="product-thumb-info">
                <strong>${p.title}</strong>
                <span>${p.tag || '—'}</span>
              </div>
            </div>
          </td>
          <td><span class="category-pill ${p.category}">${p.category}</span></td>
          <td style="color:var(--accent-amber); font-weight:700;">₹${p.basePrice}</td>
          <td style="color:#64748B;">${formatDate(p.createdAt)}</td>
        </tr>
      `).join('');
    }

    // 2. Fetch Orders
    try {
      const token = localStorage.getItem('kpsports_admin_token');
      const resOrd = await fetch(`${API_URL}/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resOrd.status === 401) {
        localStorage.removeItem('kpsports_admin_token');
        window.location.reload();
        return;
      }
      if (resOrd.ok) {
        const dataOrd = await resOrd.json();
        const orders = dataOrd.orders || [];

        document.getElementById('stat-orders').textContent = orders.length;
        document.getElementById('stat-orders-pending').textContent = orders.filter(o => o.status === 'Pending').length;
        
        const totalRev = orders.reduce((sum, o) => sum + (o.amountPaid || 0), 0);
        document.getElementById('stat-revenue').textContent = `₹${totalRev.toLocaleString('en-IN')}`;

        document.getElementById('stat-orders-shipped').textContent = orders.filter(o => ['Shipped', 'Delivered'].includes(o.status)).length;
      }
    } catch (orderErr) {
      console.warn('Could not load order metrics for stats dashboard:', orderErr);
      document.getElementById('stat-orders').textContent = '—';
      document.getElementById('stat-orders-pending').textContent = '—';
      document.getElementById('stat-revenue').textContent = '—';
      document.getElementById('stat-orders-shipped').textContent = '—';
    }

  } catch (err) {
    document.getElementById('stat-total').textContent = '—';
    document.getElementById('stat-cricket').textContent = '—';
    document.getElementById('stat-football').textContent = '—';
    document.getElementById('stat-activewear').textContent = '—';
    const tbody = document.getElementById('dashboard-recent-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:30px; color:#EF4444;">
      <i class="fa-solid fa-triangle-exclamation"></i> Could not connect to server.
    </td></tr>`;
  }
}

// ─────────────────────────────────────────
// Load Manage Products Table
// ─────────────────────────────────────────
async function loadManageProducts() {
  const tbody = document.getElementById('manage-products-tbody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:50px; color:#475569;">
    <i class="fa-solid fa-circle-notch fa-spin" style="font-size:24px; margin-bottom:10px; display:block;"></i>
    Loading products...
  </td></tr>`;

  try {
    const res = await fetch(`${API_URL}/products`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    allAdminProducts = data.products || [];
    renderManageTable(allAdminProducts);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:40px; color:#EF4444;">
      <i class="fa-solid fa-triangle-exclamation" style="font-size:28px; margin-bottom:10px; display:block;"></i>
      Cannot load products — backend server may be offline.
    </td></tr>`;
  }
}

function renderManageTable(products) {
  const tbody = document.getElementById('manage-products-tbody');
  const countLabel = document.getElementById('product-count-label');

  if (countLabel) countLabel.textContent = `(${products.length} total)`;

  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:50px; color:#475569;">
      No products found. <button onclick="switchTab('add-product', document.querySelector('[data-tab=add-product]'))"
        style="color:var(--accent-amber); background:none; border:none; cursor:pointer; font-weight:600;">Upload your first product →</button>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr data-id="${p._id}" data-category="${p.category}" data-title="${p.title.toLowerCase()}">
      <td>
        <div class="product-thumb-cell">
          <img class="product-thumb" src="${getImageSrc(p.image)}" alt="${p.title}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2246%22 height=%2246%22><rect width=%2246%22 height=%2246%22 fill=%22%230F1A2E%22/><text x=%2250%25%22 y=%2255%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2218%22>👕</text></svg>'">
          <div class="product-thumb-info">
            <strong>${p.title}</strong>
            <span>ID: ${p._id.slice(-8)}</span>
          </div>
        </div>
      </td>
      <td><span class="category-pill ${p.category}">${p.category}</span></td>
      <td style="color:var(--accent-amber); font-weight:700;">₹${p.basePrice}</td>
      <td style="color:#64748B;">${p.tag || '<span style="color:#334155;">—</span>'}</td>
      <td style="color:#64748B;">${formatDate(p.createdAt)}</td>
      <td>
        <div class="table-actions" style="display:flex; gap:8px;">
          <button class="btn-table-edit" onclick="editProduct('${p._id}')" style="background: rgba(59, 130, 246, 0.1); color: #3B82F6; border: 1px solid rgba(59, 130, 246, 0.2); padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;">
            <i class="fa-solid fa-pen-to-square"></i> Edit
          </button>
          <button class="btn-table-delete" onclick="deleteProduct('${p._id}', '${escapeHtml(p.title)}')">
            <i class="fa-solid fa-trash-can"></i> Delete
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─────────────────────────────────────────
// Filter admin table by search + category
// ─────────────────────────────────────────
window.filterAdminTable = function () {
  const query = document.getElementById('admin-search').value.toLowerCase().trim();
  let filtered = allAdminProducts;

  if (adminCategoryFilter !== 'all') {
    filtered = filtered.filter(p => p.category === adminCategoryFilter);
  }
  if (query) {
    filtered = filtered.filter(p => p.title.toLowerCase().includes(query));
  }
  renderManageTable(filtered);
};

window.filterAdminCat = function (btn) {
  document.querySelectorAll('[data-cat]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  adminCategoryFilter = btn.getAttribute('data-cat');
  window.filterAdminTable();
};

// ─────────────────────────────────────────
// Edit Product
// ─────────────────────────────────────────
window.editProduct = function (id) {
  const product = allAdminProducts.find(p => p._id === id);
  if (!product) return;

  editingProductId = id;

  // Change Add Product tab labels to Edit
  document.getElementById('add-product-page-title').textContent = 'Edit Product';
  document.getElementById('add-product-page-subtitle').textContent = `Modify details for "${product.title}" — updates MongoDB.`;
  document.getElementById('add-product-form-title').textContent = 'Modify Product Details';
  
  const formIcon = document.getElementById('add-product-form-icon');
  if (formIcon) {
    formIcon.className = 'fa-solid fa-pen-to-square';
  }

  const submitBtn = document.getElementById('add-product-btn');
  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
  }

  // Fill form inputs
  document.getElementById('prod-title').value = product.title;
  document.getElementById('prod-category').value = product.category;
  document.getElementById('prod-tag').value = product.tag || '';
  document.getElementById('prod-price').value = product.basePrice;
  
  const ratingSelect = document.getElementById('prod-rating');
  if (ratingSelect) {
    ratingSelect.value = product.rating || '5';
  }

  document.getElementById('prod-description').value = product.description;

  // Features
  const featuresList = document.getElementById('features-list');
  featuresList.innerHTML = '';
  if (product.features && product.features.length > 0) {
    product.features.forEach(feat => {
      const row = document.createElement('div');
      row.className = 'feature-input-row';
      row.innerHTML = `
        <input type="text" class="form-control feature-input" value="${escapeHtml(feat)}" placeholder="Product feature...">
        <button type="button" class="btn-remove-feature" onclick="removeFeature(this)"><i class="fa-solid fa-xmark"></i></button>
      `;
      featuresList.appendChild(row);
    });
  } else {
    addFeatureRow();
  }

  // Image Preview
  const imageInput = document.getElementById('prod-image');
  imageInput.required = false; // Optional during edit

  const previewWrap = document.getElementById('image-preview-wrap');
  const img = document.getElementById('image-preview');
  const fname = document.getElementById('image-filename');

  img.src = getImageSrc(product.image);
  fname.textContent = `Current image: ${product.image}`;
  previewWrap.style.display = 'block';

  const zone = document.getElementById('upload-zone');
  zone.querySelector('p').textContent = 'Click or drag & drop to REPLACE current image';

  // Switch to the Add Product tab (which now acts as Edit Product)
  const addProductNavBtn = document.querySelector('[data-tab="add-product"]');
  switchTab('add-product', addProductNavBtn);
};

// ─────────────────────────────────────────
// Delete Product
// ─────────────────────────────────────────
window.deleteProduct = async function (id, title) {
  if (!confirm(`🗑️ Delete "${title}"?\n\nThis action cannot be undone.`)) return;

  try {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('kpsports_admin_token')}` }
    });
    if (res.status === 401) {
      localStorage.removeItem('kpsports_admin_token');
      window.location.reload();
      return;
    }
    const data = await res.json();

    if (res.ok && data.success) {
      showToast(`✅ "${title}" deleted successfully.`, 'success');
      await loadManageProducts();
      await loadDashboardStats();
    } else {
      showToast(`❌ Delete failed: ${data.error || 'Unknown error'}`, 'error');
    }
  } catch (err) {
    showToast('❌ Cannot reach server.', 'error');
  }
};

// ─────────────────────────────────────────
// Add / Edit Product Form Submit
// ─────────────────────────────────────────
function bindAddProductForm() {
  const form = document.getElementById('add-product-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('add-product-btn');
    btn.disabled = true;
    
    const isEdit = editingProductId !== null;
    btn.innerHTML = isEdit 
      ? '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving...'
      : '<i class="fa-solid fa-circle-notch fa-spin"></i> Uploading...';

    try {
      // Collect feature inputs
      const featureInputs = document.querySelectorAll('.feature-input');
      const features = Array.from(featureInputs)
        .map(i => i.value.trim())
        .filter(Boolean);

      // Build FormData
      const formData = new FormData(form);
      formData.delete('features');
      formData.append('features', JSON.stringify(features));

      const url = isEdit ? `${API_URL}/products/${editingProductId}` : `${API_URL}/products`;
      
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('kpsports_admin_token')}` },
        body: formData
      });
      if (res.status === 401) {
        localStorage.removeItem('kpsports_admin_token');
        window.location.reload();
        return;
      }

      const data = await res.json();

      if (res.ok && data.success) {
        showToast(
          isEdit 
            ? `✅ Product updated successfully!` 
            : `✅ "${data.product.title}" uploaded to MongoDB!`, 
          'success'
        );
        form.reset();
        resetForm();
        // Switch to manage view
        setTimeout(() => {
          switchTab('manage-products', document.querySelector('[data-tab=manage-products]'));
        }, 1200);
      } else {
        showToast(`❌ ${data.error || 'Upload failed'}`, 'error');
      }
    } catch (err) {
      showToast('❌ Cannot reach server. Is it running?', 'error');
      console.error(err);
    } finally {
      btn.disabled = false;
      btn.innerHTML = isEdit 
        ? '<i class="fa-solid fa-floppy-disk"></i> Save Changes'
        : '<i class="fa-solid fa-cloud-arrow-up"></i> Upload Product';
    }
  });
}

// ─────────────────────────────────────────
// Image Preview
// ─────────────────────────────────────────
window.previewImage = function (event) {
  const file = event.target.files[0];
  if (!file) return;

  const wrap = document.getElementById('image-preview-wrap');
  const img = document.getElementById('image-preview');
  const fname = document.getElementById('image-filename');

  const url = URL.createObjectURL(file);
  img.src = url;
  fname.textContent = `📁 ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
  wrap.style.display = 'block';

  // Update zone text
  const zone = document.getElementById('upload-zone');
  zone.querySelector('p').textContent = file.name;
};

// ─────────────────────────────────────────
// Feature Rows
// ─────────────────────────────────────────
window.addFeatureRow = function () {
  const list = document.getElementById('features-list');
  const count = list.querySelectorAll('.feature-input-row').length;
  if (count >= 6) {
    showToast('Maximum 6 features allowed.', 'error');
    return;
  }
  const row = document.createElement('div');
  row.className = 'feature-input-row';
  row.innerHTML = `
    <input type="text" class="form-control feature-input" placeholder="Add another product feature...">
    <button type="button" class="btn-remove-feature" onclick="removeFeature(this)"><i class="fa-solid fa-xmark"></i></button>
  `;
  list.appendChild(row);
};

window.removeFeature = function (btn) {
  const list = document.getElementById('features-list');
  if (list.querySelectorAll('.feature-input-row').length <= 1) {
    showToast('At least one feature is required.', 'error');
    return;
  }
  btn.closest('.feature-input-row').remove();
};

// ─────────────────────────────────────────
// Reset Form
// ─────────────────────────────────────────
window.resetForm = function () {
  editingProductId = null;

  // Reset titles and submit button back to "Add" state
  document.getElementById('add-product-page-title').textContent = 'Add New Product';
  document.getElementById('add-product-page-subtitle').textContent = 'Upload product details and image — saved directly to MongoDB.';
  document.getElementById('add-product-form-title').textContent = 'Product Information';
  
  const formIcon = document.getElementById('add-product-form-icon');
  if (formIcon) {
    formIcon.className = 'fa-solid fa-circle-plus';
  }

  const submitBtn = document.getElementById('add-product-btn');
  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Upload Product';
  }

  document.getElementById('prod-image').required = true;

  const previewWrap = document.getElementById('image-preview-wrap');
  if (previewWrap) previewWrap.style.display = 'none';

  const zone = document.getElementById('upload-zone');
  if (zone) zone.querySelector('p').textContent = 'Click or drag & drop your jersey image here';

  // Reset features list to 2 rows
  const list = document.getElementById('features-list');
  if (list) {
    list.innerHTML = `
      <div class="feature-input-row">
        <input type="text" class="form-control feature-input" placeholder="E.g. 100% Micro-polyester Dry-fit fabric">
        <button type="button" class="btn-remove-feature" onclick="removeFeature(this)"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="feature-input-row">
        <input type="text" class="form-control feature-input" placeholder="E.g. Moisture-wicking technology">
        <button type="button" class="btn-remove-feature" onclick="removeFeature(this)"><i class="fa-solid fa-xmark"></i></button>
      </div>
    `;
  }
};

// ─────────────────────────────────────────
// Load Manage Orders
// ─────────────────────────────────────────
async function loadManageOrders() {
  const tbody = document.getElementById('manage-orders-tbody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:50px; color:#475569;">
    <i class="fa-solid fa-circle-notch fa-spin" style="font-size:24px; margin-bottom:10px; display:block;"></i>
    Loading orders...
  </td></tr>`;

  try {
    const res = await fetch(`${API_URL}/orders`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('kpsports_admin_token')}` }
    });
    if (res.status === 401) {
      localStorage.removeItem('kpsports_admin_token');
      window.location.reload();
      return;
    }
    if (!res.ok) throw new Error('Orders API failed');
    const data = await res.json();
    allAdminOrders = data.orders || [];
    renderOrdersTable(allAdminOrders);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:40px; color:#EF4444;">
      <i class="fa-solid fa-triangle-exclamation" style="font-size:28px; margin-bottom:10px; display:block;"></i>
      Cannot load orders — backend server may be offline.
    </td></tr>`;
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('manage-orders-tbody');
  const countLabel = document.getElementById('orders-count-label');
  if (countLabel) countLabel.textContent = `(${orders.length} total)`;

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:50px; color:#475569;">
      No orders found.
    </td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => {
    const itemsHtml = o.items.map(item => {
      const rosterHtml = item.playerRoster && item.playerRoster.length > 0
        ? `<div style="font-size:11px; color:#94A3B8; margin-top:4px; max-width:280px; overflow-wrap:break-word;">
             <strong>Roster:</strong> ${item.playerRoster.map(p => `#${p.number || ''} ${p.name || ''} (${p.size || ''})`).join(', ')}
           </div>`
        : '';

      return `
        <div style="border-bottom:1px solid rgba(255,255,255,0.04); padding-bottom:6px; margin-bottom:6px; line-height:1.4;">
          <strong>${item.title}</strong> x${item.quantity}
          <div style="font-size:11px; color:var(--accent-amber); margin-top:2px;">Club: ${item.teamName || 'N/A'} | Logo: ${item.sponsorLogo || 'None'}</div>
          ${rosterHtml}
        </div>
      `;
    }).join('');

    return `
      <tr data-id="${o._id}">
        <td>
          <strong>${o.orderId}</strong><br>
          <span style="font-size:11px; color:#64748B;">${formatDate(o.createdAt)}</span><br>
          <span style="font-size:10px; color:#475569; font-family:monospace; background:rgba(0,0,0,0.2); padding:1px 4px; border-radius:3px;">DB ID: ${o._id.slice(-8)}</span>
        </td>
        <td>
          <strong>${o.customerName}</strong><br>
          <span style="font-size:12px; color:#94A3B8;"><i class="fa-solid fa-phone" style="font-size:10px; color:var(--accent-amber);"></i> ${o.customerPhone}</span><br>
          <span style="font-size:12px; color:#94A3B8;"><i class="fa-solid fa-envelope" style="font-size:10px; color:var(--accent-amber);"></i> ${o.customerEmail}</span><br>
          <span style="font-size:11px; color:#64748B; display:block; margin-top:4px; max-width:200px; white-space:normal;"><i class="fa-solid fa-location-dot" style="font-size:10px; color:var(--accent-amber);"></i> ${o.shippingAddress}</span>
        </td>
        <td>${itemsHtml}</td>
        <td>
          <strong style="color:#10B981;">₹${o.amountPaid}</strong><br>
          <span style="font-size:11px; color:#64748B;">Total: ₹${o.grandTotal}</span><br>
          <span style="font-size:10px; color:#475569; font-family:monospace; background:rgba(0,0,0,0.2); padding:1px 4px; border-radius:3px;">PayID: ${o.paymentId}</span>
        </td>
        <td>
          <select onchange="updateOrderStatus('${o._id}', this.value)" class="form-control" style="font-size:12px; padding:4px 8px; height:auto; width:auto; background:#0F1A2E; border-color:rgba(255,255,255,0.1); color:#FFF; font-weight:600; border-radius:4px; cursor:pointer;">
            <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>⏳ Pending</option>
            <option value="Processing" ${o.status === 'Processing' ? 'selected' : ''}>⚙️ Processing</option>
            <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>🚚 Shipped</option>
            <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>✅ Delivered</option>
            <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>❌ Cancelled</option>
          </select>
        </td>
        <td>
          <button class="btn-table-delete" onclick="deleteOrder('${o._id}', '${o.orderId}')">
            <i class="fa-solid fa-trash-can"></i> Delete
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// ─────────────────────────────────────────
// Update Order Status
// ─────────────────────────────────────────
window.updateOrderStatus = async function (id, newStatus) {
  try {
    const res = await fetch(`${API_URL}/orders/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('kpsports_admin_token')}`
      },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.status === 401) {
      localStorage.removeItem('kpsports_admin_token');
      window.location.reload();
      return;
    }
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`✅ Order status updated to ${newStatus}.`, 'success');
      await loadDashboardStats();
    } else {
      showToast(`❌ Failed to update status: ${data.error || 'Unknown error'}`, 'error');
    }
  } catch (err) {
    showToast('❌ Cannot reach server.', 'error');
  }
};

// ─────────────────────────────────────────
// Delete Order
// ─────────────────────────────────────────
window.deleteOrder = async function (id, orderId) {
  if (!confirm(`🗑️ Delete order "${orderId}"?\n\nThis will permanently remove the order.`)) return;

  try {
    const res = await fetch(`${API_URL}/orders/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('kpsports_admin_token')}` }
    });
    if (res.status === 401) {
      localStorage.removeItem('kpsports_admin_token');
      window.location.reload();
      return;
    }
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`✅ Order "${orderId}" deleted successfully.`, 'success');
      await loadManageOrders();
      await loadDashboardStats();
    } else {
      showToast(`❌ Failed to delete order: ${data.error || 'Unknown error'}`, 'error');
    }
  } catch (err) {
    showToast('❌ Cannot reach server.', 'error');
  }
};

// ─────────────────────────────────────────
// Filter Orders by search + status
// ─────────────────────────────────────────
window.filterAdminOrders = function () {
  const query = document.getElementById('admin-order-search').value.toLowerCase().trim();
  let filtered = allAdminOrders;

  if (adminOrderStatusFilter !== 'all') {
    filtered = filtered.filter(o => o.status === adminOrderStatusFilter);
  }
  if (query) {
    filtered = filtered.filter(o => 
      o.customerName.toLowerCase().includes(query) || 
      o.orderId.toLowerCase().includes(query) || 
      o.paymentId.toLowerCase().includes(query)
    );
  }
  renderOrdersTable(filtered);
};

window.filterOrderCat = function (btn) {
  document.querySelectorAll('[data-status]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  adminOrderStatusFilter = btn.getAttribute('data-status');
  window.filterAdminOrders();
};

// ─────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────
function getImageSrc(imagePath) {
  if (!imagePath) return '';
  if (imagePath.startsWith('/uploads/')) {
    const origin = API_URL.replace('/api', '');
    return `${origin}${imagePath}`;
  }
  if (imagePath.startsWith('/assetes/')) return imagePath; // static from public/
  return imagePath;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('admin-toast');
  const msgEl = document.getElementById('toast-message');

  msgEl.textContent = message;
  toast.className = `admin-toast ${type === 'error' ? 'error' : ''} show`;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}
