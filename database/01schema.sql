CREATE DATABASE IF NOT EXISTS kastoria_fc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kastoria_fc;

-- NOTE (Team): Μία γραμμή ελέγχει τη συνολική χωρητικότητα και τα διαρκείας.
-- Κλειδώνεται με FOR UPDATE σε κάθε αγορά διαρκείας.
CREATE TABLE IF NOT EXISTS stadium_config (
  id INT PRIMARY KEY DEFAULT 1,
  stadium_name VARCHAR(120) NOT NULL,
  total_capacity INT NOT NULL DEFAULT 8000,
  season_tickets_sold INT NOT NULL DEFAULT 0,
  season_ticket_price DECIMAL(6,2) NOT NULL DEFAULT 80.00,
  CONSTRAINT chk_season_cap CHECK (season_tickets_sold >= 0 AND season_tickets_sold <= total_capacity)
);

CREATE TABLE IF NOT EXISTS matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  opponent VARCHAR(100) NOT NULL,
  opponent_logo VARCHAR(120) NOT NULL,
  match_date DATE NOT NULL,
  kickoff_time VARCHAR(10) NOT NULL,
  ticket_price DECIMAL(6,2) NOT NULL DEFAULT 10.00,
  match_tickets_sold INT NOT NULL DEFAULT 0,
  traffic_weight INT NOT NULL DEFAULT 1,
  CONSTRAINT chk_match_sold CHECK (match_tickets_sold >= 0)
);

CREATE TABLE IF NOT EXISTS season_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_email VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS match_bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_email VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
);
