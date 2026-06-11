const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const Razorpay = require('razorpay');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Initialize Razorpay
// Fallback if keys are not provided
const keyId = process.env.RAZORPAY_KEY_ID || '';
const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

let razorpay = null;
if (keyId && keySecret) {
  try {
    razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    console.log('✅ Razorpay initialized successfully with API keys.');
  } catch (error) {
    console.error('❌ Failed to initialize Razorpay client:', error.message);
  }
} else {
  console.log('⚠️ Razorpay keys missing in backend/.env. Running in Demo/Sandbox Mock mode.');
}

// 1. Get Razorpay Public Key ID
app.get('/api/config', (req, res) => {
  res.json({
    keyId: keyId || 'rzp_test_mockkeyid12345',
    isDemoMode: !razorpay
  });
});

// 2. Create Razorpay Order
app.post('/api/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', notes = {} } = req.body;

    if (!amount || isNaN(amount)) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }

    // Convert amount to paisa (multiply INR by 100)
    const amountInPaisa = Math.round(amount * 100);

    // If running in demo mode (no keys), return a mock order
    if (!razorpay) {
      console.log(`[DEMO MODE] Creating mock order for ₹${amount}`);
      return res.json({
        id: 'order_mock_' + Math.random().toString(36).substring(2, 15),
        entity: 'order',
        amount: amountInPaisa,
        amount_paid: 0,
        amount_due: amountInPaisa,
        currency: currency,
        receipt: 'receipt_mock_' + Date.now(),
        status: 'created',
        attempts: 0,
        notes: notes,
        created_at: Math.floor(Date.now() / 1000),
        isDemo: true
      });
    }

    // Create real Razorpay order
    const options = {
      amount: amountInPaisa,
      currency: currency,
      receipt: 'receipt_' + Date.now(),
      notes: notes
    };

    const order = await razorpay.orders.create(options);
    console.log(`✅ Order created successfully: ${order.id} for ₹${amount}`);
    res.json(order);
  } catch (error) {
    console.error('❌ Error creating Razorpay order:', error);
    res.status(500).json({ error: error.message || 'Error creating payment order' });
  }
});

// 3. Verify Razorpay Payment Signature
app.post('/api/verify-payment', (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ error: 'Missing payment parameters' });
    }

    // If running in demo mode, mock verify and approve
    if (!razorpay || razorpay_order_id.startsWith('order_mock_')) {
      console.log(`[DEMO MODE] Verifying mock payment: Order ${razorpay_order_id}, Payment ${razorpay_payment_id}`);
      return res.json({
        success: true,
        message: 'Mock payment verified successfully (Demo Mode)',
        paymentId: razorpay_payment_id
      });
    }

    // Create HMAC verification signature
    const hmac = crypto.createHmac('sha256', keySecret);
    hmac.update(razorpay_order_id + '|' + razorpay_payment_id);
    const generatedSignature = hmac.digest('hex');

    const isSignatureValid = generatedSignature === razorpay_signature;

    if (isSignatureValid) {
      console.log(`✅ Payment signature verified successfully for order ${razorpay_order_id}`);
      res.json({
        success: true,
        message: 'Payment verified successfully',
        paymentId: razorpay_payment_id
      });
    } else {
      console.warn(`⚠️ Payment signature verification failed for order ${razorpay_order_id}`);
      res.status(400).json({
        success: false,
        message: 'Invalid signature. Payment verification failed.'
      });
    }
  } catch (error) {
    console.error('❌ Error during payment verification:', error);
    res.status(500).json({ error: error.message || 'Internal server error during verification' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 KP Sports Backend running on http://localhost:${PORT}`);
  console.log(`👉 Add your Razorpay credentials in backend/.env to use live payments.`);
});
