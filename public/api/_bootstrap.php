<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once dirname(__DIR__, 2) . '/src/ProjectService.php';

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

function runApi(callable $handler): void
{
    try {
        $result = $handler(new ProjectService(1));
        sendJson($result, 200);
    } catch (InvalidArgumentException $e) {
        sendJson(['error' => $e->getMessage()], 422);
    } catch (Throwable $e) {
        sendJson(['error' => $e->getMessage()], 500);
    }
}
