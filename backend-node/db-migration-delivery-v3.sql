-- Migration to add structured OpenRouteService delivery metadata to the orders table
-- Run this inside the Supabase SQL editor

ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryAddress" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "nearestCity" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "latitude" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "longitude" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "distanceKm" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "distanceCalculationType" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryZone" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "estimatedDeliveryTime" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryFee" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryMethod" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "isUrgent" boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "isHighValue" boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "priorityLevel" text DEFAULT 'Normal';
