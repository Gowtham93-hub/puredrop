import nodemailer from 'nodemailer';
import { env } from './env.js';

const isConfigured = Boolean(
  env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && !env.SMTP_USER.includes('your_smtp_user')
);

export const mailTransporter = isConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export const isMailerConfigured = isConfigured;
