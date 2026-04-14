-- phpMyAdmin SQL Dump
-- version 5.2.2deb1+deb13u1
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Apr 14, 2026 at 05:46 PM
-- Server version: 11.8.6-MariaDB-0+deb13u1 from Debian
-- PHP Version: 8.4.16

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `marketplace`
--

-- --------------------------------------------------------

--
-- Table structure for table `auctions`
--

CREATE TABLE `auctions` (
  `id` int(11) NOT NULL,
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
  `updated_at` timestamp NULL DEFAULT NULL ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `auctions`
--

INSERT INTO `auctions` (`id`, `product_id`, `supplier_id`, `quantity`, `start_price`, `current_price`, `end_time`, `status`, `title`, `description`, `start_time`, `min_increment`, `reserve_price`, `images`, `location`, `currency`, `is_live`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, 3.00, 2.50, 2.80, '2026-03-27 03:31:00', 'paused', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 11:39:40', NULL),
(2, 2, NULL, 2.00, 1.50, 1.90, '2026-03-27 03:31:00', 'cancelled', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 11:39:40', '2026-03-10 12:21:49'),
(3, 3, NULL, 1.00, 0.80, 0.95, '2026-03-27 03:31:00', 'upcoming', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 11:39:40', '2026-03-10 12:21:52'),
(4, 1, 1, 1000.00, 2.50, 889.45, '2026-03-27 03:31:00', 'closed', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 12:27:34', '2026-04-12 07:39:26'),
(5, 2, 1, 500.00, 1.50, 90.20, '2026-03-27 03:31:00', 'closed', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 12:27:34', '2026-04-12 07:39:26'),
(6, 3, 1, 2000.00, 0.80, 0.95, '2026-03-27 03:31:00', 'upcoming', NULL, NULL, NULL, 0.05, NULL, NULL, NULL, 'USD', 0, '2026-03-09 12:27:34', '2026-03-10 12:21:58'),
(7, 10, 18, 1222.00, 2.00, 5.10, '2026-03-11 13:55:00', 'closed', NULL, NULL, '2026-03-10 13:55:06', 2.00, 4.00, NULL, NULL, 'USD', 0, '2026-03-10 13:55:06', '2026-04-12 07:39:26'),
(8, 11, 19, 111.00, 1.00, 55.00, '2026-03-14 20:19:41', 'closed', NULL, NULL, '2026-03-12 20:19:41', 0.05, 2.00, NULL, NULL, 'USD', 0, '2026-03-12 20:19:41', '2026-04-12 07:39:26'),
(9, 12, 13, 24.00, 22.00, 44.00, '2026-03-13 23:23:23', 'closed', NULL, NULL, '2026-03-12 23:23:23', 5.00, 33.00, NULL, NULL, 'USD', 0, '2026-03-12 23:23:23', '2026-04-12 07:39:26'),
(10, 13, 13, 66.00, 6.00, 6.00, '2026-03-15 12:29:52', 'closed', NULL, NULL, '2026-03-13 12:29:52', 6.00, 65.00, NULL, NULL, 'USD', 0, '2026-03-13 12:29:52', '2026-04-12 07:39:26'),
(11, 20, 21, 1.00, 1000.00, 10000.55, '2026-04-10 12:06:19', 'closed', NULL, NULL, '2026-04-09 12:06:19', 0.50, 10000.00, NULL, NULL, 'USD', 0, '2026-04-09 12:06:19', '2026-04-12 07:39:26'),
(12, 22, 13, 22.00, 12.00, 12.05, '2026-04-10 16:10:25', 'closed', NULL, NULL, '2026-04-09 16:10:25', 0.05, 14.00, NULL, NULL, 'USD', 0, '2026-04-09 16:10:25', '2026-04-12 07:39:27'),
(13, 28, 25, 12.00, 11.00, 13.00, '2026-04-13 20:20:02', 'live', NULL, NULL, '2026-04-12 20:20:02', 0.50, 122.00, NULL, NULL, 'USD', 0, '2026-04-12 20:20:02', '2026-04-12 20:25:03');

-- --------------------------------------------------------

--
-- Table structure for table `bids`
--

CREATE TABLE `bids` (
  `id` int(11) NOT NULL,
  `auction_id` int(11) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `status` varchar(30) NOT NULL DEFAULT 'placed',
  `currency` varchar(10) DEFAULT 'USD'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `bids`
--

INSERT INTO `bids` (`id`, `auction_id`, `user_id`, `amount`, `created_at`, `status`, `currency`) VALUES
(1, 1, 2, 2.60, '2026-03-07 02:30:27', 'placed', 'USD'),
(2, 1, 6, 2.80, '2026-03-07 02:30:27', 'placed', 'USD'),
(3, 2, 7, 1.70, '2026-03-07 02:30:27', 'placed', 'USD'),
(4, 2, 5, 1.90, '2026-03-07 02:30:27', 'placed', 'USD'),
(5, 3, 1, 0.90, '2026-03-07 02:30:27', 'placed', 'USD'),
(6, 1, 2, 2.60, '2026-03-09 12:27:34', 'placed', 'USD'),
(7, 1, 1, 2.80, '2026-03-09 12:27:34', 'placed', 'USD'),
(8, 2, 2, 1.70, '2026-03-09 12:27:34', 'placed', 'USD'),
(9, 2, 1, 1.90, '2026-03-09 12:27:34', 'placed', 'USD'),
(10, 4, 13, 4.00, '2026-03-09 12:38:05', 'lost', 'USD'),
(11, 4, 13, 333.00, '2026-03-09 12:39:15', 'lost', 'USD'),
(12, 4, 13, 888.00, '2026-03-09 12:55:12', 'lost', 'USD'),
(13, 5, 13, 90.05, '2026-03-09 12:58:18', 'lost', 'USD'),
(14, 5, 12, 90.10, '2026-03-10 00:21:11', 'lost', 'USD'),
(15, 5, 12, 90.15, '2026-03-10 00:22:18', 'lost', 'USD'),
(16, 5, 12, 90.20, '2026-03-10 00:22:33', 'won', 'USD'),
(17, 4, 12, 888.05, '2026-03-10 12:16:25', 'lost', 'USD'),
(18, 4, 12, 888.40, '2026-03-10 12:17:23', 'lost', 'USD'),
(19, 4, 12, 889.00, '2026-03-10 12:29:31', 'lost', 'USD'),
(20, 4, 12, 889.40, '2026-03-10 12:30:18', 'lost', 'USD'),
(21, 7, 9, 2.05, '2026-03-12 00:19:22', 'lost', 'USD'),
(22, 7, 9, 2.10, '2026-03-12 00:20:08', 'lost', 'USD'),
(23, 7, 9, 3.00, '2026-03-12 12:39:24', 'lost', 'USD'),
(24, 4, 20, 889.45, '2026-03-12 20:29:07', 'won', 'USD'),
(25, 8, 20, 1.05, '2026-03-12 20:30:10', 'lost', 'USD'),
(26, 8, 20, 1.10, '2026-03-12 20:38:49', 'lost', 'USD'),
(27, 8, 20, 1.15, '2026-03-12 20:40:14', 'lost', 'USD'),
(28, 8, 20, 1.20, '2026-03-12 20:41:46', 'lost', 'USD'),
(29, 9, 18, 33.00, '2026-03-13 18:15:35', 'lost', 'USD'),
(30, 8, 18, 55.00, '2026-03-13 18:15:49', 'won', 'USD'),
(31, 7, 18, 4.00, '2026-03-13 18:26:46', 'lost', 'USD'),
(32, 7, 18, 5.00, '2026-03-13 19:29:51', 'lost', 'USD'),
(33, 9, 18, 44.00, '2026-03-13 19:43:51', 'won', 'USD'),
(34, 7, 9, 5.05, '2026-04-09 10:05:38', 'lost', 'USD'),
(35, 11, 22, 1000.05, '2026-04-09 12:06:51', 'lost', 'USD'),
(36, 11, 22, 1000.10, '2026-04-09 12:07:04', 'lost', 'USD'),
(37, 11, 22, 10000.00, '2026-04-09 12:07:20', 'lost', 'USD'),
(38, 11, 23, 10000.05, '2026-04-09 12:17:41', 'lost', 'USD'),
(39, 11, 23, 10000.55, '2026-04-10 09:02:07', 'won', 'USD'),
(40, 12, 23, 12.05, '2026-04-10 09:02:10', 'won', 'USD'),
(41, 7, 9, 5.10, '2026-04-10 16:17:25', 'won', 'USD'),
(42, 13, 26, 11.50, '2026-04-12 20:21:34', 'placed', 'USD'),
(43, 13, 26, 12.00, '2026-04-12 20:21:37', 'placed', 'USD'),
(44, 13, 27, 12.50, '2026-04-12 20:24:49', 'placed', 'USD'),
(45, 13, 27, 13.00, '2026-04-12 20:25:03', 'placed', 'USD');

-- --------------------------------------------------------

--
-- Table structure for table `carts`
--

CREATE TABLE `carts` (
  `id` bigint(20) NOT NULL,
  `user_id` bigint(20) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `carts`
--

INSERT INTO `carts` (`id`, `user_id`, `created_at`, `updated_at`) VALUES
(1, 9, '2026-03-11 23:50:03', '2026-03-11 23:50:03'),
(2, 18, '2026-03-12 12:43:10', '2026-03-12 12:43:10'),
(3, 13, '2026-03-12 12:59:11', '2026-03-12 12:59:11'),
(4, 8, '2026-03-12 20:05:30', '2026-03-12 20:05:30'),
(5, 20, '2026-03-12 20:45:19', '2026-03-12 20:45:19'),
(6, 21, '2026-04-09 11:35:12', '2026-04-09 11:35:12'),
(7, 23, '2026-04-10 09:01:59', '2026-04-10 09:01:59'),
(8, 12, '2026-04-12 10:59:49', '2026-04-12 10:59:49'),
(9, 26, '2026-04-12 20:15:23', '2026-04-12 20:15:23'),
(10, 27, '2026-04-12 20:24:47', '2026-04-12 20:24:47');

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` bigint(20) NOT NULL,
  `cart_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `unit_price` decimal(12,4) NOT NULL DEFAULT 0.0000,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `cart_items`
--

INSERT INTO `cart_items` (`id`, `cart_id`, `product_id`, `quantity`, `unit_price`, `created_at`, `updated_at`) VALUES
(8, 1, 10, 2, 0.0000, '2026-03-12 12:20:26', '2026-03-12 12:29:11'),
(11, 1, 9, 3, 0.9500, '2026-03-12 12:28:55', '2026-03-12 12:29:16'),
(12, 2, 9, 1, 0.9500, '2026-03-12 12:43:20', '2026-03-12 12:43:20'),
(13, 3, 9, 1, 0.9500, '2026-03-12 13:03:52', '2026-03-12 13:03:52'),
(14, 2, 7, 1, 2.8000, '2026-03-13 19:15:27', '2026-03-13 19:15:27'),
(15, 6, 22, 1, 0.0000, '2026-04-10 08:52:13', '2026-04-10 08:52:13'),
(16, 10, 28, 1, 2222.0000, '2026-04-12 20:26:20', '2026-04-12 20:26:20');

-- --------------------------------------------------------

--
-- Table structure for table `importer_documents`
--

CREATE TABLE `importer_documents` (
  `id` int(11) NOT NULL,
  `importer_id` int(11) NOT NULL,
  `type` varchar(50) DEFAULT 'business_license',
  `file` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `importer_documents`
--

INSERT INTO `importer_documents` (`id`, `importer_id`, `type`, `file`, `status`, `created_at`) VALUES
(1, 26, 'business_license', '1776024701589-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:11:41'),
(2, 26, 'company_registration', '1776024717360-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:11:57'),
(3, 26, 'tax_certificate', '1776024725746-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:12:05'),
(4, 27, 'business_license', '1776025408994-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:23:29'),
(5, 27, 'company_registration', '1776025414603-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:23:34'),
(6, 27, 'tax_certificate', '1776025420736-Screenshot-2026-03-31-213615.png', 'pending', '2026-04-12 20:23:40');

-- --------------------------------------------------------

--
-- Table structure for table `invoices`
--

CREATE TABLE `invoices` (
  `id` int(11) NOT NULL,
  `invoice_ref` varchar(100) DEFAULT NULL,
  `order_id` int(11) DEFAULT NULL,
  `order_ref` varchar(100) DEFAULT NULL,
  `buyer_id` int(11) DEFAULT NULL,
  `product_title` varchar(255) DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL,
  `issue_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Pending'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `invoices`
--

INSERT INTO `invoices` (`id`, `invoice_ref`, `order_id`, `order_ref`, `buyer_id`, `product_title`, `amount`, `issue_date`, `due_date`, `status`) VALUES
(1, 'INV-2026-001', 1, 'ORD-2026-001', 12, 'Organic Potatoes', 2900.00, '2026-01-15', '2026-01-30', 'Paid'),
(2, 'INV-2026-002', 2, 'ORD-2026-002', 12, 'Fresh Bell Peppers', 2560.00, '2026-01-18', '2026-02-02', 'Pending'),
(3, 'INV-2026-001', 1, 'ORD-2026-001', 2, 'Organic Potatoes', 2900.00, '2026-01-15', '2026-01-30', 'Paid'),
(4, 'INV-2026-002', 2, 'ORD-2026-002', 2, 'Fresh Bell Peppers', 2560.00, '2026-01-18', '2026-02-02', 'Pending'),
(5, 'INV-000005', 8, 'ORD-000008', 20, 'Organic Carrots', 889450.00, '2026-04-12', '2026-04-26', 'Pending'),
(6, 'INV-000006', 9, 'ORD-000009', 12, 'Fresh Tomatoes', 45100.00, '2026-04-12', '2026-04-26', 'Pending'),
(7, 'INV-000007', 10, 'ORD-000010', 9, 'TEST POR', 6232.20, '2026-04-12', '2026-04-26', 'Pending'),
(8, 'INV-000008', 11, 'ORD-000011', 18, 'apples', 6105.00, '2026-04-12', '2026-04-26', 'Pending'),
(9, 'INV-000009', 12, 'ORD-000012', 18, 'test', 1056.00, '2026-04-12', '2026-04-26', 'Pending'),
(10, 'INV-000010', 13, 'ORD-000013', 23, 'qwe', 10000.55, '2026-04-12', '2026-04-26', 'Pending'),
(11, 'INV-000011', 14, 'ORD-000014', 23, 'ttstpppp', 265.10, '2026-04-12', '2026-04-26', 'Pending');

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` int(11) NOT NULL,
  `sender_id` int(11) NOT NULL,
  `receiver_id` int(11) NOT NULL,
  `content` text NOT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `messages`
--

INSERT INTO `messages` (`id`, `sender_id`, `receiver_id`, `content`, `is_read`, `created_at`) VALUES
(1, 13, 20, 'hi', 0, '2026-04-09 10:36:45'),
(2, 22, 21, '{\"kind\":\"offer\",\"price\":15,\"quantity\":1,\"note\":\"comerciaaalll nottttteeeessssss\",\"status\":\"accepted\",\"responded_at\":\"2026-04-10T09:26:24.689Z\",\"responded_by\":21}', 1, '2026-04-10 08:57:10'),
(3, 21, 22, '{\"kind\":\"response\",\"offer_id\":2,\"decision\":\"accepted\",\"price\":15,\"quantity\":1}', 1, '2026-04-10 09:26:24'),
(4, 22, 21, '{\"kind\":\"offer\",\"price\":112,\"quantity\":12,\"note\":\"12122122112\",\"status\":\"accepted\",\"responded_at\":\"2026-04-10T20:19:22.117Z\",\"responded_by\":21}', 1, '2026-04-10 09:57:46'),
(5, 21, 22, '{\"kind\":\"response\",\"offer_id\":4,\"decision\":\"accepted\",\"price\":112,\"quantity\":12}', 0, '2026-04-10 20:19:22'),
(6, 26, 21, '{\"kind\":\"offer\",\"price\":1,\"quantity\":2,\"note\":\"packging\",\"status\":\"pending\"}', 0, '2026-04-12 20:15:16'),
(7, 26, 19, '{\"kind\":\"offer\",\"price\":1,\"quantity\":22,\"note\":\"222\",\"status\":\"pending\"}', 0, '2026-04-12 20:16:52'),
(8, 26, 24, '{\"kind\":\"offer\",\"price\":1212,\"quantity\":2112,\"note\":\"1212\",\"status\":\"rejected\",\"responded_at\":\"2026-04-12T20:18:09.202Z\",\"responded_by\":24}', 1, '2026-04-12 20:17:42'),
(9, 24, 26, '{\"kind\":\"response\",\"offer_id\":8,\"decision\":\"rejected\",\"price\":1212,\"quantity\":2112,\"order_id\":null}', 1, '2026-04-12 20:18:09'),
(10, 24, 26, '{\"kind\":\"offer\",\"price\":12,\"quantity\":22,\"note\":\"moq\",\"status\":\"pending\"}', 1, '2026-04-12 20:18:21');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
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
  `shipped_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `buyer_id`, `seller_id`, `auction_id`, `product_id`, `quantity`, `unit_price`, `status`, `created_at`, `updated_at`, `payment_method`, `payment_status`, `shipped_at`) VALUES
(1, 7, 2, 1, 1, 1000.00, 2.80, 'paid', '2026-03-07 02:44:01', '2026-03-07 02:48:13', NULL, 'pending', NULL),
(2, 3, 6, 2, 2, 500.00, 1.90, 'shipped', '2026-03-07 02:44:01', '2026-03-07 02:48:39', NULL, 'pending', NULL),
(3, 1, 2, NULL, 3, 2000.00, 0.95, 'paid', '2026-03-07 02:44:01', '2026-03-07 11:22:20', NULL, 'pending', NULL),
(4, 2, 1, 1, 1, 1000.00, 2.80, 'paid', '2026-03-09 12:27:34', NULL, NULL, 'pending', NULL),
(5, 12, 1, 2, 2, 500.00, 1.90, 'shipped', '2026-03-09 12:27:34', '2026-03-11 11:49:51', NULL, 'pending', NULL),
(6, 20, 13, NULL, 12, 500.00, 102.00, 'paid', '2026-03-13 12:36:37', NULL, NULL, 'paid', NULL),
(7, 12, 13, NULL, 12, 100.00, 102.00, 'paid', '2026-03-13 12:36:52', '2026-04-10 19:18:16', NULL, 'pending', '2026-03-13 13:34:19'),
(8, 20, 1, 4, 1, 1000.00, 889.45, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(9, 12, 1, 5, 2, 500.00, 90.20, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(10, 9, 18, 7, 10, 1222.00, 5.10, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(11, 18, 19, 8, 11, 111.00, 55.00, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(12, 18, 13, 9, 12, 24.00, 44.00, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(13, 23, 21, 11, 20, 1.00, 10000.55, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL),
(14, 23, 13, 12, 22, 22.00, 12.05, 'pending', '2026-04-12 07:39:26', NULL, 'auction', 'pending', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `order_tracking_events`
--

CREATE TABLE `order_tracking_events` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `status` varchar(80) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(200) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `order_tracking_events`
--

INSERT INTO `order_tracking_events` (`id`, `order_id`, `status`, `description`, `location`, `created_at`) VALUES
(1, 8, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(2, 8, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(3, 9, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(4, 9, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(5, 10, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(6, 10, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(7, 11, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(8, 11, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(9, 12, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(10, 12, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(11, 13, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(12, 13, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:26'),
(13, 14, 'order_placed', 'Order created automatically after auction close', NULL, '2026-04-12 07:39:26'),
(14, 14, 'processing', 'Auction finished and supplier review is pending', NULL, '2026-04-12 07:39:27');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(11) NOT NULL,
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
  `image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `title`, `description`, `price`, `created_at`, `supplier_id`, `category`, `certifications`, `status`, `slug`, `images`, `stock_unit`, `min_order`, `lead_time`, `stock`, `grade`, `packaging`, `storage`, `additional_notes`, `image`) VALUES
(1, 'Organic Carrots', 'Fresh organic carrots, 1000kg lot', 2.80, '2026-03-07 02:30:27', NULL, 'test', NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(2, 'Fresh Tomatoes', 'High-quality tomatoes, 500kg', 1.90, '2026-03-07 02:30:27', NULL, NULL, NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(3, 'Wheat Grain', 'Premium wheat, 2000kg', 0.85, '2026-03-07 02:30:27', NULL, NULL, NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(4, 'Apples Red', 'Red apples, 800kg', 1.20, '2026-03-07 02:30:27', NULL, NULL, NULL, 'disabled', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(5, 'Olive Oil 5L', 'Extra virgin olive oil, 5L bottles', 25.00, '2026-03-07 02:30:27', NULL, NULL, NULL, 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(6, 'test', 'test', 0.02, '2026-03-08 22:49:15', 7, 'test', 'test', 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(7, 'Organic Carrots', 'Fresh organic carrots, 1000kg lot', 2.80, '2026-03-09 12:27:34', 1, 'vegetables', 'organic,globalgap', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(8, 'Fresh Tomatoes', 'High-quality tomatoes, 500kg', 1.90, '2026-03-09 12:27:34', 1, 'vegetables', '', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(9, 'Wheat Grain', 'Premium wheat, 2000kg', 0.95, '2026-03-09 12:27:34', 1, 'grains', '', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL),
(10, 'TEST POR', 'IOPZAOPZAOZ', 33.00, '2026-03-10 13:50:51', 18, 'vegetables', '[\"organic\"]', 'approved', NULL, '[\"1773150650592-968927266.png\"]', 'kg', 12, 9, 100, 'premium', '12121', 'Ambient', '', NULL),
(11, 'apples', 'tofa7 mafe4 zayoh', 1.20, '2026-03-12 20:14:28', 19, 'fruits', '[\"organic\",\"globalgap\"]', 'active', NULL, '[\"1773346468183-359314355.jpg\"]', 'kg', 100, 10, 10000, 'premium', '10kg carton', 'Refrigerated', 'aditional notes for ur considerations', NULL),
(12, 'test', 'Description Description Description Description Description ', 102.00, '2026-03-12 23:17:09', 11, 'vegetables', '[\"organic\"]', 'active', NULL, '[\"1773357429805-558888040.webp\"]', 'kg', 31, 11, 1147, 'premium', '', 'Ambient', '', NULL),
(13, 'te', 'tete', 3.00, '2026-03-13 12:19:33', NULL, 'vegetables', '[\"globalgap\"]', 'approved', NULL, '[\"1773404373517-707931152.png\"]', 'kg', 3, 3, 3, 'grade_a', '', 'Ambient', '', NULL),
(17, '1', '212', 12.00, '2026-04-09 10:35:41', 18, 'vegetables', 'organic', 'approved', NULL, '[]', 'kg', 12, 12, 12, 'grade_a', '12', 'Refrigerated', NULL, NULL),
(18, '1', '212', 12.00, '2026-04-09 10:35:57', 18, 'vegetables', 'organic', 'pending', NULL, '[\"1775730957597-547978112.webp\"]', 'kg', 12, 12, 12, 'grade_a', '12', 'Refrigerated', NULL, '1775730957597-547978112.webp'),
(19, 'qwe', 'qwe', 11.00, '2026-04-09 11:39:12', 7, 'fruits', 'organic,globalgap', 'approved', NULL, '[\"1775734750162-829005768.png\"]', 'kg', 1, 12, 1, 'premium', '10kg carton', 'Refrigerated', 'dsaxcz', '1775734750162-829005768.png'),
(20, 'qwe', 'qwe', 11.00, '2026-04-09 11:39:14', 7, 'fruits', 'organic,globalgap', 'approved', NULL, '[\"1775734750365-952959871.png\"]', 'kg', 1, 12, 1, 'premium', '10kg carton', 'Refrigerated', 'dsaxcz', '1775734750365-952959871.png'),
(21, 'qwe', 'qwe', 11.00, '2026-04-09 11:39:14', 7, 'fruits', 'organic,globalgap', 'approved', NULL, '[\"1775734751638-644375767.png\"]', 'kg', 1, 12, 1, 'premium', '10kg carton', 'Refrigerated', 'dsaxcz', '1775734751638-644375767.png'),
(22, 'ttstpppp', 'eaeazaz', 0.00, '2026-04-09 15:42:24', 13, 'vegetables', 'globalgap', 'approved', NULL, '[\"1775749343535-678867851.webp\"]', 'kg', 11, 11, 11, 'premium', '111', 'Frozen', NULL, '1775749343535-678867851.webp'),
(23, 'qqqqqqq', 'qqqqqq', 122122.00, '2026-04-12 07:44:13', 1, NULL, 'organic,globalgap', 'approved', NULL, '[\"1775979853804-420351736.png\"]', 'kg', 1, 21, 123123, 'grade_a', '10kg carton', 'Refrigerated', NULL, '1775979853804-420351736.png'),
(24, 'adsasdasd', 'asdasdasd', 43.00, '2026-04-12 11:14:38', 1, 'fruits', 'globalgap', 'approved', NULL, '[]', 'kg', 12123123, 123123, 43, NULL, '43', 'Frozen', '34', NULL),
(25, 'test', 'test', 1.00, '2026-04-12 11:22:54', 1, 'vegetables', NULL, 'approved', NULL, '[\"1775992974525-150573419.jpg\"]', 'kg', 1, 1, 1, 'premium', '10kg carton', 'Ambient', 'test', '1775992974525-150573419.jpg'),
(26, '121', '2121', 21.00, '2026-04-12 12:11:52', 13, 'vegetables', 'globalgap', 'approved', NULL, '[\"1775995911048-5808248.jpg\"]', 'kg', 21, 21, 21, 'premium', '21', 'Ambient', NULL, '1775995911048-5808248.jpg'),
(27, 'apple', 'apple', 13.00, '2026-04-12 18:24:43', 24, 'fruits', 'organic,globalgap', 'approved', NULL, '[\"1776018282964-131965396.jpg\"]', 'kg', 1, 1, 2, 'premium', '10kg carton', 'Frozen', NULL, '1776018282964-131965396.jpg'),
(28, 'apples', 'apples', 2222.00, '2026-04-12 20:01:31', 25, 'fruits', 'organic,globalgap', 'approved', NULL, '[\"1776024091132-491887133.jpg\"]', 'kg', 1, 22, 222, 'premium', '10kg carton', 'Refrigerated', 'apples additional', '1776024091132-491887133.jpg');

-- --------------------------------------------------------

--
-- Table structure for table `products_backup`
--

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

--
-- Dumping data for table `products_backup`
--

INSERT INTO `products_backup` (`id`, `title`, `description`, `price`, `created_at`, `supplier_id`, `category`, `certifications`, `status`, `slug`, `images`, `stock_unit`, `min_order`, `lead_time`, `stock`, `min_price`, `max_price`, `grade`, `packaging`, `storage`, `additional_notes`) VALUES
(1, 'Organic Carrots', 'Fresh organic carrots, 1000kg lot', 2.80, '2026-03-07 02:30:27', NULL, 'test', NULL, 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(2, 'Fresh Tomatoes', 'High-quality tomatoes, 500kg', 1.90, '2026-03-07 02:30:27', NULL, NULL, NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(3, 'Wheat Grain', 'Premium wheat, 2000kg', 0.85, '2026-03-07 02:30:27', NULL, NULL, NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(4, 'Apples Red', 'Red apples, 800kg', 1.20, '2026-03-07 02:30:27', NULL, NULL, NULL, 'disabled', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(5, 'Olive Oil 5L', 'Extra virgin olive oil, 5L bottles', 25.00, '2026-03-07 02:30:27', NULL, NULL, NULL, 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(6, 'test', 'test', 0.02, '2026-03-08 22:49:15', 7, 'test', 'test', 'pending', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(7, 'Organic Carrots', 'Fresh organic carrots, 1000kg lot', 2.80, '2026-03-09 12:27:34', 1, 'vegetables', 'organic,globalgap', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(8, 'Fresh Tomatoes', 'High-quality tomatoes, 500kg', 1.90, '2026-03-09 12:27:34', 1, 'vegetables', '', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(9, 'Wheat Grain', 'Premium wheat, 2000kg', 0.95, '2026-03-09 12:27:34', 1, 'grains', '', 'approved', NULL, NULL, 'kg', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL),
(10, 'TEST POR', 'IOPZAOPZAOZ', NULL, '2026-03-10 13:50:51', 18, 'vegetables', '[\"organic\"]', 'approved', NULL, '[\"1773150650592-968927266.png\"]', 'kg', 12, 9, 100, 33.00, 1000.00, 'premium', '12121', 'Ambient', ''),
(11, 'apples', 'tofa7 mafe4 zayoh', NULL, '2026-03-12 20:14:28', 19, 'fruits', '[\"organic\",\"globalgap\"]', 'active', NULL, '[\"1773346468183-359314355.jpg\"]', 'kg', 100, 10, 10000, 1.20, 0.10, 'premium', '10kg carton', 'Refrigerated', 'aditional notes for ur considerations');

-- --------------------------------------------------------

--
-- Table structure for table `quotes`
--

CREATE TABLE `quotes` (
  `id` int(11) NOT NULL,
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
  `target_max_price` varchar(260) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `quotes`
--

INSERT INTO `quotes` (`id`, `user_id`, `product`, `quantity`, `supplier`, `status`, `quote_amount`, `created_at`, `auction_id`, `product_title`, `delivery_timeline`, `destination_port`, `packaging_type`, `special_requirements`, `target_min_price`, `target_max_price`) VALUES
(1, 7, 'Organic Carrots', 5000.00, 'Fresh Farms Ltd.', 'pending', NULL, '2026-03-09 12:15:34', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(2, 7, 'Mixed Bell Peppers', 2000.00, 'Green Valley Co.', 'received', 3.50, '2026-03-09 12:15:34', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(3, 2, 'Organic Carrots', 5000.00, 'Fresh Farms Ltd.', 'pending', NULL, '2026-03-09 12:27:34', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(4, 2, 'Mixed Bell Peppers', 2000.00, 'Green Valley Co.', 'received', 3.50, '2026-03-09 12:27:34', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(5, 9, NULL, 100.00, NULL, 'pending', NULL, '2026-03-09 13:11:28', NULL, 'TEST', NULL, 'rotterdam', 'custom', 'TEST', NULL, NULL),
(6, 9, NULL, 1000.00, NULL, 'pending', NULL, '2026-03-09 13:13:32', 4, NULL, 'standard', 'antwerp', 'custom', 'TEST', '3', '434'),
(7, 12, NULL, 1100.00, NULL, 'pending', NULL, '2026-03-10 12:07:19', 4, NULL, 'flexible', 'rotterdam', 'bulk', 'test', '2', NULL),
(8, 12, NULL, 1300.00, NULL, 'pending', NULL, '2026-03-10 12:12:40', 4, NULL, 'flexible', 'hamburg', 'custom', 'test', '4', '66'),
(9, 12, NULL, 1000.00, NULL, 'pending', NULL, '2026-03-10 12:16:42', 4, NULL, 'flexible', 'hamburg', 'bulk', 'test', '22', '44'),
(10, 9, NULL, 21.00, NULL, 'pending', NULL, '2026-04-12 12:19:38', NULL, NULL, '3', 'TEST', NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `ratings`
--

CREATE TABLE `ratings` (
  `id` int(11) NOT NULL,
  `rater_id` int(11) NOT NULL,
  `rated_id` int(11) NOT NULL,
  `order_id` int(11) DEFAULT NULL,
  `score` tinyint(4) NOT NULL CHECK (`score` between 1 and 5),
  `review` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_documents`
--

CREATE TABLE `supplier_documents` (
  `id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `type` varchar(50) DEFAULT 'business_license',
  `file` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `supplier_documents`
--

INSERT INTO `supplier_documents` (`id`, `supplier_id`, `type`, `file`, `status`, `created_at`) VALUES
(5, 13, 'business_license', '1775836381870-w3840.jpg', 'approved', '2026-04-10 15:53:13'),
(6, 13, 'company_registration', '1775748857628-Tarik-Belasri-4-Optimized.webp', 'approved', '2026-04-09 15:34:18'),
(7, 21, 'business_license', '1775811024297-NLP_Task_SMS.pdf', 'approved', '2026-04-10 08:50:25'),
(10, 21, 'company_registration', '1775979732399-NLP_Task_SMS.pdf', 'approved', '2026-04-12 07:42:12'),
(11, 21, 'tax_certificate', '1775979741062-NLP_Task_SMS.pdf', 'approved', '2026-04-12 07:42:21'),
(12, 13, 'tax_certificate', '1775995824636-screencapture-solyvents-fr-wp-planifier-2026-04-12-00_28_40.png', 'approved', '2026-04-12 12:10:42'),
(14, 24, 'business_license', '1776018077780-Screenshot-2026-03-31-213615.png', 'approved', '2026-04-12 18:21:17'),
(15, 24, 'company_registration', '1776018207191-download.jpg', 'approved', '2026-04-12 18:23:27'),
(16, 24, 'tax_certificate', '1776018212415-Screenshot-2026-03-31-213615.png', 'approved', '2026-04-12 18:23:32'),
(17, 25, 'company_registration', '1776023169016-Screenshot-2026-03-31-213615.png', 'approved', '2026-04-12 19:46:09'),
(18, 25, 'business_license', '1776023187350-Screenshot-2026-03-31-213615.png', 'approved', '2026-04-12 19:46:27'),
(19, 25, 'tax_certificate', '1776023194090-Screenshot-2026-03-31-213615.png', 'approved', '2026-04-12 19:46:34');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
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
  `business_license` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `phone`, `username`, `password`, `role`, `status`, `created_at`, `businessName`, `businessRegistrationNumber`, `productCategory`, `companyName`, `importLicenseNumber`, `countriesOfInterest`, `address`, `taxNumber`, `business_license`) VALUES
(1, 'Test User', 'test@test.com', '0600000000', 'testuser', '123456', 'supplier', 'active', '2026-03-05 13:12:48', 'TEST', NULL, 'TEST', NULL, NULL, NULL, NULL, NULL, NULL),
(2, 'zakaria', 'iwebiapp@gmail.com', '123456789', 'iwebiapp', '$2b$10$t8q0XuYJGMxjgvKQ7zh9ce.lzZeLtNhJVbUELG4CppMCBJRH0A3Sm', 'supplier', 'active', '2026-03-05 13:17:06', 'test', NULL, 'test', NULL, NULL, NULL, NULL, NULL, NULL),
(3, 'za fa', 'iwa@hhh.com', '876546666666666', 'user', '$2b$10$9pHxbxSNk6r.hb8/glmvTu5zqGbDGVh.iko4iKrYTrI/BTu2WOqIS', 'user', '', '2026-03-05 16:57:09', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(5, 'zakaria', 'iwebiap@gmail.com', '567892378', 'XFARIO', '$2b$10$r6PoS92D6DSOwSNrS7e3e.edg4DM6Ha3BwTE570As7tv8yK5EsUbW', 'user', '', '2026-03-05 22:45:53', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(6, 'zakaria', 'test@gmail.com', '123467', 'test', '$2b$10$eh2w.pRTzdaI3xScsUc./.nSFCuXPJdlnoN2kCtAnXfD2C3DVhazK', 'supplier', 'active', '2026-03-05 22:54:19', 'RETEST', '65434444443', 'grains', NULL, NULL, NULL, NULL, NULL, NULL),
(7, 'TEST', 'test@GOL.HHH', '123467888', 'user', '$2b$10$GBK.UnpJYmG8rQMXpRnO8eySOQrdK/b5QvearDp85feetICfOeVLu', 'importer', 'active', '2026-03-05 22:56:00', NULL, NULL, NULL, 'FFDF', '5656565', 'mexico', NULL, NULL, NULL),
(8, 'xfar', 'zaza@ggg.com', '98765438765', 'zaza@ggg.com', '$2b$10$ofjBKvgQCketxzcW6bE.MuVsweVH0TnSsnhka6BxRRrfg1TZCPUpC', 'admin', 'active', '2026-03-05 23:09:16', 'NGF', '87654', 'grains', NULL, NULL, NULL, NULL, NULL, NULL),
(9, 'zakaria farouki', 'farouki.eemssail@gmai.com', '234567890', 'farouki.eemail@gmai.com', '$2b$10$XLncaa3EGqaAi7tnsm2t2e3oibrqb.wvRViMqY4kr7M8.d84iYcEK', 'importer', 'suspended', '2026-03-07 02:50:45', 'test', '32323131', 'vegetables', 'eemssail', NULL, 'morocco', NULL, NULL, '1773422713338-1350108-102_page-0001 (1).jpg'),
(10, 'kigt jilali', 'zakaria@email.com', '123456734567', 'mohamed@email.com', '$2b$10$VcdPxXqC2EgJzlCE1Ec//OYUTY3gzuiTyWDlI6ziFy42eadgJ0wAm', 'importer', 'active', '2026-03-07 11:20:16', NULL, NULL, NULL, 'test', '323456FGH', 'brazil', NULL, NULL, NULL),
(12, 'SSSSSSS', 'mohamed.farouki.email@gmail.com', '444444444', 'mohamed.farouki.email@gmail.com', '$2b$10$g5Zxhp9e6MYMh6cP8C2mz.Yt9UMAFqrcCPnz.TmJubPbhGHWyyDt2', 'importer', 'active', '2026-03-08 23:13:39', 'test', NULL, NULL, 'sarl imagination food ', 'mohamed.farouki.email@gmail.com', 'test', NULL, NULL, NULL),
(13, 'mohamed.farouki.emSail@gmail.com', 'mohamed.farouki.emSail@gmail.com', '44444444444444', 'mohamed.farouki.emDail@gmail.com', '$2b$10$eGawFp23kuVffUq/Np9eEeEgjgnyFXz2pLLBdhrneINUkJ8wo5Isq', 'supplier', 'active', '2026-03-08 23:24:39', 'testd', 'test', 'test', 'DDDDD', 'DE44444', 'india', 'dddddd', NULL, NULL),
(14, 'zakat', 'iwebiaSp@gmasil.com', '2222', 'iwebiSap@gmasil.com', '$2b$10$RVlBmZAh0..q9fej5UUwQOeWv.0hJdySng.pHLj0jzrWJHH.zGg2.', 'supplier', 'active', '2026-03-08 23:27:31', NULL, NULL, NULL, 'iwebiap@gmasil.com', 'iwebiap@gmasil.com', 'china', NULL, NULL, NULL),
(15, 'Test Supplier', 'supplier@example.com', '+310000000', 'supplier1', 'hashed', 'supplier', 'active', '2026-03-09 12:27:34', 'Fresh Farms Ltd.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(16, 'Demo Importer', 'importer@example.com', '+312222222', 'importer1', 'hashed', 'importer', 'active', '2026-03-09 12:27:34', 'Global Foods Import Ltd.', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(17, 'Admin', 'admin@example.com', '+313333333', 'admin', 'hashed', 'admin', 'active', '2026-03-09 12:27:34', 'Platform Admin', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(18, 'mohamed.farouki@gmail.com', 'mohamed.farouki@gmail.com', '3333333', 'mohamed.farouki@gmail.com', '$2b$10$eYsR7w7ktx.lXxpi/5ZFKuYJ9vZcjkJK4bQgf9w1eNKpGktBecUQW', 'supplier', 'active', '2026-03-10 12:37:08', 'mohamed.farouki.emDail@gmail.com', 'mohamed.farouki.emDail@gmail.com', 'grains', NULL, NULL, NULL, NULL, NULL, NULL),
(19, 'mored', 'supplier@gmail.com', '010664485472', 'bahey', '$2b$10$D80BIH3WSBjJldCLspU4uOEXof68F/hHiIc.UW6q0yMv069RJZiaK', 'supplier', 'active', '2026-03-12 19:57:52', 'amazon', '1231', 'vegetables', NULL, NULL, NULL, NULL, NULL, NULL),
(20, 'zaza', 'importer@gmail.com', '01066448547', 'mostafa', '$2b$10$XtXis.PgSOUmc7fmku14h.wZRXZ45IZR6KdJISnPoNUOvBavjAm4O', 'importer', 'active', '2026-03-12 20:07:50', NULL, NULL, NULL, 'Oracle', '123', 'thailand', NULL, NULL, NULL),
(21, 'test', 'test123@gmail.com', '01066448547', 'test123', '$2b$10$HKgplNNM/mudlqUnjvQGH.UgZPXIDBgyMwuJffwtOQq5jCb8wPKaC', 'supplier', 'active', '2026-04-08 19:03:04', 'amazon', '1231', 'vegetables', NULL, NULL, NULL, NULL, NULL, NULL),
(22, 'testImporter', 'testImporter@gmail.com', '01066448547', 'testImporter', '$2b$10$fy4T66JrzJ1gErPU3OZTheXmPFs1WMNePOnQGwMXuohX60Hpa9xua', 'importer', 'active', '2026-04-08 19:12:35', NULL, NULL, NULL, 'amazon', '123', 'thailand', NULL, NULL, NULL),
(23, 'suppo', 'bahaa.elkady01@gmail.com', '01066448547', 'testimporter2', '$2b$10$pNIY1zswlBVN7gYzAyhdcOuHZGHTns3DrcCQMmQiiADYDW/.qoSJO', 'importer', 'active', '2026-04-09 12:17:07', NULL, NULL, NULL, 'Oracle', '123', 'mexico', NULL, NULL, NULL),
(24, 'mostafa abbady', 'mostafaabbady@gmail.com', '01066448547', 'mostafa abbady', '$2b$10$vnlcGUL85Otffd9puvwedOETzLBx.ubZfyrz78vjZ/Oj/MxCcgtXK', 'supplier', 'active', '2026-04-12 18:19:10', 'souq', '1312', 'fruits', NULL, NULL, NULL, NULL, NULL, NULL),
(25, 'ahmed hossam', 'Saif_onelogic@gmail.com', '01013129642', 'ahmed hossam', '$2b$10$xOopxTD1ZSfeWMe5YBqnvuIyXiAyTIt8PlNoSbTCZOseD0KU11y1S', 'supplier', 'active', '2026-04-12 19:40:43', 'amazon', '123333', 'beverages', NULL, NULL, NULL, NULL, NULL, NULL),
(26, 'ahmed hossam', 'ahmed hossam importer', '010111111111', 'ahmed hossam importer', '$2b$10$8fGFZ5KJ.VCVhP4DOnyGnOLBYfhgf0VD3zv2cfrFM1t7yoBVuXM7e', 'importer', 'active', '2026-04-12 20:10:19', NULL, NULL, NULL, 'panda', '10000', 'usa', NULL, NULL, 'importer-documents/1776024701589-Screenshot-2026-03-31-213615.png'),
(27, 'ahmed hossam', 'ahmed hossam importer2', '010111111111', 'ahmed hossam importer2', '$2b$10$XqmZIT79Qxze98kC6GWHN.GY5x6XtIpk.F6DNbt2OIJARTpM.IfAq', 'importer', 'active', '2026-04-12 20:23:08', NULL, NULL, NULL, 'asdasdas', '1000011', 'mexico', NULL, NULL, 'importer-documents/1776025408994-Screenshot-2026-03-31-213615.png');

-- --------------------------------------------------------

--
-- Table structure for table `users_dup_backup`
--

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

--
-- Dumping data for table `users_dup_backup`
--

INSERT INTO `users_dup_backup` (`id`, `name`, `email`, `phone`, `username`, `password`, `role`, `status`, `created_at`, `businessName`, `businessRegistrationNumber`, `productCategory`, `companyName`, `importLicenseNumber`, `countriesOfInterest`) VALUES
(3, 'za fa', 'iwa@hhh.com', '876546666666666', 'user', '$2b$10$9pHxbxSNk6r.hb8/glmvTu5zqGbDGVh.iko4iKrYTrI/BTu2WOqIS', 'user', '', '2026-03-05 16:57:09', NULL, NULL, NULL, NULL, NULL, NULL),
(4, 'za fa', 'iwa@hhh.com', '876546666666666', 'user', '$2b$10$vbByL7rx.ZrqkCFb/5ItTO0ClYE70QqKne6WNIHaLAWWcrVN3iGbC', 'user', '', '2026-03-05 16:58:24', NULL, NULL, NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `watchlist`
--

CREATE TABLE `watchlist` (
  `id` int(11) NOT NULL,
  `auction_id` int(11) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `watchlist`
--

INSERT INTO `watchlist` (`id`, `auction_id`, `user_id`, `created_at`) VALUES
(1, 1, 2, '2026-03-09 12:27:34'),
(2, 2, 2, '2026-03-09 12:27:34'),
(3, 4, 13, '2026-03-09 12:38:31'),
(4, 5, 13, '2026-03-09 12:38:45'),
(5, 4, 9, '2026-03-09 13:11:49'),
(6, 5, 12, '2026-03-10 00:18:53'),
(7, 4, 12, '2026-03-10 12:06:54'),
(8, 7, 12, '2026-03-11 11:48:12'),
(9, 7, 13, '2026-03-12 14:15:08'),
(10, 8, 20, '2026-03-12 20:29:16'),
(11, 4, 20, '2026-03-12 20:50:12'),
(12, 7, 9, '2026-03-13 14:01:40'),
(13, 7, 18, '2026-03-13 18:06:02'),
(14, 9, 18, '2026-03-13 18:15:40'),
(15, 4, 18, '2026-03-13 18:18:28'),
(16, 11, 22, '2026-04-09 12:06:47');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `auctions`
--
ALTER TABLE `auctions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `product_id` (`product_id`),
  ADD KEY `supplier_id` (`supplier_id`);

--
-- Indexes for table `bids`
--
ALTER TABLE `bids`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_auction_amount` (`auction_id`,`amount` DESC),
  ADD KEY `idx_user_id` (`user_id`);

--
-- Indexes for table `carts`
--
ALTER TABLE `carts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `cart_id` (`cart_id`);

--
-- Indexes for table `importer_documents`
--
ALTER TABLE `importer_documents`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_importer_doc` (`importer_id`,`type`);

--
-- Indexes for table `invoices`
--
ALTER TABLE `invoices`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_sender` (`sender_id`),
  ADD KEY `idx_receiver` (`receiver_id`),
  ADD KEY `idx_convo` (`sender_id`,`receiver_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `buyer_idx` (`buyer_id`),
  ADD KEY `auction_idx` (`auction_id`),
  ADD KEY `product_idx` (`product_id`);

--
-- Indexes for table `order_tracking_events`
--
ALTER TABLE `order_tracking_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_order` (`order_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`);
ALTER TABLE `products` ADD FULLTEXT KEY `ft_products_title_desc` (`title`,`description`);

--
-- Indexes for table `quotes`
--
ALTER TABLE `quotes`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `ratings`
--
ALTER TABLE `ratings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_rating` (`rater_id`,`rated_id`,`order_id`),
  ADD KEY `rated_id` (`rated_id`);

--
-- Indexes for table `supplier_documents`
--
ALTER TABLE `supplier_documents`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_supplier_doc` (`supplier_id`,`type`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `watchlist`
--
ALTER TABLE `watchlist`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_watch_user_auction` (`user_id`,`auction_id`),
  ADD KEY `auction_id` (`auction_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `auctions`
--
ALTER TABLE `auctions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `bids`
--
ALTER TABLE `bids`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=46;

--
-- AUTO_INCREMENT for table `carts`
--
ALTER TABLE `carts`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `importer_documents`
--
ALTER TABLE `importer_documents`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `invoices`
--
ALTER TABLE `invoices`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `messages`
--
ALTER TABLE `messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `order_tracking_events`
--
ALTER TABLE `order_tracking_events`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT for table `quotes`
--
ALTER TABLE `quotes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `ratings`
--
ALTER TABLE `ratings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_documents`
--
ALTER TABLE `supplier_documents`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT for table `watchlist`
--
ALTER TABLE `watchlist`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `auctions`
--
ALTER TABLE `auctions`
  ADD CONSTRAINT `auctions_fk_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `auctions_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `bids`
--
ALTER TABLE `bids`
  ADD CONSTRAINT `bids_ibfk_1` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`),
  ADD CONSTRAINT `bids_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `messages_ibfk_1` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `messages_ibfk_2` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_fk_auction` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_fk_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_fk_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `order_tracking_events`
--
ALTER TABLE `order_tracking_events`
  ADD CONSTRAINT `order_tracking_events_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ratings`
--
ALTER TABLE `ratings`
  ADD CONSTRAINT `ratings_ibfk_1` FOREIGN KEY (`rater_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ratings_ibfk_2` FOREIGN KEY (`rated_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `watchlist`
--
ALTER TABLE `watchlist`
  ADD CONSTRAINT `watchlist_ibfk_1` FOREIGN KEY (`auction_id`) REFERENCES `auctions` (`id`),
  ADD CONSTRAINT `watchlist_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
