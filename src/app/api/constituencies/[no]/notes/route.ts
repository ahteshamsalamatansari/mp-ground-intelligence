import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ no: string }> }
) {
  const { no } = await context.params;
  const seatNo = Number.parseInt(no, 10);
  if (!Number.isInteger(seatNo) || seatNo < 1 || seatNo > 230) {
    return NextResponse.json(
      { error: "Invalid constituency number" },
      { status: 400 }
    );
  }

  let body: { research_notes?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const researchNotes =
    typeof body.research_notes === "string" ? body.research_notes : "";

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      savedTo: "local-only",
      constituency_no: seatNo,
      research_notes: researchNotes,
    });
  }

  const { error } = await supabase
    .from("constituencies")
    .update({
      research_notes: researchNotes,
      updated_at: new Date().toISOString(),
    })
    .eq("no", seatNo);

  if (error) {
    return NextResponse.json(
      { error: error.message, savedTo: "local-fallback" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    savedTo: "supabase",
    constituency_no: seatNo,
    research_notes: researchNotes,
  });
}
