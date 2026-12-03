/**
 * Flujo 1 · CRUD completo de un quiz (crear → verlo → editar → eliminar)
 * Contra la API REAL. Inicia sesión por la UI (cy.session la cachea).
 * Los datos llevan un sufijo con la hora para no chocar con otros y se borran al final.
 */
describe('CRUD de quizzes', () => {
  const PREFIX = 'E2E crud';
  const email = () => Cypress.env('userEmail') as string;
  const password = () => Cypress.env('userPassword') as string;

  let title: string;
  let editedTitle: string;

  beforeEach(() => {
    const stamp = Date.now();
    title = `${PREFIX} ${stamp}`;
    editedTitle = `${title} editado`;

    cy.intercept('POST', '**/quizzes').as('createQuiz');
    cy.intercept('PUT', '**/quizzes/*').as('updateQuiz');
    cy.intercept('DELETE', '**/quizzes/*').as('deleteQuiz');

    cy.loginByUi(email(), password());
  });

  // Limpieza: aunque la prueba falle a la mitad, no se quedan quizzes de prueba en la base real
  afterEach(() => {
    cy.apiToken(email(), password()).then(token => cy.cleanupQuizzes(token, PREFIX));
  });

  it('crea, edita y elimina un quiz desde la interfaz', () => {
    // ── Crear ──────────────────────────────────────────────
    cy.visit('/quizzes/new');
    cy.get('#title').type(title);
    cy.get('#description').type('Quiz creado por Cypress');
    cy.contains('button[role="radio"]', 'Ciencia').click();

    cy.get('app-question-editor').first().within(() => {
      cy.get('textarea').type('¿Cuál es el planeta más grande del sistema solar?');
      cy.get('input[aria-label="Opción 1"]').type('Marte');
      cy.get('input[aria-label="Opción 2"]').type('Júpiter');
      cy.get('input[aria-label="Opción 3"]').type('Venus');
      cy.get('input[aria-label="Opción 4"]').type('Tierra');
      cy.get('button[aria-label="Marcar como correcta"]').eq(1).click();
    });

    cy.contains('button', 'Crear quiz').click();

    cy.wait('@createQuiz').its('response.statusCode').should('eq', 201);
    cy.contains('El quiz se creó correctamente.').should('be.visible');
    cy.location('pathname').should('eq', '/quizzes/mine');
    cy.contains('app-quiz-card', title).should('be.visible');

    // ── Editar ─────────────────────────────────────────────
    cy.contains('app-quiz-card', title).contains('button', 'Editar').click();
    cy.location('pathname').should('match', /\/quizzes\/[^/]+\/edit$/);
    cy.get('#title').should('have.value', title).clear().type(editedTitle);
    cy.contains('button', 'Guardar cambios').click();

    cy.wait('@updateQuiz').its('response.statusCode').should('eq', 200);
    cy.contains('Los cambios se guardaron correctamente.').should('be.visible');
    cy.contains('app-quiz-card', editedTitle).should('be.visible');

    // ── Eliminar ───────────────────────────────────────────
    cy.contains('app-quiz-card', editedTitle).contains('button', 'Eliminar').click();
    cy.get('[role="alertdialog"]').should('contain', '¿Eliminar este quiz?').contains('button', 'Eliminar').click();

    cy.wait('@deleteQuiz').its('response.statusCode').should('eq', 200);
    cy.contains('se eliminó correctamente.').should('be.visible');
    cy.contains('app-quiz-card', editedTitle).should('not.exist');
  });
});
