-- Migration to add supplier column to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS supplier VARCHAR(255);
