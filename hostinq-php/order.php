<?php
// Boyaxana — sifarişi qəbul edir, Telegram-a göndərir və data/orders.csv faylına yazır.
date_default_timezone_set('Asia/Baku');
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"ok":false}'; exit; }
$cfg = require __DIR__ . '/config.php';
$o = json_decode(file_get_contents('php://input'), true);
if (!is_array($o) || empty($o['ad']) || empty($o['telefon']) || empty($o['mehsullar']) || !is_array($o['mehsullar'])) {
  http_response_code(400); echo '{"ok":false,"error":"bad"}'; exit;
}
// Sadə spam qoruması: eyni IP-dən 30 saniyədə bir sifariş
$dir = __DIR__ . '/data'; if (!is_dir($dir)) @mkdir($dir, 0750, true);
$ipf = $dir . '/ip_' . md5($_SERVER['REMOTE_ADDR'] ?? '') . '.txt';
if (is_file($ipf) && time() - filemtime($ipf) < 30) { http_response_code(429); echo '{"ok":false,"error":"wait"}'; exit; }
@touch($ipf);

$t = function($v, $n = 200) { return mb_substr(trim(strip_tags((string)$v)), 0, $n); };
$h = function($v) { return htmlspecialchars($v, ENT_QUOTES, 'UTF-8'); };
$no = preg_replace('/[^A-Z0-9-]/', '', strtoupper($t($o['no'] ?? '', 20)));
$lines = []; $sum = 0;
foreach (array_slice($o['mehsullar'], 0, 50) as $i) {
  $q = max(1, (int)($i['say'] ?? 1)); $c = round((float)($i['cem'] ?? 0), 2); $sum += $c;
  $lines[] = '• ' . $h($t($i['ad'] ?? '', 60)) . ' ' . $h($t($i['hecm'] ?? '', 15))
    . (!empty($i['reng']) ? ' (' . $h($t($i['reng'], 20)) . ')' : '')
    . (!empty($i['kod']) ? ' kod <b>' . $h($t($i['kod'], 30)) . '</b>' : '')
    . " × $q = " . number_format($c, 2) . ' ₼';
}
$ship = round((float)($o['catdirilma'] ?? 0), 2);
$msg = "🛒 <b>Yeni sifariş $no</b>\n" . implode("\n", $lines)
  . "\nÇatdırılma: " . ($ship ? number_format($ship, 2) . ' ₼' : 'pulsuz')
  . "\n<b>Cəmi: " . number_format($sum + $ship, 2) . " ₼</b>"
  . "\n\n👤 " . $h($t($o['ad'], 80)) . "\n📞 " . $h($t($o['telefon'], 30))
  . "\n📍 " . $h($t($o['sheher'] ?? '', 40)) . (!empty($o['unvan']) ? ', ' . $h($t($o['unvan'], 200)) : '')
  . "\n💳 " . $h($t($o['odenis'] ?? '', 20))
  . (!empty($o['qeyd']) ? "\n📝 " . $h($t($o['qeyd'], 300)) : '');

// Ehtiyat nüsxə
$f = $dir . '/orders.csv'; $new = !is_file($f);
if ($fp = @fopen($f, 'a')) {
  if ($new) fputcsv($fp, ['tarix','no','ad','telefon','sheher','unvan','odenis','mehsullar','catdirilma','cem','qeyd']);
  fputcsv($fp, [date('Y-m-d H:i'), $no, $t($o['ad'],80), $t($o['telefon'],30), $t($o['sheher']??'',40), $t($o['unvan']??'',200),
    $t($o['odenis']??'',20), strip_tags(implode(' | ', $lines)), $ship, $sum + $ship, $t($o['qeyd']??'',300)]);
  fclose($fp);
}

$ok = false;
foreach (array_filter(array_map('trim', explode(',', $cfg['TELEGRAM_CHAT_ID']))) as $chat) {
  $url = 'https://api.telegram.org/bot' . $cfg['TELEGRAM_TOKEN'] . '/sendMessage';
  $data = http_build_query(['chat_id' => $chat, 'text' => $msg, 'parse_mode' => 'HTML']);
  if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $data, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
    $r = curl_exec($ch); curl_close($ch);
  } else {
    $r = @file_get_contents($url, false, stream_context_create(['http' => ['method' => 'POST',
      'header' => "Content-Type: application/x-www-form-urlencoded\r\n", 'content' => $data, 'timeout' => 10]]));
  }
  $j = json_decode((string)$r, true); if (!empty($j['ok'])) $ok = true;
}
echo json_encode(['ok' => $ok || is_file($f), 'telegram' => $ok]);
