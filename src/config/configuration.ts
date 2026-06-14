export default () => ({
  port: parseInt(process.env.PORT ?? '5000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  apiPublicUrl: process.env.API_PUBLIC_URL ?? 'http://localhost:5000',
  apiKey: process.env.API_KEY ?? '',
  cors: {
    allowAll: process.env.CORS_ALLOW_ALL === 'true',
    origins: (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT ?? '465', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM,
    emailsPerMinute: parseInt(process.env.EMAILS_PER_MINUTE ?? '5', 10),
  },
});
