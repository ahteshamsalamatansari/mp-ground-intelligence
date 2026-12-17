import { NextResponse } from "next/server";
import { isOpsEntity, OPS_ENTITY_CONFIG, pickAllowedFields } from "@/lib/ops-config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ entity: string }> }
) {
  const { entity } = await context.params;
  if (!isOpsEntity(entity)) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const config = OPS_ENTITY_CONFIG[entity];
  const record = pickAllowedFields(body, config.allowedFields);

  for (const reqField of config.requiredOnCreate) {
    const val = record[reqField];
    if (val === undefined || val === null || String(val).trim() === "") {
      return NextResponse.json(
        { error: `Missing required field: ${reqField}` },
        { status: 400 }
      );
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    const now = new Date().toISOString();
    return NextResponse.json({
      mode: "local-only",
      item: {
        id: `${entity.slice(0, 3)}-${crypto.randomUUID().slice(0, 8)}`,
        ...record,
        created_at: now,
        updated_at: now,
        captured_at: now,
      },
    });
  }

  const { data, error } = await supabase
    .from(config.table)
    .insert(record)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", item: data });
}
