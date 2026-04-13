import pg from "pg"
import fs from "fs"
import path from "path"

const { Client } = pg
const client = new Client({ connectionString: process.env.DATABASE_URL })

async function run() {
  await client.connect()
  console.log("Connected to database")

  await client.query("BEGIN")
  try {
    // Run migrations in order (skip 003 which has auth.uid() Supabase-only and 004 which is Supabase-only)
    // MIGRATIONS_DIR is set explicitly in GitHub Actions; falls back to process.cwd() for Docker
    const migrationsDir = process.env.MIGRATIONS_DIR ?? path.join(process.cwd(), "supabase", "migrations")
    const files = fs
      .readdirSync(migrationsDir)
      .filter(f => f.endsWith(".sql") && !f.includes("003") && !f.includes("004"))
      .sort()

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8")
      console.log(`Running migration: ${file}`)
      await client.query(sql)
    }

    // Seed test users
    const testUsers = [
      { email: "testuser1@example.com", full_name: "Alex Johnson" },
      { email: "testuser2@example.com", full_name: "Taylor Smith" },
    ]

    for (const u of testUsers) {
      await client.query(
        `INSERT INTO users (email, full_name)
         VALUES ($1, $2)
         ON CONFLICT (email) DO NOTHING`,
        [u.email, u.full_name]
      )
      console.log(`Seeded user: ${u.email}`)
    }

    await client.query("COMMIT")
    console.log("Migrations complete")
  } catch (err) {
    await client.query("ROLLBACK")
    console.error("Migration failed:", err)
    process.exit(1)
  } finally {
    await client.end()
  }
}

run()
