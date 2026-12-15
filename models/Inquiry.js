const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    inquiryType: {
      type: String,
      enum: ['Item Hold', 'Store Visit', 'Bridal Consultation', 'Bulk Order'],
      required: true,
    },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productCode: { type: String, trim: true },
    selectedSize: { type: String, trim: true },
    preferredDate: { type: String, trim: true },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['New', 'Contacted', 'Closed'], default: 'New' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Inquiry || mongoose.model('Inquiry', inquirySchema);
