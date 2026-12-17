import { getAuth } from "@/server/auth";
import { tanganiAuth } from "@/server/auth-handler";

async function tangani(req: Request) {
  return tanganiAuth(await getAuth(), req);
}

export { tangani as GET, tangani as POST };
