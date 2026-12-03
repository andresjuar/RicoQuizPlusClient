import { defineConfig } from 'cypress';
import * as dotenv from 'dotenv';

// Lee .env.e2e (NO se sube a git). En CI las mismas variables llegan como secrets del workflow.
dotenv.config({ path: '.env.e2e' });

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable ${name}. Copia .env.e2e.example a .env.e2e y llénalo.`);
  }
  return value;
};

export default defineConfig({
  e2e: {
    baseUrl: process.env['E2E_BASE_URL'] ?? 'https://ricoquiz.netlify.app',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    // Render (plan gratis) tarda en despertar: damos margen a las peticiones y a las páginas
    defaultCommandTimeout: 10000,
    requestTimeout: 60000,
    responseTimeout: 60000,
    pageLoadTimeout: 60000,
    video: false,
    retries: { runMode: 1, openMode: 0 },
    setupNodeEvents(_on, config) {
      config.env = {
        ...config.env,
        apiUrl: process.env['E2E_API_URL'] ?? 'https://proyecto-final-servidor-k6wl.onrender.com',
        userEmail: required('E2E_USER_EMAIL'),
        userPassword: required('E2E_USER_PASSWORD'),
        user2Email: required('E2E_USER2_EMAIL'),
        user2Password: required('E2E_USER2_PASSWORD'),
      };
      return config;
    },
  },
});
