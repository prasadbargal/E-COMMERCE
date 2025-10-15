# Order System Testing Guide

## Quick Setup & Testing Steps

### 1. Backend Setup
```bash
cd api
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm start
```

### 2. Test Backend Endpoints

#### Test Order Placement
```bash
# First, register/login to get token
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Use the token to place order
curl -X POST http://localhost:5000/api/order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "productId": "prod123",
    "productName": "Test Product",
    "quantity": 2,
    "price": 29.99
  }'
```

#### Test Get Orders
```bash
curl -X GET http://localhost:5000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 3. Frontend Integration Test

#### Check Orders in Profile
1. Login to your application
2. Navigate to Profile → Orders
3. Verify orders are displayed

### 4. Common Issues & Fixes

#### Issue: "No orders found"
- **Solution**: Ensure MongoDB is running and orders collection exists
- **Check**: Run `npm start` in api folder and check console for DB connection

#### Issue: "No authentication token"
- **Solution**: Login first to get JWT token
- **Check**: LocalStorage should have 'token' key

#### Issue: CORS errors
- **Solution**: Backend CORS is already configured in server.js

#### Issue: Orders not displaying
- **Solution**: Check browser console for errors
- **Check**: Network tab to see if /api/orders returns data

### 5. Database Verification

#### Check MongoDB Collections
```bash
# Connect to MongoDB
mongo

# Check if orders collection exists
use your_database_name
db.orders.find()
```

### 6. Frontend Testing

#### Test OrderForm Component
```javascript
// Add this to any page to test order placement
import OrderForm from './components/OrderForm';

// Use in component
<OrderForm onOrderPlaced={(order) => console.log('Order placed:', order)} />
```

### 7. Debug Commands

#### Check if backend is running
```bash
curl http://localhost:5000/api/health
```

#### Check if orders endpoint works
```bash
curl -X GET http://localhost:5000/api/orders
```

### 8. Complete Working Example

#### Full integration test:
1. Start backend: `cd api && npm start`
2. Start frontend: `cd frontend && npm start`
3. Register user
4. Place order using OrderForm
5. Check Orders page
