require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('./lib/db');
const Product = require('./models/Product');
const Inquiry = require('./models/Inquiry');


const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

const publicDir = path.join(process.cwd(), 'public');
app.use(express.static(publicDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// ---------- helpers ----------
const clean = (v, max = 200) =>
  typeof v === 'string'
    ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
    : '';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- routes ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));

// All other API routes need the database.
app.use('/api', wrap(async (req, res, next) => {
  await connectDB();
  next();
}));

app.get('/api/products', wrap(async (req, res) => {
  const filter = {};
  const category = clean(req.query.category, 50);
  const search = clean(req.query.search, 60);
  if (category && category.toLowerCase() !== 'all') filter.category = category;
  if (req.query.inStock === 'true') filter.inStock = true;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { code: rx }, { fabric: rx }];
  }
  const products = await Product.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
  res.json({ ok: true, count: products.length, products });
}));

app.get('/api/products/:id', wrap(async (req, res) => {
  const id = clean(req.params.id, 40);
  let product;
  if (mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(id)) {
    product = await Product.findById(id).lean();
  } else if (/^[A-Za-z0-9-]{2,30}$/.test(id)) {
    product = await Product.findOne({ code: id.toUpperCase() }).lean();
  } else {
    throw httpError(400, 'Invalid product id or code');
  }
  if (!product) throw httpError(404, 'Product not found');
  res.json({ ok: true, product });
}));

const TYPES = Inquiry.schema.path('inquiryType').enumValues;

app.post('/api/inquiries', wrap(async (req, res) => {
  const b = req.body || {};
  const errors = {};
  const name = clean(b.name, 80);
  const phone = clean(b.phone, 20);
  const digits = phone.replace(/\D/g, '');
  const inquiryType = clean(b.inquiryType, 30);
  const preferredDate = clean(b.preferredDate, 10);
  const message = clean(b.message, 1000);
  const selectedSize = clean(b.selectedSize, 40);

  if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
  if (digits.length < 10 || digits.length > 13) errors.phone = 'Enter a valid phone number with 10 to 13 digits.';
  if (!TYPES.includes(inquiryType)) errors.inquiryType = 'Choose a valid inquiry type.';
  if (preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) errors.preferredDate = 'Use the date picker format (YYYY-MM-DD).';

  let product = null;
  if (b.productId) {
    const pid = clean(String(b.productId), 40);
    if (!/^[a-f\d]{24}$/i.test(pid)) errors.productId = 'Invalid product reference.';
    else {
      product = await Product.findById(pid).lean();
      if (!product) errors.productId = 'That product no longer exists.';
    }
  } else if (inquiryType === 'Item Hold') {
    errors.productId = 'An item is required for a store hold.';
  }

  if (Object.keys(errors).length) {
    return res.status(400).json({ ok: false, error: 'Please correct the highlighted fields.', fields: errors });
  }

  const doc = await Inquiry.create({
    name,
    phone: phone.startsWith('+') ? '+' + digits : digits,
    inquiryType,
    productId: product ? product._id : undefined,
    productCode: product ? product.code : undefined,
    selectedSize: selectedSize || undefined,
    preferredDate: preferredDate || undefined,
    message,
  });
  res.status(201).json({ ok: true, reference: String(doc._id) });
}));

// ---------- errors ----------
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Route not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.expose ? err.message : 'Something went wrong. Please try again.';
  if (err.name === 'ValidationError') { status = 400; message = 'Invalid data submitted.'; }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid identifier.'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body.'; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request too large.'; }
  else if (/MONGODB_URI|ECONNREFUSED|ServerSelection|MongoNetwork/i.test(`${err.name} ${err.message}`)) {
    status = 503; message = 'Service temporarily unavailable.';
  }
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ ok: false, error: message });
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Showroom running at http://localhost:${PORT}`));
}
