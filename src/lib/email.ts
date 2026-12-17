import nodemailer from "nodemailer";

/**
 * Отправка писем через SMTP.
 * Требуется env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM.
 */

export type EmailResult = { ok: true } | { ok: false; error: string };

export async function sendVerificationCode(email: string, code: string): Promise<EmailResult> {
  return sendEmailCode(email, code, "verify");
}

export async function sendPasswordResetCode(email: string, code: string): Promise<EmailResult> {
  return sendEmailCode(email, code, "reset");
}

async function sendEmailCode(email: string, code: string, purpose: "verify" | "reset"): Promise<EmailResult> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim();
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port <= 0) {
    return {
      ok: false,
      error:
        "Почта не настроена. Задайте SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM и перезапустите сервер.",
    };
  }

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const subject = purpose === "reset" ? "Сброс пароля — Простая пища" : "Код подтверждения — Простая пища";
  const headline = purpose === "reset" ? "Код для сброса пароля" : "Код подтверждения email";
  const intro = purpose === "reset"
    ? "Вы запросили сброс пароля. Используйте этот код на странице «Забыли пароль?»:"
    : "Используйте этот код для подтверждения email-адреса:";
  const ignoreHint = purpose === "reset"
    ? "Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо и не меняйте пароль."
    : "Если вы не регистрировались в приложении «Простая пища», просто проигнорируйте это письмо.";
  const text = `Здравствуйте!\n\nВаш код: ${code}\n\nКод действителен 15 минут. ${ignoreHint}\n\nПростая пища`;
  const html = `
    <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; color: #182720;">
      <div style="border-radius: 18px; background: #234136; color: #fbfaf2; padding: 22px;">
        <p style="margin: 0; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.85;">Простая пища</p>
        <p style="margin: 8px 0 0; font-size: 20px; line-height: 1.35;">${headline}</p>
      </div>
      <div style="border: 1px solid #e4ddcd; border-top: none; border-radius: 0 0 18px 18px; padding: 24px 22px; background: #fffefa;">
        <p style="font-size: 15px; line-height: 1.6; margin: 0 0 14px;">${intro}</p>
        <p style="font-size: 42px; font-weight: 700; letter-spacing: 0.35em; text-align: center; margin: 0 0 16px; background: #f7eed6; border-radius: 14px; padding: 18px 0; font-family: ui-monospace, monospace;">${code}</p>
        <p style="font-size: 13px; color: #68766c; line-height: 1.5; margin: 0;">Код действителен 15 минут. ${ignoreHint}</p>
      </div>
    </div>
  `;

  try {
    await transport.sendMail({ from, to: email, subject, text, html });
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP-ошибка";
    return { ok: false, error: `Не удалось отправить письмо: ${message}` };
  }
}
