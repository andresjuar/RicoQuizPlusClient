/// <reference types="cypress" />

/** Misma llave que usa TokenStorageService en la app */
const TOKEN_KEY = 'rq_token';

interface Credentials {
  email: string;
  password: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Inicia sesión escribiendo en el formulario (UI). Se cachea con cy.session */
      loginByUi(email: string, password: string): Chainable<void>;
      /** Inicia sesión pegándole a la API y guardando el token (rápido). Se cachea con cy.session */
      loginByApi(email: string, password: string): Chainable<void>;
      /** Regresa el token JWT de una cuenta (para preparar/limpiar datos por API) */
      apiToken(email: string, password: string): Chainable<string>;
      /** Crea un quiz por API y regresa su _id */
      createQuizByApi(token: string, title: string): Chainable<string>;
      /** Borra por API todos los quizzes de esa cuenta cuyo título empiece con el prefijo */
      cleanupQuizzes(token: string, titlePrefix: string): Chainable<void>;
    }
  }
}

const api = (path: string) => `${Cypress.env('apiUrl')}${path}`;
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

Cypress.Commands.add('apiToken', (email: string, password: string) => {
  return cy
    .request<{ token: string }>('POST', api('/auth/login'), { email, password })
    .its('body.token');
});

Cypress.Commands.add('loginByUi', (email: string, password: string) => {
  cy.session(
    ['ui', email],
    () => {
      cy.visit('/login');
      cy.get('#email').type(email);
      cy.get('#password').type(password, { log: false });
      cy.contains('button', 'Iniciar sesión').click();
      cy.location('pathname').should('eq', '/dashboard');
    },
    {
      validate() {
        cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('be.a', 'string');
      },
    },
  );
});

Cypress.Commands.add('loginByApi', (email: string, password: string) => {
  cy.session(
    ['api', email],
    () => {
      cy.apiToken(email, password).then(token => {
        // La app solo necesita el token en localStorage: al arrancar pide GET /auth/me
        cy.visit('/', {
          onBeforeLoad: win => win.localStorage.setItem(TOKEN_KEY, token),
        });
      });
    },
    {
      validate() {
        cy.window().its('localStorage').invoke('getItem', TOKEN_KEY).should('be.a', 'string');
      },
    },
  );
});

Cypress.Commands.add('createQuizByApi', (token: string, title: string) => {
  return cy
    .request<{ _id: string }>({
      method: 'POST',
      url: api('/quizzes'),
      headers: bearer(token),
      body: {
        title,
        description: 'Creado por una prueba e2e',
        topic: 'Ciencia',
        isPublic: true,
        tags: ['e2e'],
        questions: [
          {
            question: '¿Cuál es el planeta más grande del sistema solar?',
            options: ['Marte', 'Júpiter', 'Venus', 'Tierra'],
            correctIndex: 1,
            timeLimitSeconds: 20,
          },
        ],
      },
    })
    .its('body._id');
});

Cypress.Commands.add('cleanupQuizzes', (token: string, titlePrefix: string) => {
  cy.request<{ data: { _id: string; title: string }[] }>({
    url: api('/quizzes/mine'),
    qs: { q: titlePrefix, limit: 50 },
    headers: bearer(token),
  })
    .its('body.data')
    .then((quizzes: { _id: string; title: string }[]) => {
      quizzes
        .filter(q => q.title.startsWith(titlePrefix))
        .forEach(q =>
          cy.request({ method: 'DELETE', url: api(`/quizzes/${q._id}`), headers: bearer(token), failOnStatusCode: false }),
        );
    });
});

export {};
