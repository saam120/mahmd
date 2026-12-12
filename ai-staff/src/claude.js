// اتصال واحد بـ Claude يستخدمه كل الموظفين.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { readFileSync } from "node:fs";

const client = new Anthropic(); // يقرأ ANTHROPIC_API_KEY من البيئة
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// ملف تعريف النشاط: كل موظف يقرؤه قبل أن يعمل.
export function businessProfile() {
  return readFileSync(new URL("../business.md", import.meta.url), "utf8");
}

/**
 * يطلب من Claude ردّاً بشكل JSON مطابق للمخطط.
 * effort: "low" للهاتف (السرعة مهمة)، "medium" لبقية الأعمال.
 * يعيد null إذا رفض النموذج الطلب أو لم يطابق الرد المخطط.
 */
export async function ask({ role, task, input, schema, effort = "medium", maxTokens = 8000 }) {
  const system = `${role}

هذه معلومات النشاط التجاري الذي تعمل له. لا تذكر سعراً أو موعداً أو وعداً غير موجود فيها؛ إن لم تعرف فقل إن الفريق سيتواصل.

<business>
${businessProfile()}
</business>

${task}`;

  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // إن رفض النموذج طلباً يعيده الخادم على نموذج بديل
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages: [{ role: "user", content: input }],
    });
    if (response.stop_reason === "refusal") {
      console.warn("رفض Claude الطلب:", response.stop_details?.category);
      return null;
    }
    return response.parsed_output ?? null;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("مفتاح ANTHROPIC_API_KEY غير صحيح");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("تجاوزت حدّ الطلبات، سيُعاد المحاولة لاحقاً");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`خطأ من Claude ${error.status}:`, error.message);
    } else {
      console.error("خطأ أثناء الاتصال بـ Claude:", error);
    }
    return null;
  }
}
