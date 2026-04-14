-- Migration: Analytics, Chat, and Ratings tables
-- Run this once against the marketplace database

-- ====================================================
-- MESSAGES (chat between suppliers and importers)
-- ====================================================
CREATE TABLE IF NOT EXISTS messages (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  sender_id   INT NOT NULL,
  receiver_id INT NOT NULL,
  content     TEXT NOT NULL,
  is_read     TINYINT(1) DEFAULT 0,
  created_at  DATETIME DEFAULT NOW(),
  FOREIGN KEY (sender_id)   REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sender   (sender_id),
  INDEX idx_receiver (receiver_id),
  INDEX idx_convo    (sender_id, receiver_id)
);

-- ====================================================
-- RATINGS (importers rate suppliers and vice-versa)
-- ====================================================
CREATE TABLE IF NOT EXISTS ratings (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  rater_id    INT NOT NULL,
  rated_id    INT NOT NULL,
  order_id    INT,
  score       TINYINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  review      TEXT,
  created_at  DATETIME DEFAULT NOW(),
  UNIQUE KEY unique_rating (rater_id, rated_id, order_id),
  FOREIGN KEY (rater_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (rated_id)  REFERENCES users(id) ON DELETE CASCADE
);

-- ====================================================
-- ORDER TRACKING EVENTS (shipment timeline)
-- ====================================================
CREATE TABLE IF NOT EXISTS order_tracking_events (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  status      VARCHAR(80) NOT NULL,
  description TEXT,
  location    VARCHAR(200),
  created_at  DATETIME DEFAULT NOW(),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  INDEX idx_order (order_id)
);
