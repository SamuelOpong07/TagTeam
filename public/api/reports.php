<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

runApi(static function (ProjectService $service): array {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson(['error' => 'Method not allowed'], 405);
    }
    return $service->submitDailyReport(readJsonBody());
});
