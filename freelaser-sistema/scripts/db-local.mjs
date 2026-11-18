// Sobe um PostgreSQL local (sem Docker) para desenvolvimento.
// Dados ficam em ~/.freelaser-pgdata (ou PGDATA_DIR). Use: npm run db:start (deixe rodando em um terminal).
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const dir = process.env.PGDATA_DIR || join(homedir(), ".freelaser-pgdata");
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "freelaser",
  password: "freelaser",
  port: 5433,
  persistent: true,
});

if (!existsSync(dir)) await pg.initialise();
await pg.start();
// O banco é criado explicitamente em UTF-8 (no Windows o cluster padrão é WIN1252, sem emoji).
// Obs.: o cluster não pode ser UTF-8 porque o caminho do projeto tem "ç".
const client = pg.getPgClient();
await client.connect();
const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = 'freelaser'");
if (!exists.rowCount) await client.query("CREATE DATABASE freelaser ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0");
await client.end();
console.log("PostgreSQL local rodando em postgresql://freelaser:freelaser@localhost:5433/freelaser");
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
