<?php
/**
 * Обработчик формы заявки для ТехноАрт.
 * Принимает JSON {name, phone, email, message}, отправляет на email и/или в Telegram.
 *
 * Перед использованием на reg.ru:
 *   1. Заполните $TO_EMAIL — куда слать заявки.
 *   2. (Опционально) Заполните $TG_TOKEN и $TG_CHAT_ID — заявки также пойдут в Telegram-бота.
 *   3. Убедитесь, что на хостинге включена функция mail() (по умолчанию у reg.ru — да).
 */

// ====== НАСТРОЙКИ ======
$TO_EMAIL  = 'technoartweb@gmail.com';   // основная почта для заявок
$FROM_NAME = 'ТехноАрт — заявка с сайта';

// Telegram-бот — заявки сразу падают в личку
$TG_TOKEN   = '8671249056:AAFCmWPxoMVX8F-g9RDKdxnFaccYD_x3C0I';
$TG_CHAT_ID = '2068108259';

// ====== СЕРВИС ======
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

// Только POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
}

// Простейший антиспам — лимит на одну заявку в 10 секунд с одного IP
session_start();
$now = time();
if (isset($_SESSION['last_send']) && ($now - $_SESSION['last_send']) < 10) {
    http_response_code(429);
    echo json_encode(['ok' => false, 'error' => 'too_many_requests']);
    exit;
}

// Парсим данные (поддерживаем и JSON, и form-data)
$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) $data = $_POST;

$name    = trim(strip_tags($data['name']    ?? ''));
$phone   = trim(strip_tags($data['phone']   ?? ''));
$email   = trim(strip_tags($data['email']   ?? ''));
$message = trim(strip_tags($data['message'] ?? ''));

// Расчёт из калькулятора (необязательно)
$calc = $data['calculation'] ?? '';
$calcText = '';
if ($calc) {
    $c = is_string($calc) ? json_decode($calc, true) : $calc;
    if (is_array($c)) {
        $typeMap = [
            'landing' => 'Лендинг', 'corporate' => 'Корпоративный',
            'shop' => 'Интернет-магазин', 'webapp' => 'Веб-приложение',
        ];
        $designMap = ['basic' => 'Базовый', 'premium' => 'Премиум', 'unique' => 'Уникальный'];
        $urgencyMap = ['standard' => 'Стандарт', 'fast' => 'Срочно (до 7 дней)', 'express' => 'Молния (до 3 дней)'];
        $calcText  = "\n=== РАСЧЁТ КАЛЬКУЛЯТОРА ===\n";
        $calcText .= "Тип:        " . ($typeMap[$c['type'] ?? ''] ?? $c['type'] ?? '—') . "\n";
        $calcText .= "Страниц:    " . ($c['pages'] ?? '—') . "\n";
        $calcText .= "Дизайн:     " . ($designMap[$c['design'] ?? ''] ?? $c['design'] ?? '—') . "\n";
        $calcText .= "Срочность:  " . ($urgencyMap[$c['urgency'] ?? ''] ?? $c['urgency'] ?? '—') . "\n";
        if (!empty($c['features'])) {
            $calcText .= "Опции:      " . implode(', ', $c['features']) . "\n";
        }
        $calcText .= "Срок:       ~" . ($c['estimatedDays'] ?? '—') . " дн.\n";
        $calcText .= "ИТОГО:      " . number_format($c['total'] ?? 0, 0, ',', ' ') . " ₽\n";
    }
}

// Валидация
if ($name === '' || $phone === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'invalid_input']);
    exit;
}
if (mb_strlen($name) > 100 || mb_strlen($phone) > 50 || mb_strlen($message) > 2000) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'too_long']);
    exit;
}

$ip = $_SERVER['REMOTE_ADDR'] ?? '—';
$ua = $_SERVER['HTTP_USER_AGENT'] ?? '—';
$ts = date('Y-m-d H:i:s');

// ====== ПИСЬМО НА EMAIL ======
$subject = '=?UTF-8?B?' . base64_encode('Новая заявка с сайта ТехноАрт') . '?=';
$body  = "Новая заявка с сайта ТехноАрт\n\n";
$body .= "Имя:      $name\n";
$body .= "Телефон:  $phone\n";
$body .= "Email:    " . ($email ?: '—') . "\n";
$body .= "Задача:\n" . ($message ?: '—') . "\n";
$body .= $calcText;
$body .= "\n—\nIP: $ip\nUA: $ua\nДата: $ts\n";

$headers  = "From: $FROM_NAME <noreply@" . ($_SERVER['HTTP_HOST'] ?? 'technoart.ru') . ">\r\n";
$headers .= "Reply-To: " . ($email ?: 'noreply@technoart.ru') . "\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "MIME-Version: 1.0\r\n";

$mail_ok = @mail($TO_EMAIL, $subject, $body, $headers);

// ====== TELEGRAM ======
$tg_ok = false;
if ($TG_TOKEN && $TG_CHAT_ID) {
    // HTML-режим — экранируем спец-символы
    $esc = function ($s) {
        return htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    };
    $source = $data['source'] ?? '';
    $tg_text  = "🔥 <b>Новая заявка с сайта ТехноАрт</b>\n\n";
    if ($source) $tg_text .= "📍 <i>" . $esc($source) . "</i>\n\n";
    $tg_text .= "👤 <b>Имя:</b> " . $esc($name) . "\n";
    $tg_text .= "📞 <b>Телефон:</b> <code>" . $esc($phone) . "</code>\n";
    if ($email)   $tg_text .= "✉️ <b>Email:</b> " . $esc($email) . "\n";
    if ($message) $tg_text .= "💬 <b>Сообщение:</b>\n" . $esc($message) . "\n";

    // Если есть расчёт калькулятора — добавим его
    if ($calcText) {
        $tg_text .= "\n<pre>" . $esc(trim($calcText)) . "</pre>";
    }

    $tg_text .= "\n<i>$ts</i>";

    $tg_url = "https://api.telegram.org/bot$TG_TOKEN/sendMessage";
    $tg_payload = [
        'chat_id'    => $TG_CHAT_ID,
        'text'       => $tg_text,
        'parse_mode' => 'HTML',
        'disable_web_page_preview' => true,
    ];

    if (function_exists('curl_init')) {
        $ch = curl_init($tg_url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => http_build_query($tg_payload),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_SSL_VERIFYPEER => false,
        ]);
        $resp = curl_exec($ch);
        $tg_ok = ($resp !== false && curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200);
        curl_close($ch);
    } else {
        // Fallback на file_get_contents
        $resp = @file_get_contents($tg_url . '?' . http_build_query($tg_payload));
        $tg_ok = ($resp !== false);
    }
}

// ====== ЛОГ В ФАЙЛ (резерв) ======
@file_put_contents(
    __DIR__ . '/leads.log',
    "[$ts] $name | $phone | $email | $message | $ip\n",
    FILE_APPEND | LOCK_EX
);

$_SESSION['last_send'] = $now;

echo json_encode(['ok' => true, 'mail' => (bool)$mail_ok, 'tg' => $tg_ok]);
