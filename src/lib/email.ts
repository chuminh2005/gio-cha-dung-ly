import nodemailer from "nodemailer";
import { DELIVERY_LABELS, PACKAGING_LABELS } from "./defaults";
import {
  buildOrderPlainSummary,
  formatDateTimeVi,
  formatKg,
  formatVnd,
} from "./format";
import type { EmailChannel, EmailStatus, Order } from "./types";

export interface EmailSendResult {
  status: EmailStatus;
  channel: EmailChannel;
  targetEmail: string;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOrderHtmlEmail(order: Order, siteUrl: string): string {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;color:#1c1917;">
          <strong>${escapeHtml(item.productName)}</strong>
          ${item.variant ? `<div style="font-size:12px;color:#57534e;margin-top:2px;">Loại: ${escapeHtml(item.variant)}</div>` : ""}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:center;color:#1c1917;">${formatKg(item.weightKg)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:right;color:#57534e;">${formatVnd(item.pricePerKg)}/kg</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:right;font-weight:600;color:#1b5e3f;">${formatVnd(item.lineTotal)}</td>
      </tr>`
    )
    .join("");

  return `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#faf9f6;padding:24px;color:#1c1917;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
      <div style="background:#1b5e3f;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.85;">Giò Chả Dũng Lý • Thông báo đơn hàng</div>
        <h1 style="margin:6px 0 0;font-size:22px;">Đơn mới #${escapeHtml(order.code)}</h1>
        <div style="font-size:13px;opacity:0.9;margin-top:4px;">Đặt lúc ${escapeHtml(formatDateTimeVi(order.createdAt))}</div>
      </div>

      <div style="padding:24px;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
          <tr>
            <td style="padding:6px 0;color:#57534e;width:140px;">Khách hàng:</td>
            <td style="padding:6px 0;font-weight:600;">${escapeHtml(order.customerName)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Số điện thoại:</td>
            <td style="padding:6px 0;font-weight:600;">
              <a href="tel:${escapeHtml(order.customerPhone)}" style="color:#1b5e3f;text-decoration:none;">${escapeHtml(order.customerPhone)}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Hình thức giao:</td>
            <td style="padding:6px 0;">${escapeHtml(DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Địa chỉ nhận:</td>
            <td style="padding:6px 0;">${escapeHtml(order.address)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Thời gian nhận:</td>
            <td style="padding:6px 0;">${escapeHtml(order.preferredTime || "Sớm nhất có thể")}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Đóng gói:</td>
            <td style="padding:6px 0;">${escapeHtml(PACKAGING_LABELS[order.packaging] || order.packaging)}</td>
          </tr>
          ${
            order.note
              ? `<tr>
            <td style="padding:6px 0;color:#57534e;">Ghi chú:</td>
            <td style="padding:6px 0;color:#b84a27;">${escapeHtml(order.note)}</td>
          </tr>`
              : ""
          }
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e7e5e4;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#f5f5f4;color:#44403c;text-align:left;">
              <th style="padding:10px 12px;">Sản phẩm</th>
              <th style="padding:10px 12px;text-align:center;">Khối lượng</th>
              <th style="padding:10px 12px;text-align:right;">Đơn giá</th>
              <th style="padding:10px 12px;text-align:right;">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr style="background:#faf9f6;">
              <td colspan="2" style="padding:12px;font-weight:600;">Tổng khối lượng: ${formatKg(order.totalWeightKg)}</td>
              <td style="padding:12px;text-align:right;font-weight:600;">Tổng cộng:</td>
              <td style="padding:12px;text-align:right;font-size:18px;font-weight:700;color:#b84a27;">${formatVnd(order.subtotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top:24px;text-align:center;">
          <a href="${escapeHtml(siteUrl)}/admin" style="display:inline-block;background:#1b5e3f;color:#ffffff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            Mở trang quản lý đơn hàng
          </a>
        </div>
      </div>
    </div>
  </div>`;
}

export function getConfiguredServerEmailChannel(): "resend" | "smtp" | "formsubmit" {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_USER && (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)) {
    return "smtp";
  }
  return "formsubmit";
}

export async function sendOrderEmailFromServer(
  order: Order,
  targetEmail: string,
  siteUrl: string
): Promise<EmailSendResult> {
  const subject = `[Giò Chả Dũng Lý] Đơn mới #${order.code} — ${order.customerName} (${formatVnd(order.subtotal)})`;
  const html = buildOrderHtmlEmail(order, siteUrl);
  const text = buildOrderPlainSummary(order);

  // 1. Resend API (preferred if configured)
  if (process.env.RESEND_API_KEY) {
    try {
      const from =
        process.env.RESEND_FROM_EMAIL ||
        "Giò Chả Dũng Lý <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [targetEmail],
          subject,
          html,
          text,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return {
          status: "failed",
          channel: "resend",
          targetEmail,
          error: `Resend HTTP ${res.status}: ${errBody.slice(0, 180)}`,
        };
      }
      return { status: "sent", channel: "resend", targetEmail };
    } catch (err) {
      return {
        status: "failed",
        channel: "resend",
        targetEmail,
        error: err instanceof Error ? err.message : "Resend request failed",
      };
    }
  }

  // 2. Gmail / Custom SMTP via Nodemailer (if configured)
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: `"Giò Chả Dũng Lý" <${smtpUser}>`,
        to: targetEmail,
        subject,
        text,
        html,
      });
      return { status: "sent", channel: "smtp", targetEmail };
    } catch (err) {
      return {
        status: "failed",
        channel: "smtp",
        targetEmail,
        error: err instanceof Error ? err.message : "SMTP send failed",
      };
    }
  }

  // 3. No server-side mail key configured yet → delegate to browser FormSubmit AJAX
  return {
    status: "pending_client",
    channel: "formsubmit",
    targetEmail,
  };
}
