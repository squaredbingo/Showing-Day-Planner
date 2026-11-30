import { NextResponse } from "next/server";
import { getCityById } from "@/lib/cities";
import { scoreSlot } from "@/lib/scoring";
import {
  insertSavedShowing,
  listShowingsFromDate,
} from "@/lib/showingsServer";
import {
  createShowingSchema,
  validateShowingTiming,
} from "@/lib/showingValidation";
import { getTorontoNow, isSlotStarted } from "@/lib/time";
import { getCityForecast } from "@/lib/weatherServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const torontoNow = getTorontoNow();
  const result = await listShowingsFromDate(torontoNow.date);

  if (result.status === "error") {
    return NextResponse.json({ error: result.errorMessage }, { status: 503 });
  }

  const upcoming = result.showings.filter(
    (s) => !isSlotStarted(s.showingDate, s.startHour, torontoNow)
  );
  return NextResponse.json({ showings: upcoming });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = createShowingSchema.safeParse(body);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Please check your showing details.";
    return NextResponse.json({ error: firstMessage }, { status: 400 });
  }

  const input = parsed.data;
  const torontoNow = getTorontoNow();
  const timingError = validateShowingTiming(
    input.date,
    input.startHour,
    torontoNow
  );
  if (timingError) {
    return NextResponse.json({ error: timingError }, { status: 400 });
  }

  // Server computes and stores the forecast snapshot; never trust client scores.
  const city = getCityById(input.city);
  const weatherResult = await getCityForecast(city);
  if (weatherResult.forecast === null) {
    return NextResponse.json(
      {
        error:
          "Weather forecast is unavailable right now, so we cannot score this slot. Please try again.",
      },
      { status: 503 }
    );
  }

  const scored = scoreSlot(
    weatherResult.forecast,
    input.date,
    input.startHour
  );
  if (scored.status === "unavailable") {
    return NextResponse.json(
      {
        error:
          "Weather forecast is unavailable for that date and time slot. Please choose another slot or try again later.",
      },
      { status: 422 }
    );
  }

  const insertResult = await insertSavedShowing({
    city: input.city,
    address: input.address,
    showingDate: input.date,
    startHour: input.startHour,
    agentName: input.agentName,
    bookedScore: scored.score,
    bookedLabel: scored.label,
    bookedReason: scored.reason,
  });

  if (insertResult.status === "duplicate") {
    return NextResponse.json(
      { error: insertResult.errorMessage },
      { status: 409 }
    );
  }

  if (insertResult.status === "error") {
    return NextResponse.json(
      { error: insertResult.errorMessage },
      { status: 503 }
    );
  }

  return NextResponse.json({ showing: insertResult.showing }, { status: 201 });
}
