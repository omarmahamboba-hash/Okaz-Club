import { getAnnouncement } from "@/lib/announcements-store";
import { club } from "@/content/site";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export async function GET(_req: Request, ctx: RouteContext<"/api/announcements/[id]/ics">) {
  const { id } = await ctx.params;
  const a = await getAnnouncement(id).catch(() => null);
  if (!a?.published || !a.startsAt) return new Response("Not found", { status: 404 });

  const start = new Date(a.startsAt);
  const end = new Date(start.getTime() + 2 * 3600_000);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Okaz Club//AR",
    "BEGIN:VEVENT",
    `UID:${a.id}@okaz`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(a.title)}`,
    a.body ? `DESCRIPTION:${esc(a.body)}` : "",
    `LOCATION:${esc(a.location ?? club.faculty)}`,
    `ORGANIZER;CN=${esc(club.name)}:mailto:noreply@invalid`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="okaz-event.ics"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
