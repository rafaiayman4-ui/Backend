import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const seedAdmin = async () => {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME || 'salontime_db',
      port: process.env.DB_PORT || 3306,
    });

    const email = 'admin@salontime.com';
    const password = 'admin123';
    const hash = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    // Check if admin already exists
    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      console.log('Admin user already exists. Skipping.');
    } else {
      await connection.execute(
        'INSERT INTO users (id, email, password_hash, full_name, phone_number, role, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, email, hash, 'Admin', '0000000000', 'ADMIN', true]
      );
      console.log('✅ Admin user created!');
      console.log(`   Email:    ${email}`);
      console.log(`   Password: ${password}`);
    }
  } catch (error) {
    console.error('Error seeding admin:', error);
  } finally {
    if (connection) await connection.end();
    process.exit(0);
  }
};

seedAdmin();
