import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {sqlBundle} from './sql-bundle.mjs';

export const migrations=[
  ['schema.sql',"to_regclass('public.organizations')"],
  ['002_workflows.sql',"to_regprocedure('private.sync_occupancy()')"],
  ['003_read_permissions.sql',"to_regprocedure('private.can_read(uuid,text)')"],
  ['004_platform.sql',"to_regclass('public.accounting_periods')"],
  ['005_identity.sql',"to_regclass('private.oauth_accounts')"],
  ['006_owner_push.sql',"to_regclass('private.platform_owners')"],
  ['007_master_system.sql',"to_regclass('public.money_accounts')"],
  ['008_units_ownership_and_fixes.sql',"(select column_name from information_schema.columns where table_schema='public' and table_name='units' and column_name='ownership_type')"],
  ['009_unit_number.sql',"(select column_name from information_schema.columns where table_schema='public' and table_name='units' and column_name='unit_number')"],
  ['010_cameras.sql',"to_regclass('public.cameras')"],
  ['011_mulakhub_sandok_instapay.sql',"(select column_name from information_schema.columns where table_schema='public' and table_name='properties' and column_name='instapay_id')"],
  ['012_rls_hardening.sql',"to_regprocedure('private.camera_manage(uuid)')"]
];

const MIGRATION_LOCK = 493018273;
const checksum = sql => createHash('sha256').update(sql).digest('hex');

async function loadMigration(file){
  try { return await readFile(new URL('../db/'+file,import.meta.url),'utf8'); }
  catch { return sqlBundle[file]; }
}

export async function migrate(client){
  await client.query('select pg_advisory_lock($1)',[MIGRATION_LOCK]);
  let failed=false;
  try{
    await client.query('create schema if not exists private');
    await client.query('create table if not exists private.schema_migrations(file text primary key, applied_at timestamptz not null default now(), checksum text)');
    await client.query('alter table private.schema_migrations add column if not exists checksum text');
    for(const [file,marker] of migrations){
      const applied=(await client.query('select checksum from private.schema_migrations where file=$1',[file])).rows[0];
      const installed=(await client.query(`select ${marker} is not null installed`)).rows[0].installed;
      let sql;
      const read=async()=>{
        if(!sql){sql=await loadMigration(file);if(!sql)throw new Error('Migration SQL not found: '+file);}
        return sql;
      };
      if(applied){
        const hash=checksum(await read());
        if(applied.checksum && applied.checksum!==hash)throw new Error('Migration changed after it was applied: '+file);
        if(!applied.checksum)await client.query('update private.schema_migrations set checksum=$2 where file=$1',[file,hash]);
        continue;
      }
      if(installed){
        await client.query('insert into private.schema_migrations(file,checksum) values($1,$2)',[file,checksum(await read())]);
        continue;
      }
      const content=await read();
      if(client.exec)await client.exec(content);
      else await client.query(content);
      await client.query('insert into private.schema_migrations(file,checksum) values($1,$2)',[file,checksum(content)]);
    }
  }catch(e){
    failed=true;
    // A failed migration file can leave the session in an aborted transaction;
    // clear it before releasing the advisory lock so the pool is not wedged.
    try { await client.query('rollback'); } catch {}
    throw e;
  }finally{
    try { await client.query('select pg_advisory_unlock($1)',[MIGRATION_LOCK]); }
    catch(e){ if(!failed)throw e; }
  }
}
