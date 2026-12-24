<?php
declare(strict_types=1);
// Proves key, business and format with Responde's test mode: every check runs, no lead is stored.
// Run on the server: php scripts/responde-check.php --send-test
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__) . '/lib/leads.php';
$config=visas_config();
if(!visas_configured($config)){echo "FAIL: responde_business_id or responde_api_key missing in ../visas-private/config.php\n";exit(1);}
if(!in_array('--send-test',$argv,true)){echo "Configured. Add --send-test to call Responde in test mode.\n";exit;}
$payload=visas_payload(['telefono'=>'+595981000000','nombre'=>'Prueba factory-test','mensaje'=>'Prueba del formulario','lang'=>'es','page_url'=>'https://visas.com.py/contacto/','submission_id'=>bin2hex(random_bytes(24))]);
$result=visas_send($payload,$config,true);
echo ($result['ok']?'PASS: ':'FAIL: ').$result['code'].PHP_EOL;
exit($result['ok']?0:1);
