const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const Razorpay = require('razorpay');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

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
// MongoDB Connection
// ─────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || '';

if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => console.error('❌ MongoDB connection error:', err.message));
} else {
  console.log('⚠️  MONGO_URI not set in .env — running without database (products API disabled).');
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
// Multer — Image Upload Config
// ─────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `product_${Date.now()}${ext}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const isValid = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    && allowedTypes.test(file.mimetype.split('/')[1]);
  if (isValid) cb(null, true);
  else cb(new Error('Only image files (jpg, png, webp, gif) are allowed.'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// ─────────────────────────────────────────
// Product Model (lazy require after mongoose connect)
// ─────────────────────────────────────────
const Product = require('./models/Product');

// ─────────────────────────────────────────
// API: Config
// ─────────────────────────────────────────
app.get('/api/config', (req, res) => {
  res.json({
    keyId: keyId || 'rzp_test_mockkeyid12345',
    isDemoMode: !razorpay,
    dbConnected: mongoose.connection.readyState === 1
  });
});

// ─────────────────────────────────────────
// API: Products CRUD
// ─────────────────────────────────────────

// GET /api/products — list all active products
app.get('/api/products', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database not connected', products: [] });
    }
    const { category, search } = req.query;
    const filter = { isActive: true };
    if (category && category !== 'all') filter.category = category;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    console.error('GET /api/products error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/products/:id — single product
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/products — create product (with image upload)
app.post('/api/products', upload.single('image'), async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    if (!req.file) return res.status(400).json({ error: 'Product image is required' });

    const { title, category, basePrice, rating, tag, description, features } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Parse features — sent as JSON string array or comma-separated
    let parsedFeatures = [];
    if (features) {
      try {
        parsedFeatures = JSON.parse(features);
      } catch {
        parsedFeatures = features.split(',').map(f => f.trim()).filter(Boolean);
      }
    }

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
    res.status(201).json({ success: true, product });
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
app.put('/api/products/:id', upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const { title, category, basePrice, rating, tag, description, features, isActive } = req.body;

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
      // Delete old image file if it's from uploads
      if (product.image.startsWith('/uploads/')) {
        const oldPath = path.join(uploadsDir, path.basename(product.image));
        fs.unlink(oldPath, () => { });
      }
      product.image = `/uploads/${req.file.filename}`;
    }

    await product.save();
    res.json({ success: true, product });
  } catch (error) {
    console.error('PUT /api/products/:id error:', error);
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/products/:id — soft delete (sets isActive: false)
app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // Hard delete: remove from DB and delete image file
    if (product.image.startsWith('/uploads/')) {
      const imgPath = path.join(uploadsDir, path.basename(product.image));
      fs.unlink(imgPath, () => { });
    }

    await Product.deleteOne({ _id: req.params.id });
    console.log(`🗑️  Product deleted: ${product.title}`);
    res.json({ success: true, message: 'Product deleted successfully' });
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
// Start Server
// ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 KP Sports Backend running on http://localhost:${PORT}`);
  console.log(`📦 Add MONGO_URI in backend/.env for product database.`);
  console.log(`💳 Add Razorpay credentials in backend/.env for live payments.`);
});
