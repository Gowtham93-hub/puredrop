import { env } from '../config/env.js';
import { mailTransporter } from '../config/mailer.js';
import { IOrder } from '../models/Order.js';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

async function sendEmail(payload: EmailPayload): Promise<void> {
  if (!mailTransporter) {
    if (!env.IS_PRODUCTION) {
      console.log(`[Email Dev Preview] To: ${payload.to} | Subject: ${payload.subject}`);
    }
    return;
  }

  try {
    await mailTransporter.sendMail({
      from: env.EMAIL_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
  } catch (err) {
    console.error('[Email Error] Failed to send email:', err);
  }
}

function wrapHtml(title: string, body: string): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#FFF9F0; padding:32px; color:#243B2A;">
      <div style="max-width:600px; margin:0 auto; background:#FFFFFF; border-radius:12px; border:1px solid #E8DFD1; overflow:hidden;">
        <div style="background:#243B2A; padding:24px; text-align:center;">
          <h1 style="margin:0; color:#D5A449; letter-spacing:2px; font-size:24px;">PUREDROP</h1>
          <p style="margin:4px 0 0; color:#FFF9F0; font-size:12px;">Pure Oils. Traditional Roots. Healthy Living.</p>
        </div>
        <div style="padding:28px;">
          <h2 style="margin-top:0; color:#243B2A;">${title}</h2>
          ${body}
        </div>
        <div style="background:#F7EFE3; padding:16px; text-align:center; font-size:12px; color:#76533A;">
          © ${new Date().getFullYear()} PUREDROP Traditional Oil Mill. All rights reserved.
        </div>
      </div>
    </div>
  `;
}

export async function sendWelcomeEmail(name: string, email: string): Promise<void> {
  await sendEmail({
    to: email,
    subject: 'Welcome to PUREDROP Traditional Oil Mill',
    html: wrapHtml(
      `Welcome, ${name}!`,
      `<p>Thank you for joining PUREDROP. Discover authentic, traditionally extracted Groundnut, Coconut, Castor, and Sesame oils delivered fresh from our mill to your home.</p>`
    ),
    text: `Welcome to PUREDROP, ${name}! Thank you for registering with us.`,
  });
}

export async function sendPasswordResetEmail(
  name: string,
  email: string,
  resetUrl: string
): Promise<void> {
  await sendEmail({
    to: email,
    subject: 'PUREDROP — Reset Your Password',
    html: wrapHtml(
      'Password Reset Request',
      `<p>Hi ${name},</p>
       <p>We received a request to reset your PUREDROP account password. Click the button below within 30 minutes:</p>
       <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#596B36; color:#FFFFFF; padding:12px 24px; text-decoration:none; border-radius:8px; font-weight:600;">Reset Password</a></p>
       <p style="font-size:12px; color:#76533A;">If you did not request this, you can safely ignore this email.</p>`
    ),
    text: `Hi ${name}, reset your password using this link: ${resetUrl}`,
  });
}

export async function sendOrderConfirmationEmail(order: IOrder): Promise<void> {
  const itemsHtml = order.items
    .map(
      (item) =>
        `<li>${item.productNameSnapshot} (${item.bottleSize}) × ${item.quantity} — ₹${item.totalPrice.toFixed(2)}</li>`
    )
    .join('');

  await sendEmail({
    to: order.addressSnapshot.email,
    subject: `Order Confirmed — ${order.orderNumber} | PUREDROP`,
    html: wrapHtml(
      `Thank you for your order, ${order.addressSnapshot.name}!`,
      `<p>Your order <strong>${order.orderNumber}</strong> has been placed.</p>
       <ul>${itemsHtml}</ul>
       <p><strong>Total Amount:</strong> ₹${order.totalAmount.toFixed(2)} (${order.paymentMethod.toUpperCase()})</p>
       <p>We will notify you as your fresh oil batch is packed and dispatched.</p>`
    ),
    text: `Order ${order.orderNumber} confirmed. Total: ₹${order.totalAmount.toFixed(2)}.`,
  });
}

export async function sendPaymentSuccessEmail(order: IOrder): Promise<void> {
  await sendEmail({
    to: order.addressSnapshot.email,
    subject: `Payment Received — ${order.orderNumber} | PUREDROP`,
    html: wrapHtml(
      'Payment Successful',
      `<p>Hi ${order.addressSnapshot.name},</p>
       <p>We have received your payment of <strong>₹${order.totalAmount.toFixed(2)}</strong> for order <strong>${order.orderNumber}</strong>.</p>
       <p>Your order is now confirmed and queued for packing.</p>`
    ),
    text: `Payment of ₹${order.totalAmount.toFixed(2)} received for order ${order.orderNumber}.`,
  });
}

export async function sendOrderStatusEmail(order: IOrder): Promise<void> {
  const statusMessages: Record<string, string> = {
    Shipped: `Your order <strong>${order.orderNumber}</strong> has been shipped from our mill.`,
    'Out for Delivery': `Your order <strong>${order.orderNumber}</strong> is out for delivery today.`,
    Delivered: `Your order <strong>${order.orderNumber}</strong> has been delivered. Enjoy pure, traditional goodness!`,
    Cancelled: `Your order <strong>${order.orderNumber}</strong> has been cancelled.`,
    'Refund Initiated': `A refund of ₹${order.totalAmount.toFixed(2)} has been initiated for order <strong>${order.orderNumber}</strong>.`,
    Refunded: `Your refund of ₹${order.totalAmount.toFixed(2)} for order <strong>${order.orderNumber}</strong> has been completed.`,
  };

  const msg = statusMessages[order.orderStatus];
  if (!msg) return;

  await sendEmail({
    to: order.addressSnapshot.email,
    subject: `Order ${order.orderStatus} — ${order.orderNumber} | PUREDROP`,
    html: wrapHtml(`Order Update: ${order.orderStatus}`, `<p>Hi ${order.addressSnapshot.name},</p><p>${msg}</p>`),
    text: `Order ${order.orderNumber} status updated to ${order.orderStatus}.`,
  });
}
