<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/src/Config.php';

// One-command MySQL setup (Works with XAMPP, AMPPS, Railway, Render, and any managed MySQL)
$cfg = Config::db();

try {
    try {
        $pdo = new PDO(
            sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $cfg['host'], $cfg['port'], $cfg['name']),
            $cfg['user'],
            $cfg['pass'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
    } catch (PDOException $e) {
        // Local dev: create database if it doesn't exist yet
        $serverPdo = new PDO(
            sprintf('mysql:host=%s;port=%s;charset=utf8mb4', $cfg['host'], $cfg['port']),
            $cfg['user'],
            $cfg['pass'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
        $dbName = preg_replace('/[^a-zA-Z0-9_]/', '', $cfg['name']) ?: 'tagteam';
        $serverPdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $serverPdo->exec("USE `{$dbName}`");
        $pdo = $serverPdo;
    }

    // Strip hardcoded CREATE DATABASE / USE statements so it works on any cloud DB name (e.g., "railway")
    $schemaSql = (string) file_get_contents(__DIR__ . '/schema.sql');
    $schemaSql = (string) preg_replace('/CREATE DATABASE[^;]*;/i', '', $schemaSql);
    $schemaSql = (string) preg_replace('/USE\s+\w+\s*;/i', '', $schemaSql);
    $pdo->exec($schemaSql);
    echo "Schema applied successfully to database '{$cfg['name']}'.\n";

    $count = (int) $pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn();
    if ($count === 0) {
        $seedSql = (string) file_get_contents(__DIR__ . '/seed.sql');
        $seedSql = (string) preg_replace('/USE\s+\w+\s*;/i', '', $seedSql);
        $pdo->exec($seedSql);
        echo "Seed data inserted.\n";
    } else {
        echo "Database already has data — skipping seed.\n";
    }
} catch (Throwable $e) {
    fwrite(STDERR, "MySQL setup failed: " . $e->getMessage() . "\n");
    exit(1);
}
