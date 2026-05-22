
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Мы удаляем output: 'export', так как Genkit и серверные функции требуют динамического сервера
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
