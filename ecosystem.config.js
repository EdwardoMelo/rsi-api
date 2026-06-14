module.exports = {
  apps: [
    {
      name: 'rsi-eng-api',
      script: 'dist/main.js',
      cwd: '/rsi-eng-backend',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
