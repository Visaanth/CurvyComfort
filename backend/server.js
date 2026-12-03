import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Sequelize, DataTypes } from 'sequelize';
import { createClient } from '@supabase/supabase-js';
import { Buffer } from 'buffer';
import dns from 'dns';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';

import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fix for IPv6 host resolution (e.g. Supabase direct DB connections)
dns.setDefaultResultOrder('verbatim');

// Load environment variables relative to server.js directory
dotenv.config({ path: path.resolve(__dirname, '.env') });


const app = express();
const PORT = process.env.PORT || 5000;

// Increase JSON limit to handle large base64 image uploads for products and branding
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

// Serve local uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- DATABASE CONFIGURATION ---
const dbUrl = process.env.DATABASE_URL;
let sequelize;

const sslConfig = {
  ssl: {
    require: true,
    rejectUnauthorized: false
  }
};

if (dbUrl) {
  // Normalize connection protocol to standard postgresql://
  const cleanUrl = dbUrl.replace('mysql+pymysql://', 'postgresql://').replace('mysql://', 'postgresql://');
  sequelize = new Sequelize(cleanUrl, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ...sslConfig,
      connectTimeout: 5000
    }
  });
} else {
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = process.env.DB_PORT || '5432';
  const dbName = process.env.DB_NAME || 'postgres';

  sequelize = new Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ...sslConfig,
      connectTimeout: 5000
    }
  });
}

// --- DATABASE MODELS ---

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    get() {
      const rawValue = this.getDataValue('price');
      return rawValue === null ? null : parseFloat(rawValue);
    }
  },
  originalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'original_price',
    get() {
      const rawValue = this.getDataValue('originalPrice');
      return rawValue === null ? null : parseFloat(rawValue);
    }
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  rating: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 4.5,
    get() {
      const rawValue = this.getDataValue('rating');
      return rawValue === null ? 4.5 : parseFloat(rawValue);
    }
  },
  reviewsCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'reviews_count'
  },
  image: {
    type: DataTypes.TEXT('long'),
    allowNull: false
  },
  images: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
    get() {
      const rawValue = this.getDataValue('images');
      if (rawValue) {
        try {
          const parsed = JSON.parse(rawValue);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {}
      }
      const singleImg = this.getDataValue('image');
      return singleImg ? [singleImg] : [];
    },
    set(val) {
      if (Array.isArray(val)) {
        this.setDataValue('images', JSON.stringify(val));
        if (val.length > 0) {
          this.setDataValue('image', val[0]);
        }
      } else if (typeof val === 'string' && val.trim()) {
        this.setDataValue('images', JSON.stringify([val]));
        this.setDataValue('image', val);
      }
    }
  },
  badge: {
    type: DataTypes.STRING(50),
    defaultValue: ''
  },
  isNew: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_new'
  },
  stockQuantity: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    field: 'stock_quantity',
    get() {
      const rawValue = this.getDataValue('stockQuantity');
      return rawValue === null || rawValue === undefined ? 10 : parseInt(rawValue, 10);
    }
  },
  sizes: {
    type: DataTypes.TEXT,
    allowNull: true,
    get() {
      const rawValue = this.getDataValue('sizes');
      if (rawValue) {
        try {
          const parsed = JSON.parse(rawValue);
          if (Array.isArray(parsed)) return parsed;
        } catch (e) {
          return rawValue.split(',').map(s => s.trim()).filter(Boolean);
        }
      }
      return ['XL', '2XL', '3XL', '4XL'];
    },
    set(val) {
      if (Array.isArray(val)) {
        const cleaned = val.map(s => String(s).trim()).filter(Boolean);
        this.setDataValue('sizes', JSON.stringify(cleaned));
      } else if (typeof val === 'string') {
        const cleaned = val.split(',').map(s => s.trim()).filter(Boolean);
        this.setDataValue('sizes', JSON.stringify(cleaned));
      }
    }
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_available',
    get() {
      const rawValue = this.getDataValue('isAvailable');
      return rawValue === null || rawValue === undefined ? true : Boolean(rawValue);
    }
  }
}, {
  tableName: 'products',
  timestamps: false
});

const Branding = sequelize.define('Branding', {
  key: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  value: {
    type: DataTypes.TEXT('long'),
    allowNull: false
  }
}, {
  tableName: 'branding',
  timestamps: false
});

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  itemsJson: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'items_json'
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'total_price',
    get() {
      const rawValue = this.getDataValue('totalPrice');
      return rawValue === null ? null : parseFloat(rawValue);
    }
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    field: 'created_at'
  }
}, {
  tableName: 'orders',
  timestamps: false
});

const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  productId: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'product_id'
  },
  productName: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'product_name'
  },
  customerName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'customer_name'
  },
  rating: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  isReadByAdmin: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_read_by_admin'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    field: 'created_at'
  }
}, {
  tableName: 'reviews',
  timestamps: false
});

Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews', constraints: false });
Review.belongsTo(Product, { foreignKey: 'productId', constraints: false });

// --- SUPABASE CLIENT & IMAGE UPLOADER ---
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

async function uploadBase64Image(base64Str, folder = 'product_imgs') {
  if (!base64Str || !base64Str.startsWith('data:')) {
    return base64Str; // Return as is if already a URL or empty
  }

  try {
    const matches = base64Str.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      throw new Error('Invalid base64 string format');
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');

    let ext = 'jpg';
    if (mimeType.includes('png')) ext = 'png';
    else if (mimeType.includes('jpeg')) ext = 'jpg';
    else if (mimeType.includes('webp')) ext = 'webp';
    else if (mimeType.includes('gif')) ext = 'gif';

    if (supabase) {
      try {
        const filename = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

        const { data, error } = await supabase.storage
          .from(process.env.SUPABASE_BUCKET || 'imgs')
          .upload(filename, buffer, {
            contentType: mimeType,
            upsert: true
          });

        if (!error) {
          const { data: publicUrlData } = supabase.storage
            .from(process.env.SUPABASE_BUCKET || 'imgs')
            .getPublicUrl(filename);
          return publicUrlData.publicUrl;
        }
      } catch (sbErr) {
        console.warn('Supabase upload warning, falling back to local storage:', sbErr.message);
      }
    }

    // Fallback: Store locally in /uploads directory
    const folderDir = path.join(__dirname, 'uploads', folder);
    if (!fs.existsSync(folderDir)) {
      fs.mkdirSync(folderDir, { recursive: true });
    }
    const localFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const localFilePath = path.join(folderDir, localFileName);
    fs.writeFileSync(localFilePath, buffer);
    return `/uploads/${folder}/${localFileName}`;
  } catch (err) {
    console.error('Error uploading image:', err);
    return base64Str; // Fallback to base64 if local write fails
  }
}

async function deleteImageFromSupabase(imageUrl) {
  if (!imageUrl || !supabase) return;

  const bucketName = process.env.SUPABASE_BUCKET || 'imgs';
  
  // We check if the URL contains the supabase domain and bucket name
  if (imageUrl.includes('supabase.co') && imageUrl.includes(`/public/${bucketName}/`)) {
    // Extract file path after `/public/imgs/`
    const parts = imageUrl.split(`/public/${bucketName}/`);
    if (parts.length === 2) {
      const filepath = decodeURIComponent(parts[1]);
      console.log(`Deleting file from Supabase storage: ${filepath}`);
      const { error } = await supabase.storage.from(bucketName).remove([filepath]);
      if (error) {
        console.error(`Failed to delete file from Supabase storage: ${error.message}`);
      } else {
        console.log(`Successfully deleted file from Supabase storage: ${filepath}`);
      }
    }
  }
}

// Helper method to convert Order to client response format
const serializeOrder = (order) => {
  let items = [];
  try {
    items = JSON.parse(order.itemsJson);
  } catch (err) {
    items = order.itemsJson;
  }
  return {
    id: order.id,
    items,
    total_price: order.totalPrice,
    created_at: order.createdAt
  };
};

// Ensure products and reviews tables include latest inventory & notification columns
async function ensureProductSchema() {
  await sequelize.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER DEFAULT 10;');
  await sequelize.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sizes TEXT;');
  await sequelize.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT TRUE;');
}

async function ensureReviewSchema() {
  await sequelize.query('ALTER TABLE reviews ALTER COLUMN product_id DROP NOT NULL;');
  await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS product_name VARCHAR(255);');
  await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_read_by_admin BOOLEAN DEFAULT FALSE;');
}

// Initialize connection and sync tables
try {
  await sequelize.authenticate();
  console.log('Database connection has been established successfully.');

  await sequelize.sync();
  await ensureProductSchema();
  await ensureReviewSchema();
} catch (err) {
  console.error('Database connection failed or tables already exist. Error:', err);
}

// --- API ROUTES ---

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: "healthy", database: "connected" });
});

/** Parses and validates product inventory fields (quantity, sizes, availability). */
function parseInventoryInput(data, isCreate = false) {
  const result = {};
  const rawQty = data.stockQuantity !== undefined ? data.stockQuantity : (data.stock_quantity !== undefined ? data.stock_quantity : data.quantity);
  if (rawQty !== undefined) {
    const parsedQty = parseInt(rawQty, 10);
    if (isNaN(parsedQty) || parsedQty < 0) {
      return { error: "Stock quantity must be a non-negative integer (0 or more)." };
    }
    result.stockQuantity = parsedQty;
  } else if (isCreate) {
    result.stockQuantity = 10;
  }

  if (data.sizes !== undefined) {
    const sizeList = Array.isArray(data.sizes)
      ? data.sizes.map(s => String(s).trim()).filter(Boolean)
      : String(data.sizes).split(',').map(s => s.trim()).filter(Boolean);
    result.sizes = sizeList;
  } else if (isCreate) {
    result.sizes = ['XL', '2XL', '3XL', '4XL'];
  }

  const rawAvail = data.isAvailable !== undefined ? data.isAvailable : data.is_available;
  if (rawAvail !== undefined) {
    result.isAvailable = Boolean(rawAvail);
  } else if (isCreate) {
    result.isAvailable = result.stockQuantity > 0;
  }

  return result;
}

// Products Endpoints
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.findAll();
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const data = req.body;
    if (!data) {
      return res.status(400).json({ error: "Missing JSON request body" });
    }

    const requiredFields = ['name', 'price', 'category'];
    for (const field of requiredFields) {
      if (!data[field]) {
        return res.status(400).json({ error: `Field '${field}' is required` });
      }
    }

    const inventory = parseInventoryInput(data, true);
    if (inventory.error) {
      return res.status(400).json({ error: inventory.error });
    }

    let inputImages = [];
    if (Array.isArray(data.images) && data.images.length > 0) {
      inputImages = data.images.filter(img => typeof img === 'string' && img.trim() !== '');
    } else if (data.image) {
      inputImages = [data.image];
    }

    if (inputImages.length < 1 || inputImages.length > 4) {
      return res.status(400).json({ error: "Each product must contain between 1 and 4 images" });
    }

    const processedImages = [];
    for (const imgStr of inputImages) {
      const uploadedUrl = await uploadBase64Image(imgStr, 'product_imgs');
      processedImages.push(uploadedUrl);
    }

    const productId = data.id || `p_${Date.now()}`;

    const newProduct = await Product.create({
      id: productId,
      name: data.name,
      price: data.price,
      originalPrice: data.originalPrice || null,
      category: data.category,
      rating: data.rating || 4.8,
      reviewsCount: data.reviewsCount || 1,
      image: processedImages[0],
      images: processedImages,
      badge: data.badge || '',
      isNew: data.isNew !== undefined ? data.isNew : true,
      stockQuantity: inventory.stockQuantity,
      sizes: inventory.sizes,
      isAvailable: inventory.isAvailable
    });

    res.status(201).json(newProduct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ error: `Product with ID ${id} not found` });
    }

    const inventory = parseInventoryInput(data, false);
    if (inventory.error) {
      return res.status(400).json({ error: inventory.error });
    }

    if (data.name !== undefined) product.name = data.name;
    if (data.price !== undefined) product.price = data.price;
    if (data.category !== undefined) product.category = data.category;
    if (data.badge !== undefined) product.badge = data.badge;
    if (inventory.stockQuantity !== undefined) product.stockQuantity = inventory.stockQuantity;
    if (inventory.sizes !== undefined) product.sizes = inventory.sizes;
    if (inventory.isAvailable !== undefined) product.isAvailable = inventory.isAvailable;
    
    if (data.images !== undefined || data.image !== undefined) {
      let inputImages = [];
      if (Array.isArray(data.images) && data.images.length > 0) {
        inputImages = data.images.filter(img => typeof img === 'string' && img.trim() !== '');
      } else if (data.image) {
        inputImages = [data.image];
      }

      if (inputImages.length < 1 || inputImages.length > 4) {
        return res.status(400).json({ error: "Each product must contain between 1 and 4 images" });
      }

      const processedImages = [];
      for (const imgStr of inputImages) {
        const uploadedUrl = await uploadBase64Image(imgStr, 'product_imgs');
        processedImages.push(uploadedUrl);
      }

      product.images = processedImages;
      product.image = processedImages[0];
    }

    if (data.originalPrice !== undefined) product.originalPrice = data.originalPrice;
    if (data.isNew !== undefined) product.isNew = data.isNew;

    await product.save();
    res.status(200).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ error: `Product with ID ${id} not found` });
    }

    // Delete image from Supabase storage if it's stored there
    if (product.image) {
      await deleteImageFromSupabase(product.image);
    }

    await product.destroy();
    res.status(200).json({ message: "Product deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Branding Endpoints
app.get('/api/branding', async (req, res) => {
  try {
    const logoRec = await Branding.findByPk('brand_logo');
    const heroRec = await Branding.findByPk('brand_hero');

    res.status(200).json({
      brand_logo: logoRec ? logoRec.value : null,
      brand_hero: heroRec ? heroRec.value : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/branding', async (req, res) => {
  try {
    const data = req.body;
    if (!data) {
      return res.status(400).json({ error: "Missing JSON request body" });
    }

    if ('brand_logo' in data) {
      if (data.brand_logo) {
        const logoUrl = await uploadBase64Image(data.brand_logo, 'branding');
        const [logo, created] = await Branding.findOrCreate({
          where: { key: 'brand_logo' },
          defaults: { value: logoUrl }
        });
        if (!created) {
          logo.value = logoUrl;
          await logo.save();
        }
      } else {
        const logo = await Branding.findByPk('brand_logo');
        if (logo) await logo.destroy();
      }
    }

    if ('brand_hero' in data) {
      if (data.brand_hero) {
        const heroUrl = await uploadBase64Image(data.brand_hero, 'branding');
        const [hero, created] = await Branding.findOrCreate({
          where: { key: 'brand_hero' },
          defaults: { value: heroUrl }
        });
        if (!created) {
          hero.value = heroUrl;
          await hero.save();
        }
      } else {
        const hero = await Branding.findByPk('brand_hero');
        if (hero) await hero.destroy();
      }
    }

    res.status(200).json({ message: "Branding updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Login Endpoint
app.post('/api/admin/login', (req, res) => {
  try {
    const data = req.body;
    if (!data) {
      return res.status(400).json({ error: "Missing JSON body" });
    }

    const { email, password } = data;
    
    const expectedEmail = process.env.ADMIN_EMAIL || 'admin@curvycomfort.com';
    const expectedPassword = process.env.ADMIN_PASSWORD || 'CurComf2026';

    console.log(`[Admin Auth] Attempted login email: "${email}". Expected email: "${expectedEmail}".`);

    const emailMatch = email && email.toLowerCase().trim() === expectedEmail.toLowerCase().trim();
    const passwordMatch = password && password.trim() === expectedPassword.trim();

    if (emailMatch && passwordMatch) {
      console.log(`[Admin Auth] Authentication successful for email: "${email}"`);
      res.status(200).json({ success: true, message: "Admin session authenticated successfully" });
    } else {
      console.warn(`[Admin Auth] Authentication failed. Email match: ${emailMatch}, Password match: ${passwordMatch}`);
      res.status(401).json({ success: false, error: "Invalid email or password credentials" });
    }
  } catch (err) {
    console.error(`[Admin Auth] Error occurred:`, err);
    res.status(500).json({ error: err.message });
  }
});

// Orders Endpoints
app.post('/api/orders', async (req, res) => {
  try {
    const data = req.body;
    if (!data || !data.items || data.total_price === undefined) {
      return res.status(400).json({ error: "Invalid order details" });
    }

    const newOrder = await Order.create({
      itemsJson: JSON.stringify(data.items),
      totalPrice: data.total_price
    });

    res.status(201).json(serializeOrder(newOrder));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reviews Helpers & Endpoints

/** Recalculates and persists a product's average rating and review count. */
async function recalculateProductRating(productId) {
  if (!productId) {
    return { updatedRating: null, updatedReviewsCount: null };
  }
  const allReviews = await Review.findAll({ where: { productId } });
  const count = allReviews.length;
  const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
  const avgRating = count > 0 ? parseFloat((totalRating / count).toFixed(1)) : 4.5;

  const product = await Product.findByPk(productId);
  if (product) {
    product.rating = avgRating;
    product.reviewsCount = count;
    await product.save();
  }
  return { updatedRating: avgRating, updatedReviewsCount: count };
}

/** Validates input, creates a customer review, and updates product stats when linked to a product. */
async function createCustomerReview({ productId, customerName, rating, comment }) {
  if (!customerName || !comment || !rating) {
    return { status: 400, body: { error: "Customer name, rating (1-5), and comment are required." } };
  }

  const numericRating = parseInt(rating, 10);
  if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    return { status: 400, body: { error: "Rating must be an integer between 1 and 5." } };
  }

  const normalizedProductId = productId && productId !== 'general' ? String(productId).trim() : null;
  let resolvedProductName = 'General Boutique Experience';

  if (normalizedProductId) {
    const product = await Product.findByPk(normalizedProductId);
    if (!product) {
      return { status: 404, body: { error: "Product not found." } };
    }
    resolvedProductName = product.name;
  }

  const newReview = await Review.create({
    productId: normalizedProductId,
    productName: resolvedProductName,
    customerName: customerName.trim(),
    rating: numericRating,
    comment: comment.trim(),
    isReadByAdmin: false
  });

  const { updatedRating, updatedReviewsCount } = await recalculateProductRating(normalizedProductId);

  return {
    status: 201,
    body: {
      review: newReview,
      updatedRating,
      updatedReviewsCount
    }
  };
}

/** Formats database errors cleanly, surfacing Supabase pooler misconfigurations clearly. */
function handleReviewError(res, err) {
  const msg = err?.message || 'Database error';
  if (msg.includes('tenant/user') || msg.includes('ENOTFOUND')) {
    return res.status(503).json({
      error: `Database connection error (${msg}). Please verify DATABASE_URL / DB_HOST matches your active Supabase pooler.`
    });
  }
  return res.status(500).json({ error: msg });
}

app.get('/api/reviews', async (req, res) => {
  try {
    const reviews = await Review.findAll({
      limit: 50,
      order: [['created_at', 'DESC']],
      include: [{ model: Product, attributes: ['id', 'name'], required: false }]
    });
    const formatted = reviews.map(r => {
      const json = r.toJSON();
      return {
        ...json,
        productName: json.productName || json.Product?.name || 'General Boutique Experience'
      };
    });
    res.status(200).json(formatted);
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { product_id, customer_name, rating, comment } = req.body || {};
    const result = await createCustomerReview({
      productId: product_id,
      customerName: customer_name,
      rating,
      comment
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.get('/api/products/:id/reviews', async (req, res) => {
  try {
    const { id } = req.params;
    const reviews = await Review.findAll({
      where: { productId: id },
      order: [['created_at', 'DESC']]
    });
    res.status(200).json(reviews);
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.post('/api/products/:id/reviews', async (req, res) => {
  try {
    const { id } = req.params;
    const { customer_name, rating, comment } = req.body || {};
    const result = await createCustomerReview({
      productId: id,
      customerName: customer_name,
      rating,
      comment
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    handleReviewError(res, err);
  }
});

// Admin Review Management & Notification Endpoints
app.get('/api/admin/reviews', async (req, res) => {
  try {
    const reviews = await Review.findAll({
      order: [['created_at', 'DESC']],
      include: [{ model: Product, attributes: ['id', 'name'], required: false }]
    });
    const formatted = reviews.map(r => {
      const json = r.toJSON();
      return {
        ...json,
        productName: json.productName || json.Product?.name || 'General Boutique Experience'
      };
    });
    const unreadCount = formatted.filter(r => !r.isReadByAdmin).length;
    res.status(200).json({ reviews: formatted, unreadCount });
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.patch('/api/admin/reviews/mark-all-read', async (req, res) => {
  try {
    await Review.update({ isReadByAdmin: true }, { where: { isReadByAdmin: false } });
    res.status(200).json({ message: 'All reviews marked as read.', unreadCount: 0 });
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.patch('/api/admin/reviews/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findByPk(id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }
    review.isReadByAdmin = true;
    await review.save();
    const unreadCount = await Review.count({ where: { isReadByAdmin: false } });
    res.status(200).json({ review, unreadCount });
  } catch (err) {
    handleReviewError(res, err);
  }
});

app.delete('/api/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findByPk(id);
    if (!review) {
      return res.status(404).json({ error: "Review not found." });
    }
    const productId = review.productId;
    await review.destroy();

    const { updatedRating, updatedReviewsCount } = await recalculateProductRating(productId);
    const unreadCount = await Review.count({ where: { isReadByAdmin: false } });

    res.status(200).json({
      message: "Review deleted successfully.",
      updatedRating,
      updatedReviewsCount,
      unreadCount
    });
  } catch (err) {
    handleReviewError(res, err);
  }
});

// Serve static files from the React frontend build
const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

// Support client-side routing by redirecting all other requests to index.html
app.get('*', (req, res) => {
  res.sendFile(path.resolve(frontendDistPath, 'index.html'));
});

// Export app for serverless environments (like Vercel)
export default app;

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}
