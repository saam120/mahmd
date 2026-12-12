// Sends a push notification (with sound) to the right people when a request
// is created or changes status. Called by the database trigger in the migration.
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

type Change = { id: number; site_id: number; status: string };

Deno.serve(async (req) => {
  if (req.headers.get("x-notify-secret") !== Deno.env.get("NOTIFY_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const { id, site_id, status } = (await req.json()) as Change;

  const { data: site } = await admin.from("sites").select("name").eq("id", site_id).single();
  const siteName = site?.name ?? `الموقع ${site_id}`;

  // Who hears what:
  //  new request  -> projects manager
  //  approved     -> purchasing + the site that asked
  //  done         -> projects manager + the site that asked
  //  rejected     -> the site that asked
  const groups: { roles: string[]; site?: boolean; title: string; body: string }[] = [];
  if (status === "pending") {
    groups.push({ roles: ["pm"], title: "طلب مواد جديد", body: `طلب رقم ${id} من ${siteName} بانتظار موافقتك` });
  } else if (status === "approved") {
    groups.push({ roles: ["buy"], title: "طلب معتمد للشراء", body: `وافق مدير المشاريع على طلب ${siteName} رقم ${id}` });
    groups.push({ roles: ["site"], site: true, title: "تمت الموافقة على طلبك", body: `وافق مدير المشاريع على الطلب رقم ${id}، وهو الآن عند المشتريات` });
  } else if (status === "done") {
    groups.push({ roles: ["pm"], title: "تم تنفيذ طلب", body: `نفّذت المشتريات طلب ${siteName} رقم ${id}` });
    groups.push({ roles: ["site"], site: true, title: "تم تنفيذ طلبك", body: `نفّذت المشتريات الطلب رقم ${id}` });
  } else if (status === "rejected") {
    groups.push({ roles: ["site"], site: true, title: "رُفض طلبك", body: `رفض مدير المشاريع الطلب رقم ${id}` });
  }

  const messages: Record<string, unknown>[] = [];
  for (const g of groups) {
    let q = admin.from("profiles").select("id").in("role", g.roles);
    if (g.site) q = q.eq("site_id", site_id);
    const { data: people } = await q;
    const ids = (people ?? []).map((p) => p.id);
    if (!ids.length) continue;
    const { data: tokens } = await admin.from("push_tokens").select("token").in("user_id", ids);
    for (const t of tokens ?? []) {
      messages.push({
        to: t.token,
        title: g.title,
        body: g.body,
        sound: "default",
        priority: "high",
        channelId: "requests",
        data: { requestId: id },
      });
    }
  }

  // Expo's push service delivers to both Android (FCM) and iPhone (APNs), up to 100 per call.
  for (let i = 0; i < messages.length; i += 100) {
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(messages.slice(i, i + 100)),
    });
    const out = await res.json().catch(() => null);
    // Forget tokens of phones that uninstalled the app.
    const tickets = (out?.data ?? []) as { status: string; details?: { error?: string } }[];
    const dead = tickets
      .map((tk, j) => (tk.details?.error === "DeviceNotRegistered" ? messages[i + j].to : null))
      .filter(Boolean) as string[];
    if (dead.length) await admin.from("push_tokens").delete().in("token", dead);
  }

  return Response.json({ sent: messages.length });
});
