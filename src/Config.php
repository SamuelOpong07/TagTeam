<?php
declare(strict_types=1);

// TagTeam Configuration (Supports local .env, DB_* vars, and cloud MYSQL_URL / DATABASE_URL)
class Config
{
    private static ?array $env = null;

    private static function loadEnv(): array
    {
        if (self::$env !== null) {
            return self::$env;
        }

        $values = [];
        $envFile = dirname(__DIR__) . '/.env';
        if (is_file($envFile)) {
            foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
                $line = trim($line);
                if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                    continue;
                }
                [$key, $val] = explode('=', $line, 2);
                $values[trim($key)] = trim($val, " \t\n\r\0\x0B\"'");
            }
        }

        self::$env = $values;
        return self::$env;
    }

    public static function get(string $key, string $default = ''): string
    {
        $fromEnv = getenv($key);
        if ($fromEnv !== false && $fromEnv !== '') {
            return $fromEnv;
        }
        $fileEnv = self::loadEnv();
        return array_key_exists($key, $fileEnv) ? $fileEnv[$key] : $default;
    }

    public static function db(): array
    {
        // Support Railway / Render / Cloud single-URL connection strings
        $url = self::get('MYSQL_URL', self::get('DATABASE_URL', ''));
        if ($url !== '') {
            $parts = parse_url($url);
            if (is_array($parts) && !empty($parts['host'])) {
                return [
                    'host' => (string) $parts['host'],
                    'port' => (string) ($parts['port'] ?? '3306'),
                    'name' => ltrim((string) ($parts['path'] ?? 'tagteam'), '/'),
                    'user' => urldecode((string) ($parts['user'] ?? 'root')),
                    'pass' => urldecode((string) ($parts['pass'] ?? '')),
                ];
            }
        }

        return [
            'host' => self::get('MYSQLHOST', self::get('DB_HOST', '127.0.0.1')),
            'port' => self::get('MYSQLPORT', self::get('DB_PORT', '3306')),
            'name' => self::get('MYSQLDATABASE', self::get('DB_NAME', 'tagteam')),
            'user' => self::get('MYSQLUSER', self::get('DB_USER', 'root')),
            'pass' => self::get('MYSQLPASSWORD', self::get('DB_PASS', 'mysql')),
        ];
    }
}
