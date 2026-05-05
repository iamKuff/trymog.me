import { createClient } from "@supabase/supabase-js";
import { env, hasSupabaseServerEnv } from "@/lib/env";

export function createAdminClient() {
  if (!hasSupabaseServerEnv()) {
    throw new Error("Missing Supabase server environment variables.");
  }

  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

export async function getUserFromRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.replace("Bearer ", "");

  if (!token) {
    return null;
  }

  const supabase = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser(token);

  return user;
}
