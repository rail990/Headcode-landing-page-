CREATE TABLE `blocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`detectionMethod` enum('current_sensing','ir_sensor','reed_switch','manual','none') DEFAULT 'none',
	`state` enum('clear','occupied','reserved','fault') DEFAULT 'clear',
	`speedLimit` int DEFAULT 0,
	`brakingDistance` int DEFAULT 2,
	`allowShuntOverride` boolean DEFAULT false,
	`labelX` float,
	`labelY` float,
	`color` varchar(7) DEFAULT '#10b981',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `blocks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `layouts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`mode` enum('dc','dcc','hybrid') NOT NULL,
	`gauge` varchar(20) DEFAULT 'N',
	`canvasState` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `layouts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`dccAddress` int,
	`dcBlockId` int,
	`mode` enum('dcc','dc') NOT NULL,
	`maxSpeed` int DEFAULT 128,
	`currentSpeed` int DEFAULT 0,
	`direction` enum('forward','reverse') DEFAULT 'forward',
	`currentBlockId` int,
	`manufacturer` varchar(100),
	`model` varchar(100),
	`imageUrl` text,
	`functions` json,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `locos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `points` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`position` enum('normal','reverse') DEFAULT 'normal',
	`x` float NOT NULL,
	`y` float NOT NULL,
	`rotation` float DEFAULT 0,
	`dccAddress` int,
	`gpioPin` int,
	`locked` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `points_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `routes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` text,
	`state` enum('unset','setting','set','locked') DEFAULT 'unset',
	`pointSequence` json,
	`signalSequence` json,
	`reservedBlocks` json,
	`color` varchar(7) DEFAULT '#3b82f6',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `routes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`type` enum('2_aspect','3_aspect','4_aspect','shunt') NOT NULL,
	`protectsBlockId` int,
	`aspect` enum('red','yellow','double_yellow','green') DEFAULT 'red',
	`x` float NOT NULL,
	`y` float NOT NULL,
	`rotation` float DEFAULT 0,
	`autoClear` boolean DEFAULT true,
	`dccAddress` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tracks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`layoutId` int NOT NULL,
	`type` enum('straight','curve','point_left','point_right','crossover','buffer') NOT NULL,
	`x` float NOT NULL,
	`y` float NOT NULL,
	`rotation` float DEFAULT 0,
	`blockId` int,
	`connections` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tracks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `subscriptionTier` enum('free','starter','hobbyist','enthusiast','hybrid','club') DEFAULT 'free' NOT NULL;