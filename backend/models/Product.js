const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true, enum: ['Men', 'Women', 'Kids'] },
  price: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  stock: { type: Number, required: true },
  sizes: [{ type: String }],
  colors: [{ type: String }],
  description: { type: String, required: true },
  imageUrl: { type: String, required: true },
  brand: { type: String, required: true },
  material: { type: String, required: true },
  shippingInfo: { type: String, required: true },
  returnPolicy: { type: String, required: true },
  tags: [{ type: String }],
  visibility: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

productSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
