const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Product title is required'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['cricket', 'football', 'polo', 'activewear']
  },
  basePrice: {
    type: Number,
    required: [true, 'Base price is required'],
    min: [1, 'Price must be positive']
  },
  rating: {
    type: Number,
    default: 5,
    min: 1,
    max: 5
  },
  tag: {
    type: String,
    trim: true,
    default: ''
  },
  image: {
    type: String,
    required: [true, 'Product image is required']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  features: {
    type: [String],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Product', productSchema);
