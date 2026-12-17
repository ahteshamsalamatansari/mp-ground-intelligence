import { NextResponse } from "next/server";
import { isOpsEntity, OPS_ENTITY_CONFIG, pickAllowedFields } from "@/lib/ops-config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ entity: string; id: string }> }
) {
  const { entity, id } = await context.params;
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
  const updates = pickAllowedFields(body, config.allowedFields);

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      mode: "local-only",
      item: { id, ...updates, updated_at: new Date().toISOString() },
    });
  }

  const payload =
    entity === "evidence"
      ? updates
      : { ...updates, updated_at: new Date().toISOString() };

  const { data, error } = await supabase
    .from(config.table)
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", item: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ entity: string; id: string }> }
) {
  const { entity, id } = await context.params;
  if (!isOpsEntity(entity)) {
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  }

  const config = OPS_ENTITY_CONFIG[entity];
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "local-only", id });
  }

  const { error } = await supabase.from(config.table).delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", id });
}
