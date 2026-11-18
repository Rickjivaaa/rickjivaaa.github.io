import { existsSync } from "node:fs";

// Carrega o .env para os testes de integração (banco local)
if (existsSync(".env")) process.loadEnvFile(".env");
