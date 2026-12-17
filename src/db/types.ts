import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** Tipe DB yang sama untuk Neon (aplikasi/skrip) dan PGlite (tes). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
