-- Update Supabase users table constraint to include inventory_manager role
-- Run this SQL in Supabase SQL Editor

-- Drop the old constraint
ALTER TABLE users DROP CONSTRAINT users_role_check;

-- Create new constraint with inventory_manager role included
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin', 'order_manager', 'inventory_manager'));
