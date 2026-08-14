-- Preserve usable development data while removing records that cannot have a
-- valid owner under the secured model.
DELETE FROM `layouts` WHERE `userId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
DELETE FROM `tracks` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
DELETE FROM `blocks` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
DELETE FROM `signals` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
DELETE FROM `points` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
DELETE FROM `routes` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
DELETE FROM `locos` WHERE `layoutId` NOT IN (SELECT `id` FROM `layouts`);--> statement-breakpoint
UPDATE `tracks` t LEFT JOIN `blocks` b ON b.`id` = t.`blockId` AND b.`layoutId` = t.`layoutId` SET t.`blockId` = NULL WHERE t.`blockId` IS NOT NULL AND b.`id` IS NULL;--> statement-breakpoint
UPDATE `signals` s LEFT JOIN `blocks` b ON b.`id` = s.`protectsBlockId` AND b.`layoutId` = s.`layoutId` SET s.`protectsBlockId` = NULL WHERE s.`protectsBlockId` IS NOT NULL AND b.`id` IS NULL;--> statement-breakpoint
UPDATE `locos` l LEFT JOIN `blocks` b ON b.`id` = l.`dcBlockId` AND b.`layoutId` = l.`layoutId` SET l.`dcBlockId` = NULL WHERE l.`dcBlockId` IS NOT NULL AND b.`id` IS NULL;--> statement-breakpoint
UPDATE `locos` l LEFT JOIN `blocks` b ON b.`id` = l.`currentBlockId` AND b.`layoutId` = l.`layoutId` SET l.`currentBlockId` = NULL WHERE l.`currentBlockId` IS NOT NULL AND b.`id` IS NULL;--> statement-breakpoint

ALTER TABLE `layouts` ADD CONSTRAINT `layouts_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `tracks` ADD CONSTRAINT `tracks_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `tracks` ADD CONSTRAINT `tracks_blockId_blocks_id_fk` FOREIGN KEY (`blockId`) REFERENCES `blocks`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `blocks` ADD CONSTRAINT `blocks_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `signals` ADD CONSTRAINT `signals_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `signals` ADD CONSTRAINT `signals_protectsBlockId_blocks_id_fk` FOREIGN KEY (`protectsBlockId`) REFERENCES `blocks`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `points` ADD CONSTRAINT `points_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `routes` ADD CONSTRAINT `routes_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `locos` ADD CONSTRAINT `locos_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `locos` ADD CONSTRAINT `locos_dcBlockId_blocks_id_fk` FOREIGN KEY (`dcBlockId`) REFERENCES `blocks`(`id`) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `locos` ADD CONSTRAINT `locos_currentBlockId_blocks_id_fk` FOREIGN KEY (`currentBlockId`) REFERENCES `blocks`(`id`) ON DELETE SET NULL;--> statement-breakpoint

CREATE INDEX `layouts_user_idx` ON `layouts` (`userId`);--> statement-breakpoint
CREATE INDEX `tracks_layout_idx` ON `tracks` (`layoutId`);--> statement-breakpoint
CREATE INDEX `tracks_block_idx` ON `tracks` (`blockId`);--> statement-breakpoint
CREATE INDEX `blocks_layout_idx` ON `blocks` (`layoutId`);--> statement-breakpoint
CREATE INDEX `signals_layout_idx` ON `signals` (`layoutId`);--> statement-breakpoint
CREATE INDEX `signals_block_idx` ON `signals` (`protectsBlockId`);--> statement-breakpoint
CREATE INDEX `points_layout_idx` ON `points` (`layoutId`);--> statement-breakpoint
CREATE INDEX `routes_layout_idx` ON `routes` (`layoutId`);--> statement-breakpoint
CREATE INDEX `locos_layout_idx` ON `locos` (`layoutId`);--> statement-breakpoint
CREATE INDEX `locos_dcc_address_idx` ON `locos` (`layoutId`, `dccAddress`);--> statement-breakpoint

CREATE TABLE `block_operational_states` (
  `blockId` int NOT NULL,
  `occupancy` enum('clear','occupied','unknown','stale','fault') NOT NULL DEFAULT 'unknown',
  `quality` enum('unknown','current','stale','fault','disconnected') NOT NULL DEFAULT 'unknown',
  `observedAt` timestamp NULL,
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `block_operational_states_blockId` PRIMARY KEY (`blockId`),
  CONSTRAINT `block_operational_states_blockId_blocks_id_fk` FOREIGN KEY (`blockId`) REFERENCES `blocks`(`id`) ON DELETE CASCADE
);--> statement-breakpoint
CREATE TABLE `point_operational_states` (
  `pointId` int NOT NULL,
  `commandedPosition` enum('normal','reverse'),
  `observedCondition` enum('normal','reverse','moving','unknown','unproved','fault') NOT NULL DEFAULT 'unknown',
  `quality` enum('unknown','current','stale','fault','disconnected') NOT NULL DEFAULT 'unknown',
  `observedAt` timestamp NULL,
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `point_operational_states_pointId` PRIMARY KEY (`pointId`),
  CONSTRAINT `point_operational_states_pointId_points_id_fk` FOREIGN KEY (`pointId`) REFERENCES `points`(`id`) ON DELETE CASCADE
);--> statement-breakpoint
CREATE TABLE `signal_operational_states` (
  `signalId` int NOT NULL,
  `requestedAspect` enum('red','yellow','double_yellow','green') NOT NULL DEFAULT 'red',
  `observedAspect` enum('red','yellow','double_yellow','green','unknown','fault') NOT NULL DEFAULT 'unknown',
  `quality` enum('unknown','current','stale','fault','disconnected') NOT NULL DEFAULT 'unknown',
  `observedAt` timestamp NULL,
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `signal_operational_states_signalId` PRIMARY KEY (`signalId`),
  CONSTRAINT `signal_operational_states_signalId_signals_id_fk` FOREIGN KEY (`signalId`) REFERENCES `signals`(`id`) ON DELETE CASCADE
);--> statement-breakpoint
CREATE TABLE `route_operational_states` (
  `routeId` int NOT NULL,
  `condition` enum('unset','setting','set','locked','occupied','releasing','fault') NOT NULL DEFAULT 'unset',
  `quality` enum('unknown','current','stale','fault','disconnected') NOT NULL DEFAULT 'unknown',
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `route_operational_states_routeId` PRIMARY KEY (`routeId`),
  CONSTRAINT `route_operational_states_routeId_routes_id_fk` FOREIGN KEY (`routeId`) REFERENCES `routes`(`id`) ON DELETE CASCADE
);--> statement-breakpoint
CREATE TABLE `locomotive_operational_states` (
  `locomotiveId` int NOT NULL,
  `commandedSpeed` int NOT NULL DEFAULT 0,
  `commandedDirection` enum('forward','reverse') NOT NULL DEFAULT 'forward',
  `observedSpeed` int,
  `quality` enum('unknown','current','stale','fault','disconnected') NOT NULL DEFAULT 'unknown',
  `observedAt` timestamp NULL,
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `locomotive_operational_states_locomotiveId` PRIMARY KEY (`locomotiveId`),
  CONSTRAINT `locomotive_operational_states_locomotiveId_locos_id_fk` FOREIGN KEY (`locomotiveId`) REFERENCES `locos`(`id`) ON DELETE CASCADE
);--> statement-breakpoint
CREATE TABLE `hardware_connections` (
  `id` int AUTO_INCREMENT NOT NULL,
  `layoutId` int NOT NULL,
  `driverType` varchar(64) NOT NULL,
  `state` enum('connected','degraded','disconnected','fault') NOT NULL DEFAULT 'disconnected',
  `lastSeenAt` timestamp NULL,
  `detail` text,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `hardware_connections_id` PRIMARY KEY (`id`),
  CONSTRAINT `hardware_connections_layoutId_layouts_id_fk` FOREIGN KEY (`layoutId`) REFERENCES `layouts`(`id`) ON DELETE CASCADE,
  CONSTRAINT `hardware_connections_layout_driver_uidx` UNIQUE (`layoutId`,`driverType`)
);--> statement-breakpoint
CREATE INDEX `hardware_connections_layout_idx` ON `hardware_connections` (`layoutId`);
