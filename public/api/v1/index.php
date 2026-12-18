<?php
declare(strict_types=1);

// TagTeam Unified REST API v1 (Lessons 19-21: Auth, REST, Web Security)
require_once dirname(__DIR__, 3) . '/src/Auth.php';
require_once dirname(__DIR__, 3) . '/src/ProjectService.php';

Auth::applySecurityHeaders();

// Allow React Vite dev server to call the PHP REST API with session cookies
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ['http://localhost:5173', 'http://127.0.0.1:5173'], true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
    if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

Auth::startSession();
header('Content-Type: application/json; charset=utf-8');

function jsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
    exit;
}

function handleSafeUpload(string $fieldName): ?string
{
    if (empty($_FILES[$fieldName]['name']) || $_FILES[$fieldName]['error'] !== UPLOAD_ERR_OK) {
        return null;
    }

    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ((int) $_FILES[$fieldName]['size'] > $maxBytes) {
        throw new InvalidArgumentException('Uploaded file exceeds 5MB limit.');
    }

    $allowedExt = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg'];
    $ext = strtolower(pathinfo((string) $_FILES[$fieldName]['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExt, true)) {
        throw new InvalidArgumentException('Unsupported file type. Allowed: pdf, doc, docx, png, jpg.');
    }

    $uploadDir = dirname(__DIR__, 2) . '/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }

    $safeBase = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo((string) $_FILES[$fieldName]['name'], PATHINFO_FILENAME));
    $filename = time() . '_' . bin2hex(random_bytes(4)) . '_' . $safeBase . '.' . $ext;
    $target = $uploadDir . '/' . $filename;

    if (!move_uploaded_file($_FILES[$fieldName]['tmp_name'], $target)) {
        throw new RuntimeException('Failed to store uploaded document.', 500);
    }

    return 'uploads/' . $filename;
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$route = trim((string) ($_GET['route'] ?? ''), '/');

try {
    // Public auth & session endpoints
    if ($route === 'me' && $method === 'GET') {
        respond([
            'user' => Auth::currentUser(),
            'csrfToken' => Auth::csrfToken(),
        ]);
    }

    if ($route === 'auth/login' && $method === 'POST') {
        $body = jsonBody();
        $user = Auth::login((string) ($body['email'] ?? ''), (string) ($body['password'] ?? ''));
        respond(['user' => $user, 'csrfToken' => Auth::csrfToken()]);
    }

    if ($route === 'auth/register' && $method === 'POST') {
        $body = jsonBody();
        $user = Auth::register(
            (string) ($body['name'] ?? ''),
            (string) ($body['role'] ?? 'Team Member'),
            (string) ($body['email'] ?? ''),
            (string) ($body['password'] ?? ''),
            (string) ($body['access_role'] ?? 'member')
        );
        respond(['user' => $user, 'csrfToken' => Auth::csrfToken()], 201);
    }

    if ($route === 'auth/logout' && $method === 'POST') {
        Auth::verifyCsrf();
        Auth::logout();
        respond(['ok' => true]);
    }

    // All state-changing API calls require valid CSRF token
    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        Auth::verifyCsrf();
    }

    $service = new ProjectService(1);

    if ($route === 'project' && $method === 'GET') {
        respond($service->getProjectState());
    }

    if ($route === 'scope-docs' && $method === 'POST') {
        Auth::requireRole(['lead', 'member']);
        $savedPath = handleSafeUpload('scope_file');
        respond($service->addScopeDoc(jsonBody(), $savedPath), 201);
    }

    if ($route === 'tasks' && $method === 'POST') {
        Auth::requireRole(['lead', 'member']);
        respond($service->addTask(jsonBody()), 201);
    }

    if ($route === 'daily-reports' && $method === 'POST') {
        Auth::requireRole(['lead', 'member']);
        respond($service->submitDailyReport(jsonBody()), 201);
    }

    if ($route === 'feedback' && $method === 'POST') {
        Auth::requireAuth();
        respond($service->addClientFeedback(jsonBody()), 201);
    }

    if ($route === 'feedback' && $method === 'PATCH') {
        Auth::requireRole(['lead', 'member']);
        $body = jsonBody();
        respond($service->replyToFeedback((int) ($body['id'] ?? 0), (string) ($body['reply'] ?? '')));
    }

    respond(['error' => 'Endpoint not found'], 404);
} catch (InvalidArgumentException $e) {
    respond(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $code = $e->getCode();
    $status = (is_int($code) && $code >= 400 && $code < 600) ? $code : 500;
    respond(['error' => $e->getMessage()], $status);
}
