<?php
declare(strict_types=1);

require_once __DIR__ . '/Database.php';

// TagTeam Core Business Logic (Lessons 12-18: PHP Control Flow, OOP, Arrays, MySQL PDO)
class ProjectService
{
    private PDO $db;
    private int $projectId;

    public function __construct(int $projectId = 1)
    {
        $this->db = Database::connection();
        $this->projectId = $projectId;
    }

    public function getProjectState(): array
    {
        $projectStmt = $this->db->prepare('SELECT id, name, client_name, base_end_date FROM projects WHERE id = ?');
        $projectStmt->execute([$this->projectId]);
        $project = $projectStmt->fetch();

        if (!$project) {
            throw new RuntimeException('Project not found. Run database/setup.php first.');
        }

        $phasesStmt = $this->db->prepare(
            'SELECT code AS id, title, description AS `desc` FROM phases WHERE project_id = ? ORDER BY sort_order ASC'
        );
        $phasesStmt->execute([$this->projectId]);
        $phases = $phasesStmt->fetchAll();

        $teamStmt = $this->db->prepare(
            "SELECT name, role FROM team_members WHERE project_id = ? AND access_role <> 'client' ORDER BY id ASC"
        );
        $teamStmt->execute([$this->projectId]);
        $team = $teamStmt->fetchAll();

        $docsStmt = $this->db->prepare(
            'SELECT id, title, phase_code AS phase, target_date AS targetDate, file_path AS filePath, notes, status, uploaded_at AS uploadedAt
             FROM scope_docs WHERE project_id = ? ORDER BY id DESC'
        );
        $docsStmt->execute([$this->projectId]);
        $scopeDocs = $docsStmt->fetchAll();

        $tasksStmt = $this->db->prepare(
            'SELECT id, title, owner_name AS owner, phase_code AS phase, priority, due_date AS dueDate, progress, blocker
             FROM tasks WHERE project_id = ? ORDER BY due_date ASC, id ASC'
        );
        $tasksStmt->execute([$this->projectId]);
        $tasks = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['progress'] = (int) $row['progress'];
            $row['blocker'] = $row['blocker'] ?? '';
            return $row;
        }, $tasksStmt->fetchAll());

        $reportsStmt = $this->db->prepare(
            'SELECT r.id, r.member_name AS member, r.task_id AS taskId, t.title AS taskTitle,
                    r.report_date AS date, r.progress, r.impact_days AS impactDays,
                    r.work_done AS workDone, r.blockers
             FROM daily_reports r
             JOIN tasks t ON t.id = r.task_id
             WHERE r.project_id = ?
             ORDER BY r.report_date DESC, r.id DESC'
        );
        $reportsStmt->execute([$this->projectId]);
        $dailyReports = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['taskId'] = (int) $row['taskId'];
            $row['progress'] = (int) $row['progress'];
            $row['impactDays'] = (int) $row['impactDays'];
            $row['blockers'] = $row['blockers'] ?? '';
            return $row;
        }, $reportsStmt->fetchAll());

        $feedbackStmt = $this->db->prepare(
            'SELECT id, topic, message, reply, status, created_at AS createdAt
             FROM client_feedback WHERE project_id = ? ORDER BY id DESC'
        );
        $feedbackStmt->execute([$this->projectId]);
        $clientFeedback = $feedbackStmt->fetchAll();

        return [
            'project' => [
                'id' => (int) $project['id'],
                'name' => $project['name'],
                'clientName' => $project['client_name'],
                'baseEndDate' => $project['base_end_date'],
                'phases' => $phases,
            ],
            'team' => $team,
            'scopeDocs' => $scopeDocs,
            'tasks' => $tasks,
            'dailyReports' => $dailyReports,
            'clientFeedback' => $clientFeedback,
        ];
    }

    public function addScopeDoc(array $input, ?string $savedFilePath = null): array
    {
        $title = trim((string) ($input['title'] ?? ''));
        $phase = trim((string) ($input['phase'] ?? 'Phase 1'));
        $targetDate = trim((string) ($input['targetDate'] ?? '')) ?: null;
        $notes = trim((string) ($input['notes'] ?? 'Scope deliverable added.'));
        $uploadedAt = date('Y-m-d');

        if ($title === '') {
            throw new InvalidArgumentException('Document title is required.');
        }

        $stmt = $this->db->prepare(
            'INSERT INTO scope_docs (project_id, title, phase_code, target_date, file_path, notes, status, uploaded_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$this->projectId, $title, $phase, $targetDate, $savedFilePath, $notes, 'Active', $uploadedAt]);

        return [
            'id' => (int) $this->db->lastInsertId(),
            'title' => $title,
            'phase' => $phase,
            'targetDate' => $targetDate,
            'filePath' => $savedFilePath,
            'notes' => $notes,
            'status' => 'Active',
            'uploadedAt' => $uploadedAt,
        ];
    }

    public function addTask(array $input): array
    {
        $title = trim((string) ($input['title'] ?? ''));
        $owner = trim((string) ($input['owner'] ?? ''));
        $phase = trim((string) ($input['phase'] ?? 'Phase 2'));
        $priority = (string) ($input['priority'] ?? 'Normal');
        $dueDate = trim((string) ($input['dueDate'] ?? date('Y-m-d')));

        if ($title === '' || $owner === '') {
            throw new InvalidArgumentException('Task title and owner are required.');
        }

        if (!in_array($priority, ['Normal', 'High', 'Critical'], true)) {
            $priority = 'Normal';
        }

        $stmt = $this->db->prepare(
            'INSERT INTO tasks (project_id, title, owner_name, phase_code, priority, due_date, progress, blocker)
             VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
        );
        $stmt->execute([$this->projectId, $title, $owner, $phase, $priority, $dueDate, '']);

        return [
            'id' => (int) $this->db->lastInsertId(),
            'title' => $title,
            'owner' => $owner,
            'phase' => $phase,
            'priority' => $priority,
            'dueDate' => $dueDate,
            'progress' => 0,
            'blocker' => '',
        ];
    }

    public function submitDailyReport(array $input): array
    {
        $member = trim((string) ($input['member'] ?? ''));
        $taskId = (int) ($input['taskId'] ?? 0);
        $date = trim((string) ($input['date'] ?? date('Y-m-d')));
        $progress = max(0, min(100, (int) ($input['progress'] ?? 0)));
        $impactDays = (int) ($input['impactDays'] ?? 0);
        $workDone = trim((string) ($input['workDone'] ?? ''));
        $blockers = trim((string) ($input['blockers'] ?? ''));

        if ($member === '' || $taskId <= 0 || $workDone === '') {
            throw new InvalidArgumentException('Member, task, and work completed are required.');
        }

        $this->db->beginTransaction();
        try {
            $insert = $this->db->prepare(
                'INSERT INTO daily_reports (project_id, task_id, member_name, report_date, progress, impact_days, work_done, blockers)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $insert->execute([$this->projectId, $taskId, $member, $date, $progress, $impactDays, $workDone, $blockers]);
            $reportId = (int) $this->db->lastInsertId();

            // Server-side control flow: auto-flag critical tasks if blocked or slipping
            if ($progress >= 100) {
                $update = $this->db->prepare('UPDATE tasks SET progress = 100, blocker = ? WHERE id = ? AND project_id = ?');
                $update->execute(['', $taskId, $this->projectId]);
            } elseif ($blockers !== '' || $impactDays > 0) {
                $update = $this->db->prepare(
                    "UPDATE tasks SET progress = ?, blocker = ?, priority = 'Critical' WHERE id = ? AND project_id = ?"
                );
                $update->execute([$progress, $blockers, $taskId, $this->projectId]);
            } else {
                $update = $this->db->prepare('UPDATE tasks SET progress = ?, blocker = ? WHERE id = ? AND project_id = ?');
                $update->execute([$progress, '', $taskId, $this->projectId]);
            }

            $this->db->commit();

            return [
                'id' => $reportId,
                'member' => $member,
                'taskId' => $taskId,
                'date' => $date,
                'progress' => $progress,
                'impactDays' => $impactDays,
                'workDone' => $workDone,
                'blockers' => $blockers,
            ];
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function addClientFeedback(array $input): array
    {
        $topic = trim((string) ($input['topic'] ?? ''));
        $message = trim((string) ($input['message'] ?? ''));
        $createdAt = date('Y-m-d');

        if ($topic === '' || $message === '') {
            throw new InvalidArgumentException('Topic and message are required.');
        }

        $reply = 'Received — awaiting team response.';
        $stmt = $this->db->prepare(
            'INSERT INTO client_feedback (project_id, topic, message, reply, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$this->projectId, $topic, $message, $reply, 'Open', $createdAt]);

        return [
            'id' => (int) $this->db->lastInsertId(),
            'topic' => $topic,
            'message' => $message,
            'reply' => $reply,
            'status' => 'Open',
            'createdAt' => $createdAt,
        ];
    }

    public function replyToFeedback(int $feedbackId, string $reply): array
    {
        $reply = trim($reply);
        if ($feedbackId <= 0 || $reply === '') {
            throw new InvalidArgumentException('Feedback ID and reply text are required.');
        }

        $stmt = $this->db->prepare(
            "UPDATE client_feedback SET reply = ?, status = 'Answered' WHERE id = ? AND project_id = ?"
        );
        $stmt->execute([$reply, $feedbackId, $this->projectId]);

        return ['id' => $feedbackId, 'reply' => $reply, 'status' => 'Answered'];
    }
}
