import { Resend } from "resend";

function escapeHtml(value) {
  const htmlEntities = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    return htmlEntities[character];
  });
}

function formatRupees(amount) {
  const number = Number(amount ?? 0);
  return `Rs ${number.toFixed(2)}`;
}

export async function sendOrderConfirmation(order) {
  const apiKey = process.env.RESEND_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  // Skip sending if the email settings are missing.
  if (!apiKey || !senderEmail) {
    return { skipped: true };
  }

  const resend = new Resend(apiKey);

  const items = Array.isArray(order.items) ? order.items : [];

  const itemRows = items
    .map((item) => {
      const name = escapeHtml(item.name);
      const quantity = Number(item.quantity ?? 0);
      const itemTotal = Number(item.price ?? 0) * quantity;

      return `
        <tr>
          <td>${name}</td>
          <td>${quantity}</td>
          <td>${formatRupees(itemTotal)}</td>
        </tr>
      `;
    })
    .join("");

  const customerName = escapeHtml(order.name);
  const orderId = escapeHtml(order._id);
  const discountRow = order.discount
    ? `<p style="color: #16a34a;">Discount (${order.couponCode || "Promo"}): -${formatRupees(order.discount)}</p>`
    : "";

  const emailHtml = `
    <h1>Thanks for your order!</h1>

    <p>Hi ${customerName},</p>

    <p>
      We've received your MarketHub order
      <strong>${orderId}</strong>.
    </p>

    <table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; max-width: 600px;">
      <thead>
        <tr style="background: #f3f4f6;">
          <th align="left">Item</th>
          <th align="center">Quantity</th>
          <th align="right">Price</th>
        </tr>
      </thead>

      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <p style="margin-top: 16px;">Subtotal: ${formatRupees(order.subtotal)}</p>
    ${discountRow}
    <p>Delivery: ${formatRupees(order.delivery)}</p>
    <p><strong>Total: ${formatRupees(order.total)}</strong></p>

    <p>MarketHub Store</p>
  `;

  const { error } = await resend.emails.send({
    from: senderEmail,
    to: [order.email],
    subject: `MarketHub order received - ${order._id}`,
    html: emailHtml,
  });

  if (error) {
    throw new Error(
      error.message || "Resend failed to send the confirmation."
    );
  }

  return { sent: true };
}

export async function sendPasswordResetEmail(email, resetUrl) {
  const apiKey = process.env.RESEND_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  if (!apiKey || !senderEmail) {
    return { skipped: true };
  }

  const resend = new Resend(apiKey);
  const safeUrl = escapeHtml(resetUrl);

  const emailHtml = `
    <h2>Password Reset Request</h2>
    <p>You requested to reset your password for your MarketHub account.</p>
    <p>Click the link below to set a new password. This link is valid for 1 hour.</p>
    <p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Reset Password</a></p>
    <p>If you did not request this, you can safely ignore this email.</p>
    <p>MarketHub Team</p>
  `;

  const { error } = await resend.emails.send({
    from: senderEmail,
    to: [email],
    subject: "Reset your MarketHub password",
    html: emailHtml,
  });

  if (error) {
    throw new Error(error.message || "Failed to send password reset email.");
  }

  return { sent: true };
}

export async function sendVerificationOtpEmail(email, code) {
  const apiKey = process.env.RESEND_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  if (!apiKey || !senderEmail) {
    return { skipped: true };
  }

  const resend = new Resend(apiKey);
  const safeCode = escapeHtml(code);

  const emailHtml = `
    <h2>Verify your MarketHub email</h2>
    <p>Use the 6-digit verification code below to complete your account registration:</p>
    <p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#0c831f;margin:16px 0;">${safeCode}</p>
    <p>This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
    <p>MarketHub Team</p>
  `;

  const { error } = await resend.emails.send({
    from: senderEmail,
    to: [email],
    subject: "Your MarketHub verification code",
    html: emailHtml,
  });

  if (error) {
    throw new Error(error.message || "Failed to send verification code email.");
  }

  return { sent: true };
}
