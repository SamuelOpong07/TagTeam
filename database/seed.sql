-- TagTeam Seed Data (Lesson 17: MySQL Intro)
USE tagteam;

INSERT INTO projects (id, name, client_name, base_end_date)
VALUES (1, 'Oakridge Office Buildout', 'Oakridge Holdings Ltd.', '2027-02-12')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO phases (project_id, code, title, description, sort_order) VALUES
(1, 'Phase 1', 'Phase 1: Scope & Site Preparation', 'Permits, baseline measurements, demolition, and safety setup.', 1),
(1, 'Phase 2', 'Phase 2: Structural & MEP Rough-In', 'Electrical conduits, panel inspection, HVAC ducting, and plumbing rough-in.', 2),
(1, 'Phase 3', 'Phase 3: Interior Finishes & Fixtures', 'Drywall, acoustic partitions, lighting, flooring, and paint.', 3),
(1, 'Phase 4', 'Phase 4: Final QA & Client Handover', 'Punch-list walkthrough, client sign-off, and final documentation.', 4);

INSERT INTO team_members (project_id, name, role, email, access_role) VALUES
(1, 'Samuel A.', 'Project Lead', 'samuel@tagteam.local', 'lead'),
(1, 'Marcus O.', 'Electrical Lead', 'marcus@tagteam.local', 'member'),
(1, 'Daniel K.', 'HVAC & Mechanical', 'daniel@tagteam.local', 'member'),
(1, 'Grace M.', 'Interior Finishes', 'grace@tagteam.local', 'member'),
(1, 'Oakridge Client', 'Client Representative', 'client@oakridge.local', 'client')
ON DUPLICATE KEY UPDATE role = VALUES(role);

INSERT INTO scope_docs (project_id, title, phase_code, target_date, notes, status, uploaded_at) VALUES
(1, 'Master_Scope_of_Work_v2.pdf', 'Phase 1', '2026-11-12', 'Covers all 4 project phases', 'Approved', '2026-11-05'),
(1, 'MEP_Drawings_RevB.pdf', 'Phase 2', '2026-12-22', 'Phase 2 Electrical & HVAC specs', 'Active', '2026-11-28'),
(1, 'Interior_Finishes_Schedule.docx', 'Phase 3', '2027-01-20', 'Phase 3 Materials & Fixtures', 'Pending Review', '2026-12-10');

INSERT INTO tasks (id, project_id, title, owner_name, phase_code, priority, due_date, progress, blocker) VALUES
(1, 1, 'Site survey & baseline scope sign-off', 'Samuel A.', 'Phase 1', 'Normal', '2026-11-12', 100, ''),
(2, 1, 'Electrical panel inspection sign-off', 'Marcus O.', 'Phase 2', 'Critical', '2026-12-18', 80, 'Awaiting inspector slot tomorrow morning.'),
(3, 1, 'Finalize HVAC ducting layout revision', 'Daniel K.', 'Phase 2', 'High', '2026-12-20', 60, 'Waiting on revised north-wing clearance.'),
(4, 1, 'Partition framing & acoustic insulation', 'Grace M.', 'Phase 3', 'Normal', '2027-01-06', 35, ''),
(5, 1, 'Final QA punch-list & client handover', 'Samuel A.', 'Phase 4', 'Normal', '2027-02-12', 0, '')
ON DUPLICATE KEY UPDATE progress = VALUES(progress);

INSERT INTO daily_reports (project_id, task_id, member_name, report_date, progress, impact_days, work_done, blockers) VALUES
(1, 2, 'Marcus O.', '2026-12-16', 80, 1, 'Completed panel labeling and circuit continuity checks.', 'Awaiting inspector slot tomorrow morning.'),
(1, 3, 'Daniel K.', '2026-12-16', 60, 1, 'Updated north-wing clearance drawings.', 'Pending structural engineer sign-off.'),
(1, 4, 'Grace M.', '2026-12-16', 35, 0, 'East-side framing complete, on schedule.', '');

INSERT INTO client_feedback (project_id, topic, message, reply, status, created_at) VALUES
(1, 'HVAC Schedule Adjustment', 'Will the +2 day HVAC adjustment affect our February handover?', 'No major impact — interior finishes start in parallel on Monday.', 'Answered', '2026-12-16'),
(1, 'Acoustic Partition Sample', 'Can we review the acoustic partition material sample before installation?', 'Assigned to Grace M. for Friday walkthrough.', 'Open', '2026-12-17');
