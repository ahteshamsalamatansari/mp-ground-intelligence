import { NextResponse } from "next/server";
import constituenciesJson from "@/data/constituencies.json";
import districtsJson from "@/data/districts.json";
import lokSabhaJson from "@/data/lok-sabha.json";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "mp-ground-intelligence",
    supabaseConfigured: isSupabaseServerConfigured(),
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
    datasetCounts: {
      constituencies: constituenciesJson.length,
      districts: districtsJson.length,
      lokSabhaSeats: lokSabhaJson.length,
    },
    timestamp: new Date().toISOString(),
  });
}
