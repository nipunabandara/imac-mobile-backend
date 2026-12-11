const supabase = require('./config/db');
const bcrypt = require('bcryptjs');

const createInventoryManager = async () => {
  try {
    const email = 'inventory@example.com';
    const password = 'inventoryiMac@26';
    const name = 'Nuwan Pradeep';
    const phone = '8765432101';

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('user_id')
      .eq('email', email)
      .single();

    if (existingUser) {
      // User exists, update role to inventory_manager
      const { data: updatedUser, error: updateError } = await supabase
        .from('users')
        .update({ role: 'inventory_manager' })
        .eq('email', email)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating user role:', updateError.message);
        process.exit(1);
      }

      console.log('✅ Inventory Manager role assigned to existing user:', updatedUser.email);
    } else {
      // Create new inventory manager user
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert([
          {
            email,
            password: hashedPassword,
            name,
            phone,
            role: 'inventory_manager',
            status: 'active'
          }
        ])
        .select()
        .single();

      if (createError) {
        console.error('Error creating inventory manager:', createError.message);
        process.exit(1);
      }

      console.log('✅ Inventory Manager user created successfully');
      console.log('Email:', email);
      console.log('Password:', password);
      console.log('Role:', newUser.role);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createInventoryManager();
