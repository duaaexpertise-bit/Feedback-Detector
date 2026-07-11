import pg from 'pg';
const { Client } = pg;

const urls = [
  'postgresql://postgres:postgres@localhost:5432/postgres',
  'postgresql://postgres@localhost:5432/postgres',
  'postgresql://postgres:admin@localhost:5432/postgres',
  'postgresql://postgres:password@localhost:5432/postgres',
  'postgresql://postgres:root@localhost:5432/postgres',
];

async function test() {
  for (const url of urls) {
    console.log(`Testing URL: ${url}`);
    const client = new Client({ connectionString: url });
    try {
      await client.connect();
      console.log(`SUCCESS! Connected with: ${url}`);
      const res = await client.query('SELECT current_database(), current_user');
      console.log('Result:', res.rows[0]);
      await client.end();
      return;
    } catch (err) {
      console.log(`FAILED: ${err.message}`);
    }
  }
}

test();
