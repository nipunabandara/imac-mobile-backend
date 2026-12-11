-- Migration to add delivery and map coordinates columns to the orders table
-- Run this in the Supabase SQL editor

ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryAddress" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "nearestCity" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryPlaceId" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryLatitude" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryLongitude" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryDistanceKm" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "distanceCalculationType" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryZone" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryMethod" text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "deliveryFee" numeric;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "estimatedDeliveryMinDays" integer;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "estimatedDeliveryMaxDays" integer;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "isUrgent" boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "isHighValue" boolean DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS "priorityLevel" text DEFAULT 'Normal';
