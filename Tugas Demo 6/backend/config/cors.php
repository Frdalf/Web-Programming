<?php

return [

    /*
    | CORS: izinkan frontend (origin lain) mengakses API.
    | Tambahkan domain frontend production (misal https://flipplay.vercel.app)
    | lewat FRONTEND_URL di .env saat deploy.
    */

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_filter([
        'http://127.0.0.1:5500',   // VS Code Live Server
        'http://localhost:5500',
        'http://localhost:5173',   // Vite
        env('FRONTEND_URL'),
    ]),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Token dikirim lewat header Authorization (bukan cookie)
    'supports_credentials' => false,

];
