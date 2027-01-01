<?php

namespace App\Http\Controllers;

use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

class SpaController extends Controller
{
    public function __invoke(): BinaryFileResponse|Response
    {
        $index = public_path('index.html');

        if (! is_file($index)) {
            return response(
                'Frontend belum dibangun. Jalankan "npm run build" di folder frontend untuk menghasilkan assets.',
                503
            )->header('Content-Type', 'text/plain');
        }

        return response()->file($index);
    }
}
