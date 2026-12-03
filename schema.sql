-- Database Creation
CREATE DATABASE IF NOT EXISTS curvy_comfort;
USE curvy_comfort;

-- 1. Products Table
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2) DEFAULT NULL,
    category VARCHAR(50) NOT NULL,
    rating DECIMAL(3, 2) DEFAULT 4.5,
    reviews_count INT DEFAULT 0,
    image LONGTEXT NOT NULL, -- Primary cover image
    images LONGTEXT DEFAULT NULL, -- JSON array of 1 to 4 product gallery images
    badge VARCHAR(50) DEFAULT '',
    is_new BOOLEAN DEFAULT FALSE,
    stock_quantity INT DEFAULT 10,
    sizes TEXT DEFAULT NULL,
    is_available BOOLEAN DEFAULT TRUE
);

-- 2. Branding Settings Table
CREATE TABLE IF NOT EXISTS branding (
    `key` VARCHAR(50) PRIMARY KEY,
    `value` LONGTEXT NOT NULL
);

-- 3. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    items_json TEXT NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Customer Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) DEFAULT NULL,
    product_name VARCHAR(255) DEFAULT NULL,
    customer_name VARCHAR(100) NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    is_read_by_admin BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);
