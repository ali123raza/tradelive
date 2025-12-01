/**
 * Database Setup Script
 * 
 * Runs both database migration and seed data insertion
 * Usage: npm run db:init
 */

import { execSync } from 'child_process';
import { seedDemoAccounts, seedPaymentMethods } from './seed.js';

async function setupDatabase() {
  try {
    console.log('🔄 Starting database setup...\n');

    // Step 1: Run database migration
    console.log('1️⃣  Running database migration (drizzle-kit push)...');
    try {
      execSync('drizzle-kit push', { stdio: 'inherit' });
      console.log('✅ Database migration completed\n');
    } catch (error) {
      console.error('❌ Database migration failed:', error);
      process.exit(1);
    }

    // Step 2: Seed demo data
    console.log('2️⃣  Inserting dummy/demo data...');
    try {
      await seedDemoAccounts();
      await seedPaymentMethods();
      console.log('✅ Demo data inserted successfully\n');
    } catch (error) {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    }

    console.log('🎉 Database setup completed successfully!');
    console.log('   Tables created + Demo data inserted');
    console.log('\n📝 Demo Credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin');
    console.log('   Balance: 50,000 USDT\n');

  } catch (error) {
    console.error('💥 Unexpected error during database setup:', error);
    process.exit(1);
  }
}

setupDatabase();
