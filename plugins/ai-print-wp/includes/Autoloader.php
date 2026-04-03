<?php

namespace AIPP;

class Autoloader {
    public static function register(): void {
        spl_autoload_register([self::class, 'autoload']);
    }

    private static function autoload(string $class): void {
        if (strpos($class, 'AIPP\\') !== 0) {
            return;
        }

        $relative = str_replace('AIPP\\', '', $class);
        $relativePath = str_replace('\\', DIRECTORY_SEPARATOR, $relative) . '.php';
        $file = __DIR__ . DIRECTORY_SEPARATOR . $relativePath;

        if (file_exists($file)) {
            require_once $file;
        }
    }
}
