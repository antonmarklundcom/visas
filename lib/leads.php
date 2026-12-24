<?php
declare(strict_types=1);

const VISAS_RESPONDE_URL = 'https://responde.com.py/api/public/v1';

/** Real configuration lives only outside the public folder, in ../visas-private/config.php. */
function visas_config(): array {
    $test = visas_test_mode();
    $file = ($test ? getenv('VISAS_CONFIG_FILE') : false) ?: dirname(__DIR__, 2) . '/visas-private/config.php';
    $private = is_file($file) ? require $file : [];
    if (!is_array($private)) throw new RuntimeException('Invalid private configuration');
    $pick = static fn(string $name): string => is_string($private[$name] ?? null) ? trim($private[$name]) : '';
    return [
        'url' => ($test ? getenv('VISAS_TEST_RESPONDE_URL') : false) ?: VISAS_RESPONDE_URL,
        'business' => $pick('responde_business_id'),
        'key' => $pick('responde_api_key'),
        'storage' => ($test ? getenv('VISAS_STORAGE_DIR') : false) ?: ($pick('storage_dir') ?: dirname(__DIR__, 2) . '/visas-private/data'),
    ];
}

/** Local tests only: PHP's built-in server or the command line, never the public web server. */
function visas_test_mode(): bool {
    return in_array(PHP_SAPI, ['cli-server', 'cli'], true) && getenv('VISAS_TEST_MODE') === '1';
}

function visas_configured(array $config): bool {
    return preg_match('/^[A-Za-z0-9_-]{1,100}$/D', $config['business']) === 1
        && preg_match('/^[\x21-\x7e]{8,300}$/D', $config['key']) === 1;
}

function visas_storage(array $config): string {
    $dir = $config['storage'];
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException('Storage unavailable');
    $resolved = realpath($dir);
    $root = realpath(dirname(__DIR__));
    if (!$resolved || !$root) throw new RuntimeException('Invalid storage path');
    $normalized = strtolower(str_replace('\\', '/', $resolved));
    $public = strtolower(str_replace('\\', '/', $root));
    if ($normalized === $public || str_starts_with($normalized . '/', $public . '/')) throw new RuntimeException('Storage must be outside public root');
    return $resolved;
}

function visas_text(array $input, string $key, int $limit): string {
    $value = $input[$key] ?? '';
    if (!is_string($value) || strlen($value) > $limit || !preg_match('//u', $value)) throw new InvalidArgumentException($key);
    return trim($value);
}

/** Length as the browser and Responde count it (UTF-16 units). */
function visas_length(string $value): int {
    return preg_match_all('/./us', $value) + preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $value);
}

function visas_limited(array $input, string $key, int $limit): string {
    $value = str_replace("\r\n", "\n", visas_text($input, $key, $limit * 4));
    if (visas_length($value) > $limit) throw new InvalidArgumentException($key);
    return $value;
}

function visas_payload(array $input, array $attribution = []): array {
    $phone = visas_text($input, 'telefono', 30);
    if (!preg_match('/^\+?[0-9 ()\-.]+$/D', $phone)) throw new InvalidArgumentException('telefono');
    $phone = preg_replace('/[^0-9+]/', '', $phone);
    if (str_starts_with($phone, '00')) $phone = '+' . substr($phone, 2);
    if (str_starts_with($phone, '0')) $phone = '+595' . substr($phone, 1);
    elseif (!str_starts_with($phone, '+')) $phone = '+' . $phone;
    if (!preg_match('/^\+[1-9][0-9]{6,14}$/D', $phone)) throw new InvalidArgumentException('telefono');
    $email = visas_text($input, 'email', 200);
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('email');
    $type = visas_text($input, 'tipo_visa', 120);
    $types = ['', 'Turista EE.UU.', 'Renovación EE.UU.', 'Estudiante o Work and Travel', 'Trabajo EE.UU.', 'Canadá', 'España', 'Australia', 'Residencia en Paraguay', 'Visa para entrar a Paraguay', 'Otro', 'Paraguay entry visa', 'US visitor visa', 'US visa renewal', 'Canada visa', 'Other'];
    if (!in_array($type, $types, true)) throw new InvalidArgumentException('tipo_visa');
    $lang = visas_text($input, 'lang', 2) === 'en' ? 'en' : 'es';
    $page = visas_text($input, 'page_url', 2000);
    // Attribution URLs are reduced to origin + path, never arbitrary query-string data.
    if ($page !== '') {
        $url = parse_url($page);
        $page = isset($url['host']) && in_array($url['host'], ['visas.com.py','www.visas.com.py','127.0.0.1','localhost'], true)
            ? 'https://visas.com.py' . ($url['path'] ?? '/') : '';
    }
    $payload = array_filter([
        'phone' => $phone, 'name' => visas_limited($input, 'nombre', 120), 'email' => $email,
        'message' => visas_limited($input, 'mensaje', 2500), 'source' => 'visas.com.py', 'page_url' => $page,
        'fields' => array_filter(['tipo_visa' => $type, 'lang' => $lang]),
    ], static fn($v) => $v !== '');
    foreach (['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'] as $key) {
        if (isset($attribution[$key]) && is_string($attribution[$key]) && strlen($attribution[$key]) <= 200) $payload[$key] = $attribution[$key];
    }
    $submission = visas_text($input, 'submission_id', 80);
    if (!preg_match('/^[a-f0-9-]{32,80}$/D', $submission)) throw new InvalidArgumentException('submission_id');
    $payload['idempotency_key'] = hash('sha256', $submission . '|' . json_encode($payload, JSON_THROW_ON_ERROR));
    return $payload;
}

/** Translate our enquiry into Responde's lead format. Same enquiry, same bytes, on every retry. */
function visas_responde_body(array $payload): string {
    $en = ($payload['fields']['lang'] ?? 'es') === 'en';
    $lines = [];
    if (isset($payload['fields']['tipo_visa'])) $lines[] = ($en ? 'Topic: ' : 'Tema: ') . $payload['fields']['tipo_visa'];
    if (isset($payload['message'])) $lines[] = $payload['message'];
    $campaign = [];
    foreach (['utm_source','utm_medium','utm_campaign'] as $key) if (isset($payload[$key])) $campaign[] = $key . '=' . $payload[$key];
    if ($campaign) $lines[] = '[' . implode(', ', $campaign) . ']';
    $body = array_filter([
        'name' => $payload['name'] ?? '', 'phone' => $payload['phone'], 'email' => $payload['email'] ?? '',
        'source' => $payload['source'], 'pageUrl' => substr($payload['page_url'] ?? '', 0, 500),
        'message' => implode("\n", $lines),
    ], static fn($v) => $v !== '');
    $body['tags'] = ['web', $en ? 'en' : 'es'];
    return json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/**
 * Server to server only. $dryRun uses Responde's test mode: every check runs, nothing is stored.
 * 'final' means a retry with the same enquiry can never succeed.
 */
function visas_send(array $payload, array $config, bool $dryRun = false): array {
    if (!visas_configured($config)) return ['ok'=>false,'code'=>'unconfigured','final'=>false];
    $base = rtrim($config['url'], '/');
    if ($base !== VISAS_RESPONDE_URL && !(visas_test_mode() && preg_match('~^http://127\.0\.0\.1:\d+$~D', $base)))
        return ['ok'=>false,'code'=>'configuration','final'=>false];
    $headers = ['Content-Type: application/json', 'Accept: application/json', 'User-Agent: visas.com.py lead form',
        'Authorization: Bearer ' . $config['key'], 'Idempotency-Key: ' . $payload['idempotency_key']];
    if ($dryRun) $headers[] = 'X-Responde-Test: 1';
    $context = stream_context_create(['http'=>[
        'method'=>'POST', 'timeout'=>8, 'ignore_errors'=>true, 'follow_location'=>0,
        'header'=>implode("\r\n", $headers), 'content'=>visas_responde_body($payload),
    ], 'ssl'=>['verify_peer'=>true,'verify_peer_name'=>true]]);
    $body = @file_get_contents($base . '/businesses/' . $config['business'] . '/leads', false, $context, 0, 32768);
    $status = 0;
    foreach ($http_response_header ?? [] as $header) if (preg_match('/^HTTP\/\S+\s+(\d+)/', $header, $m)) $status = (int)$m[1];
    $data = is_string($body) ? json_decode($body, true) : null;
    if (!is_array($data)) $data = [];
    $ok = $dryRun ? $status === 200 && ($data['test'] ?? null) === true
        : $status === 201 && !empty($data['contactId']) && !empty($data['leadId']);
    if ($ok) return ['ok'=>true,'code'=>$dryRun ? 'test_accepted' : 'delivered','final'=>true];
    $error = is_string($data['error'] ?? null) && preg_match('/^[a-z_]{1,60}$/D', $data['error']) ? '_' . $data['error'] : '';
    return ['ok'=>false,'code'=>$status ? 'http_' . $status . $error : 'network','final'=>in_array($status, [400,409,413,422], true)];
}

function visas_save(string $file, array $data): void {
    $temp = $file . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if (@file_put_contents($temp, json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), LOCK_EX) === false) throw new RuntimeException('Queue write failed');
    @chmod($temp,0600);
    if (!@rename($temp,$file)) { @unlink($temp); throw new RuntimeException('Queue update failed'); }
}

function visas_deliver(array $payload, array $config): array {
    $dir = visas_storage($config); $id = $payload['idempotency_key'];
    $lock = @fopen($dir . '/queue.lock','c');
    if (!$lock) throw new RuntimeException('Queue lock failed');
    if (!@flock($lock, LOCK_EX)) { fclose($lock); throw new RuntimeException('Queue lock failed'); }
    try {
        $file=$dir . '/' . $id . '.json';
        $existing=is_file($file)?json_decode((string)file_get_contents($file),true):null;
        if (($existing['status']??'')==='delivered') return ['status'=>'delivered','duplicate'=>true,'id'=>$id,'code'=>'delivered'];
        $row=$existing ?: ['created'=>time(),'attempts'=>0,'status'=>'pending','payload'=>$payload];
        visas_save($file,$row); // durable before network; a timeout can be safely replayed
        $sent=visas_send($payload,$config);
        $row['attempts']++; $row['last_attempt']=time(); $row['last_code']=$sent['code'];
        // The enquiry stays in this private copy after delivery; scripts/queue.php --prune removes it after 30 days.
        $row['status'] = $sent['ok'] ? 'delivered' : ($sent['final'] ? 'rejected' : 'pending');
        visas_save($file,$row);
        if (!$sent['ok']) error_log('[visas] lead_' . $row['status'] . ' code=' . $sent['code'] . ' ref=' . substr($id,0,12));
        return ['status'=>$row['status'],'duplicate'=>false,'id'=>$id,'code'=>$sent['code']];
    } finally { flock($lock,LOCK_UN); fclose($lock); }
}

function visas_rate_limit(array $config, string $ip): bool {
    $file=visas_storage($config) . '/rate.json';
    $handle=@fopen($file,'c+');
    if(!$handle) throw new RuntimeException('Rate storage unavailable');
    if(!@flock($handle,LOCK_EX)) { fclose($handle); throw new RuntimeException('Rate storage unavailable'); }
    try {
        $rows=json_decode(stream_get_contents($handle),true) ?: []; $now=time();
        $rows=array_filter($rows,fn($r)=>is_array($r)&&($r['until']??0)>$now);
        $id=hash('sha256',$ip); $row=$rows[$id]??['until'=>$now+600,'count'=>0];
        $allowed=$row['count']<8; $row['count']++; $rows[$id]=$row;
        // A fixed cap bounds disk use even under many distinct source addresses.
        if(count($rows)>10000) $rows=array_slice($rows,-10000,null,true);
        $encoded=json_encode($rows,JSON_THROW_ON_ERROR);
        if(!@rewind($handle) || !@ftruncate($handle,0) || @fwrite($handle,$encoded)!==strlen($encoded) || !@fflush($handle))
            throw new RuntimeException('Rate storage write failed');
        return $allowed;
    } finally {flock($handle,LOCK_UN);fclose($handle);}
}
