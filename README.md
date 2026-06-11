# BO Custom T-Shirts & Sportswear

A premium, highly interactive e-commerce and customizable sportswear website featuring a drag-and-drop T-Shirt design studio, dynamic product catalog, glassmorphism header, responsive sliding cart, and a full-stack Razorpay Payment Gateway integration.

## 🚀 Features

1. **Design Studio (T-Shirt Customizer)**: 
   - Real-time 2D canvas editor.
   - Choose base fabric colors.
   - Type custom text, change font style, size, and font color.
   - Choose preset sports logos or upload custom transparent PNGs/JPGs.
   - Drag and drop elements inside the printable shirt margins.
   - Front/Back view toggle capability.
   - Dynamic canvas image exporter (adds custom creations directly to the shopping cart!).

2. **Premium Product Catalog**:
   - Filterable by categories (Sportswear, T-Shirts, Bottoms, Compression Wear).
   - Live search bar and sort dropdown.
   - Hover card micro-animations.
   - Dynamic product modal detailing features, description, and sizes (S, M, L, XL, XXL).

3. **Shopping Cart & Checkout**:
   - Slide-in glassmorphic cart drawer.
   - localstorage persistence.
   - GST (18%) and Shipping calculator.
   - Secure customer details form.

4. **Razorpay Live API Integration**:
   - Backend order generator utilizing official `razorpay` SDK.
   - Crypto HMAC signature validator for secure payment verification.
   - **Sandbox/Demo Mode Fallback**: Runs automatically if no credentials are set, providing full mock payment checkouts.

5. **WhatsApp Designer Chat**:
   - Custom query-string constructor that formats order details and opens direct WhatsApp support.

---

## 🛠️ How to Run Locally

### 1. Install & Run Backend Server
The backend creates payment orders and securely verifies signatures.

```bash
cd backend
npm install
npm start
```
*The server will start on [http://localhost:5000](http://localhost:5000)*.

### 2. Install & Run Frontend
The frontend runs the interactive design studio and customer storefront.

```bash
cd frontend
npm install
npm run dev
```
*Vite will compile and open the client portal (e.g. at [http://localhost:5173](http://localhost:5173))*.

---

## 💳 Integrating Your Razorpay Live API Key

To use your live Razorpay account:

1. Open the file [backend/.env](file:///c:/Users/USER/Desktop/website/backend/.env).
2. Input your credentials generated from the **Razorpay Dashboard -> Settings -> API Keys**:
   ```env
   PORT=5000
   RAZORPAY_KEY_ID=rzp_live_yourKeyID
   RAZORPAY_KEY_SECRET=yourSecretKey
   ```
3. Restart your backend server (`npm start`). The backend console will log:
   `✅ Razorpay initialized successfully with API keys.`
4. Ensure the payment mode on your Razorpay dashboard is toggled to **Live Mode** if you intend to collect actual payments.

---

## 📂 Project Architecture

```
website/
├── frontend/                     # Vite Frontend Application
│   ├── index.html                # Main semantic storefront HTML
│   ├── src/
│   │   ├── main.js               # Event handlers, routing, cart logic, payment triggers
│   │   ├── style.css             # Vanilla CSS design tokens & animations
│   │   ├── tshirt-customizer.js  # Interactive drag/drop canvas controller
│   │   └── assets/
│   │       └── logo.svg          # Premium vector logo
│   └── package.json
└── backend/                      # Node.js Express server
    ├── server.js                 # API endpoints for orders & verification
    ├── package.json
    └── .env                      # API keys config
```
