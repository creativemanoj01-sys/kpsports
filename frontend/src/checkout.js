let cart = JSON.parse(localStorage.getItem('bo_cart')) || [];
let paymentConfig = { keyId: 'rzp_test_mockkeyid12345', isDemoMode: true };
const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5001/api'
  : 'https://kpsports-rrfp.onrender.com/api';

document.addEventListener('DOMContentLoaded', () => {
  if (cart.length === 0) {
    window.location.href = 'index.html';
    return;
  }
  
  initCheckout();
  setupCartBadge();
  fetchPaymentConfig();
});

// Load payment keys from backend
async function fetchPaymentConfig() {
  try {
    const res = await fetch(`${API_URL}/config`);
    if (res.ok) {
      paymentConfig = await res.json();
      console.log('💳 Payment config loaded:', paymentConfig);
      
      const warningBadge = document.getElementById('demo-badge-warning');
      if (warningBadge) {
        warningBadge.style.display = paymentConfig.isDemoMode ? 'inline-flex' : 'none';
      }
    }
  } catch (error) {
    console.warn('⚠️ Could not connect to Express server. Running simulated checkout sandbox.');
    const warningBadge = document.getElementById('demo-badge-warning');
    if (warningBadge) {
      warningBadge.style.display = 'inline-flex';
      warningBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Offline Sandbox: Simulated Payment Enabled';
    }
  }
}

function initCheckout() {
  const summaryContainer = document.getElementById('checkout-summary-items');
  const subtotalVal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gstVal = subtotalVal * 0.18;
  const grandTotal = subtotalVal + gstVal;
  const bookingAdvance = grandTotal * 0.5;

  // Render items list
  summaryContainer.innerHTML = cart.map(item => {
    // Generate Sizing count summary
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
      <div class="checkout-summary-item">
        <div style="flex: 1; padding-right: 15px;">
          <div class="summary-item-name">${item.title} <span class="qty-span">x${item.quantity}</span></div>
          <div class="summary-item-meta">Club Name: ${item.teamName || 'N/A'}</div>
          <div class="summary-item-sizes">${sizeString}</div>
        </div>
        <span class="summary-item-price">₹${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `;
  }).join('');

  // Update cost fields
  document.getElementById('summary-subtotal').textContent = `₹${subtotalVal.toFixed(2)}`;
  document.getElementById('summary-gst').textContent = `₹${gstVal.toFixed(2)}`;
  document.getElementById('summary-grand-total').textContent = `₹${grandTotal.toFixed(2)}`;
  
  // Show 50% advance booking deposit values
  document.getElementById('summary-total').textContent = `₹${bookingAdvance.toFixed(2)}`;
  document.getElementById('pay-button-amount').textContent = `₹${bookingAdvance.toFixed(2)}`;

  // Bind Submit checkout form
  const checkoutForm = document.getElementById('checkout-form');
  checkoutForm.onsubmit = async (e) => {
    e.preventDefault();
    await handleCheckoutPayment(bookingAdvance);
  };

  // Bind Success dialog completion button
  document.getElementById('success-done-btn').onclick = () => {
    cart = [];
    localStorage.setItem('bo_cart', JSON.stringify(cart));
    window.location.href = 'index.html';
  };
}

async function handleCheckoutPayment(bookingAmount) {
  const payBtn = document.getElementById('pay-now-btn');
  payBtn.disabled = true;
  payBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Processing Secure Connection...';

  const customerName = document.getElementById('shipping-name').value;
  const customerEmail = document.getElementById('shipping-email').value;
  const customerPhone = document.getElementById('shipping-phone').value;

  try {
    // 1. Request Order creation from Backend (Passing 50% deposit amount)
    const orderResponse = await fetch(`${API_URL}/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: bookingAmount,
        currency: 'INR',
        notes: {
          customerName,
          customerEmail,
          customerPhone,
          depositType: '50% Advance booking payment',
          itemsCount: cart.length
        }
      })
    });

    if (!orderResponse.ok) {
      throw new Error('Could not initialize payment order with server.');
    }

    const orderData = await orderResponse.json();
    console.log('📦 Server Order Response:', orderData);

    // 2. Setup Razorpay options
    const options = {
      key: paymentConfig.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'KP Sports',
      description: '50% Advance Booking Deposit',
      image: '/src/assets/logo.svg',
      order_id: orderData.id,
      handler: async function (response) {
        console.log('🔑 Razorpay response token:', response);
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
            handlePaymentSuccess(verifyData.paymentId, customerName, bookingAmount);
          } else {
            alert('⚠️ Signature verification failed: ' + verifyData.message);
            resetPayBtn(payBtn, bookingAmount);
          }
        } catch (err) {
          console.error(err);
          alert('⚠️ Offline Test Mode: Payment signature bypassed.');
          handlePaymentSuccess(response.razorpay_payment_id || 'pay_demo_success', customerName, bookingAmount);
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
        color: '#F59E0B' // Amber theme matching design
      },
      modal: {
        ondismiss: function () {
          console.log('Payment modal closed by user');
          resetPayBtn(payBtn, bookingAmount);
        }
      }
    };

    // 4. Open Razorpay Check
    if (orderData.isDemo || paymentConfig.isDemoMode) {
      console.log('⚠️ Running in Demo/Mock Sandbox payment mode.');
      setTimeout(() => {
        const mockPayId = 'pay_mock_' + Math.random().toString(36).substring(2, 12);
        handlePaymentSuccess(mockPayId, customerName, bookingAmount);
      }, 1500);
    } else {
      const rzp1 = new Razorpay(options);
      rzp1.open();
    }

  } catch (error) {
    console.error('❌ Secure checkout failed:', error);
    
    // Sandbox / offline fallback
    console.warn('⚠️ Server offline. Executing sandbox simulated checkout.');
    setTimeout(() => {
      const mockPayId = 'pay_sim_' + Math.random().toString(36).substring(2, 12);
      handlePaymentSuccess(mockPayId, customerName, bookingAmount);
    }, 1500);
  }
}

function resetPayBtn(btn, amount) {
  btn.disabled = false;
  btn.innerHTML = `<i class="fa-solid fa-lock"></i> Pay 50% Booking Deposit ₹${amount.toFixed(2)}`;
}

async function handlePaymentSuccess(paymentId, customerName, amountPaid) {
  // Collect checkout details before clearing the cart
  const customerEmail = document.getElementById('shipping-email').value;
  const customerPhone = document.getElementById('shipping-phone').value;
  const shippingAddress = document.getElementById('shipping-address').value;
  const subtotalVal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gstVal = subtotalVal * 0.18;
  const grandTotal = subtotalVal + gstVal;
  const orderId = 'ORD-' + Date.now();

  const orderData = {
    orderId,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    items: cart.map(item => ({
      title: item.title,
      image: item.image,
      price: item.price,
      quantity: item.quantity,
      teamName: item.teamName,
      sponsorLogo: item.sponsorLogo,
      playerRoster: item.playerRoster || []
    })),
    subtotal: subtotalVal,
    gst: gstVal,
    grandTotal: grandTotal,
    amountPaid: amountPaid,
    paymentId: paymentId,
    paymentStatus: 'Paid',
    status: 'Pending'
  };

  try {
    const res = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    if (!res.ok) {
      console.error('Failed to save order to database:', await res.text());
    } else {
      console.log('✅ Order saved to database successfully!');
    }
  } catch (error) {
    console.error('Error saving order to backend:', error);
  }

  // Clear cart
  cart = [];
  localStorage.setItem('bo_cart', JSON.stringify(cart));
  setupCartBadge();

  // Reset checkout forms
  const payBtn = document.getElementById('pay-now-btn');
  if (payBtn) resetPayBtn(payBtn, amountPaid);

  // Set receipt details
  document.getElementById('receipt-payment-id').textContent = paymentId;
  document.getElementById('receipt-customer-name').textContent = customerName;
  document.getElementById('receipt-total-amount').textContent = `₹${amountPaid.toFixed(2)}`;

  // Show Success Modal
  document.getElementById('success-overlay').classList.add('open');
}

function setupCartBadge() {
  const badge = document.getElementById('cart-count-badge');
  if (!badge) return;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = totalItems;
  badge.style.display = totalItems > 0 ? 'flex' : 'none';
}
