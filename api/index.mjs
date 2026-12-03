import {waitUntil} from '@vercel/functions';
import {randomUUID} from 'node:crypto';
import {cameraList,saveCamera,cameraGrants,probeCamera,startCamera,closeCamera,cameraMedia} from '../lib/cameras.mjs';
import {detailedKinds,detailedReport} from '../lib/detail-reports.mjs';
import {recipients,broadcast} from '../lib/resident-messages.mjs';
import {registerDevice,pushStatus,processPush,pushReady} from '../lib/push.mjs';
import {database,asUser,databaseConfigured} from '../lib/db.mjs';
import {catalog,readable,clean,cents} from '../lib/catalog.mjs';
import {passwordHash,passwordMatches,createSession,session,tokenFrom,hashToken,throttle} from '../lib/auth.mjs';
import {permission,journal,issue,collect,approve} from '../lib/finance.mjs';
import {permissions,createPeriod,closePeriod,reverse,detailedInvoice,generate,generateMaintenance,reports,writePermission,isoDate} from '../lib/platform.mjs';
import {googleReady,googleStart,googleCallback,mobileExchange,updateProfile} from '../lib/identity.mjs';
import {createTowerWithZeroBalance,generateUnitsBatch,transferWithinTower,submitPaymentProof,reviewPaymentProof,createExpenseDistribution,collectMulti,applyCreditToInvoice,exemptFine,initiateTowerTransfer,respondTowerTransfer,archiveTower,deleteTowerSafely,exportTowerBackup,importTowerBackup,reconcileMoneyAccount,reopenPeriod} from '../lib/tower-operations.mjs';
import {getMonthlyCollections,quickCollect,generateMonthDues,assignResident} from '../lib/monthly-collections.mjs';
import {createSupportTicket,addSupportMessage,requestSupportAccess,approveSupportAccess,revokeSupportAccess,checkSupportAccessActive} from '../lib/support-system.mjs';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const uuid=v=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v||'');
async function body(req){if(req.body&&typeof req.body==='object')return req.body;const parts=[];let size=0;for await(const chunk of req){const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=buf.length;if(size>750000)throw fail('Request too large',413);parts.push(buf);}const data=size?Buffer.concat(parts).toString('utf8'):'';try{return data?JSON.parse(data):{};}catch{throw fail('Invalid JSON');}}
const cookie=(token,secure)=>`tf_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${token?2592000:0}${secure?'; Secure':''}`;
const reportWindow=(from,to)=>{const end=isoDate(to||new Date().toISOString().slice(0,10)),start=isoDate(from||new Date(Date.now()-364*86400000).toISOString().slice(0,10));if(start>end)throw fail('Invalid date range');if(Date.parse(end)-Date.parse(start)>100*365.25*86400000)throw fail('Date range cannot exceed 100 years');return [start,end];};
// Tenant-scoped writes run under the RLS-enforcing client role. Only flows that
// legitimately cross tenant boundaries (creating a workspace, support staff,
// physical deletion) use the privileged service context.
async function tenantContext(user,fn){return database().transaction(async c=>{await c.query("select set_config('app.user_id',$1,true)",[user.id]);await c.query('set local role towerflow_client');return fn(c);});}
async function serviceContext(user,fn){return database().transaction(async c=>{await c.query("select set_config('app.user_id',$1,true)",[user.id]);return fn(c);});}
const context=tenantContext;
export default async function handler(req,res){
  const requestId=String(req.headers['x-request-id']||randomUUID()).slice(0,64);let route='',httpMethod=(req.method||'GET').toUpperCase(),method=httpMethod;
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");res.setHeader('X-Request-Id',requestId);
 const send=(value,status=200)=>{res.statusCode=status;res.end(JSON.stringify(value));};
 const isHttps = !!process.env.VERCEL || (process.env.APP_ORIGIN || '').startsWith('https:');
 try{
 const u=new URL(req.url,'http://localhost');route=u.pathname.replace(/^\/api\/?/,'').replace(/\/$/,'');httpMethod=(req.method||'GET').toUpperCase();method=String(req.headers['x-http-method-override']||httpMethod).toUpperCase();
 if(route==='health'){if(method!=='GET')throw fail('Method not allowed',405);const configured=databaseConfigured();if(configured)await database().transaction(c=>c.query('select 1'));return send({service:'TowerFlow',database:configured?'ready':'unconfigured',ai:false},configured?200:503);}
 if(route==='auth/providers'&&method==='GET')return send({google:googleReady(),password:true});
 if(route==='auth/google/start'&&method==='GET'){const location=await googleStart(req,u,res);res.statusCode=302;res.setHeader('Location',location);return res.end();}
 if(route==='auth/google/callback'&&method==='GET'){
 try{const location=await googleCallback(req,u,res,token=>cookie(token,isHttps));res.statusCode=302;res.setHeader('Location',location);return res.end();}catch(error){res.statusCode=302;res.setHeader('Location',(process.env.APP_ORIGIN||'http://localhost:3000')+'/?google_error='+encodeURIComponent(error.status?error.message:'Google sign-in could not be verified'));return res.end();}}
 if(!['GET','HEAD'].includes(method)){

 const expected=process.env.APP_ORIGIN||(process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'http://localhost:3000');
 if(req.headers.origin&&req.headers.origin!==expected)throw fail('Origin not allowed',403);
 if(!req.headers.origin&&!req.headers.authorization&&req.headers['x-towerflow-client']!=='android'&&process.env.NODE_ENV==='production')throw fail('Origin required',403);
 }
 if(['auth/register','auth/login'].includes(route)&&method==='POST'){
 const b=await body(req);const email=String(b.email||'').trim().toLowerCase();const pass=String(b.password||'');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||pass.length<12||pass.length>128)throw fail('Valid email and password of 12–128 characters required');
 await database().transaction(c=>throttle(c,email));
 const result=await database().transaction(async c=>{
 let user;
 if(route==='auth/register'){
 if(!String(b.name||'').trim()||!String(b.organization||'').trim())throw fail('Name and organization required');
 user=(await c.query('insert into private.users(email,password_hash,name) values($1,$2,$3) returning id,email,name',[email,await passwordHash(pass),String(b.name).slice(0,160)])).rows[0];
 const org=(await c.query('insert into organizations(name) values($1) returning id',[String(b.organization).slice(0,160)])).rows[0];
 await c.query("insert into private.memberships values($1,$2,'admin')",[org.id,user.id]);
 await c.query("select set_config('app.user_id',$1,true)",[user.id]);
 for(const a of [['1100','Cash','asset'],['1200','Receivables','asset'],['4000','Rental income','income'],['5000','Operating expenses','expense']])await c.query('insert into accounts(org_id,code,name,kind) values($1,$2,$3,$4) on conflict(org_id,code) do nothing',[org.id,...a]);
 }else{
 const row=(await c.query('select * from private.users where email=$1',[email])).rows[0];
 const valid=await passwordMatches(pass,row?.password_hash||'00000000000000000000000000000000:'+ '00'.repeat(64));
 if(!row||!valid)throw fail('Invalid email or password',401);user={id:row.id,email:row.email,name:row.name};
 }
 return {user,token:await createSession(c,user.id)};
 });res.setHeader('Set-Cookie',cookie(result.token,isHttps));return send(req.headers['x-towerflow-client']==='android'?result:{user:result.user},route==='auth/register'?201:200);
 }
 if(route==='auth/mobile/exchange'&&method==='POST')return send(await mobileExchange(await body(req)));
 const user=await session(req);if(!user)throw fail('Sign in required',401);
 if(route==='auth/logout'&&method==='POST'){await database().transaction(c=>c.query('delete from private.sessions where token_hash=$1',[hashToken(tokenFrom(req))]));res.setHeader('Set-Cookie',cookie('',isHttps));return send({ok:true});}
 if(route==='push/devices'&&method==='POST'){const b=await body(req);return send(await database().transaction(c=>registerDevice(c,user.id,b.token)));}
 if(route==='push/devices/remove'&&method==='POST'){const b=await body(req);return send(await database().transaction(c=>registerDevice(c,user.id,b.token,true)));}
 if(route==='me/profile'&&method==='PATCH')return send({user:await updateProfile(user,await body(req))});
 if(route==='me/security'&&method==='GET')return send(await database().transaction(async c=>({googleLinked:!!(await c.query("select 1 from private.oauth_accounts where provider='google' and user_id=$1",[user.id])).rows.length,passwordEnabled:!!(await c.query('select 1 from private.users where id=$1 and password_hash is not null',[user.id])).rows.length,googleAvailable:googleReady()})));
 if(route==='me'&&method==='GET'){const orgs=await database().transaction(c=>c.query('select o.*,m.role from organizations o join private.memberships m on m.org_id=o.id where m.user_id=$1 order by o.created_at',[user.id]));return send({user,organizations:orgs.rows});}
 if(route==='support_tickets'&&method==='POST'){const b=await body(req);const targetOrg=b.org_id||u.searchParams.get('org')||null;return send(await serviceContext(user,async c=>{let validOrg=null;if(targetOrg){const member=(await c.query('select 1 from private.memberships where org_id=$1 and user_id=$2',[targetOrg,user.id])).rows.length>0;if(member)validOrg=targetOrg;}if(!validOrg){const userOrg=(await c.query('select org_id from private.memberships where user_id=$1 order by org_id limit 1',[user.id])).rows[0];validOrg=userOrg?.org_id||null;}b.org_id=validOrg;if(b.property_id&&validOrg){const property=(await c.query('select 1 from public.properties where org_id=$1 and id=$2',[validOrg,b.property_id])).rows.length>0;if(!property)throw fail('Property not found',404);}return createSupportTicket(c,user.id,b);}),201);}
 if(route.startsWith('support_tickets/')&&route.endsWith('/messages')&&method==='POST'){const tid=route.split('/')[1];const b=await body(req);return send(await serviceContext(user,c=>addSupportMessage(c,user.id,tid,b.message)),201);}
 if(route==='support_access/active'&&method==='GET'){const requestedOrg=u.searchParams.get('org');if(requestedOrg&&!uuid(requestedOrg))throw fail('Invalid organization');return send({active:await serviceContext(user,c=>checkSupportAccessActive(c,user.id,requestedOrg))});}
 if(route==='support_grants/request'&&method==='POST'){const b=await body(req);if(!uuid(b.ticket_id))throw fail('Invalid ticket');return send(await serviceContext(user,c=>requestSupportAccess(c,user.id,b.ticket_id,null,null,b.hours)),201);}
 if(route==='organizations'&&method==='POST'){const b=await body(req);if(!String(b.name||'').trim())throw fail('Name required');return send(await serviceContext(user,async c=>{const o=(await c.query('insert into organizations(name) values($1) returning *',[String(b.name).slice(0,160)])).rows[0];await c.query("insert into private.memberships values($1,$2,'admin')",[o.id,user.id]);for(const a of [['1100','Cash','asset'],['1200','Receivables','asset'],['4000','Rental income','income'],['5000','Operating expenses','expense']])await c.query('insert into accounts(org_id,code,name,kind) values($1,$2,$3,$4) on conflict(org_id,code) do nothing',[o.id,...a]);return o;}),201);}
 const org=u.searchParams.get('org');if(!uuid(org))throw fail('Organization required');
 if(route==='cameras'&&method==='GET')return send(await context(user,c=>cameraList(c,org,user.id)));
 if(route==='cameras'&&method==='POST')return send({id:await context(user,async c=>saveCamera(c,org,user.id,await body(req)))},201);
 if(route.startsWith('cameras/')){
 const [,cam,action,stream,file]=route.split('/');
 if(!action&&method==='PATCH')return send({id:await context(user,async c=>saveCamera(c,org,user.id,await body(req),cam))});
 if(action==='grants'&&['GET','POST'].includes(method))return send(await context(user,async c=>cameraGrants(c,org,user.id,cam,method==='POST'?await body(req):null)));
 if(action==='test'&&method==='POST')return send(await context(user,c=>probeCamera(c,org,user.id,cam)));
 if(action==='live'&&method==='POST')return send(await context(user,c=>startCamera(c,org,user.id,cam)));
 if(action==='close'&&method==='POST'){const b=await body(req);return send(await context(user,c=>closeCamera(c,org,user.id,cam,b.session_id)));}
 if(action==='media'&&method==='GET'){const media=await context(user,c=>cameraMedia(c,org,user.id,cam,stream,file));res.setHeader('Content-Type',media.type);res.statusCode=200;return res.end(media.data);}
 }
 if(route==='reports'&&method==='GET'&&detailedKinds.includes(u.searchParams.get('kind'))){const from=isoDate(u.searchParams.get('from')||'0001-01-01'),to=isoDate(u.searchParams.get('to')||new Date().toISOString().slice(0,10));const [start,end]=reportWindow(u.searchParams.get('from'),u.searchParams.get('to'));const limit=Number(u.searchParams.get('limit')||500),offset=Number(u.searchParams.get('offset')||0);if(!Number.isInteger(limit)||limit<1||limit>500||!Number.isInteger(offset)||offset<0||offset>20000)throw fail('Invalid pagination');return send(await asUser(user.id,c=>detailedReport(c,org,u.searchParams.get('kind'),start,end,u.searchParams.get('property_id'),limit,offset)));}
 if(route==='broadcasts/recipients'&&method==='GET'){const unitIds=u.searchParams.get('scope')==='units'?(u.searchParams.get('unit_ids')||'').split(',').filter(Boolean):null;const r=await context(user,c=>recipients(c,org,u.searchParams.get('property_id'),unitIds));return send({registered:r.registered,unlinked:r.unlinked,pushConfigured:pushReady()});}
 if(route==='broadcasts'&&method==='POST'){const b=await body(req);const result=await context(user,c=>broadcast(c,org,user.id,b));if(process.env.VERCEL&&pushReady())waitUntil(processPush(org).catch(()=>{}));return send({...result,pushConfigured:pushReady()});}
 if(route==='broadcasts'&&method==='GET')return send(await context(user,async c=>{await permission(c,org,'manage');return (await c.query("select action,created_at from audit_logs where org_id=$1 and entity='resident_broadcasts' order by created_at desc limit 50",[org])).rows.map(x=>({...JSON.parse(x.action),created_at:x.created_at}));}));
 if(route==='push/status'&&method==='GET')return send(await context(user,async c=>{await permission(c,org,'manage');return pushStatus(c,org);}));
 if(route==='push/process'&&method==='POST'){await context(user,c=>permission(c,org,'manage'));const result=await processPush(org,{budgetMs:20000});if(process.env.VERCEL&&pushReady())waitUntil(processPush(org).catch(()=>{}));return send(result);}
 if(route==='permissions'&&['GET','POST'].includes(method)){const b=method==='POST'?await body(req):null;return send(await context(user,c=>permissions(c,org,user.id,b)));}
 if(route==='reports'&&method==='GET'){const [from,to]=reportWindow(u.searchParams.get('from'),u.searchParams.get('to'));return send(await asUser(user.id,c=>reports(c,org,u.searchParams.get('kind')||'profit_loss',from,to)));}
 if(route==='dashboard'&&method==='GET')return send(await asUser(user.id,async c=>{const result={units:{total:0,occupied:0,vacant:0,maintenance:0,owned:0,rented:0},invoices:{total:0},receipts:{total:0},tickets:{total:0}};try{const u=await c.query('select count(*)::int total,count(*) filter(where status in (\'occupied\',\'owned\') or coalesce(nullif(to_jsonb(units.*)->>\'ownership_type\',\'\'),\'rental\')=\'owned\' or id in (select unit_id from ownerships where org_id=$1))::int occupied,count(*) filter(where status=\'vacant\' and coalesce(nullif(to_jsonb(units.*)->>\'ownership_type\',\'\'),\'rental\')<>\'owned\' and id not in (select unit_id from ownerships where org_id=$1))::int vacant,count(*) filter(where status=\'maintenance\')::int maintenance from units where org_id=$1',[org]);if(u.rows[0])Object.assign(result.units,u.rows[0]);try{const extra=await c.query('select count(*) filter(where status=\'owned\' or coalesce(nullif(to_jsonb(units.*)->>\'ownership_type\',\'\'),\'rental\')=\'owned\' or id in (select unit_id from ownerships where org_id=$1))::int owned,count(*) filter(where status=\'occupied\' or id in (select unit_id from leases where org_id=$1 and status=\'active\'))::int rented from units where org_id=$1',[org]);if(extra.rows[0])Object.assign(result.units,extra.rows[0]);}catch{}}catch{}try{const inv=await c.query("select coalesce(sum(amount),0) total from invoices where org_id=$1 and status<>'draft'",[org]);if(inv.rows[0])result.invoices=inv.rows[0];}catch{}try{const rec=await c.query('select coalesce(sum(amount),0) total from receipts where org_id=$1',[org]);if(rec.rows[0])result.receipts=rec.rows[0];}catch{}try{const tic=await c.query("select count(*)::int total from tickets where org_id=$1 and status not in ('closed','resolved')",[org]);if(tic.rows[0])result.tickets=tic.rows[0];}catch{}return result;}));
 if(route==='accounting_periods'&&method==='POST')return send(await context(user,async c=>createPeriod(c,org,await body(req))),201);
 if(route==='recurring_charges/generate'&&method==='POST'){const b=await body(req);return send(await context(user,c=>generate(c,org,user.id,b.through)));}
 if(route==='maintenance_plans/generate'&&method==='POST'){const b=await body(req);return send(await context(user,c=>generateMaintenance(c,org,user.id,b.through)));}
 if(route==='members'&&method==='GET')return send(await context(user,async c=>{await permission(c,org,'manage');return (await c.query('select u.id,u.name,u.email,m.role from private.memberships m join private.users u on u.id=m.user_id where m.org_id=$1',[org])).rows;}));
 if(route==='members'&&method==='POST'){
 const b=await body(req);if(!['admin','manager','accountant','technician','resident','viewer'].includes(b.role))throw fail('Invalid role');
 return send(await context(user,async c=>{if(!(await c.query("select 1 from private.memberships where org_id=$1 and user_id=$2 and role='admin'",[org,user.id])).rows.length)throw fail('Administrator required',403);
 const target=(await c.query('select id from private.user_by_email($1,$2)',[org,String(b.email).trim().toLowerCase()])).rows[0];if(!target)throw fail('User must create an account first',404);if(target.id===user.id)throw fail('Cannot change your own role');if(b.role!=='admin'&&(await c.query('select private.is_platform_owner($1,$2) owned',[org,target.id])).rows[0].owned)throw fail('App owner must retain administration access',403);
 await c.query('insert into private.memberships values($1,$2,$3) on conflict(org_id,user_id) do update set role=excluded.role',[org,target.id,b.role]);
 if(b.party_id){const changed=await c.query('update parties set user_id=$1 where org_id=$2 and id=$3 returning id',[target.id,org,b.party_id]);if(!changed.rows.length)throw fail('Party not found',404);}
 await c.query("insert into audit_logs(org_id,actor_id,entity,entity_id,action) values($1,$2,'memberships',$3,$4)",[org,user.id,target.id,'role:'+b.role]);return {ok:true};}));
 }
 
 const [entity,id,action]=route.split('/');
 if(entity==='accounting_periods'&&id&&action==='close'&&method==='POST')return send(await context(user,c=>closePeriod(c,org,user.id,id)));
 if(entity==='journals'&&id&&action==='reverse'&&method==='POST'){const b=await body(req);return send(await context(user,c=>reverse(c,org,user.id,id,b)));}
 if(entity==='tickets'&&id&&action==='comments'&&method==='POST'){const b=await body(req);if(!String(b.body||'').trim()||String(b.body).length>4000)throw fail('Comment required');const visible=await asUser(user.id,c=>c.query('select id from tickets where id=$1 and org_id=$2',[id,org]));if(!visible.rows.length)throw fail('Ticket not found',404);return send(await context(user,async c=>(await c.query('insert into ticket_comments(org_id,ticket_id,body,created_by) values($1,$2,$3,$4) returning *',[org,id,b.body,user.id])).rows[0]),201);}
 if(entity==='notifications'&&id&&action==='read'&&method==='POST')return send(await context(user,async c=>{const r=await c.query('update notifications set read_at=now() where id=$1 and org_id=$2 and user_id=$3 returning id',[id,org,user.id]);if(!r.rows.length)throw fail('Notification not found',404);return {ok:true};}));
 if(entity==='journals'&&!id&&method==='POST')return send(await context(user,async c=>{await writePermission(c,org,'journals');const b=await body(req);if(b.entry_date)isoDate(b.entry_date);return {id:await journal(c,org,user.id,String(b.description||'Journal').slice(0,4000),b.lines,b.entry_date)};}),201);
 if(entity==='invoices'&&id&&action&&method==='POST'){const b=await body(req);return send(await context(user,c=>action==='issue'?issue(c,org,user.id,id):action==='collect'?collect(c,org,user.id,id,b.amount,b.reference):Promise.reject(fail('Unknown action',404))));}
 if(entity==='expenses'&&id&&action==='decide'&&method==='POST'){const b=await body(req);return send(await context(user,c=>approve(c,org,user.id,id,b.decision)));}
 if(route==='properties/create-tower'&&method==='POST'){const b=await body(req);return send(await context(user,c=>createTowerWithZeroBalance(c,org,user.id,b)),201);}
 if(route==='collections/monthly'&&method==='GET'){const m=u.searchParams.get('month');return send(await context(user,c=>getMonthlyCollections(c,org,user.id,m)));}
 if(route==='collections/quick-collect'&&method==='POST'){const b=await body(req);return send(await context(user,c=>quickCollect(c,org,user.id,b)),200);}
 if(route==='collections/generate-month'&&method==='POST'){const b=await body(req);return send(await context(user,c=>generateMonthDues(c,org,user.id,b)),200);}
 if(entity==='units'&&id&&action==='assign-resident'&&method==='POST'){const b=await body(req);return send(await context(user,c=>assignResident(c,org,user.id,id,b)),200);}
 if(route==='collections/multi'&&method==='POST'){const b=await body(req);return send(await context(user,c=>collectMulti(c,org,user.id,b)),200);}
 if(route==='expense_distributions'&&method==='POST'){const b=await body(req);return send(await context(user,c=>createExpenseDistribution(c,org,user.id,b)),201);}
 if(entity==='properties'&&id&&action==='units_batch'&&method==='POST'){const b=await body(req);return send(await context(user,c=>generateUnitsBatch(c,org,user.id,id,b)),201);}
 if(entity==='properties'&&id&&action==='transfer_funds'&&method==='POST'){const b=await body(req);return send(await context(user,c=>transferWithinTower(c,org,user.id,id,b.from_account_id,b.to_account_id,b.amount,b.note)),200);}
 if(entity==='properties'&&id&&action==='archive'&&method==='POST')return send(await context(user,c=>archiveTower(c,org,user.id,id)),200);
 if(entity==='properties'&&id&&!action&&method==='DELETE')return send(await serviceContext(user,c=>deleteTowerSafely(c,org,user.id,id,u.searchParams.get('force')==='true')),200);
 if(entity==='properties'&&id&&action==='backup'&&method==='GET')return send(await context(user,c=>exportTowerBackup(c,org,user.id,id)),200);
 if(entity==='properties'&&id&&action==='transfer_management'&&method==='POST'){const b=await body(req);return send(await context(user,c=>initiateTowerTransfer(c,org,user.id,id,b.target_email,b.notes)),201);}
 if(entity==='management_transfers'&&id&&action==='respond'&&method==='POST'){const b=await body(req);return send(await context(user,c=>respondTowerTransfer(c,org,user.id,id,b.accept)),200);}
 if(entity==='payment_proofs'&&id&&action==='review'&&method==='POST'){const b=await body(req);return send(await context(user,c=>reviewPaymentProof(c,org,user.id,id,b.decision,b.rejection_reason)),200);}
 if(entity==='fines'&&id&&action==='exempt'&&method==='POST'){const b=await body(req);return send(await context(user,c=>exemptFine(c,org,user.id,id,b.reason)),200);}
 if(entity==='credit_balances'&&id&&action==='apply'&&method==='POST'){const b=await body(req);return send(await context(user,c=>applyCreditToInvoice(c,org,user.id,id,b.invoice_id,b.amount)),200);}
 if(entity==='support_grants'&&id&&action==='approve'&&method==='POST'){const b=await body(req);return send(await context(user,c=>approveSupportAccess(c,user.id,id,b.allow_download)),200);}
 if(entity==='support_grants'&&id&&action==='revoke'&&method==='POST')return send(await context(user,c=>revokeSupportAccess(c,user.id,id)),200);
 if(route==='properties/import_backup'&&method==='POST'){const b=await body(req);return send(await context(user,c=>importTowerBackup(c,org,user.id,b)),201);}
 if(route==='reconciliations'&&method==='POST'){const b=await body(req);return send(await context(user,c=>reconcileMoneyAccount(c,org,user.id,b)),201);}
 if(entity==='periods'&&id&&action==='reopen'&&method==='POST'){const b=await body(req);return send(await context(user,c=>reopenPeriod(c,org,user.id,id,b.reason)),200);}
 if(readable.includes(entity)&&method==='GET')return send(await asUser(user.id,async c=>{
 const limit=Math.min(500,Math.max(1,Number(u.searchParams.get('limit')||100))),offset=Math.max(0,Number(u.searchParams.get('offset')||0));if(!Number.isInteger(limit)||!Number.isInteger(offset))throw fail('Invalid pagination');
 const params=[org];let where='org_id=$1';if(id){params.push(id);where+=' and id=$'+params.length;}if(entity==='units'&&u.searchParams.get('property_id')){params.push(u.searchParams.get('property_id'));where+=' and property_id=$'+params.length;}
 const q=u.searchParams.get('q')?.slice(0,120),searchable=(catalog[entity]?.fields||[]).filter(k=>['name','title','description','number','email','phone','address','reference','code','body'].includes(k));if(q&&searchable.length){params.push('%'+q+'%');where+=' and ('+searchable.map(k=>k+' ilike $'+params.length).join(' or ')+')';}
 const orderClause=entity==='trial_balance'?'code':(entity==='notifications'?'read_at is not null, created_at desc nulls last, id desc':(['announcements','audit_logs','tickets','expenses'].includes(entity)?'created_at desc nulls last, id desc':'id'));
 const count=(await c.query('select count(*)::int total from public.'+entity+' where '+where,params)).rows[0].total;res.setHeader('X-Total-Count',String(count));params.push(limit,offset);return (await c.query('select * from public.'+entity+' where '+where+' order by '+orderClause+' limit $'+(params.length-1)+' offset $'+params.length,params)).rows;}));
 if(catalog[entity]&&['POST','PATCH'].includes(method)&&!action){
 if(id&&['invoices','expenses'].includes(entity))throw fail('Financial documents cannot be edited here',405);
 const raw=await body(req);if(entity==='invoices'&&method==='POST'&&raw.lines)return send(await context(user,c=>detailedInvoice(c,org,raw)),201);
 const data=clean(entity,raw,method==='PATCH');const keys=Object.keys(data);if(!keys.length)throw fail('No fields supplied');
 if(data.amount)cents(data.amount);
 const work=async c=>{
 if(entity==='money_accounts'&&method==='POST'&&!data.account_id){
 const defaultAcc=(await c.query("select id from accounts where org_id=$1 and kind='asset' order by code limit 1",[org])).rows[0];
 if(defaultAcc){data.account_id=defaultAcc.id;}else{const newAcc=(await c.query("insert into accounts(org_id,code,name,kind) values($1,'1100','Cash','asset') returning id",[org])).rows[0];data.account_id=newAcc.id;}
 keys.push('account_id');
 }
 if(['invoices','expenses','recurring_charges','maintenance_plans'].includes(entity))await writePermission(c,org,entity,id?'update':'create');
 if(entity==='tickets'&&id&&data.status){
 const previous=(await c.query('select status from tickets where org_id=$1 and id=$2 for update',[org,id])).rows[0];
 if(!previous)throw fail('Ticket not found',404);
 const next={open:['assigned','in_progress'],assigned:['in_progress','open'],in_progress:['resolved','assigned'],resolved:['closed','in_progress'],closed:[]};
 if(data.status!==previous.status&&!next[previous.status].includes(data.status))throw fail('Invalid ticket status transition',409);
 if(data.status==='closed')await permission(c,org,'manage');
 }
  const writeRecord=async(recordData)=>{
    let currentKeys=Object.keys(recordData);
    while(currentKeys.length>0){
      try{
        const vals=currentKeys.map(k=>recordData[k]);
        return id
          ? await c.query(`update public.${entity} set ${currentKeys.map((k,i)=>`${k}=$${i+3}`).join(',')} where org_id=$1 and id=$2 returning *`,[org,id,...vals])
          : await c.query(`insert into public.${entity}(org_id,${currentKeys.join(',')}) values($1,${currentKeys.map((_,i)=>'$'+(i+2)).join(',')}) returning *`,[org,...vals]);
      }catch(err){
        if(err.code==='42703'&&process.env.NODE_ENV!=='production'){
          const m=err.message.match(/column "([^"]+)"/);
          const col=m?m[1]:null;
          if(col&&currentKeys.includes(col)){
            console.warn(`[Auto-Schema Fallback]: Table public.${entity} lacks column "${col}". Retrying write without it...`);
            currentKeys=currentKeys.filter(k=>k!==col);
            delete recordData[col];
            continue;
          }
        }
        throw err;
      }
    }
    throw fail('No valid fields could be persisted',400);
  };
  const r=await writeRecord({...data});
 if(!r.rows.length)throw fail('Record not found or permission denied',404);return r.rows[0];};
 return send(await (['invoices','expenses','recurring_charges','maintenance_plans'].includes(entity)?context(user,work):asUser(user.id,work)),id?200:201);
 }
 throw fail('Not found',404);
 }catch(e){const status=e.status||({'23505':409,'23503':400,'23514':400,'23502':400,'22001':400,'22P02':400,'22007':400,'42501':403,'P0001':400})[e.code]||500;if(status===500&&process.env.NODE_ENV!=='test')console.error(JSON.stringify({event:'api_500',requestId,route,wireMethod:httpMethod,method,code:e.code||null,message:String(e.message||'').slice(0,300)}));send({error:status===500&&process.env.NODE_ENV==='production'?'Internal server error':e.message,code:status===500&&process.env.NODE_ENV==='production'?null:(e.code||null)},status);}
}
