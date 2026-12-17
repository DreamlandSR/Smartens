import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diset (lihat .env.example)");

// Pool WebSocket: mendukung transaksi interaktif (mis. kunci baris kode undangan).
export const db = drizzle({ client: new Pool({ connectionString: url }), schema });
