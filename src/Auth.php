<?php
declare(strict_types=1);

require_once __DIR__ . '/Database.php';

// TagTeam Auth & Security Layer (Lessons 19 & 21: Sessions, Cookies, Password Hashing, CSRF, RBAC)
class Auth
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => $isHttps,
        ]);
        session_start();

        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
    }

    public static function applySecurityHeaders(): void
    {
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: DENY');
        header('Referrer-Policy: strict-origin-when-cross-origin');
    }

    public static function csrfToken(): string
    {
        self::startSession();
        return (string) $_SESSION['csrf_token'];
    }

    public static function verifyCsrf(): void
    {
        self::startSession();
        $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = (string) ($_SESSION['csrf_token'] ?? '');

        if ($headerToken === '' || $expected === '' || !hash_equals($expected, $headerToken)) {
            throw new RuntimeException('Invalid or missing CSRF token.', 403);
        }
    }

    public static function currentUser(): ?array
    {
        self::startSession();
        return $_SESSION['user'] ?? null;
    }

    public static function requireAuth(): array
    {
        $user = self::currentUser();
        if (!$user) {
            throw new RuntimeException('Authentication required. Please log in.', 401);
        }
        return $user;
    }

    public static function requireRole(array $allowedRoles): array
    {
        $user = self::requireAuth();
        if (!in_array($user['access_role'], $allowedRoles, true)) {
            throw new RuntimeException('You do not have permission for this action.', 403);
        }
        return $user;
    }

    public static function login(string $email, string $password): array
    {
        self::startSession();
        $email = strtolower(trim($email));
        if ($email === '' || $password === '') {
            throw new InvalidArgumentException('Email and password are required.');
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, project_id, name, role, email, password_hash, access_role FROM team_members WHERE LOWER(email) = ?'
        );
        $stmt->execute([$email]);
        $row = $stmt->fetch();

        if (!$row) {
            throw new RuntimeException('Invalid email or password.', 401);
        }

        // Seeded demo accounts have NULL password_hash initially; initialize them to "password123" on first login
        if (empty($row['password_hash'])) {
            if ($password !== 'password123') {
                throw new RuntimeException('Invalid email or password.', 401);
            }
            $newHash = password_hash($password, PASSWORD_DEFAULT);
            $upd = $pdo->prepare('UPDATE team_members SET password_hash = ? WHERE id = ?');
            $upd->execute([$newHash, $row['id']]);
        } elseif (!password_verify($password, (string) $row['password_hash'])) {
            throw new RuntimeException('Invalid email or password.', 401);
        }

        session_regenerate_id(true);
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        $_SESSION['user'] = [
            'id' => (int) $row['id'],
            'project_id' => (int) $row['project_id'],
            'name' => $row['name'],
            'role' => $row['role'],
            'email' => $row['email'],
            'access_role' => $row['access_role'],
        ];

        return $_SESSION['user'];
    }

    public static function register(string $name, string $role, string $email, string $password, string $accessRole = 'member'): array
    {
        self::startSession();
        $name = trim($name);
        $role = trim($role) ?: 'Team Member';
        $email = strtolower(trim($email));

        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
            throw new InvalidArgumentException('Provide a name, valid email, and password (min 6 chars).');
        }

        if (!in_array($accessRole, ['lead', 'member', 'client'], true)) {
            $accessRole = 'member';
        }

        $pdo = Database::connection();
        $check = $pdo->prepare('SELECT id FROM team_members WHERE LOWER(email) = ?');
        $check->execute([$email]);
        if ($check->fetch()) {
            throw new InvalidArgumentException('An account with that email already exists.');
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare(
            'INSERT INTO team_members (project_id, name, role, email, password_hash, access_role)
             VALUES (1, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$name, $role, $email, $hash, $accessRole]);

        return self::login($email, $password);
    }

    public static function logout(): void
    {
        self::startSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
    }
}
