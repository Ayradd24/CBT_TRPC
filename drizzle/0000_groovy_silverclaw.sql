CREATE TABLE `app_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`brand_name` varchar(120) NOT NULL DEFAULT '(Nama & Logo)',
	`logo_text` varchar(16) NOT NULL DEFAULT 'N',
	`logo_image_url` mediumtext NOT NULL,
	`updated_by_id` int,
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `app_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attempt_answers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`attempt_id` int NOT NULL,
	`question_id` int NOT NULL,
	`selected_key` varchar(255) NOT NULL DEFAULT '',
	`is_correct` boolean NOT NULL DEFAULT false,
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `attempt_answers_id` PRIMARY KEY(`id`),
	CONSTRAINT `attempt_answers_attempt_question_idx` UNIQUE(`attempt_id`,`question_id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actor_id` int,
	`actor_name` varchar(191) NOT NULL,
	`actor_username` varchar(120) NOT NULL,
	`actor_role` varchar(32) NOT NULL,
	`action` varchar(64) NOT NULL,
	`target_type` varchar(32) NOT NULL,
	`target_id` int,
	`summary` text NOT NULL,
	`metadata_json` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `class_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`class_id` int NOT NULL,
	`package_id` int NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'terjadwal',
	`starts_at` datetime(3) NOT NULL,
	`ends_at` datetime(3) NOT NULL,
	`duration_minutes` int NOT NULL DEFAULT 90,
	`passing_score` int NOT NULL DEFAULT 75,
	`shuffle_questions` boolean NOT NULL DEFAULT true,
	`shuffle_options` boolean NOT NULL DEFAULT true,
	`show_score_immediately` boolean NOT NULL DEFAULT false,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `class_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `class_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`class_id` int NOT NULL,
	`user_id` int NOT NULL,
	`joined_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `class_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `class_members_unique_idx` UNIQUE(`class_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `classes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(32) NOT NULL,
	`name` varchar(191) NOT NULL,
	`category` varchar(120) NOT NULL DEFAULT 'SMA / Olimpiade',
	`supervisor_name` varchar(191) NOT NULL DEFAULT 'Admin',
	`description` text NOT NULL,
	`max_participants` int NOT NULL DEFAULT 60,
	`status` varchar(32) NOT NULL DEFAULT 'terjadwal',
	`created_by_id` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `classes_id` PRIMARY KEY(`id`),
	CONSTRAINT `classes_code_idx` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `exam_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assignment_id` int NOT NULL,
	`user_id` int NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'in_progress',
	`started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`expires_at` datetime(3) NOT NULL,
	`submitted_at` datetime(3),
	`score` int,
	`correct_count` int NOT NULL DEFAULT 0,
	`wrong_count` int NOT NULL DEFAULT 0,
	`unanswered_count` int NOT NULL DEFAULT 0,
	`answered_count` int NOT NULL DEFAULT 0,
	`tab_switch_count` int NOT NULL DEFAULT 0,
	`question_order_json` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `exam_attempts_id` PRIMARY KEY(`id`),
	CONSTRAINT `exam_attempts_assignment_user_idx` UNIQUE(`assignment_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `question_packages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(191) NOT NULL,
	`subject` varchar(120) NOT NULL DEFAULT 'Matematika',
	`status` varchar(32) NOT NULL DEFAULT 'siap',
	`default_duration_minutes` int NOT NULL DEFAULT 90,
	`passing_score` int NOT NULL DEFAULT 75,
	`instructions` text NOT NULL,
	`shuffle_questions_default` boolean NOT NULL DEFAULT true,
	`created_by_id` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `question_packages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`package_id` int NOT NULL,
	`order_no` int NOT NULL DEFAULT 1,
	`type` varchar(32) NOT NULL DEFAULT 'multiple_choice',
	`difficulty` varchar(32) NOT NULL DEFAULT 'sedang',
	`points_x10` int NOT NULL DEFAULT 25,
	`prompt` text NOT NULL,
	`options_json` json NOT NULL,
	`correct_key` varchar(255) NOT NULL,
	`explanation` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(191) NOT NULL,
	`username` varchar(120) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` varchar(32) NOT NULL DEFAULT 'peserta',
	`is_active` boolean NOT NULL DEFAULT true,
	`institution` varchar(191) NOT NULL DEFAULT '',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_idx` UNIQUE(`username`)
);
--> statement-breakpoint
ALTER TABLE `app_settings` ADD CONSTRAINT `app_settings_updated_by_id_users_id_fk` FOREIGN KEY (`updated_by_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_attempt_id_exam_attempts_id_fk` FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actor_id_users_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_assignments` ADD CONSTRAINT `class_assignments_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_assignments` ADD CONSTRAINT `class_assignments_package_id_question_packages_id_fk` FOREIGN KEY (`package_id`) REFERENCES `question_packages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_members` ADD CONSTRAINT `class_members_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_members` ADD CONSTRAINT `class_members_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_created_by_id_users_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_attempts` ADD CONSTRAINT `exam_attempts_assignment_id_class_assignments_id_fk` FOREIGN KEY (`assignment_id`) REFERENCES `class_assignments`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_attempts` ADD CONSTRAINT `exam_attempts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_packages` ADD CONSTRAINT `question_packages_created_by_id_users_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `questions` ADD CONSTRAINT `questions_package_id_question_packages_id_fk` FOREIGN KEY (`package_id`) REFERENCES `question_packages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `audit_logs_action_idx` ON `audit_logs` (`action`);--> statement-breakpoint
CREATE INDEX `class_assignments_class_status_idx` ON `class_assignments` (`class_id`,`status`);--> statement-breakpoint
CREATE INDEX `class_assignments_package_idx` ON `class_assignments` (`package_id`);--> statement-breakpoint
CREATE INDEX `class_members_user_idx` ON `class_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `classes_status_idx` ON `classes` (`status`);--> statement-breakpoint
CREATE INDEX `exam_attempts_assignment_status_idx` ON `exam_attempts` (`assignment_id`,`status`);--> statement-breakpoint
CREATE INDEX `exam_attempts_user_status_idx` ON `exam_attempts` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `question_packages_status_idx` ON `question_packages` (`status`);--> statement-breakpoint
CREATE INDEX `questions_package_order_idx` ON `questions` (`package_id`,`order_no`);