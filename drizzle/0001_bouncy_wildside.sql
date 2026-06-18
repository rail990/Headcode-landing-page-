CREATE TABLE `beta_signups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`layoutType` enum('dc','dcc','hybrid') NOT NULL,
	`hardware` text,
	`experienceLevel` enum('beginner','intermediate','advanced') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `beta_signups_id` PRIMARY KEY(`id`)
);
