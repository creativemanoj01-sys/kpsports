const API_URL = 'http://localhost:5001/api';

// All products fetched from DB
let allAdminProducts = [];
let adminCategoryFilter = 'all';

// ─────────────────────────────────────────
// Init
// ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await checkDbStatus();
  await loadDashboardStats();
  await loadManageProducts();
  bindAddProductForm();
});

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

  // Reload manage table when switching to it
  if (tabName === 'manage-products') loadManageProducts();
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
        Products will be saved to and loaded from your database.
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
    const res = await fetch(`${API_URL}/products`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    const products = data.products || [];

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
        <div class="table-actions">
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
// Delete Product
// ─────────────────────────────────────────
window.deleteProduct = async function (id, title) {
  if (!confirm(`🗑️ Delete "${title}"?\n\nThis action cannot be undone.`)) return;

  try {
    const res = await fetch(`${API_URL}/products/${id}`, { method: 'DELETE' });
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
// Add Product Form
// ─────────────────────────────────────────
function bindAddProductForm() {
  const form = document.getElementById('add-product-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('add-product-btn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Uploading...';

    try {
      // Collect feature inputs
      const featureInputs = document.querySelectorAll('.feature-input');
      const features = Array.from(featureInputs)
        .map(i => i.value.trim())
        .filter(Boolean);

      // Build FormData
      const formData = new FormData(form);
      // Remove any existing 'features' field, then add as JSON
      formData.delete('features');
      formData.append('features', JSON.stringify(features));

      const res = await fetch(`${API_URL}/products`, {
        method: 'POST',
        body: formData
        // Don't set Content-Type header — browser sets multipart boundary automatically
      });

      const data = await res.json();

      if (res.ok && data.success) {
        showToast(`✅ "${data.product.title}" uploaded to MongoDB!`, 'success');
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
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Upload Product';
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
// Helpers
// ─────────────────────────────────────────
function getImageSrc(imagePath) {
  if (!imagePath) return '';
  if (imagePath.startsWith('/uploads/')) return `http://localhost:5001${imagePath}`;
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
