/**
 * Flujo 3 · Permisos: solo el dueño edita/elimina un quiz.
 * La cuenta A crea un quiz (por API); la cuenta B intenta editarlo:
 *   - la acción restringida NO aparece en el detalle,
 *   - entrar directo a /quizzes/:id/edit manda a la vista /403,
 *   - y si B se salta la UI, la API real responde 403.
 */
describe('Permisos: solo el dueño modifica su quiz', () => {
  const PREFIX = 'E2E permisos';
  const apiUrl = () => Cypress.env('apiUrl') as string;

  let tokenA: string;
  let tokenB: string;
  let quizId: string;

  before(() => {
    cy.apiToken(Cypress.env('userEmail'), Cypress.env('userPassword')).then(t => (tokenA = t));
    cy.apiToken(Cypress.env('user2Email'), Cypress.env('user2Password')).then(t => (tokenB = t));
    cy.then(() => cy.createQuizByApi(tokenA, `${PREFIX} ${Date.now()}`)).then(id => (quizId = id));
  });

  after(() => {
    cy.cleanupQuizzes(tokenA, PREFIX);
  });

  beforeEach(() => {
    cy.loginByApi(Cypress.env('user2Email'), Cypress.env('user2Password'));
  });

  it('oculta Editar y Eliminar a quien no es el dueño', () => {
    cy.visit(`/quizzes/${quizId}`);
    cy.contains('button', 'Jugar').should('be.visible');
    cy.contains('button', 'Editar').should('not.exist');
    cy.contains('button', 'Eliminar').should('not.exist');
  });

  it('manda a la vista 403 si entra directo a editar un quiz ajeno', () => {
    cy.visit(`/quizzes/${quizId}/edit`);
    cy.location('pathname').should('eq', '/403');
    cy.contains('h1', 'Acceso denegado').should('be.visible');
    cy.contains('Error 403').should('be.visible');
  });

  it('la API real responde 403 si B intenta editar o borrar el quiz de A', () => {
    const headers = { Authorization: `Bearer ${tokenB}` };

    cy.request({ method: 'PUT', url: `${apiUrl()}/quizzes/${quizId}`, headers, body: { title: 'hackeado' }, failOnStatusCode: false })
      .its('status').should('eq', 403);
    cy.request({ method: 'DELETE', url: `${apiUrl()}/quizzes/${quizId}`, headers, failOnStatusCode: false })
      .its('status').should('eq', 403);
  });

  it('el dueño sí ve Editar y Eliminar en su propio quiz', () => {
    cy.loginByApi(Cypress.env('userEmail'), Cypress.env('userPassword'));
    cy.visit(`/quizzes/${quizId}`);
    cy.contains('button', 'Editar').should('be.visible');
    cy.contains('button', 'Eliminar').should('be.visible');
  });
});
