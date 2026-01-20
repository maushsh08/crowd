CREATE TABLE `izakayas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`address` text NOT NULL,
	`phone` varchar(20),
	`latitude` decimal(10,7) NOT NULL,
	`longitude` decimal(10,7) NOT NULL,
	`totalSeats` int NOT NULL DEFAULT 20,
	`openingTime` varchar(5),
	`closingTime` varchar(5),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `izakayas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `seatAvailability` (
	`id` int AUTO_INCREMENT NOT NULL,
	`izakayaId` int NOT NULL,
	`availableSeats` int NOT NULL DEFAULT 0,
	`isFull` boolean NOT NULL DEFAULT false,
	`lastUpdatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `seatAvailability_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `staff` (
	`id` int AUTO_INCREMENT NOT NULL,
	`izakayaId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`pin` varchar(6) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staff_id` PRIMARY KEY(`id`)
);
