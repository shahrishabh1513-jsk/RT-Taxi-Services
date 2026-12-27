CREATE TABLE `drivers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`vehicle` text NOT NULL,
	`model` text NOT NULL,
	`plate` text NOT NULL,
	`state` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`saved` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rides` (
	`id` text PRIMARY KEY NOT NULL,
	`rider` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`origin` text NOT NULL,
	`destination` text NOT NULL,
	`notes` text NOT NULL,
	`vehicle` text NOT NULL,
	`pickup` integer NOT NULL,
	`km` real NOT NULL,
	`amount` integer NOT NULL,
	`payment` text NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	`driver` text,
	`person` text,
	`pin` text NOT NULL,
	`tries` integer DEFAULT 0 NOT NULL,
	`position` text,
	`rating` integer,
	`review` text
);
--> statement-breakpoint
CREATE INDEX `owner_time` ON `rides` (`rider`,`created`);--> statement-breakpoint
CREATE INDEX `driver_time` ON `rides` (`driver`,`created`);--> statement-breakpoint
CREATE INDEX `dispatch` ON `rides` (`status`,`vehicle`,`pickup`);--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`rider` text NOT NULL,
	`message` text NOT NULL,
	`reply` text,
	`created` integer NOT NULL
);
