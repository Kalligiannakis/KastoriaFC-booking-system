CREATE DATABASE IF NOT EXISTS kastoria_fc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kastoria_fc;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS ticket_categories;
DROP TABLE IF EXISTS seats;
DROP TABLE IF EXISTS stadium_sections;
DROP TABLE IF EXISTS match_bookings;
DROP TABLE IF EXISTS season_tickets;
DROP TABLE IF EXISTS matches;
DROP TABLE IF EXISTS stadium_config;

-- ============================================================================
-- ΜΕΡΟΣ Α: Αρχικοί Πίνακες Backend / UI & Concurrency Control (4 Πίνακες)
-- ============================================================================

CREATE TABLE stadium_config (
  id INT PRIMARY KEY DEFAULT 1,
  stadium_name VARCHAR(120) NOT NULL,
  total_capacity INT NOT NULL DEFAULT 20000,
  season_tickets_sold INT NOT NULL DEFAULT 0,
  season_ticket_price DECIMAL(6,2) NOT NULL DEFAULT 80.00,
  CONSTRAINT chk_season_cap CHECK (season_tickets_sold >= 0 AND season_tickets_sold <= total_capacity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  opponent VARCHAR(100) NOT NULL,
  opponent_logo VARCHAR(120) NOT NULL,
  match_date DATE NOT NULL,
  kickoff_time VARCHAR(10) NOT NULL,
  ticket_price DECIMAL(6,2) NOT NULL DEFAULT 10.00,
  match_tickets_sold INT NOT NULL DEFAULT 0,
  traffic_weight INT NOT NULL DEFAULT 1,
  CONSTRAINT chk_match_sold CHECK (match_tickets_sold >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE season_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_email VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE match_bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_email VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES matches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ΜΕΡΟΣ Β: Αναλυτικό Σχήμα Θέσεων, Κατηγοριών & 100.000 Εισιτηρίων (7 Πίνακες)
-- ============================================================================

CREATE TABLE stadium_sections (
  section_id INT AUTO_INCREMENT PRIMARY KEY,
  gate_name VARCHAR(30) NOT NULL DEFAULT 'Θύρα 1',
  section_code VARCHAR(15) UNIQUE NOT NULL,
  section_name VARCHAR(80) NOT NULL,
  price_multiplier DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  capacity INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE seats (
  seat_id INT PRIMARY KEY,
  section_id INT NOT NULL,
  row_num INT NOT NULL,
  seat_num INT NOT NULL,
  UNIQUE KEY uq_seat_loc (section_id, row_num, seat_num),
  FOREIGN KEY (section_id) REFERENCES stadium_sections(section_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ticket_categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(50) UNIQUE NOT NULL,
  discount_rate DECIMAL(4,2) NOT NULL,
  requires_id_check BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(25),
  amka_hash VARCHAR(64),
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  order_date DATETIME NOT NULL,
  total_amount DECIMAL(8,2) NOT NULL,
  order_status ENUM('CONFIRMED', 'PENDING', 'REFUNDED') DEFAULT 'CONFIRMED',
  FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tickets (
  ticket_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  match_id INT NOT NULL,
  seat_id INT NOT NULL,
  category_id INT NOT NULL,
  final_price DECIMAL(6,2) NOT NULL,
  ticket_code VARCHAR(36) UNIQUE NOT NULL,
  issued_at DATETIME NOT NULL,
  UNIQUE KEY uq_match_seat (match_id, seat_id),
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (match_id) REFERENCES matches(id),
  FOREIGN KEY (seat_id) REFERENCES seats(seat_id),
  FOREIGN KEY (category_id) REFERENCES ticket_categories(category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  payment_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNIQUE NOT NULL,
  payment_method ENUM('CARD', 'IRIS', 'CASH_BOXOFFICE', 'APPLE_PAY') NOT NULL,
  transaction_ref VARCHAR(64) UNIQUE NOT NULL,
  paid_at DATETIME NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;