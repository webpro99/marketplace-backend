/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.8.6-MariaDB, for debian-linux-gnu (x86_64)
--
-- Host: localhost    Database: marketplace
-- ------------------------------------------------------
-- Server version	11.8.6-MariaDB-0+deb13u1 from Debian

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `auctions`
--

DROP TABLE IF EXISTS `auctions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `auctions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `product_id` int(11) DEFAULT NULL,
  `supplier_id` int(11) DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL DEFAULT 0.00,
  `start_price` decimal(10,2) DEFAULT NULL,
  `current_price` decimal(10,2) DEFAULT NULL,
  `end_time` datetime DEFAULT NULL,
  `status` varchar(20) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `start_time` datetime DEFAULT NULL,
  `min_increment` decimal(10,2) NOT NULL DEFAULT 0.05,
  `reserve_price` decimal(12,2) DEFAULT NULL,
  `images` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`images`)),
  `location` varchar(255) DEFAULT NULL,
  `currency` varchar(10) DEFAULT 'USD',
  `is_live` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `supplier_id` (`supplier_id`),
  CONSTRAINT `auctions_fk_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `auctions_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auctions`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `auctions` WRITE;
/*!40000 ALTER TABLE `auctions` DISABLE KEYS */;
INSERT INTO `auctions` VALUES
(1,1,NULL,3.00,2.50,2.80,'2026-03-27 03:31:00','paused',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 11:39:40',NULL),
(2,2,NULL,2.00,1.50,1.90,'2026-03-27 03:31:00','cancelled',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 11:39:40','2026-03-10 12:21:49'),
(3,3,NULL,1.00,0.80,0.95,'2026-03-27 03:31:00','upcoming',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 11:39:40','2026-03-10 12:21:52'),
(4,1,1,1000.00,2.50,889.45,'2026-03-27 03:31:00','live',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 12:27:34','2026-03-12 20:29:07'),
(5,2,1,500.00,1.50,90.20,'2026-03-27 03:31:00','live',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 12:27:34','2026-03-10 12:21:56'),
(6,3,1,2000.00,0.80,0.95,'2026-03-27 03:31:00','upcoming',NULL,NULL,NULL,0.05,NULL,NULL,NULL,'USD',0,'2026-03-09 12:27:34','2026-03-10 12:21:58'),
(7,10,18,1222.00,2.00,5.00,'2026-03-11 13:55:00','live',NULL,NULL,'2026-03-10 13:55:06',2.00,4.00,NULL,NULL,'USD',0,'2026-03-10 13:55:06','2026-03-13 19:29:51'),
(8,11,19,111.00,1.00,55.00,'2026-03-14 20:19:41','live',NULL,NULL,'2026-03-12 20:19:41',0.05,2.00,NULL,NULL,'USD',0,'2026-03-12 20:19:41','2026-03-13 18:15:49'),
(9,12,13,24.00,22.00,44.00,'2026-03-13 23:23:23','live',NULL,NULL,'2026-03-12 23:23:23',5.00,33.00,NULL,NULL,'USD',0,'2026-03-12 23:23:23','2026-03-13 19:43:51'),
(10,13,13,66.00,6.00,6.00,'2026-03-15 12:29:52','live',NULL,NULL,'2026-03-13 12:29:52',6.00,65.00,NULL,NULL,'USD',0,'2026-03-13 12:29:52',NULL);
/*!40000 ALTER TABLE `auctions` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `bids`
--

DROP TABLE IF EXISTS `bids`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `bids` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `auction_id` int(11) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `status` varchar(30) NOT NULL DEFAULT 'placed',
  `currency` varchar(10) DEFAULT 'USD',
  PRIMARY KEY (`id`),
  KEY `idx_auction_amount` (`auction_id`,`amount` DESC),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `bids_ibfk_1` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`),
  CONSTRAINT `bids_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bids`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `bids` WRITE;
/*!40000 ALTER TABLE `bids` DISABLE KEYS */;
INSERT INTO `bids` VALUES
(1,1,2,2.60,'2026-03-07 02:30:27','placed','USD'),
(2,1,6,2.80,'2026-03-07 02:30:27','placed','USD'),
(3,2,7,1.70,'2026-03-07 02:30:27','placed','USD'),
(4,2,5,1.90,'2026-03-07 02:30:27','placed','USD'),
(5,3,1,0.90,'2026-03-07 02:30:27','placed','USD'),
(6,1,2,2.60,'2026-03-09 12:27:34','placed','USD'),
(7,1,1,2.80,'2026-03-09 12:27:34','placed','USD'),
(8,2,2,1.70,'2026-03-09 12:27:34','placed','USD'),
(9,2,1,1.90,'2026-03-09 12:27:34','placed','USD'),
(10,4,13,4.00,'2026-03-09 12:38:05','placed','USD'),
(11,4,13,333.00,'2026-03-09 12:39:15','placed','USD'),
(12,4,13,888.00,'2026-03-09 12:55:12','placed','USD'),
(13,5,13,90.05,'2026-03-09 12:58:18','placed','USD'),
(14,5,12,90.10,'2026-03-10 00:21:11','placed','USD'),
(15,5,12,90.15,'2026-03-10 00:22:18','placed','USD'),
(16,5,12,90.20,'2026-03-10 00:22:33','placed','USD'),
(17,4,12,888.05,'2026-03-10 12:16:25','placed','USD'),
(18,4,12,888.40,'2026-03-10 12:17:23','placed','USD'),
(19,4,12,889.00,'2026-03-10 12:29:31','placed','USD'),
(20,4,12,889.40,'2026-03-10 12:30:18','placed','USD'),
(21,7,9,2.05,'2026-03-12 00:19:22','placed','USD'),
(22,7,9,2.10,'2026-03-12 00:20:08','placed','USD'),
(23,7,9,3.00,'2026-03-12 12:39:24','placed','USD'),
(24,4,20,889.45,'2026-03-12 20:29:07','placed','USD'),
(25,8,20,1.05,'2026-03-12 20:30:10','placed','USD'),
(26,8,20,1.10,'2026-03-12 20:38:49','placed','USD'),
(27,8,20,1.15,'2026-03-12 20:40:14','placed','USD'),
(28,8,20,1.20,'2026-03-12 20:41:46','placed','USD'),
(29,9,18,33.00,'2026-03-13 18:15:35','placed','USD'),
(30,8,18,55.00,'2026-03-13 18:15:49','placed','USD'),
(31,7,18,4.00,'2026-03-13 18:26:46','placed','USD'),
(32,7,18,5.00,'2026-03-13 19:29:51','placed','USD'),
(33,9,18,44.00,'2026-03-13 19:43:51','placed','USD');
/*!40000 ALTER TABLE `bids` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `cart_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `unit_price` decimal(12,4) NOT NULL DEFAULT 0.0000,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `cart_id` (`cart_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
INSERT INTO `cart_items` VALUES
(8,1,10,2,0.0000,'2026-03-12 12:20:26','2026-03-12 12:29:11'),
(11,1,9,3,0.9500,'2026-03-12 12:28:55','2026-03-12 12:29:16'),
(12,2,9,1,0.9500,'2026-03-12 12:43:20','2026-03-12 12:43:20'),
(13,3,9,1,0.9500,'2026-03-12 13:03:52','2026-03-12 13:03:52'),
(14,2,7,1,2.8000,'2026-03-13 19:15:27','2026-03-13 19:15:27');
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `carts`
--

DROP TABLE IF EXISTS `carts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `carts` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `carts`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `carts` WRITE;
/*!40000 ALTER TABLE `carts` DISABLE KEYS */;
INSERT INTO `carts` VALUES
(1,9,'2026-03-11 23:50:03','2026-03-11 23:50:03'),
(2,18,'2026-03-12 12:43:10','2026-03-12 12:43:10'),
(3,13,'2026-03-12 12:59:11','2026-03-12 12:59:11'),
(4,8,'2026-03-12 20:05:30','2026-03-12 20:05:30'),
(5,20,'2026-03-12 20:45:19','2026-03-12 20:45:19');
/*!40000 ALTER TABLE `carts` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `invoice_ref` varchar(100) DEFAULT NULL,
  `order_id` int(11) DEFAULT NULL,
  `order_ref` varchar(100) DEFAULT NULL,
  `buyer_id` int(11) DEFAULT NULL,
  `product_title` varchar(255) DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL,
  `issue_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Pending',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
INSERT INTO `invoices` VALUES
(1,'INV-2026-001',1,'ORD-2026-001',12,'Organic Potatoes',2900.00,'2026-01-15','2026-01-30','Paid'),
(2,'INV-2026-002',2,'ORD-2026-002',12,'Fresh Bell Peppers',2560.00,'2026-01-18','2026-02-02','Pending'),
(3,'INV-2026-001',1,'ORD-2026-001',2,'Organic Potatoes',2900.00,'2026-01-15','2026-01-30','Paid'),
(4,'INV-2026-002',2,'ORD-2026-002',2,'Fresh Bell Peppers',2560.00,'2026-01-18','2026-02-02','Pending');
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `messages`
--

DROP TABLE IF EXISTS `messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `messages` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `sender_id` int(11) NOT NULL,
  `receiver_id` int(11) NOT NULL,
  `content` text NOT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_sender` (`sender_id`),
  KEY `idx_receiver` (`receiver_id`),
  KEY `idx_convo` (`sender_id`,`receiver_id`),
  CONSTRAINT `messages_ibfk_1` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `messages_ibfk_2` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `messages`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `messages` WRITE;
/*!40000 ALTER TABLE `messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `messages` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `order_tracking_events`
--

DROP TABLE IF EXISTS `order_tracking_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_tracking_events` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` int(11) NOT NULL,
  `status` varchar(80) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(200) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_order` (`order_id`),
  CONSTRAINT `order_tracking_events_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_tracking_events`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `order_tracking_events` WRITE;
/*!40000 ALTER TABLE `order_tracking_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_tracking_events` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `buyer_id` int(11) DEFAULT NULL,
  `seller_id` int(11) DEFAULT NULL,
  `auction_id` int(11) DEFAULT NULL,
  `product_id` int(11) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT 0.00,
  `unit_price` decimal(10,2) DEFAULT 0.00,
  `amount` decimal(12,2) GENERATED ALWAYS AS (`quantity` * `unit_price`) STORED,
  `status` varchar(50) DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL ON UPDATE current_timestamp(),
  `payment_method` varchar(50) DEFAULT NULL,
  `payment_status` varchar(50) DEFAULT 'pending',
  `shipped_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `buyer_idx` (`buyer_id`),
  KEY `auction_idx` (`auction_id`),
  KEY `product_idx` (`product_id`),
  CONSTRAINT `orders_fk_auction` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `orders_fk_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `orders_fk_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES
(1,7,2,1,1,1000.00,2.80,2800.00,'paid','2026-03-07 02:44:01','2026-03-07 02:48:13',NULL,'pending',NULL),
(2,3,6,2,2,500.00,1.90,950.00,'shipped','2026-03-07 02:44:01','2026-03-07 02:48:39',NULL,'pending',NULL),
(3,1,2,NULL,3,2000.00,0.95,1900.00,'paid','2026-03-07 02:44:01','2026-03-07 11:22:20',NULL,'pending',NULL),
(4,2,1,1,1,1000.00,2.80,2800.00,'paid','2026-03-09 12:27:34',NULL,NULL,'pending',NULL),
(5,12,1,2,2,500.00,1.90,950.00,'shipped','2026-03-09 12:27:34','2026-03-11 11:49:51',NULL,'pending',NULL),
(6,20,13,NULL,12,500.00,102.00,51000.00,'paid','2026-03-13 12:36:37',NULL,NULL,'paid',NULL),
(7,12,13,NULL,12,100.00,102.00,10200.00,'shipped','2026-03-13 12:36:52','2026-03-13 13:34:19',NULL,'pending','2026-03-13 13:34:19');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `supplier_id` int(11) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `certifications` varchar(255) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'pending',
  `slug` varchar(255) DEFAULT NULL,
  `images` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`images`)),
  `stock_unit` varchar(50) DEFAULT 'kg',
  `min_order` int(11) NOT NULL,
  `lead_time` int(11) DEFAULT 0,
  `stock` int(11) DEFAULT 0,
  `grade` varchar(100) DEFAULT NULL,
  `packaging` varchar(255) DEFAULT NULL,
  `storage` varchar(255) DEFAULT NULL,
  `additional_notes` text DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  FULLTEXT KEY `ft_products_title_desc` (`title`,`description`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES
(1,'Organic Carrots','Fresh organic carrots, 1000kg lot',2.80,'2026-03-07 02:30:27',NULL,'test',NULL,'approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(2,'Fresh Tomatoes','High-quality tomatoes, 500kg',1.90,'2026-03-07 02:30:27',NULL,NULL,NULL,'pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(3,'Wheat Grain','Premium wheat, 2000kg',0.85,'2026-03-07 02:30:27',NULL,NULL,NULL,'pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(4,'Apples Red','Red apples, 800kg',1.20,'2026-03-07 02:30:27',NULL,NULL,NULL,'disabled',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(5,'Olive Oil 5L','Extra virgin olive oil, 5L bottles',25.00,'2026-03-07 02:30:27',NULL,NULL,NULL,'approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(6,'test','test',0.02,'2026-03-08 22:49:15',7,'test','test','pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(7,'Organic Carrots','Fresh organic carrots, 1000kg lot',2.80,'2026-03-09 12:27:34',1,'vegetables','organic,globalgap','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(8,'Fresh Tomatoes','High-quality tomatoes, 500kg',1.90,'2026-03-09 12:27:34',1,'vegetables','','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(9,'Wheat Grain','Premium wheat, 2000kg',0.95,'2026-03-09 12:27:34',1,'grains','','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL),
(10,'TEST POR','IOPZAOPZAOZ',33.00,'2026-03-10 13:50:51',18,'vegetables','[\"organic\"]','approved',NULL,'[\"1773150650592-968927266.png\"]','kg',12,9,100,'premium','12121','Ambient','',NULL),
(11,'apples','tofa7 mafe4 zayoh',1.20,'2026-03-12 20:14:28',19,'fruits','[\"organic\",\"globalgap\"]','active',NULL,'[\"1773346468183-359314355.jpg\"]','kg',100,10,10000,'premium','10kg carton','Refrigerated','aditional notes for ur considerations',NULL),
(12,'test','Description Description Description Description Description ',102.00,'2026-03-12 23:17:09',11,'vegetables','[\"organic\"]','active',NULL,'[\"1773357429805-558888040.webp\"]','kg',31,11,1147,'premium','','Ambient','',NULL),
(13,'te','tete',3.00,'2026-03-13 12:19:33',NULL,'vegetables','[\"globalgap\"]','approved',NULL,'[\"1773404373517-707931152.png\"]','kg',3,3,3,'grade_a','','Ambient','',NULL);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `products_backup`
--

DROP TABLE IF EXISTS `products_backup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `products_backup` (
  `id` int(11) NOT NULL DEFAULT 0,
  `title` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `supplier_id` int(11) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `certifications` varchar(255) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'pending',
  `slug` varchar(255) DEFAULT NULL,
  `images` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`images`)),
  `stock_unit` varchar(50) DEFAULT 'kg',
  `min_order` int(11) NOT NULL,
  `lead_time` int(11) DEFAULT 0,
  `stock` int(11) DEFAULT 0,
  `min_price` decimal(10,2) DEFAULT NULL,
  `max_price` decimal(10,2) DEFAULT NULL,
  `grade` varchar(100) DEFAULT NULL,
  `packaging` varchar(255) DEFAULT NULL,
  `storage` varchar(255) DEFAULT NULL,
  `additional_notes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products_backup`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `products_backup` WRITE;
/*!40000 ALTER TABLE `products_backup` DISABLE KEYS */;
INSERT INTO `products_backup` VALUES
(1,'Organic Carrots','Fresh organic carrots, 1000kg lot',2.80,'2026-03-07 02:30:27',NULL,'test',NULL,'approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(2,'Fresh Tomatoes','High-quality tomatoes, 500kg',1.90,'2026-03-07 02:30:27',NULL,NULL,NULL,'pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(3,'Wheat Grain','Premium wheat, 2000kg',0.85,'2026-03-07 02:30:27',NULL,NULL,NULL,'pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(4,'Apples Red','Red apples, 800kg',1.20,'2026-03-07 02:30:27',NULL,NULL,NULL,'disabled',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(5,'Olive Oil 5L','Extra virgin olive oil, 5L bottles',25.00,'2026-03-07 02:30:27',NULL,NULL,NULL,'pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(6,'test','test',0.02,'2026-03-08 22:49:15',7,'test','test','pending',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(7,'Organic Carrots','Fresh organic carrots, 1000kg lot',2.80,'2026-03-09 12:27:34',1,'vegetables','organic,globalgap','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(8,'Fresh Tomatoes','High-quality tomatoes, 500kg',1.90,'2026-03-09 12:27:34',1,'vegetables','','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(9,'Wheat Grain','Premium wheat, 2000kg',0.95,'2026-03-09 12:27:34',1,'grains','','approved',NULL,NULL,'kg',0,0,0,NULL,NULL,NULL,NULL,NULL,NULL),
(10,'TEST POR','IOPZAOPZAOZ',NULL,'2026-03-10 13:50:51',18,'vegetables','[\"organic\"]','approved',NULL,'[\"1773150650592-968927266.png\"]','kg',12,9,100,33.00,1000.00,'premium','12121','Ambient',''),
(11,'apples','tofa7 mafe4 zayoh',NULL,'2026-03-12 20:14:28',19,'fruits','[\"organic\",\"globalgap\"]','active',NULL,'[\"1773346468183-359314355.jpg\"]','kg',100,10,10000,1.20,0.10,'premium','10kg carton','Refrigerated','aditional notes for ur considerations');
/*!40000 ALTER TABLE `products_backup` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `quotes`
--

DROP TABLE IF EXISTS `quotes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `product` varchar(255) DEFAULT NULL,
  `quantity` decimal(12,2) DEFAULT 0.00,
  `supplier` varchar(255) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'pending',
  `quote_amount` decimal(12,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `auction_id` int(11) DEFAULT NULL,
  `product_title` varchar(111) DEFAULT NULL,
  `delivery_timeline` varchar(50) DEFAULT NULL,
  `destination_port` varchar(60) DEFAULT NULL,
  `packaging_type` varchar(60) DEFAULT NULL,
  `special_requirements` varchar(260) DEFAULT NULL,
  `target_min_price` varchar(260) DEFAULT NULL,
  `target_max_price` varchar(260) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotes`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `quotes` WRITE;
/*!40000 ALTER TABLE `quotes` DISABLE KEYS */;
INSERT INTO `quotes` VALUES
(1,7,'Organic Carrots',5000.00,'Fresh Farms Ltd.','pending',NULL,'2026-03-09 12:15:34',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(2,7,'Mixed Bell Peppers',2000.00,'Green Valley Co.','received',3.50,'2026-03-09 12:15:34',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(3,2,'Organic Carrots',5000.00,'Fresh Farms Ltd.','pending',NULL,'2026-03-09 12:27:34',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(4,2,'Mixed Bell Peppers',2000.00,'Green Valley Co.','received',3.50,'2026-03-09 12:27:34',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(5,9,NULL,100.00,NULL,'pending',NULL,'2026-03-09 13:11:28',NULL,'TEST',NULL,'rotterdam','custom','TEST',NULL,NULL),
(6,9,NULL,1000.00,NULL,'pending',NULL,'2026-03-09 13:13:32',4,NULL,'standard','antwerp','custom','TEST','3','434'),
(7,12,NULL,1100.00,NULL,'pending',NULL,'2026-03-10 12:07:19',4,NULL,'flexible','rotterdam','bulk','test','2',NULL),
(8,12,NULL,1300.00,NULL,'pending',NULL,'2026-03-10 12:12:40',4,NULL,'flexible','hamburg','custom','test','4','66'),
(9,12,NULL,1000.00,NULL,'pending',NULL,'2026-03-10 12:16:42',4,NULL,'flexible','hamburg','bulk','test','22','44');
/*!40000 ALTER TABLE `quotes` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `ratings`
--

DROP TABLE IF EXISTS `ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ratings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `rater_id` int(11) NOT NULL,
  `rated_id` int(11) NOT NULL,
  `order_id` int(11) DEFAULT NULL,
  `score` tinyint(4) NOT NULL CHECK (`score` between 1 and 5),
  `review` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_rating` (`rater_id`,`rated_id`,`order_id`),
  KEY `rated_id` (`rated_id`),
  CONSTRAINT `ratings_ibfk_1` FOREIGN KEY (`rater_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ratings_ibfk_2` FOREIGN KEY (`rated_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ratings`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `ratings` WRITE;
/*!40000 ALTER TABLE `ratings` DISABLE KEYS */;
/*!40000 ALTER TABLE `ratings` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `supplier_documents`
--

DROP TABLE IF EXISTS `supplier_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_documents` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `supplier_id` int(11) NOT NULL,
  `type` varchar(50) DEFAULT 'business_license',
  `file` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_supplier_doc` (`supplier_id`,`type`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_documents`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `supplier_documents` WRITE;
/*!40000 ALTER TABLE `supplier_documents` DISABLE KEYS */;
INSERT INTO `supplier_documents` VALUES
(5,13,'business_license','1773421139443.png','approved','2026-03-13 16:59:06');
/*!40000 ALTER TABLE `supplier_documents` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `username` varchar(100) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `role` varchar(50) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `businessName` varchar(255) DEFAULT NULL,
  `businessRegistrationNumber` varchar(255) DEFAULT NULL,
  `productCategory` varchar(255) DEFAULT NULL,
  `companyName` varchar(255) DEFAULT NULL,
  `importLicenseNumber` varchar(255) DEFAULT NULL,
  `countriesOfInterest` varchar(255) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `taxNumber` varchar(255) DEFAULT NULL,
  `business_license` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES
(1,'Test User','test@test.com','0600000000','testuser','123456','supplier','suspended','2026-03-05 13:12:48','TEST',NULL,'TEST',NULL,NULL,NULL,NULL,NULL,NULL),
(2,'zakaria','iwebiapp@gmail.com','123456789','iwebiapp','$2b$10$t8q0XuYJGMxjgvKQ7zh9ce.lzZeLtNhJVbUELG4CppMCBJRH0A3Sm','supplier','suspended','2026-03-05 13:17:06','test',NULL,'test',NULL,NULL,NULL,NULL,NULL,NULL),
(3,'za fa','iwa@hhh.com','876546666666666','user','$2b$10$9pHxbxSNk6r.hb8/glmvTu5zqGbDGVh.iko4iKrYTrI/BTu2WOqIS','user','','2026-03-05 16:57:09',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(5,'zakaria','iwebiap@gmail.com','567892378','XFARIO','$2b$10$r6PoS92D6DSOwSNrS7e3e.edg4DM6Ha3BwTE570As7tv8yK5EsUbW','user','','2026-03-05 22:45:53',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(6,'zakaria','test@gmail.com','123467','test','$2b$10$eh2w.pRTzdaI3xScsUc./.nSFCuXPJdlnoN2kCtAnXfD2C3DVhazK','supplier','suspended','2026-03-05 22:54:19','RETEST','65434444443','grains',NULL,NULL,NULL,NULL,NULL,NULL),
(7,'TEST','test@GOL.HHH','123467888','user','$2b$10$GBK.UnpJYmG8rQMXpRnO8eySOQrdK/b5QvearDp85feetICfOeVLu','importer','active','2026-03-05 22:56:00',NULL,NULL,NULL,'FFDF','5656565','mexico',NULL,NULL,NULL),
(8,'xfar','zaza@ggg.com','98765438765','zaza@ggg.com','$2b$10$ofjBKvgQCketxzcW6bE.MuVsweVH0TnSsnhka6BxRRrfg1TZCPUpC','admin','active','2026-03-05 23:09:16','NGF','87654','grains',NULL,NULL,NULL,NULL,NULL,NULL),
(9,'zakaria farouki','farouki.eemssail@gmai.com','234567890','farouki.eemail@gmai.com','$2b$10$XLncaa3EGqaAi7tnsm2t2e3oibrqb.wvRViMqY4kr7M8.d84iYcEK','importer','suspended','2026-03-07 02:50:45','test','32323131','vegetables','eemssail',NULL,'morocco',NULL,NULL,'1773422713338-1350108-102_page-0001 (1).jpg'),
(10,'kigt jilali','zakaria@email.com','123456734567','mohamed@email.com','$2b$10$VcdPxXqC2EgJzlCE1Ec//OYUTY3gzuiTyWDlI6ziFy42eadgJ0wAm','importer','active','2026-03-07 11:20:16',NULL,NULL,NULL,'test','323456FGH','brazil',NULL,NULL,NULL),
(12,'SSSSSSS','mohamed.farouki.email@gmail.com','444444444','mohamed.farouki.email@gmail.com','$2b$10$g5Zxhp9e6MYMh6cP8C2mz.Yt9UMAFqrcCPnz.TmJubPbhGHWyyDt2','importer','active','2026-03-08 23:13:39','test',NULL,NULL,'sarl imagination food ','mohamed.farouki.email@gmail.com','test',NULL,NULL,NULL),
(13,'mohamed.farouki.emSail@gmail.com','mohamed.farouki.emSail@gmail.com','44444444444444','mohamed.farouki.emDail@gmail.com','$2b$10$eGawFp23kuVffUq/Np9eEeEgjgnyFXz2pLLBdhrneINUkJ8wo5Isq','supplier','active','2026-03-08 23:24:39','testd','test','test','DDDDD','DE44444','india','dddddd',NULL,NULL),
(14,'zakat','iwebiaSp@gmasil.com','2222','iwebiSap@gmasil.com','$2b$10$RVlBmZAh0..q9fej5UUwQOeWv.0hJdySng.pHLj0jzrWJHH.zGg2.','supplier','active','2026-03-08 23:27:31',NULL,NULL,NULL,'iwebiap@gmasil.com','iwebiap@gmasil.com','china',NULL,NULL,NULL),
(15,'Test Supplier','supplier@example.com','+310000000','supplier1','hashed','supplier','active','2026-03-09 12:27:34','Fresh Farms Ltd.',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(16,'Demo Importer','importer@example.com','+312222222','importer1','hashed','importer','active','2026-03-09 12:27:34','Global Foods Import Ltd.',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(17,'Admin','admin@example.com','+313333333','admin','hashed','admin','active','2026-03-09 12:27:34','Platform Admin',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(18,'mohamed.farouki@gmail.com','mohamed.farouki@gmail.com','3333333','mohamed.farouki@gmail.com','$2b$10$eYsR7w7ktx.lXxpi/5ZFKuYJ9vZcjkJK4bQgf9w1eNKpGktBecUQW','supplier','active','2026-03-10 12:37:08','mohamed.farouki.emDail@gmail.com','mohamed.farouki.emDail@gmail.com','grains',NULL,NULL,NULL,NULL,NULL,NULL),
(19,'mored','supplier@gmail.com','010664485472','bahey','$2b$10$D80BIH3WSBjJldCLspU4uOEXof68F/hHiIc.UW6q0yMv069RJZiaK','supplier','suspended','2026-03-12 19:57:52','amazon','1231','vegetables',NULL,NULL,NULL,NULL,NULL,NULL),
(20,'zaza','importer@gmail.com','01066448547','mostafa','$2b$10$XtXis.PgSOUmc7fmku14h.wZRXZ45IZR6KdJISnPoNUOvBavjAm4O','importer','active','2026-03-12 20:07:50',NULL,NULL,NULL,'Oracle','123','thailand',NULL,NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `users_dup_backup`
--

DROP TABLE IF EXISTS `users_dup_backup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users_dup_backup` (
  `id` int(11) NOT NULL DEFAULT 0,
  `name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `username` varchar(100) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `role` varchar(50) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `businessName` varchar(255) DEFAULT NULL,
  `businessRegistrationNumber` varchar(255) DEFAULT NULL,
  `productCategory` varchar(255) DEFAULT NULL,
  `companyName` varchar(255) DEFAULT NULL,
  `importLicenseNumber` varchar(255) DEFAULT NULL,
  `countriesOfInterest` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users_dup_backup`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `users_dup_backup` WRITE;
/*!40000 ALTER TABLE `users_dup_backup` DISABLE KEYS */;
INSERT INTO `users_dup_backup` VALUES
(3,'za fa','iwa@hhh.com','876546666666666','user','$2b$10$9pHxbxSNk6r.hb8/glmvTu5zqGbDGVh.iko4iKrYTrI/BTu2WOqIS','user','','2026-03-05 16:57:09',NULL,NULL,NULL,NULL,NULL,NULL),
(4,'za fa','iwa@hhh.com','876546666666666','user','$2b$10$vbByL7rx.ZrqkCFb/5ItTO0ClYE70QqKne6WNIHaLAWWcrVN3iGbC','user','','2026-03-05 16:58:24',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `users_dup_backup` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;

--
-- Table structure for table `watchlist`
--

DROP TABLE IF EXISTS `watchlist`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `watchlist` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `auction_id` int(11) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_watch_user_auction` (`user_id`,`auction_id`),
  KEY `auction_id` (`auction_id`),
  CONSTRAINT `watchlist_ibfk_1` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`),
  CONSTRAINT `watchlist_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `watchlist`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `watchlist` WRITE;
/*!40000 ALTER TABLE `watchlist` DISABLE KEYS */;
INSERT INTO `watchlist` VALUES
(1,1,2,'2026-03-09 12:27:34'),
(2,2,2,'2026-03-09 12:27:34'),
(3,4,13,'2026-03-09 12:38:31'),
(4,5,13,'2026-03-09 12:38:45'),
(5,4,9,'2026-03-09 13:11:49'),
(6,5,12,'2026-03-10 00:18:53'),
(7,4,12,'2026-03-10 12:06:54'),
(8,7,12,'2026-03-11 11:48:12'),
(9,7,13,'2026-03-12 14:15:08'),
(10,8,20,'2026-03-12 20:29:16'),
(11,4,20,'2026-03-12 20:50:12'),
(12,7,9,'2026-03-13 14:01:40'),
(13,7,18,'2026-03-13 18:06:02'),
(14,9,18,'2026-03-13 18:15:40'),
(15,4,18,'2026-03-13 18:18:28');
/*!40000 ALTER TABLE `watchlist` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2026-03-31 10:19:27
