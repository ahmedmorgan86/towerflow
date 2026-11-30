import {test} from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {migrate} from '../lib/migrations.mjs';

test('migrations record checksums and reject drift',async()=>{
  const db=new PGlite();await db.waitReady;
  try{
    await migrate(db);
    const rows=(await db.query("select file,checksum from private.schema_migrations where file='012_rls_hardening.sql'")).rows;
    assert.equal(rows.length,1);
    assert.match(rows[0].checksum,/^[a-f0-9]{64}$/);
    await db.query("update private.schema_migrations set checksum=repeat('0',64) where file='012_rls_hardening.sql'");
    await assert.rejects(migrate(db),/Migration changed after it was applied: 012_rls_hardening\.sql/);
  }finally{await db.close();}
});
test('migrations backfill legacy checksums and stay idempotent',async()=>{
  const db=new PGlite();await db.waitReady;
  try{
    await migrate(db);
    const before=(await db.query('select count(*)::int n from private.schema_migrations')).rows[0].n;
    await migrate(db);
    assert.equal((await db.query('select count(*)::int n from private.schema_migrations')).rows[0].n,before);
    await db.query("update private.schema_migrations set checksum=null where file='010_cameras.sql'");
    await migrate(db);
    assert.match((await db.query("select checksum from private.schema_migrations where file='010_cameras.sql'")).rows[0].checksum,/^[a-f0-9]{64}$/);
  }finally{await db.close();}
});
