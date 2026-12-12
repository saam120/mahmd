// الخادم: لوحة التحكم، نقاط Twilio، وجدولة أعمال الموظفين.
import express from "express";
import twilio from "twilio";
import { timingSafeEqual } from "node:crypto";
import * as store from "./store.js";
import { STAFF } from "./staff/roster.js";
import { checkInbox, sendDraft, imapConfigured } from "./staff/mail.js";
import { mailConfigured } from "./mailer.js";
import * as phone from "./staff/phone.js";
import { addLead, runFollowups, writeOffer, STAGES } from "./staff/sales.js";

const app = express();
app.set("trust proxy", true);
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ── الهاتف (Twilio). يُتحقق من توقيع Twilio حتى لا يستطيع غيره استدعاءها.
const publicUrl = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL) : null;
const twilioCheck = process.env.TWILIO_AUTH_TOKEN
  ? twilio.webhook({ validate: true, ...(publicUrl ? { protocol: publicUrl.protocol.replace(":", ""), host: publicUrl.host } : {}) })
  : (req, res) => res.status(403).send("أضف TWILIO_AUTH_TOKEN في ملف .env لتفعيل الهاتف");
app.post("/voice/incoming", twilioCheck, phone.incoming);
app.post("/voice/turn", twilioCheck, (req, res) => phone.turn(req, res).catch((e) => fail(res, e)));
app.post("/voice/status", twilioCheck, (req, res) => phone.ended(req, res).catch((e) => console.error(e)));

function fail(res, error) {
  console.error(error);
  const twiml = new twilio.twiml.VoiceResponse();
  twiml.say({ language: "ar-XA" }, "عذراً، حدث خلل. سنعاود الاتصال بك قريباً.");
  twiml.hangup();
  res.type("text/xml").send(twiml.toString());
}

// ── لوحة التحكم محمية بكلمة مرور.
const password = process.env.DASHBOARD_PASSWORD || "";
if (!password) console.warn("تحذير: DASHBOARD_PASSWORD غير موجود، لوحة التحكم مفتوحة لأي أحد");
app.use((req, res, next) => {
  if (!password) return next();
  const [, encoded = ""] = (req.headers.authorization || "").split(" ");
  const given = Buffer.from(Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":"));
  const wanted = Buffer.from(password);
  if (given.length === wanted.length && timingSafeEqual(given, wanted)) return next();
  res.set("WWW-Authenticate", 'Basic realm="ai-staff", charset="UTF-8"').status(401).send("كلمة المرور مطلوبة");
});
app.use(express.static(new URL("../public/", import.meta.url).pathname));

const wrap = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((e) => res.status(500).json({ error: e.message }));

app.get("/api/state", (req, res) => {
  res.json({
    staff: STAFF,
    stages: STAGES,
    connected: {
      claude: Boolean(process.env.ANTHROPIC_API_KEY),
      inbox: imapConfigured(),
      send: mailConfigured(),
      phone: Boolean(process.env.TWILIO_AUTH_TOKEN),
      autoSend: process.env.AUTO_SEND_EMAIL === "true",
    },
    activity: store.all("activity").slice(0, 60),
    drafts: store.all("drafts").slice(0, 100),
    leads: store.all("leads"),
    calls: store.all("calls").slice(0, 50),
    emails: store.all("emails").slice(0, 50).map(({ text, ...e }) => e),
  });
});

app.post("/api/drafts/:id/send", wrap(async (req, res) => {
  const { subject, body } = req.body;
  res.json(await sendDraft(req.params.id, { subject, body }));
}));
app.post("/api/drafts/:id/discard", (req, res) => {
  res.json(store.update("drafts", req.params.id, { status: "أُلغيت" }));
});
app.post("/api/leads", wrap(async (req, res) => {
  const { name, email, phone: tel, interest, note } = req.body;
  res.json(await addLead({ name, email, phone: tel, interest, note, source: "يدوي" }));
}));
app.patch("/api/leads/:id", (req, res) => {
  if (!STAGES.includes(req.body.stage)) return res.status(400).json({ error: "مرحلة غير معروفة" });
  res.json(store.update("leads", req.params.id, { stage: req.body.stage }));
});
app.post("/api/leads/:id/offer", wrap(async (req, res) => {
  await writeOffer(req.params.id);
  res.json({ ok: true });
}));
app.post("/api/run/:job", wrap(async (req, res) => {
  const job = jobs[req.params.job];
  if (!job) return res.status(404).json({ error: "عمل غير معروف" });
  await job();
  res.json({ ok: true });
}));

// ── الجدولة: لا يبدأ عمل قبل أن ينتهي السابق.
function single(fn) {
  let running = false;
  return async () => {
    if (running) return;
    running = true;
    try { await fn(); } catch (e) { console.error(e); store.log("النظام", `خطأ: ${e.message}`); }
    finally { running = false; }
  };
}
const jobs = { inbox: single(checkInbox), followups: single(runFollowups) };
setInterval(jobs.inbox, Number(process.env.MAIL_CHECK_MINUTES || 2) * 60000);
setInterval(jobs.followups, Number(process.env.FOLLOWUP_CHECK_HOURS || 6) * 3600000);
jobs.inbox();

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`الموظفون يعملون على http://localhost:${port}`));
