import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const initDb = async () => {
  let connection;
  try {
    // Connect without database first to create it if it doesn't exist
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'salontime_user',
      password: process.env.DB_PASSWORD ?? 'salontime_password',
      port: process.env.DB_PORT || 3306,
    });

    const dbName = process.env.DB_NAME || 'salontime_db';
    console.log(`Creating database ${dbName} if not exists...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    
    // Switch to the database
    await connection.query(`USE \`${dbName}\`;`);

    console.log('Creating users table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20),
        role ENUM('CLIENT', 'BARBER', 'ADMIN') NOT NULL,
        avatar_url VARCHAR(500),
        settings JSON,
        is_verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Creating otp_codes table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS otp_codes (
        id VARCHAR(36) PRIMARY KEY,
        phone_number VARCHAR(20) NOT NULL,
        code VARCHAR(6) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Creating shops table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS shops (
        id VARCHAR(36) PRIMARY KEY,
        owner_id VARCHAR(36) NOT NULL,
        name VARCHAR(255) NOT NULL,
        bio TEXT,
        city VARCHAR(100),
        district VARCHAR(100),
        chairs INT DEFAULT 1,
        status ENUM('PENDING', 'ACTIVE', 'REJECTED') DEFAULT 'PENDING',
        rating FLOAT DEFAULT 0.0,
        review_count INT DEFAULT 0,
        image_url VARCHAR(500),
        specialties JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating services table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS services (
        id VARCHAR(36) PRIMARY KEY,
        shop_id VARCHAR(36) NOT NULL,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        duration_minutes INT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating appointments table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id VARCHAR(36) PRIMARY KEY,
        client_id VARCHAR(36) NOT NULL,
        shop_id VARCHAR(36) NOT NULL,
        service_id VARCHAR(36) NOT NULL,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        status ENUM('UPCOMING', 'COMPLETED', 'CANCELLED') DEFAULT 'UPCOMING',
        price_locked DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating shop_operating_hours table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS shop_operating_hours (
        id VARCHAR(36) PRIMARY KEY,
        shop_id VARCHAR(36) NOT NULL,
        day_of_week TINYINT NOT NULL COMMENT '0=Sun 1=Mon ... 6=Sat',
        is_closed BOOLEAN DEFAULT FALSE,
        open_time TIME,
        close_time TIME,
        UNIQUE KEY \`unique_shop_day\` (shop_id, day_of_week),
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating favorites table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        client_id VARCHAR(36) NOT NULL,
        shop_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (client_id, shop_id),
        FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating reviews table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id VARCHAR(36) PRIMARY KEY,
        appointment_id VARCHAR(36) UNIQUE NOT NULL,
        shop_id VARCHAR(36) NOT NULL,
        client_id VARCHAR(36) NOT NULL,
        rating TINYINT NOT NULL COMMENT '1-5',
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
        FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating user_devices table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_devices (
        user_id VARCHAR(36) NOT NULL,
        fcm_token VARCHAR(255) PRIMARY KEY,
        device_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating sent_reminders table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sent_reminders (
        appointment_id VARCHAR(36) NOT NULL,
        type VARCHAR(20) NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (appointment_id, type),
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating shop_images table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS shop_images (
        id VARCHAR(36) PRIMARY KEY,
        shop_id VARCHAR(36) NOT NULL,
        url VARCHAR(500) NOT NULL,
        position INT DEFAULT 0,
        is_cover BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (shop_id, position),
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
      )
    `);

    console.log('Creating appointment_locks table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS appointment_locks (
        id VARCHAR(36) PRIMARY KEY,
        shop_id VARCHAR(36) NOT NULL,
        service_id VARCHAR(36) NOT NULL,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        client_id VARCHAR(36) NOT NULL,
        locked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (shop_id, start_time)
      )
    `);

    console.log('Database initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
    process.exit(0);
  }
};

initDb();
