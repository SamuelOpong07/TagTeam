<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

runApi(static fn (ProjectService $service): array => $service->getProjectState());
