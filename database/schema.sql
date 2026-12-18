-- TagTeam MySQL Schema (Lesson 17: MySQL Intro)
CREATE DATABASE IF NOT EXISTS tagteam
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tagteam;

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  client_name VARCHAR(150) NOT NULL,
  base_end_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS phases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  code VARCHAR(30) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS team_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE,
  password_hash VARCHAR(255) DEFAULT NULL,
  access_role ENUM('lead', 'member', 'client') NOT NULL DEFAULT 'member',
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS scope_docs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  phase_code VARCHAR(30) NOT NULL,
  target_date DATE DEFAULT NULL,
  file_path VARCHAR(255) DEFAULT NULL,
  notes TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  uploaded_at DATE NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  phase_code VARCHAR(30) NOT NULL,
  priority ENUM('Normal', 'High', 'Critical') NOT NULL DEFAULT 'Normal',
  due_date DATE NOT NULL,
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  blocker TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  task_id INT NOT NULL,
  member_name VARCHAR(100) NOT NULL,
  report_date DATE NOT NULL,
  progress TINYINT UNSIGNED NOT NULL,
  impact_days INT NOT NULL DEFAULT 0,
  work_done TEXT NOT NULL,
  blockers TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS client_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  topic VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  reply TEXT,
  status ENUM('Open', 'Answered') NOT NULL DEFAULT 'Open',
  created_at DATE NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
