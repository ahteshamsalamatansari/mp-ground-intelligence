import { NextResponse } from "next/server";
import constituenciesJson from "@/data/constituencies.json";
import type { Constituency } from "@/types/mp-intel";

const constituencies = constituenciesJson as Constituency[];

function buildStructuredFallback(
  seat: Constituency,
  title: string,
  angle: string,
  issueTitles: string[]
) {
  const issuesLine =
    issueTitles.length > 0
      ? issueTitles.map((t) => `  - ${t}`).join("\n")
      : "  - Verify top civic bottlenecks (roads, water, PHC, schools) at block level.";

  return [
    `# EPISODE BRIEF: ${title}`,
    `Constituency: #${seat.no} ${seat.name} (${seat.reserved_for}) — ${seat.primary_district}, ${seat.division ?? "MP"} Division`,
    `Lok Sabha: #${seat.lok_sabha_no} ${seat.lok_sabha_name} | Coords: ${seat.lat}°N, ${seat.lng}°E`,
    "",
    "1. COLD OPEN (0:00–0:45)",
    angle
      ? `- Hook: ${angle}`
      : `- Visual open from ${seat.primary_district} ground locations covering ${seat.villages_count} villages and ${seat.urban_wards_count} urban wards.`,
    "",
    "2. MANDATE & NUMBERS (0:45–1:45)",
    `- Sitting MLA: ${seat.current_mla} (${seat.current_party})`,
    `- 2023 Result: ${seat.winner_2023} (${seat.winner_party_2023}, ${seat.winner_pct_2023 ?? "—"}%) vs ${seat.runner_up_2023 ?? "Runner-up"} (${seat.runner_up_party_2023 ?? "—"}, ${seat.runner_up_pct_2023 ?? "—"}%)`,
    `- Victory Margin: ${seat.margin_2023?.toLocaleString("en-IN") ?? "—"} votes | Electorate: ${seat.electorate_2023?.toLocaleString("en-IN") ?? "—"}`,
    seat.by_election_note ? `- Mandate Note: ${seat.by_election_note}` : null,
    "",
    "3. GROUND ISSUES TO VERIFY ON CAMERA",
    issuesLine,
    "",
    "4. FIELD INTERVIEW CHECKLIST",
    `- Tehsils in frame: ${seat.tehsils_covered ?? "Check district tehsil roll"}`,
    `- Towns/ULBs: ${seat.towns_covered ?? "Rural-dominant seat; verify block HQ"}`,
    "- 3 voices: local voter/farmer, youth/student, panchayat or ward representative.",
    seat.data_check ? `- LGD Data Alert: ${seat.data_check}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export async function POST(request: Request) {
  let body: {
    constituency_no?: number;
    title?: string;
    angle?: string;
    issues?: string[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const seatNo = Number(body.constituency_no);
  const seat = constituencies.find((c) => c.no === seatNo);
  if (!seat) {
    return NextResponse.json(
      { error: "Valid constituency_no (1-230) is required" },
      { status: 400 }
    );
  }

  const title = (body.title ?? `${seat.name} Ground Report`).trim();
  const angle = (body.angle ?? "").trim();
  const issueTitles = Array.isArray(body.issues) ? body.issues : [];

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      provider: "data-brief-fallback",
      outline: buildStructuredFallback(seat, title, angle, issueTitles),
    });
  }

  try {
    const prompt = [
      `Create a crisp, factual ground-reporting episode script outline (max 250 words) for Madhya Pradesh Assembly Constituency #${seat.no} ${seat.name} (${seat.reserved_for}) in ${seat.primary_district} district.`,
      `Episode Title: ${title}`,
      angle ? `Editorial Angle: ${angle}` : "",
      `Sitting MLA: ${seat.current_mla} (${seat.current_party}), 2023 Margin: ${seat.margin_2023 ?? "N/A"}, Electorate: ${seat.electorate_2023 ?? "N/A"}, Villages: ${seat.villages_count}, Urban Wards: ${seat.urban_wards_count}.`,
      issueTitles.length > 0 ? `Tracked Issues: ${issueTitles.join("; ")}` : "",
      "Structure into: 1) Cold Open Hook, 2) Key Election & LGD Facts, 3) Ground Questions & Visuals, 4) Closing Takeaway.",
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "You are a senior political & civic documentary producer in Madhya Pradesh. Be concise, neutral, and strictly factual to the provided numbers.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!aiRes.ok) {
      throw new Error(`OpenAI API ${aiRes.status}`);
    }

    const aiJson = (await aiRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = aiJson.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("Empty AI response");
    }

    return NextResponse.json({
      provider: "openai",
      outline: content,
    });
  } catch {
    return NextResponse.json({
      provider: "data-brief-fallback",
      outline: buildStructuredFallback(seat, title, angle, issueTitles),
    });
  }
}
