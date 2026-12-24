import { createServer } from 'node:http';
import { fetchLocal as fetch, freePort } from './local-test-http.mjs';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const storage=await mkdtemp(path.join(tmpdir(),'visas-tests-'));
// Stand-in for Responde that follows its documented answers. The key is a local dummy.
const KEY='local-test-only-key',BUSINESS='biz_local_test';
let mode='ok',calls=0,last,headers;const stored=new Map();
const mock=createServer(async(req,res)=>{
 let raw='';for await(const chunk of req)raw+=chunk;calls++;headers=req.headers;last=JSON.parse(raw);
 const reply=(status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body));};
 if(req.method!=='POST'||req.url!==`/businesses/${BUSINESS}/leads`)return reply(404,{error:'business_not_found'});
 if(req.headers.authorization!=='Bearer '+KEY)return reply(401,{error:'invalid_api_key'});
 if(req.headers.origin)return reply(403,{error:'api_server_to_server_only'});
 if(mode==='timeout'){setTimeout(()=>res.end('{}'),9500).unref();return;}
 if(mode==='bad')return reply(201,{});
 if(mode==='test-answer')return reply(200,{test:true});
 if(mode==='down')return reply(503,{error:'unavailable'});
 if(mode==='phone')return reply(422,{error:'invalid_phone'});
 if(mode==='invalid')return reply(422,{error:'invalid_input'});
 const id=req.headers['idempotency-key'];
 if(req.headers['x-responde-test']==='1')return reply(200,{test:true,lead:last,idempotency:{key:id,wouldReplay:stored.has(id)}});
 if(stored.has(id)&&stored.get(id)!==raw)return reply(409,{error:'idempotency_key_reused'});
 if(stored.has(id))res.setHeader('Idempotent-Replayed','true');
 stored.set(id,raw);reply(201,{contactId:'test-contact',created:true,leadId:'test-lead',opportunityId:null,taskId:null});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
const port=await freePort(),base=`http://127.0.0.1:${port}`,configFile=path.join(storage,'config.php');
const configure=(key=KEY)=>writeFile(configFile,`<?php return ['responde_business_id'=>'${BUSINESS}','responde_api_key'=>'${key}'];`);
await configure();
const env={...process.env,VISAS_STORAGE_DIR:storage,VISAS_CONFIG_FILE:configFile,VISAS_TEST_RESPONDE_URL:`http://127.0.0.1:${mock.address().port}`,VISAS_TEST_MODE:'1'};
const php=spawn('php',['-d','opcache.enable=0','-S',`127.0.0.1:${port}`,'router.php'],{env,stdio:'ignore'});
const cli=(...args)=>new Promise(resolve=>{const child=spawn('php',args,{env});let out='';child.stdout.on('data',d=>out+=d);child.once('close',code=>resolve([code,out]));});
const rows=async()=>Promise.all((await readdir(storage)).filter(f=>/^[a-f0-9]{64}\.json$/.test(f)).map(async f=>[path.join(storage,f),JSON.parse(await readFile(path.join(storage,f),'utf8'))]));
let count=0;const check=(name,fn)=>fn().then(()=>{count++;console.log('PASS '+name);});
try{
 for(let i=0;i<40;i++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
 const tokenResponse=await fetch(base+'/lead-forward.php?action=token');const cookie=tokenResponse.headers.get('set-cookie').split(';')[0];const token=await tokenResponse.json();
 const data={...token,telefono:'0995 000 000',nombre:'Local test',email:'test@example.invalid',mensaje:'Synthetic integration test',tipo_visa:'Turista EE.UU.',lang:'es',page_url:'https://visas.com.py/contacto/?secret=removed'};
 async function post(changes={},json=true){const r=await fetch(base+'/lead-forward.php',{method:'POST',headers:{Cookie:cookie,Accept:json?'application/json':'text/html','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...data,...changes})});return [r.status,json?await r.json():await r.text()];}
 const reset=()=>rm(path.join(storage,'rate.json'),{force:true});
 await check('CSRF rejected',async()=>assert.equal((await post({csrf:'bad'}))[0],403));
 await check('Phone rejected',async()=>assert.equal((await post({telefono:'123'}))[0],422));
 await check('Invalid email rejected',async()=>assert.equal((await post({email:'bad'}))[0],422));
 await check('Honeypot rejected',async()=>assert.equal((await post({website:'spam'}))[0],422));
 await check('Phone and WhatsApp links never returned',async()=>{const html=await (await fetch(base+'/lead-forward.php')).text();assert(!/wa\.me|whatsapp|href="tel:/i.test(html));});
 let firstId;
 await check('Responde accepts the lead: fields, key header, no visitor headers',async()=>{const [status,b]=await post();assert.equal(status,200);assert.equal(b.status,'delivered');assert.equal(b.whatsapp_url,undefined);assert.deepEqual(last,{name:'Local test',phone:'+595995000000',email:'test@example.invalid',source:'visas.com.py',pageUrl:'https://visas.com.py/contacto/',message:'Tema: Turista EE.UU.\nSynthetic integration test',tags:['web','es']});firstId=headers['idempotency-key'];assert.match(firstId,/^[A-Za-z0-9._:-]{8,128}$/);assert(firstId.startsWith(b.reference));assert.equal(headers['x-responde-test'],undefined);});
 await check('Retry is duplicate with no extra Responde call',async()=>{const before=calls;assert.equal((await post())[1].duplicate,true);assert.equal(calls,before);});
 await check('Different enquiry gets separate id',async()=>{assert.equal((await post({mensaje:'Second enquiry'}))[1].status,'delivered');assert.notEqual(headers['idempotency-key'],firstId);});
 await reset();await check('No-JS receipt in Spanish and English without phone contact',async()=>{for(const [lang,text] of [['es','Recibimos tu consulta'],['en','We received your enquiry']]){const [status,html]=await post({lang,mensaje:'No-JS synthetic '+lang},false);assert.equal(status,200);assert(html.includes(text)&&!/wa\.me|whatsapp|href="tel:/i.test(html));assert.deepEqual(last.tags,['web',lang]);}});
 await check('Accents, emoji and line breaks arrive intact; over-long text refused',async()=>{assert.equal((await post({mensaje:'Señor ñandú 🛂\r\nlínea 2'}))[1].status,'delivered');assert(last.message.endsWith('Señor ñandú 🛂\nlínea 2'));assert.equal((await post({mensaje:'ñ'.repeat(2500)}))[1].status,'delivered');assert(last.message.length<=3500);assert.equal((await post({mensaje:'ñ'.repeat(2501)}))[0],422);});
 await reset();
 for(const [name,m] of [['HTTP 201 without receipt','bad'],['Test-mode answer','test-answer'],['Responde outage','down']])await check(name+' stays pending',async()=>{mode=m;const [s,b]=await post({mensaje:'Pending '+m});assert.equal(s,202);assert.equal(b.status,'pending');});
 mode='ok';await check('Pending enquiry retry succeeds with the same key',async()=>{const id=headers['idempotency-key'];assert.equal((await post({mensaje:'Pending down'}))[1].status,'delivered');assert.equal(headers['idempotency-key'],id);});
 mode='phone';await check('Phone refused by Responde goes back to the visitor',async()=>{const [s,b]=await post({mensaje:'Refused phone'});assert.equal(s,422);assert.equal(b.field,'telefono');});
 mode='invalid';await check('Refused enquiry is never shown as received',async()=>{const [s,b]=await post({mensaje:'Refused input'});assert.equal(s,422);assert.equal(b.status,'error');});
 mode='timeout';await check('Responde timeout stays pending',async()=>assert.equal((await post({mensaje:'Timeout at mock'}))[1].status,'pending'));mode='ok';
 await reset();await configure('');await check('Missing key: saved locally, reported as pending, nothing sent',async()=>{const before=calls,[s,b]=await post({mensaje:'No key yet'});assert.equal(s,202);assert.equal(b.status,'pending');assert.equal(calls,before);});
 await configure('wrong-key-for-test');await check('Wrong key stays pending for a later retry',async()=>assert.equal((await post({mensaje:'Wrong key'}))[1].status,'pending'));await configure();
 await check('Private copy of every enquiry, no key inside',async()=>{for(const [,row] of await rows()){assert(row.payload.phone);assert(!JSON.stringify(row).includes(KEY));}});
 await check('Scheduled retry delivers what was waiting, skips refused ones, keeps its key',async()=>{for(const [f,row] of await rows())if(row.status==='pending')await writeFile(f,JSON.stringify({...row,last_attempt:0}));const [code,out]=await cli('scripts/queue.php','--send','--prune');assert.equal(code,0,out);const r=JSON.parse(out);assert.equal(r.pending,0);assert.equal(r.rejected,2);for(const [f,row] of await rows())if(row.status==='delivered')assert(stored.has(path.basename(f,'.json')));});
 await check('Private copies are removed after 30 days',async()=>{const [[old],[fresh]]=await rows();const row=JSON.parse(await readFile(old,'utf8'));await writeFile(old,JSON.stringify({...row,created:row.created-31*86400}));await cli('scripts/queue.php','--prune');const left=(await rows()).map(r=>r[0]);assert(!left.includes(old)&&left.includes(fresh));});
 await check('Old attempt counters are removed, recent ones stay',async()=>{const f=path.join(storage,'rate.json'),has=async()=>(await readdir(storage)).includes('rate.json');await post({telefono:'x'});await cli('scripts/queue.php','--prune');assert(await has());const past=new Date(Date.now()-2*3600e3);await utimes(f,past,past);await cli('scripts/queue.php','--prune');assert(!(await has()));});
 await check('Connection check uses test mode and stores nothing',async()=>{const before=stored.size,[code,out]=await cli('scripts/responde-check.php','--send-test');assert.equal(code,0,out);assert.equal(headers['x-responde-test'],'1');assert.equal(stored.size,before);assert(!out.includes(KEY));});
 await check('No-JS form retains escaped input on error',async()=>{const [s,html]=await post({telefono:'x',nombre:'<script>alert(1)</script>'},false);assert.equal(s,422);assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));assert.ok(html.includes(`value="${token.csrf}"`));});
 await reset();await check('Rate limit enforces 8 attempts per 10 minutes',async()=>{for(let i=0;i<8;i++)assert.equal((await post({telefono:'x'}))[0],422);assert.equal((await post({telefono:'x'}))[0],429);});
 await reset();await mkdir(path.join(storage,'rate.json'));await check('Unavailable private storage fails clearly',async()=>assert.equal((await post())[0],503));await rm(path.join(storage,'rate.json'),{recursive:true});
 await check('Private/source paths inaccessible',async()=>{for(const p of ['/lib/leads.php','/scripts/queue.php','/scripts/responde-check.php','/content.mjs','/.env','/package.json'])assert.equal((await fetch(base+p)).status,404);});
 await check('Missing page 404 and index redirect',async()=>{assert.equal((await fetch(base+'/missing-audit-page/')).status,404);const r=await fetch(base+'/contacto/index.html',{redirect:'manual'});assert.equal(r.status,301);assert.equal(r.headers.get('location'),'/contacto/');});
 console.log(`${count} integration checks passed. All submissions used a localhost mock; no real leads sent.`);
}finally{php.kill();mock.closeAllConnections();mock.close();await new Promise(r=>php.once('exit',r));await rm(storage,{recursive:true,force:true});}
