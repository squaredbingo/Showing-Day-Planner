import "server-only";
import { getSupabaseAdmin } from "./supabaseAdmin";
import type {
  CityId,
  ForecastLabel,
  SavedShowing,
  SlotStartHour,
} from "./types";

interface DbShowingRow {
  id: string;
  city: string;
  address: string;
  showing_date: string;
  start_hour: number;
  agent_name: string;
  booked_score: number;
  booked_label: string;
  booked_reason: string;
  created_at: string;
}

function mapDbRowToShowing(row: DbShowingRow): SavedShowing {
  return {
    id: row.id,
    city: row.city as CityId,
    address: row.address,
    showingDate: row.showing_date,
    startHour: row.start_hour as SlotStartHour,
    agentName: row.agent_name,
    bookedScore: row.booked_score,
    bookedLabel: row.booked_label as ForecastLabel,
    bookedReason: row.booked_reason,
    createdAt: row.created_at,
  };
}

export type ShowingsListResult =
  | { status: "ok"; showings: SavedShowing[] }
  | { status: "error"; errorMessage: string };

export async function listShowingsFromDate(
  fromDateToronto: string
): Promise<ShowingsListResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      status: "error",
      errorMessage:
        "Saved showings database is not configured yet. Add Supabase credentials to enable team bookings.",
    };
  }

  try {
    const { data, error } = await supabase
      .from("saved_showings")
      .select(
        "id, city, address, showing_date, start_hour, agent_name, booked_score, booked_label, booked_reason, created_at"
      )
      .gte("showing_date", fromDateToronto)
      .order("showing_date", { ascending: true })
      .order("start_hour", { ascending: true });

    if (error) {
      throw error;
    }

    const rows = (data ?? []) as DbShowingRow[];
    return {
      status: "ok",
      showings: rows.map(mapDbRowToShowing),
    };
  } catch {
    return {
      status: "error",
      errorMessage:
        "Could not load saved showings right now. Please try again.",
    };
  }
}

export type InsertShowingResult =
  | { status: "ok"; showing: SavedShowing }
  | { status: "duplicate"; errorMessage: string }
  | { status: "error"; errorMessage: string };

export async function insertSavedShowing(params: {
  city: CityId;
  address: string;
  showingDate: string;
  startHour: SlotStartHour;
  agentName: string;
  bookedScore: number;
  bookedLabel: ForecastLabel;
  bookedReason: string;
}): Promise<InsertShowingResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      status: "error",
      errorMessage:
        "Saved showings database is not configured. Please try again later.",
    };
  }

  try {
    const { data, error } = await supabase
      .from("saved_showings")
      .insert({
        city: params.city,
        address: params.address,
        showing_date: params.showingDate,
        start_hour: params.startHour,
        agent_name: params.agentName,
        booked_score: params.bookedScore,
        booked_label: params.bookedLabel,
        booked_reason: params.bookedReason,
      })
      .select(
        "id, city, address, showing_date, start_hour, agent_name, booked_score, booked_label, booked_reason, created_at"
      )
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          status: "duplicate",
          errorMessage:
            "A showing for this address, date, and time slot is already saved.",
        };
      }
      throw error;
    }

    return {
      status: "ok",
      showing: mapDbRowToShowing(data as DbShowingRow),
    };
  } catch {
    return {
      status: "error",
      errorMessage: "Could not save the showing right now. Please try again.",
    };
  }
}

export type DeleteShowingResult =
  | { status: "ok" }
  | { status: "error"; errorMessage: string };

export async function deleteSavedShowingById(
  id: string
): Promise<DeleteShowingResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      status: "error",
      errorMessage: "Saved showings database is not configured.",
    };
  }

  try {
    const { error } = await supabase
      .from("saved_showings")
      .delete()
      .eq("id", id);

    if (error) {
      throw error;
    }

    return { status: "ok" };
  } catch {
    return {
      status: "error",
      errorMessage: "Could not remove that showing right now. Please try again.",
    };
  }
}
