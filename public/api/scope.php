<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

runApi(static function (ProjectService $service): array {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson(['error' => 'Method not allowed'], 405);
    }

    $input = readJsonBody();
    $savedFilePath = null;

    if (!empty($_FILES['scope_file']['name']) && $_FILES['scope_file']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = dirname(__DIR__) . '/uploads';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0775, true);
        }
        $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', basename($_FILES['scope_file']['name']));
        $target = $uploadDir . '/' . time() . '_' . $safeName;
        if (move_uploaded_file($_FILES['scope_file']['tmp_name'], $target)) {
            $savedFilePath = 'uploads/' . basename($target);
        }
    }

    return $service->addScopeDoc($input, $savedFilePath);
});
