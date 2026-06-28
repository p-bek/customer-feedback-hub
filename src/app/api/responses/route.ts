import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { listResponses } from "@/lib/queries";
import { parseFilters, type SearchParams } from "@/lib/filters";
import { toCsv } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp: SearchParams = Object.fromEntries(req.nextUrl.searchParams);
  const filters = parseFilters(sp);
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    if (!can(user.role, "export")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { items } = listResponses(user.orgId, filters, { limit: 10000 });
    const headers = [
      "id",
      "survey",
      "type",
      "submitted_at",
      "nps",
      "csat",
      "sentiment",
      "themes",
      "plan",
      "region",
      "channel",
      "comment",
    ];
    const rows = items.map((r) => [
      r.id,
      r.surveyName,
      r.surveyType,
      r.submittedAt.toISOString(),
      r.npsScore ?? "",
      r.csatScore ?? "",
      r.sentiment ?? "",
      r.themes.map((t) => t.name).join("; "),
      r.segment?.plan ?? "",
      r.segment?.region ?? "",
      r.segment?.channel ?? "",
      r.comment ?? "",
    ]);
    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="responses-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(req.nextUrl.searchParams.get("limit")) || 25),
  );
  const { items, total } = listResponses(user.orgId, filters, {
    limit,
    offset: (page - 1) * limit,
  });
  return NextResponse.json({ total, page, limit, items });
}
