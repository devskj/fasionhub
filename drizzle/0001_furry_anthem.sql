CREATE TABLE `customer_inquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referenceCode` varchar(32) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(200) NOT NULL,
	`topic` enum('sizing','private_appointment','press','pickup_support','general') NOT NULL,
	`studioSlug` varchar(64),
	`productHandle` varchar(120),
	`preferredDate` varchar(32),
	`message` text NOT NULL,
	`status` enum('new','scheduled','resolved') NOT NULL DEFAULT 'new',
	`internalNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customer_inquiries_id` PRIMARY KEY(`id`),
	CONSTRAINT `customer_inquiries_referenceCode_unique` UNIQUE(`referenceCode`)
);
--> statement-breakpoint
CREATE TABLE `editorial_pages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(96) NOT NULL,
	`kind` enum('lookbook','merchandising_config') NOT NULL,
	`title` varchar(200) NOT NULL,
	`subtitle` varchar(300),
	`season` varchar(64),
	`excerpt` text,
	`bodyMarkdown` text NOT NULL,
	`heroImageUrl` varchar(512),
	`featuredProductHandlesJson` text,
	`configJson` text,
	`published` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`publishedAt` timestamp DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `editorial_pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `editorial_pages_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `rate_limit_buckets` (
	`bucketKey` varchar(191) NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	`resetAt` timestamp NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rate_limit_buckets_bucketKey` PRIMARY KEY(`bucketKey`)
);
--> statement-breakpoint
CREATE TABLE `studio_locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(64) NOT NULL,
	`code` varchar(16) NOT NULL,
	`name` varchar(120) NOT NULL,
	`city` varchar(80) NOT NULL,
	`country` varchar(80) NOT NULL,
	`addressLine` varchar(255) NOT NULL,
	`postalCode` varchar(32) NOT NULL,
	`timezone` varchar(64) NOT NULL,
	`phone` varchar(64) NOT NULL,
	`email` varchar(160) NOT NULL,
	`pickupLeadTime` varchar(80) NOT NULL,
	`servicesJson` text NOT NULL,
	`weeklyHoursJson` text NOT NULL,
	`statusOverride` enum('auto','force_open','force_closed') NOT NULL DEFAULT 'auto',
	`overrideNote` varchar(255),
	`imageUrl` varchar(512) NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `studio_locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `studio_locations_slug_unique` UNIQUE(`slug`)
);
