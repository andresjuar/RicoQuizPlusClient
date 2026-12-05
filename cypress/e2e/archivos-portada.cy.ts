/**
 * Flujo 4 · Archivos: subir la portada de un quiz, verla, descargarla y eliminarla.
 * Contra la API REAL (que guarda la imagen en Cloudinary). Sin respuestas simuladas:
 * cy.intercept solo se usa para esperar y revisar las peticiones.
 *
 * Datos propios: el quiz se crea por API con un título único y se borra al terminar
 * (afterEach), aunque la prueba falle a la mitad.
 */
describe('Archivos: portada del quiz', () => {
  const PREFIX = 'E2E portada';
  const email = () => Cypress.env('userEmail') as string;
  const password = () => Cypress.env('userPassword') as string;

  let token: string;
  let quizId: string;
  let title: string;

  beforeEach(() => {
    title = `${PREFIX} ${Date.now()}`;

    cy.apiToken(email(), password()).then(t => (token = t));
    cy.then(() => cy.createQuizByApi(token, title)).then(id => (quizId = id));

    cy.intercept('POST', '**/quizzes/*/image').as('uploadCover');
    cy.intercept('PUT', '**/quizzes/*').as('updateQuiz');

    cy.loginByApi(email(), password());
  });

  afterEach(() => {
    cy.apiToken(email(), password()).then(t => cy.cleanupQuizzes(t, PREFIX));
  });

  /** El uploader de la portada es el primero del formulario (los de las preguntas van después) */
  const coverUploader = () => cy.get('app-file-uploader').first();

  it('rechaza un archivo que no es imagen antes de enviarlo', () => {
    cy.visit(`/quizzes/${quizId}/edit`);
    cy.get('#title').should('have.value', title);

    coverUploader().within(() => {
      cy.get('input[type="file"]').selectFile('cypress/fixtures/no-imagen.txt', { force: true });
      cy.get('[role="alert"]').should('have.text', 'Formato no permitido. Usa JPG, PNG, WEBP o GIF.');
      cy.contains('button', 'Subir imagen').should('not.exist');
    });

    // Validación del lado del cliente: no se llegó a pedir nada a la API
    cy.get('@uploadCover.all').should('have.length', 0);
  });

  it('sube la portada, se ve en el detalle, se descarga y se elimina', () => {
    // ── Subir ──────────────────────────────────────────────
    cy.visit(`/quizzes/${quizId}/edit`);
    cy.get('#title').should('have.value', title);

    coverUploader().within(() => {
      cy.get('input[type="file"]').selectFile('cypress/fixtures/portada.png', { force: true });
      cy.contains('portada.png').should('be.visible');
      cy.contains('button', 'Subir imagen').click();
    });

    cy.wait('@uploadCover').then(({ response }) => {
      expect(response?.statusCode).to.be.oneOf([200, 201]);
    });
    cy.contains('La portada se subió correctamente.').should('be.visible');

    // La API real ya tiene la URL guardada en el quiz
    cy.then(() =>
      cy.request<{ coverImageUrl?: string }>({
        url: `${Cypress.env('apiUrl')}/quizzes/${quizId}`,
        headers: { Authorization: `Bearer ${token}` },
      }),
    )
      .its('body.coverImageUrl')
      .should('be.a', 'string')
      .and('match', /^https?:\/\//);

    // ── Ver en el detalle ──────────────────────────────────
    cy.visit(`/quizzes/${quizId}`);
    cy.get('button[aria-label="Ver portada en grande"] img')
      .should('be.visible')
      .and('have.attr', 'alt', title)
      // La imagen realmente cargó (no es el aviso de error de <app-image-frame>)
      .and($img => expect(($img[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0));

    // ── Abrir el visor y descargar ─────────────────────────
    cy.get('button[aria-label="Ver portada en grande"]').click();
    cy.get('[role="dialog"][aria-label="Imagen ampliada"]').within(() => {
      cy.contains('a', 'Descargar').should('have.attr', 'download');
      cy.contains('a', 'Descargar')
        .invoke('attr', 'href')
        .then(href => {
          expect(href, 'liga de descarga').to.be.a('string');
          // El archivo se puede descargar: responde 200 con una imagen
          cy.request({ url: href as string, encoding: 'binary' }).then(res => {
            expect(res.status).to.eq(200);
            expect(res.headers['content-type']).to.match(/^image\//);
          });
        });

      // ── Eliminar (solo el dueño ve el botón) ─────────────
      cy.contains('button', 'Eliminar').click();
    });

    cy.get('[role="alertdialog"]')
      .should('contain', '¿Eliminar la portada?')
      .contains('button', 'Eliminar')
      .click();

    cy.wait('@updateQuiz').its('response.statusCode').should('eq', 200);
    cy.contains('La portada se eliminó correctamente.').should('be.visible');
    cy.get('button[aria-label="Ver portada en grande"]').should('not.exist');
  });
});
