require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../lib/db');
const Product = require('../models/Product');

// 12 distinct portrait (3:4) photos from Unsplash. Replace any URL with the showroom's own photo.
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&h=1200&q=80`;
const SAREE = '5.5m Saree + 0.8m Blouse';
const SIZES = ['S', 'M', 'L', 'XL'];

const products = [
  // ---------- Festive Wear ----------
  {
    code: 'FW-101', title: 'Leaf Green Chanderi Cotton-Silk Saree', category: 'Festive Wear', price: 4650, fabric: 'Chanderi cotton-silk',
    description: 'Featherlight handwoven Chanderi with a fine zari border and scattered butti. Care: dry clean only; store folded in muslin.',
    sizes: [SAREE], imageUrl: img('photo-1679006831648-7c9ea12e5807'), inStock: true, featured: true
  },
  {
    code: 'FW-102', title: 'Mustard Raw Silk Kurta Set', category: 'Festive Wear', price: 6800, fabric: 'Raw silk (dupion)',
    description: 'Straight kurta with hand-finished gota trim, paired with matching churidar and chanderi dupatta. Care: dry clean only.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], imageUrl: img('photo-1615555896813-401d84a0d737'), inStock: true, featured: true
  },
  {
    code: 'FW-103', title: 'Blush and Coral Organza Saree', category: 'Festive Wear', price: 7900, fabric: 'Kora organza',
    description: 'Sheer, crisp organza in blush with a coral border and tonal threadwork. Care: dry clean only; steam on low heat.',
    sizes: [SAREE], imageUrl: img('photo-1617627143750-d86bc21e42bb'), inStock: true, featured: false
  },

  // ---------- Bridal ----------
  {
    code: 'BR-201', title: 'Crimson and Gold Banarasi Katan Silk Bridal Saree', category: 'Bridal', price: 28500, fabric: 'Pure Banarasi katan silk',
    description: 'Heirloom kadhua-woven saree with real-zari jaal and a deep pallu. Care: dry clean only; air out and refold every 3 months.',
    sizes: [SAREE], imageUrl: img('photo-1705164454907-a04fe248f675'), inStock: true, featured: true
  },
  {
    code: 'BR-202', title: 'Ivory and Rose Floral Brocade Lehenga', category: 'Bridal', price: 24200, fabric: 'Banarasi brocade',
    description: 'Three-piece lehenga with floral brocade skirt, net dupatta and blouse. Free alterations at store. Care: dry clean only.',
    sizes: SIZES, imageUrl: img('photo-1609748340878-c690e3e4706b'), inStock: true, featured: false
  },
  {
    code: 'BR-203', title: 'Wine Organza Zardozi Saree', category: 'Bridal', price: 16400, fabric: 'Organza with zardozi',
    description: 'Hand-embroidered zardozi and sequin work along the border, with a tissue blouse piece. Care: dry clean only.',
    sizes: [SAREE], imageUrl: img('photo-1610030469839-f909584b43f1'), inStock: false, featured: false
  },

  // ---------- Casuals ----------
  {
    code: 'CS-301', title: 'Indigo and Marigold Cotton Saree', category: 'Casuals', price: 1850, fabric: 'Handloom cotton',
    description: 'Soft, breathable everyday saree with a contrast marigold border. Care: wash cold separately; dry in shade.',
    sizes: [SAREE], imageUrl: img('photo-1610189013429-a703f4b245cf'), inStock: true, featured: false
  },
  {
    code: 'CS-302', title: 'Red and White Mulmul Cotton Saree', category: 'Casuals', price: 2950, fabric: 'Mulmul cotton',
    description: 'Light, airy mulmul with a printed border, made for long summer days. Care: machine wash gentle; iron while damp.',
    sizes: [SAREE], imageUrl: img('photo-1619516388835-2b60acc4049e'), inStock: true, featured: false
  },
  {
    code: 'CS-303', title: 'Blue and Red Chanderi Cotton Saree', category: 'Casuals', price: 3200, fabric: 'Chanderi cotton',
    description: 'Lightweight handloom Chanderi with a subtle self-weave and contrast border. Care: hand wash cold; do not wring.',
    sizes: [SAREE], imageUrl: img('photo-1609748513078-9ff6232781c5'), inStock: false, featured: false
  },

  // ---------- Fabrics ----------
  {
    code: 'FB-401', title: 'Camel Brown Wool-Blend Suiting Length', category: 'Fabrics', price: 5400, fabric: 'Wool-polyester blend, unstitched',
    description: 'Unstitched 3.2 m suiting length, enough for a two-piece suit. Care: dry clean after stitching.',
    sizes: ['3.2m Suiting'], imageUrl: img('photo-1618434958571-459c9c972ae8'), inStock: true, featured: false
  },
  {
    code: 'FB-402', title: 'Rose Pink Pure Silk Fabric', category: 'Fabrics', price: 9600, fabric: 'Pure silk, unstitched',
    description: 'Unstitched 2.5 m lustrous silk length for lehenga, blouse or kurta. 44 inch width. Care: dry clean only.',
    sizes: ['2.5m Fabric'], imageUrl: img('photo-1620763050148-af058ab2fff0'), inStock: true, featured: false
  },
  {
    code: 'FB-403', title: 'Ivory Egyptian Cotton Shirting Length', category: 'Fabrics', price: 2100, fabric: 'Egyptian cotton, unstitched',
    description: 'Unstitched 2.25 m shirting length, fine 2-ply weave. Care: machine wash warm; iron on cotton setting.',
    sizes: ['2.25m Shirting'], imageUrl: img('photo-1594734415578-00fc9540929b'), inStock: true, featured: false
  },
];

(async () => {
  try {
    await connectDB();
    const res = await Product.bulkWrite(
      products.map((p) => ({ updateOne: { filter: { code: p.code }, update: { $set: p }, upsert: true } }))
    );
    console.log(`Seed complete: ${res.upsertedCount} inserted, ${res.modifiedCount} updated, ${products.length} total.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();