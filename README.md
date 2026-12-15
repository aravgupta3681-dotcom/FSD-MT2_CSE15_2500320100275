# FSD-MT2_CSE15_2500320100275

E-Commerce Product, Shopping Cart, and Order Management REST API built with Node.js, Express.js, MongoDB, and Mongoose.

**Student:** Arav Gupta  
**Section:** CSE15  
**Roll No:** 2500320100275  

## Run Locally

```bash
npm install
npm run dev
```

Set `MONGO_URI` and `PORT` in `.env` (defaults to `mongodb://127.0.0.1:27017/ecommerce_db` and port `5000`).

## Endpoints

### Products
- `POST /api/products`
- `GET /api/products`
- `GET /api/products/:id`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`

### Cart
- `POST /api/cart`
- `GET /api/cart/:userName`
- `PUT /api/cart/:id`
- `DELETE /api/cart/:id`

### Orders
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `PUT /api/orders/:id/status`
