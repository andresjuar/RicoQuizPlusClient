/**
 * Flujo 2 · Sesión y redirección, contra la API REAL.
 *  - Sin sesión, una ruta privada manda al login con ?returnUrl=<ruta>.
 *  - Con credenciales inválidas se muestra el mensaje de error que regresa la API.
 *  - Con credenciales válidas (login por la UI) regresa a la ruta original.
 *  - Al cerrar sesión, la ruta privada vuelve a pedir login.
 * No crea datos en la base, así que no hay nada que limpiar.
 * Cada `it` empieza sin sesión: Cypress limpia localStorage entre pruebas (testIsolation).
 */
describe('Sesión y redirección', () => {
  const PRIVATE_ROUTE = '/quizzes/mine';
  const email = () => Cypress.env('userEmail') as string;
  const password = () => Cypress.env('userPassword') as string;

  beforeEach(() => {
    // Solo para esperar y revisar la respuesta real; NO se reemplaza
    cy.intercept('POST', '**/auth/login').as('login');
  });

  it('sin sesión, una ruta privada manda al login con la ruta original en returnUrl', () => {
    cy.visit(PRIVATE_ROUTE);

    cy.location('pathname').should('eq', '/login');
    cy.location('search').should('contain', `returnUrl=${encodeURIComponent(PRIVATE_ROUTE)}`);
    cy.contains('h1', 'Inicia sesión').should('be.visible');
  });

  it('con credenciales inválidas muestra el mensaje de error de la API y no inicia sesión', () => {
    cy.visit(PRIVATE_ROUTE);
    cy.location('pathname').should('eq', '/login');

    cy.get('#email').type(email());
    cy.get('#password').type(`incorrecta-${Date.now()}`, { log: false });
    cy.contains('button', 'Iniciar sesión').click();

    cy.wait('@login').then(({ response }) => {
      expect(response?.statusCode, 'status de la API').to.be.oneOf([400, 401]);
      const apiMessage = (response?.body as { message?: string; errores?: string[] }).errores?.[0]
        ?? (response?.body as { message?: string }).message;
      expect(apiMessage, 'mensaje de la API').to.be.a('string').and.not.be.empty;

      // El formulario muestra exactamente el mensaje que regresó la API
      cy.get('form [role="alert"]').should('be.visible').and('have.text', apiMessage);
    });

    cy.location('pathname').should('eq', '/login');
    cy.window().its('localStorage').invoke('getItem', 'rq_token').should('be.null');
  });

  it('al iniciar sesión por la UI regresa a la ruta original', () => {
    cy.visit(PRIVATE_ROUTE);
    cy.location('pathname').should('eq', '/login');

    cy.get('#email').type(email());
    cy.get('#password').type(password(), { log: false });
    cy.contains('button', 'Iniciar sesión').click();

    cy.wait('@login').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', PRIVATE_ROUTE);
    cy.contains('h1', 'Mis quizzes').should('be.visible');
    cy.window().its('localStorage').invoke('getItem', 'rq_token').should('be.a', 'string');
  });

  it('después de cerrar sesión la ruta privada vuelve a pedir login', () => {
    cy.loginByApi(email(), password());
    cy.visit(PRIVATE_ROUTE);
    cy.contains('h1', 'Mis quizzes').should('be.visible');

    // Cerrar sesión desde el menú del usuario (navbar)
    cy.get('.nav__user-btn').click();
    cy.contains('button', 'Cerrar sesión').click();
    cy.get('[role="alertdialog"]')
      .should('contain', '¿Cerrar sesión?')
      .contains('button', 'Cerrar sesión')
      .click();
    cy.contains('Cerraste sesión correctamente.').should('be.visible');
    cy.location('pathname').should('eq', '/');
    cy.window().its('localStorage').invoke('getItem', 'rq_token').should('be.null');

    cy.visit(PRIVATE_ROUTE);

    cy.location('pathname').should('eq', '/login');
    cy.location('search').should('contain', `returnUrl=${encodeURIComponent(PRIVATE_ROUTE)}`);
  });
});
