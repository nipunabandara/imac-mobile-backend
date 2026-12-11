-- 1. Drop the old constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- 2. Add the new constraint with sales_manager instead of order_manager
-- (Also supporting delivery_manager since it is in the frontend Manage Roles UI)
ALTER TABLE users ADD CONSTRAINT users_role_check 
  CHECK (role IN ('customer', 'admin', 'sales_manager', 'inventory_manager', 'delivery_manager'));

-- 3. Migrate existing order_manager users to sales_manager
UPDATE users SET role = 'sales_manager' WHERE role = 'order_manager';
