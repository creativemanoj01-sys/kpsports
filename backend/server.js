const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const Razorpay = require('razorpay');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v2: cloudinary } = require('cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

dotenv.config();

// ─────────────────────────────────────────
// Cloudinary Config
// ─────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});
const useCloudinary = !!process.env.CLOUDINARY_CLOUD_NAME;
console.log(useCloudinary ? '☁️  Cloudinary storage active.' : '📁 Local disk storage active.');

const app = express();
const PORT = process.env.PORT || 5001;

// ─────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Serve uploaded images statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// ─────────────────────────────────────────
// Local Fallback JSON Database Setup
// ─────────────────────────────────────────
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const productsFile = path.join(DATA_DIR, 'products.json');
const ordersFile = path.join(DATA_DIR, 'orders.json');

if (!fs.existsSync(productsFile)) fs.writeFileSync(productsFile, JSON.stringify([], null, 2));
if (!fs.existsSync(ordersFile)) fs.writeFileSync(ordersFile, JSON.stringify([], null, 2));

function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return [];
  }
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

const useMongo = () => mongoose.connection.readyState === 1;

// ─────────────────────────────────────────
// MongoDB Connection
// ─────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || '';

if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => console.error('❌ MongoDB connection error:', err.message));
} else {
  console.log('⚠️  MONGO_URI not set in .env — running on local file database fallback.');
}

// ─────────────────────────────────────────
// Razorpay Init
// ─────────────────────────────────────────
const keyId = process.env.RAZORPAY_KEY_ID || '';
const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
let razorpay = null;

if (keyId && keySecret) {
  try {
    razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    console.log('✅ Razorpay initialized successfully.');
  } catch (error) {
    console.error('❌ Failed to initialize Razorpay:', error.message);
  }
} else {
  console.log('⚠️  Razorpay keys missing — running in Demo/Sandbox Mock mode.');
}

// ─────────────────────────────────────────
// Multer — Cloudinary or Local Storage
// ─────────────────────────────────────────
let multerStorage;

if (useCloudinary) {
  multerStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
      folder: 'kp-sports/products',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
      public_id: `product-${Date.now()}`,
      transformation: [{ quality: 'auto', fetch_format: 'auto' }]
    })
  });
} else {
  multerStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `product_${Date.now()}${ext}`);
    }
  });
}

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const isValid = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    && allowedTypes.test(file.mimetype.split('/')[1]);
  if (isValid) cb(null, true);
  else cb(new Error('Only image files (jpg, png, webp, gif) are allowed.'));
};

const upload = multer({
  storage: multerStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// Helper: delete image (Cloudinary or local)
const deleteOldImage = async (imageUrl) => {
  try {
    if (!imageUrl) return;
    if (imageUrl.includes('cloudinary.com')) {
      // Extract publicId from Cloudinary URL
      const parts = imageUrl.split('/');
      const uploadIndex = parts.indexOf('upload');
      const afterUpload = parts.slice(uploadIndex + 1);
      const startIndex = /^v\d+$/.test(afterUpload[0]) ? 1 : 0;
      const pathParts = afterUpload.slice(startIndex);
      pathParts[pathParts.length - 1] = pathParts[pathParts.length - 1].split('.')[0];
      await cloudinary.uploader.destroy(pathParts.join('/'));
    } else if (imageUrl.startsWith('/uploads/')) {
      const oldPath = path.join(uploadsDir, path.basename(imageUrl));
      fs.unlink(oldPath, () => {});
    }
  } catch (e) { console.error('Image delete error:', e.message); }
};

// ─────────────────────────────────────────
// Product & Order Models (lazy require after mongoose connect)
// ─────────────────────────────────────────
const Product = require('./models/Product');
const Order = require('./models/Order');

// ─────────────────────────────────────────
// API: Config
// ─────────────────────────────────────────
app.get('/api/config', (req, res) => {
  res.json({
    keyId: keyId || 'rzp_test_mockkeyid12345',
    isDemoMode: !razorpay,
    dbConnected: useMongo(),
    localFallback: true
  });
});

// ─────────────────────────────────────────
// Admin Authentication Middleware & Login
// ─────────────────────────────────────────
const adminAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const expectedToken = crypto.createHash('sha256').update(adminPassword).digest('hex');

  if (authHeader && authHeader === `Bearer ${expectedToken}`) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized: Invalid admin credentials.' });
  }
};

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  if (password === adminPassword) {
    const token = crypto.createHash('sha256').update(adminPassword).digest('hex');
    res.json({ success: true, token });
  } else {
    res.status(401).json({ success: false, error: 'Incorrect administrator password.' });
  }
});

// ─────────────────────────────────────────
// API: Products CRUD
// ─────────────────────────────────────────

// GET /api/products — list all active products
app.get('/api/products', async (req, res) => {
  try {
    const { category, search } = req.query;

    if (useMongo()) {
      const filter = { isActive: true };
      if (category && category !== 'all') filter.category = category;
      if (search) filter.title = { $regex: search, $options: 'i' };

      const products = await Product.find(filter).sort({ createdAt: -1 });
      return res.json({ products });
    } else {
      let products = readJsonFile(productsFile);
      products = products.filter(p => p.isActive !== false);
      if (category && category !== 'all') {
        products = products.filter(p => p.category === category);
      }
      if (search) {
        products = products.filter(p => p.title.toLowerCase().includes(search.toLowerCase()));
      }
      products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ products });
    }
  } catch (error) {
    console.error('GET /api/products error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/products/:id — single product
app.get('/api/products/:id', async (req, res) => {
  try {
    if (useMongo()) {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      return res.json({ product });
    } else {
      const products = readJsonFile(productsFile);
      const product = products.find(p => p._id === req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      return res.json({ product });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/products — create product (with image upload)
app.post('/api/products', adminAuth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Product image is required' });

    const { title, category, basePrice, rating, tag, description, features } = req.body;
    // Cloudinary returns full URL in req.file.path; local storage returns filename
    const imageUrl = useCloudinary ? req.file.path : `/uploads/${req.file.filename}`;

    // Parse features — sent as JSON string array or comma-separated
    let parsedFeatures = [];
    if (features) {
      try {
        parsedFeatures = JSON.parse(features);
      } catch {
        parsedFeatures = features.split(',').map(f => f.trim()).filter(Boolean);
      }
    }

    if (useMongo()) {
      const product = new Product({
        title,
        category,
        basePrice: parseFloat(basePrice),
        rating: parseInt(rating) || 5,
        tag: tag || '',
        image: imageUrl,
        description,
        features: parsedFeatures
      });

      await product.save();
      console.log(`✅ Product created: ${product.title} (${product._id})`);
      return res.status(201).json({ success: true, product });
    } else {
      const product = {
        _id: 'local_prod_' + Math.random().toString(36).substring(2, 15),
        title,
        category,
        basePrice: parseFloat(basePrice),
        rating: parseInt(rating) || 5,
        tag: tag || '',
        image: imageUrl,
        description,
        features: parsedFeatures,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const products = readJsonFile(productsFile);
      products.push(product);
      writeJsonFile(productsFile, products);
      console.log(`✅ Product created (Local JSON): ${product.title} (${product._id})`);
      return res.status(201).json({ success: true, product });
    }
  } catch (error) {
    console.error('POST /api/products error:', error);
    // Remove uploaded file if save failed
    if (req.file) {
      fs.unlink(path.join(uploadsDir, req.file.filename), () => { });
    }
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/products/:id — update product
app.put('/api/products/:id', adminAuth, upload.single('image'), async (req, res) => {
  try {
    const { title, category, basePrice, rating, tag, description, features, isActive } = req.body;

    if (useMongo()) {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      if (title) product.title = title;
      if (category) product.category = category;
      if (basePrice) product.basePrice = parseFloat(basePrice);
      if (rating) product.rating = parseInt(rating);
      if (tag !== undefined) product.tag = tag;
      if (description) product.description = description;
      if (isActive !== undefined) product.isActive = isActive === 'true';

      if (features) {
        try {
          product.features = JSON.parse(features);
        } catch {
          product.features = features.split(',').map(f => f.trim()).filter(Boolean);
        }
      }

      if (req.file) {
        await deleteOldImage(product.image); // Delete old from Cloudinary or local
        product.image = useCloudinary ? req.file.path : `/uploads/${req.file.filename}`;
      }

      await product.save();
      return res.json({ success: true, product });
    } else {
      const products = readJsonFile(productsFile);
      const idx = products.findIndex(p => p._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Product not found' });

      const product = products[idx];
      if (title) product.title = title;
      if (category) product.category = category;
      if (basePrice) product.basePrice = parseFloat(basePrice);
      if (rating) product.rating = parseInt(rating);
      if (tag !== undefined) product.tag = tag;
      if (description) product.description = description;
      if (isActive !== undefined) product.isActive = isActive === 'true';

      if (features) {
        try {
          product.features = JSON.parse(features);
        } catch {
          product.features = features.split(',').map(f => f.trim()).filter(Boolean);
        }
      }

      if (req.file) {
        await deleteOldImage(product.image); // Delete old from Cloudinary or local
        product.image = useCloudinary ? req.file.path : `/uploads/${req.file.filename}`;
      }

      product.updatedAt = new Date().toISOString();
      products[idx] = product;
      writeJsonFile(productsFile, products);
      return res.json({ success: true, product });
    }
  } catch (error) {
    console.error('PUT /api/products/:id error:', error);
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/products/:id — soft delete (sets isActive: false)
app.delete('/api/products/:id', adminAuth, async (req, res) => {
  try {
    if (useMongo()) {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      await deleteOldImage(product.image); // Delete from Cloudinary or local

      await Product.deleteOne({ _id: req.params.id });
      console.log(`🗑️  Product deleted: ${product.title}`);
      return res.json({ success: true, message: 'Product deleted successfully' });
    } else {
      const products = readJsonFile(productsFile);
      const idx = products.findIndex(p => p._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Product not found' });

      const product = products[idx];
      await deleteOldImage(product.image); // Delete from Cloudinary or local
      products.splice(idx, 1);
      writeJsonFile(productsFile, products);
      console.log(`🗑️  Product deleted (Local JSON): ${product.title}`);
      return res.json({ success: true, message: 'Product deleted successfully' });
    }
  } catch (error) {
    console.error('DELETE /api/products/:id error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ─────────────────────────────────────────
// API: Razorpay
// ─────────────────────────────────────────
app.post('/api/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', notes = {} } = req.body;
    if (!amount || isNaN(amount)) return res.status(400).json({ error: 'Valid amount is required' });

    const amountInPaisa = Math.round(amount * 100);

    if (!razorpay) {
      return res.json({
        id: 'order_mock_' + Math.random().toString(36).substring(2, 15),
        amount: amountInPaisa, currency, status: 'created',
        receipt: 'receipt_mock_' + Date.now(), notes, isDemo: true
      });
    }

    const order = await razorpay.orders.create({
      amount: amountInPaisa, currency,
      receipt: 'receipt_' + Date.now(), notes
    });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/verify-payment', (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay || razorpay_order_id?.startsWith('order_mock_')) {
      return res.json({ success: true, message: 'Mock payment verified (Demo Mode)', paymentId: razorpay_payment_id });
    }

    const hmac = crypto.createHmac('sha256', keySecret);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generated = hmac.digest('hex');

    if (generated === razorpay_signature) {
      res.json({ success: true, message: 'Payment verified', paymentId: razorpay_payment_id });
    } else {
      res.status(400).json({ success: false, message: 'Signature verification failed' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─────────────────────────────────────────
// API: Orders CRUD
// ─────────────────────────────────────────

// GET /api/orders — list all orders
app.get('/api/orders', adminAuth, async (req, res) => {
  try {
    if (useMongo()) {
      const orders = await Order.find().sort({ createdAt: -1 });
      return res.json({ orders });
    } else {
      const orders = readJsonFile(ordersFile);
      orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ orders });
    }
  } catch (error) {
    console.error('GET /api/orders error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/orders/:id — single order
app.get('/api/orders/:id', adminAuth, async (req, res) => {
  try {
    if (useMongo()) {
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      return res.json({ order });
    } else {
      const orders = readJsonFile(ordersFile);
      const order = orders.find(o => o._id === req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      return res.json({ order });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/orders — create new order
app.post('/api/orders', async (req, res) => {
  try {
    const {
      orderId, customerName, customerEmail, customerPhone, shippingAddress,
      items, subtotal, gst, grandTotal, amountPaid, paymentId, paymentStatus, status
    } = req.body;

    if (useMongo()) {
      const newOrder = new Order({
        orderId, customerName, customerEmail, customerPhone, shippingAddress,
        items, subtotal, gst, grandTotal, amountPaid, paymentId,
        paymentStatus: paymentStatus || 'Paid', status: status || 'Pending'
      });

      await newOrder.save();
      console.log(`✅ Order saved in MongoDB: ID ${newOrder.orderId}`);
      return res.status(201).json({ success: true, order: newOrder });
    } else {
      const newOrder = {
        _id: 'local_order_' + Math.random().toString(36).substring(2, 15),
        orderId, customerName, customerEmail, customerPhone, shippingAddress,
        items, subtotal, gst, grandTotal, amountPaid, paymentId,
        paymentStatus: paymentStatus || 'Paid', status: status || 'Pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const orders = readJsonFile(ordersFile);
      orders.push(newOrder);
      writeJsonFile(ordersFile, orders);
      console.log(`✅ Order saved in Local JSON: ID ${newOrder.orderId}`);
      return res.status(201).json({ success: true, order: newOrder });
    }
  } catch (error) {
    console.error('POST /api/orders error:', error);
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/orders/:id — update order status
app.put('/api/orders/:id', adminAuth, async (req, res) => {
  try {
    const { status, paymentStatus, shippingAddress } = req.body;

    if (useMongo()) {
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      if (status) order.status = status;
      if (paymentStatus) order.paymentStatus = paymentStatus;
      if (shippingAddress) order.shippingAddress = shippingAddress;

      await order.save();
      return res.json({ success: true, order });
    } else {
      const orders = readJsonFile(ordersFile);
      const idx = orders.findIndex(o => o._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Order not found' });

      const order = orders[idx];
      if (status) order.status = status;
      if (paymentStatus) order.paymentStatus = paymentStatus;
      if (shippingAddress) order.shippingAddress = shippingAddress;

      order.updatedAt = new Date().toISOString();
      orders[idx] = order;
      writeJsonFile(ordersFile, orders);
      return res.json({ success: true, order });
    }
  } catch (error) {
    console.error('PUT /api/orders/:id error:', error);
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/orders/:id — delete order
app.delete('/api/orders/:id', adminAuth, async (req, res) => {
  try {
    if (useMongo()) {
      const order = await Order.findByIdAndDelete(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      console.log(`🗑️ Order deleted: ${order.orderId}`);
      return res.json({ success: true, message: 'Order deleted successfully' });
    } else {
      const orders = readJsonFile(ordersFile);
      const idx = orders.findIndex(o => o._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Order not found' });

      orders.splice(idx, 1);
      writeJsonFile(ordersFile, orders);
      console.log(`🗑️ Order deleted (Local JSON): ${req.params.id}`);
      return res.json({ success: true, message: 'Order deleted successfully' });
    }
  } catch (error) {
    console.error('DELETE /api/orders/:id error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve frontend built files statically in production
const frontendDist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  // Catch-all route to serve index.html for Vite client-side routing
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  // Friendly API health check fallback if frontend files are hosted separately or not built yet
  app.get('/', (req, res) => {
    res.json({
      status: "online",
      message: "KP Sports Backend API is running successfully!",
      database: useMongo() ? "MongoDB Atlas (Connected)" : "Local JSON database (Fallback Active)"
    });
  });
}

// ─────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 KP Sports Backend running on http://localhost:${PORT}`);
  console.log(`📦 Add MONGO_URI in backend/.env for product database.`);
  console.log(`💳 Add Razorpay credentials in backend/.env for live payments.`);
});
