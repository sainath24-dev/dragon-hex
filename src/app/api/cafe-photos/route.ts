import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { optionalCoverImageSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const cafePhotosSchema = z.object({
  pcArena: optionalCoverImageSchema.optional(),
  consoleLounge: optionalCoverImageSchema.optional(),
});

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ cafePhotos: db.cafePhotos ?? {} });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = cafePhotosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid photo." },
      { status: 400 }
    );
  }

  const updated = await mutateDb((db) => {
    if (!db.cafePhotos) db.cafePhotos = {};
    if (parsed.data.pcArena !== undefined) {
      db.cafePhotos.pcArena = parsed.data.pcArena || undefined;
    }
    if (parsed.data.consoleLounge !== undefined) {
      db.cafePhotos.consoleLounge = parsed.data.consoleLounge || undefined;
    }
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "CAFE_PHOTOS_UPDATED",
      "CAFE",
      "about",
      "Updated DragonHex Gaming Cafe real photos."
    );
    return db.cafePhotos;
  });

  return NextResponse.json({ cafePhotos: updated });
}
