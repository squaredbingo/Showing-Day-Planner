import { NextResponse } from "next/server";
import { deleteSavedShowingById } from "@/lib/showingsServer";
import { showingIdSchema } from "@/lib/showingValidation";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = showingIdSchema.safeParse(id);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid showing ID." }, { status: 400 });
  }

  const result = await deleteSavedShowingById(parsed.data);
  if (result.status === "error") {
    return NextResponse.json({ error: result.errorMessage }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
