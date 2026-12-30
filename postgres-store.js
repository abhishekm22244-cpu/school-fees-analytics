const {Pool}=require('pg');
const {createLedger,seed}=require('./store');

function createPostgresStore(connectionString, pool = new Pool({connectionString})) {
  async function run(operation, body) {
    const client=await pool.connect();
    try {
      await client.query('BEGIN');
      // Serialize ledger initialization and updates across application instances.
      await client.query('SELECT pg_advisory_xact_lock(731604)');
      await client.query('CREATE TABLE IF NOT EXISTS feepilot_ledger (id integer PRIMARY KEY, document jsonb NOT NULL)');
      const result=await client.query('SELECT document FROM feepilot_ledger WHERE id = 1 FOR UPDATE');
      const state=result.rows[0]?.document || seed();
      const ledger=createLedger(state);
      const response=operation ? ledger.mutate(operation,body) : ledger.snapshot();
      if(operation || !result.rows.length) {
        await client.query('INSERT INTO feepilot_ledger (id, document) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document',[JSON.stringify(state)]);
      }
      await client.query('COMMIT');
      return response;
    } catch(error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  return {snapshot:()=>run(),mutate:(operation,body)=>run(operation,body),close:()=>pool.end()};
}
module.exports={createPostgresStore};
