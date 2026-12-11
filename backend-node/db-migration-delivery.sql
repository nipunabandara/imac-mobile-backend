-- Migration to add delivery and map coordinates columns to the orders table
-- Run this in the Supabase SQL editor

ALTER TABLE orders ADD COLUMN IF NOT EXISTS latitude numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS longitude numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_distance numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_method text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS urgent_status boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS high_value_status boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS priority text DEFAULT 'Normal';
