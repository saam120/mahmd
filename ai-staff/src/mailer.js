// إرسال البريد عبر SMTP (مثل Gmail مع كلمة مرور التطبيقات).
import nodemailer from "nodemailer";

let transport;
export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_USER && process.env.MAIL_PASSWORD);
}

export async function sendMail({ to, subject, text, inReplyTo }) {
  if (!mailConfigured()) throw new Error("إعدادات SMTP غير مكتملة في ملف .env");
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
  });
  return transport.sendMail({
    from: process.env.MAIL_FROM || process.env.MAIL_USER,
    to,
    subject,
    text,
    ...(inReplyTo ? { inReplyTo, references: inReplyTo } : {}),
  });
}
