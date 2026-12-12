// موظفو المبيعات الثلاثة: التأهيل، المتابعة، العروض.
import { z } from "zod";
import { ask } from "../claude.js";
import * as store from "../store.js";
import { STAFF } from "./roster.js";

const STAGES = ["جديد", "مؤهل", "عرض مرسل", "تم البيع", "غير مهتم"];

// ينشئ عميلاً محتملاً ويحيله إلى سارة للتأهيل. يدمج مع عميل موجود بنفس وسيلة التواصل.
export async function addLead({ name, email, phone, interest, source, note }) {
  const existing = store.all("leads").find(
    (l) => (email && l.email === email) || (phone && l.phone === phone),
  );
  if (existing) {
    store.update("leads", existing.id, {
      notes: [...existing.notes, `${source}: ${note || interest || ""}`.trim()],
      lastContactAt: store.now(),
    });
    store.log(STAFF.qualifier.name, `أضافت ملاحظة جديدة إلى ${existing.name}`);
    return qualify(existing.id);
  }
  const lead = store.insert("leads", {
    name: name || "عميل بلا اسم",
    email: email || "",
    phone: phone || "",
    interest: interest || "",
    source,
    notes: note ? [`${source}: ${note}`] : [],
    stage: "جديد",
    score: null,
    lastContactAt: store.now(),
  });
  store.log(STAFF.qualifier.name, `استلمت عميلاً جديداً من ${source}: ${lead.name}`);
  return qualify(lead.id);
}

const Qualification = z.object({
  score: z.number().int().describe("من 1 (غير جاد) إلى 10 (جاهز للشراء الآن)"),
  stage: z.enum(["جديد", "مؤهل", "غير مهتم"]),
  needs: z.string().describe("ما يحتاجه العميل في جملة"),
  next_step: z.string().describe("الخطوة التالية المقترحة للفريق"),
  ready_for_offer: z.boolean().describe("هل العميل جاهز لعرض سعر الآن؟"),
});

// سارة: تقيّم العميل. إن كان جاهزاً تحيله إلى نورة لكتابة عرض.
export async function qualify(leadId) {
  const lead = store.find("leads", leadId);
  const result = await ask({
    role: `أنت ${STAFF.qualifier.name}، ${STAFF.qualifier.title}. تقيّم العملاء المحتملين بصدق ولا تبالغ.`,
    task: "قيّم هذا العميل: مدى جديته، ما يحتاجه، والخطوة التالية. اكتب بالعربية.",
    input: JSON.stringify(lead, null, 2),
    schema: Qualification,
  });
  if (!result) return lead;
  store.update("leads", leadId, {
    score: result.score,
    stage: result.stage,
    needs: result.needs,
    nextStep: result.next_step,
  });
  store.log(STAFF.qualifier.name, `قيّمت ${lead.name}: ${result.score}/10، ${result.stage}`);
  if (result.ready_for_offer && lead.email) await writeOffer(leadId);
  return store.find("leads", leadId);
}

const EmailDraft = z.object({
  subject: z.string(),
  body: z.string().describe("نص الرسالة كاملاً بالعربية، مهذب وقصير، موقّع باسم النشاط"),
});

function draftFor(lead, staffKey, kind, draft) {
  store.insert("drafts", {
    kind,
    staff: STAFF[staffKey].name,
    leadId: lead.id,
    to: lead.email,
    subject: draft.subject,
    body: draft.body,
    status: "بانتظار الموافقة",
  });
}

// نورة: تكتب عرضاً للعميل الجاهز، يُحفظ مسودةً بانتظار موافقتك.
export async function writeOffer(leadId) {
  const lead = store.find("leads", leadId);
  const draft = await ask({
    role: `أنت ${STAFF.closer.name}، ${STAFF.closer.title}. تكتبين عروضاً واضحة وصادقة تساعد العميل على اتخاذ القرار.`,
    task: "اكتبي رسالة عرض لهذا العميل: ما يناسبه من خدماتنا، السعر إن كان مذكوراً في معلومات النشاط فقط، وخطوة واحدة واضحة للشراء أو الحجز.",
    input: JSON.stringify(lead, null, 2),
    schema: EmailDraft,
  });
  if (!draft) return;
  draftFor(lead, "closer", "عرض", draft);
  store.update("leads", leadId, { offerDraftedAt: store.now() });
  store.log(STAFF.closer.name, `كتبت عرضاً لـ ${lead.name} بانتظار موافقتك`);
}

// خالد: يمر على العملاء الذين لم يُتواصل معهم منذ FOLLOWUP_DAYS ويكتب رسالة متابعة.
export async function runFollowups() {
  const days = Number(process.env.FOLLOWUP_DAYS || 3);
  const cutoff = Date.now() - days * 86400000;
  const pendingFor = new Set(
    store.all("drafts").filter((d) => d.status === "بانتظار الموافقة").map((d) => d.leadId),
  );
  const due = store.all("leads").filter(
    (l) =>
      l.email &&
      ["جديد", "مؤهل", "عرض مرسل"].includes(l.stage) &&
      new Date(l.lastContactAt).getTime() < cutoff &&
      !pendingFor.has(l.id),
  );
  for (const lead of due) {
    const draft = await ask({
      role: `أنت ${STAFF.followup.name}، ${STAFF.followup.title}. تكتب متابعات لطيفة غير مُلحّة.`,
      task: `مرّ أكثر من ${days} أيام دون تواصل مع هذا العميل. اكتب رسالة متابعة قصيرة تذكّره بما طلبه وتسأله سؤالاً واحداً يسهل الرد عليه.`,
      input: JSON.stringify(lead, null, 2),
      schema: EmailDraft,
    });
    if (!draft) continue;
    draftFor(lead, "followup", "متابعة", draft);
    store.log(STAFF.followup.name, `كتب متابعة لـ ${lead.name} بانتظار موافقتك`);
  }
  if (!due.length) store.log(STAFF.followup.name, "لا يوجد عملاء يحتاجون متابعة الآن");
}

export { STAGES };
