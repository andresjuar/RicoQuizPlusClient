# RicoQuiz+ Client

SPA en Angular para **RicoQuiz+**, una plataforma de trivia multijugador en tiempo real (estilo Kahoot). Proyecto integrador de *Tecnologías de desarrollo en el cliente* (ITESO), hecho por Andrés y Adán Juárez.

El cliente consume la API propia de RicoQuiz+ (Express + MongoDB), construida en la materia de Tecnologías de desarrollo en el servidor.

## Estado del proyecto

| Área | Estado |
| --- | --- |
| Registro, login con correo y login con Google | Listo |
| Explorar quizzes con búsqueda, categorías y paginación | Listo |
| Detalle de quiz, Mis quizzes (paginar y eliminar), crear y editar quiz | Listo |
| Dashboard e historial de partidas | Listo |
| Manejo centralizado de errores y estados de carga | Listo |
| Autenticación y roles: sesión con JWT, guardias de ruta, directiva *appHasRole y vistas 403/404 | Listo |
| Partida en vivo por Socket.IO: crear sala, unirse, jugar, marcador, fin y jugar de nuevo | Listo (ver [Tiempo real](#tiempo-real-socketio)) |
| Indicador de conexión (navbar y partida), reconexión automática y resincronización | Listo |
| Imágenes: portada del quiz e imagen de cada pregunta (arrastrar y soltar, validación, vista previa, progreso y cancelar) | Listo (ver [Imágenes](#imágenes-portada-y-preguntas)) |
| Despliegue del cliente en Netlify | Listo |
| ESLint y CI | Listo |

## Por qué una API propia

- Ya existía un backend funcional, probado y desplegado de la materia anterior; esta entrega reconstruye solo el cliente.
- El juego necesita un motor en tiempo real (Socket.io), autenticación con JWT y login con Google; una API pública de terceros no ofrece nada de eso.
- Las preguntas se generan con IA (Gemini), las imágenes se guardan en Cloudinary y el correo de activación sale por Brevo; todo eso ya vive en el backend.

## Stack

- Angular 22, TypeScript y SCSS
- Angular CDK (diálogos), RxJS y Signals (`rxResource`, `input()`, `computed`)
- Vitest para las pruebas unitarias
- API REST en Express + MongoDB, desplegada en Render

## Puesta en marcha local

Requisitos: **Node.js 22.22.3 o superior** (lo exige Angular CLI 22) y npm 12.

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. La app recarga sola al guardar cambios.

| Comando | Qué hace |
| --- | --- |
| `npm start` | Servidor de desarrollo (`ng serve`, usa `environment.development.ts`) |
| `npm run build` | Build de producción en `dist/RicoQuizPlusClient/browser` (usa `environment.ts`) |
| `npm test` | Pruebas unitarias y de componentes con Vitest, en modo watch (`ng test`) |
| `npm run test:ci` | Las mismas pruebas una sola vez, sin watch (lo que corre el CI) |
| `npm run test:coverage` | Pruebas con reporte de cobertura en `coverage/` |
| `npm run lint` | ESLint (`angular-eslint`, incluye reglas de accesibilidad en plantillas) |
| `npm run e2e` | Pruebas e2e con Cypress contra la API real, sin interfaz (ver [Pruebas](#pruebas)) |
| `npm run e2e:open` | Abre Cypress con interfaz para correr las e2e una por una |

### Variables de entorno

Viven en `src/environments/` (plantilla: `environment.example.ts`); de ahí las lee la app.

> **Sobre el `.env.example`:** el repo incluye un [`.env.example`](./.env.example), pero **la app no lo usa para nada**: Angular no lee archivos `.env`. Solo está para cumplir con lo que pide la entrega (que la URL del servidor de tiempo real aparezca en un `.env.example`) y para dejar claro qué variables existen. Si cambias un valor, cámbialo en `environment.ts` / `environment.development.ts`. Esta es la equivalencia:

| `.env.example` | `environment` | Para qué sirve |
| --- | --- | --- |
| `API_URL` | `apiUrl` | URL base de la API REST |
| `SOCKET_URL` | `socketUrl` | Servidor de tiempo real (Socket.IO). Hoy es la misma API |
| `SOCKET_NAMESPACE` | `socketNamespace` | Namespace de las partidas (`/matches`) |
| `GOOGLE_CLIENT_ID` | `googleClientId` | Client ID de Google Identity Services |

Para trabajar contra una API local, cambia `apiUrl` en `environment.development.ts`. La API permite el origen `http://localhost:4200` por CORS. Si publicas el cliente en otro dominio, ese dominio debe agregarse a `CORS_ORIGIN` en la API y a los orígenes autorizados de Google Cloud Console.

> La API gratuita de Render se duerme tras un rato sin uso: la primera petición puede tardar hasta un minuto. La app muestra "Despertando el servidor…" mientras tanto.

## Rutas de la app

| Ruta | Página | Requiere sesión |
| --- | --- | --- |
| `/` | Landing | No |
| `/explore` | Explorar (`?q=&topic=&page=`) | No |
| `/quizzes/:id` | Detalle de un quiz | No |
| `/login`, `/register` | Acceso y registro | No (solo invitados) |
| `/activate/:token` | Activar cuenta | No |
| `/dashboard` | Inicio del usuario | Sí |
| `/quizzes/mine` | Mis quizzes | Sí |
| `/quizzes/new`, `/quizzes/:id/edit` | Crear y editar quiz | Sí (y para editar, ser el dueño del quiz) |
| `/history` | Historial de partidas | Sí |
| `/room/new` | Nueva partida | Sí |
| `/play/:code` | Partida | No (se puede entrar como invitado) |
| `/403` | Acceso denegado | No |

## Estructura

```
src/app/
  layouts/          # Layout principal (navbar + contenido)
  pages/            # Una carpeta por página (explore, quiz-detail, my-quizzes, history, ...)
  shared/
    components/     # quiz-card, match-row, paginator, view-state, confirm-dialog, ...
    services/       # QuizService, MatchService, AuthService, SocketService, GameRoom, RoomSession, ...
    models/         # Interfaces tipadas (Quiz, Page<T>, Match, User, game.model, socket-events.model, ...)
    interceptors/   # auth.interceptor (token) y error.interceptor (errores HTTP)
    directives/     # *appHasRole, *appIsHost, *appIsPlayer, copy-to-clipboard
    guards/         # authGuard, guestGuard, ownerGuard, leaveGameGuard, unsavedChangesGuard
```

## Autenticación y permisos

### Proveedor de autenticación

Se usa una **API propia con JWT** (la de RicoQuiz+, en Express y MongoDB), en lugar de un BaaS como Firebase o Supabase o de una API simulada. Por qué:

- El backend ya existía y ya resolvía registro, login, activación por correo y login con Google; reutilizarlo evita duplicar esa lógica.
- Un JWT es una sesión sin estado: la API no guarda sesiones, solo valida la firma del token en cada petición. Eso encaja con un servidor gratuito que se duerme.
- Tenemos control total de cómo se guardan las contraseñas y qué lleva el token.

Cómo funciona:

1. **Registro** (`POST /auth/register`): la API guarda al usuario con la contraseña **hasheada con bcrypt (10 rondas)**; nunca se guarda ni se devuelve en texto plano. Al iniciar sesión se compara con `bcrypt.compare`. Si la activación por correo está encendida (`REQUIRE_EMAIL_ACTIVATION`), la API manda un correo con un enlace a `/activate/:token`; si no, regresa la sesión directamente.
2. **Login** (`POST /auth/login`) o **Google** (`POST /auth/google`, con el credential de Google Identity Services): la API responde `{ token, user }`. Las cuentas creadas con Google no tienen contraseña; si intentan entrar con contraseña, la API responde 400 con "Esta cuenta se creó con Google. Inicia sesión con Google."
3. El **JWT** se firma con `JWT_SECRET` (HS256) y dura **7 días por defecto** (configurable con la variable `JWT_EXPIRES_IN`). Su payload es `{ id, email }` más `iat` y `exp`; no lleva rol ni nombre.
4. El cliente guarda el token y usa `user` como estado de la sesión.

### Manejo de la sesión

| Qué | Cómo |
| --- | --- |
| Lógica de sesión | Vive solo en `AuthService` (signals `user`, `isAuthenticated` y `role`). Ningún componente toca el token |
| Guardar el token | `TokenStorageService`, en localStorage con la llave `rq_token` |
| Persistencia al recargar | Al arrancar, `restoreSession()` pide `GET /auth/me`. Espera como máximo 5 s; si la API tarda (Render dormido), la app se muestra con un aviso y los guards esperan con `whenReady()` |
| Token en cada petición | `auth.interceptor.ts` agrega `Authorization: Bearer <token>` automáticamente, y solo a las peticiones a nuestra API |
| Token vencido o inválido | La API responde 401 con `{ "message": "Token inválido o expirado" }` (sin token: "No autorizado: token requerido"). Si `/auth/me` responde 401, se borra el token. En cualquier otra petición, `error.interceptor.ts` cierra la sesión, avisa "Tu sesión expiró. Vuelve a iniciar sesión." y redirige a `/login?returnUrl=<ruta actual>` |
| Cerrar sesión | Menú de usuario, confirmación y `AuthService.logout()`: borra el token y el usuario y redirige a `/` (vista pública) |

**Dónde vive el token.** Está en localStorage: es simple y sobrevive a recargas, pero un script malicioso (XSS) podría leerlo. Una cookie `httpOnly` sería más segura contra XSS, pero obliga a configurar CORS con credenciales y protección contra CSRF entre dos dominios distintos (Netlify y Render). Para este proyecto se eligió localStorage y se mitiga así: Angular escapa el HTML por defecto, no se usa `innerHTML` con datos de usuarios y el token solo viaja a nuestra API.

### Roles y permisos

Hay dos roles y se obtienen **de la sesión**: sin sesión eres `invitado` y con sesión eres `user`. `AuthService.role()` lo calcula a partir del usuario que restaura `/auth/me`; no está escrito en ningún componente ni se elige en la interfaz. La API no tiene campo `role` y el token no lleva rol. Además de los roles, hay un permiso por recurso: **solo el dueño de un quiz puede editarlo o eliminarlo**.

| Acción | Invitado (sin sesión) | Usuario (con sesión) |
| --- | --- | --- |
| Explorar y ver el detalle de quizzes públicos | Sí | Sí |
| Unirse a una partida con un código (`/play/:code`) | Sí | Sí |
| Crear partida, crear quiz, ver Mis quizzes e Historial | No (se redirige al login) | Sí |
| Editar o eliminar un quiz | No | Solo si es el dueño |

`host` y `player` (`PlayerRole` en la pantalla de partida) son roles **del juego**, no de la aplicación.

Dentro de una partida, `host` es un rol de runtime: lo tiene quien creó la sala, mientras la sala existe, y **lo asigna el servidor** en `room:joined_ok` (el cliente nunca lo elige). Ver [Roles dentro de la partida](./docs/tiempo-real.md#roles-dentro-de-la-partida-appishost-y-appisplayer).

### Guardias de ruta

| Guardia | Qué hace | Rutas |
| --- | --- | --- |
| `authGuard` | Sin sesión redirige a `/login?returnUrl=<ruta pedida>`; tras iniciar sesión se regresa a esa ruta | `/dashboard`, `/quizzes/mine`, `/quizzes/new`, `/quizzes/:id/edit`, `/history`, `/room/new` |
| `guestGuard` | Con sesión redirige a `/dashboard`: un usuario con sesión no vuelve a login ni a registro | `/login`, `/register` |
| `ownerGuard` | Si no eres el dueño del quiz, lleva a la vista `/403` (Acceso denegado). Si la petición falla, deja pasar y el formulario muestra el error | `/quizzes/:id/edit` |

`leaveGameGuard` y `unsavedChangesGuard` solo piden confirmación al salir de una partida o de un formulario con cambios; no tienen que ver con la autenticación.

### Elementos de la interfaz según el rol

La directiva estructural `*appHasRole` muestra u oculta un bloque según el rol de la sesión, por ejemplo `*appHasRole="'user'"` o `*appHasRole="['invitado']"`. Se actualiza sola al iniciar o cerrar sesión, sin recargar, y evita repetir `@if` con roles en cada componente. Se usa en: el navbar (`shared/components/navbar/navbar.html`), para mostrar Inicio, Mis quizzes, Historial, "+ Crear quiz" y el menú de usuario a quien tiene sesión, y los botones Iniciar sesión y Registrarse al invitado.

Ocultar un botón no basta: aunque la interfaz lo oculte, la API vuelve a validar. Si la API rechaza una acción con un **403**, el interceptor muestra un aviso y no cierra la sesión. Si la acción era eliminar un quiz (en el detalle o en Mis quizzes), la pantalla se vuelve a pedir para no quedar en un estado inconsistente; al guardar en el formulario, el botón se vuelve a habilitar y se conservan los datos.

### Vistas 403 y 404

- `/403`: "Acceso denegado", con botones para ir al inicio o a Mis quizzes.
- Cualquier ruta que no existe muestra la vista 404.

### Formularios de acceso

Login y registro muestran errores por campo, deshabilitan el botón mientras se procesa y muestran un mensaje claro cuando las credenciales son inválidas o el correo ya está registrado. Si la cuenta necesita activación, se puede reenviar el correo desde el registro o desde la pantalla de activación.

### Variables de entorno y secretos

El repo no guarda secretos. Las variables del cliente están en `src/environments/` y su plantilla es `src/environments/environment.example.ts`. La URL de la API y el client ID de Google son identificadores públicos. Los secretos reales (`JWT_SECRET`, URI de Mongo, llaves de Gemini, Cloudinary y Brevo, entre otros) viven en las variables de entorno de la API en Render. La API incluye un `.env.example` con los nombres de esas variables, sin valores, y su `.env` está en `.gitignore`.

### Usuarios de prueba

| Cuenta | Correo | Contraseña | Para probar |
| --- | --- | --- | --- |
| A | `test@test.com` | `12345678` | Dueña de "Quiz Ejemplo Ciencia" |
| B | `test2@test.com` | `12345678` | Entrar a `/quizzes/6af28de1e75af1cc127fe9db/edit` lleva a `/403` |

### Cómo comprobarlo

1. Sin sesión, abre `/quizzes/mine`: te lleva a `/login?returnUrl=%2Fquizzes%2Fmine` y, al iniciar sesión, regresas a Mis quizzes.
2. Con sesión, abre `/login`: te lleva a `/dashboard`.
3. Con la cuenta B, abre `/quizzes/6af28de1e75af1cc127fe9db/edit`: te lleva a `/403`.
4. Inicia y cierra sesión: el navbar cambia sin recargar.
5. Borra el token de localStorage y navega a Mis quizzes: sale "Tu sesión expiró" y vuelves al login.

## Contrato de API

Fuente de datos: API propia **RicoQuiz+** (Express + MongoDB), desplegada en Render.

- **[Contrato de API](./docs/api-contract.md)**: endpoints que usa el cliente, modelos de datos y respuestas de error.
- **[Especificación OpenAPI 3.0](./docs/openapi.json)**: todos los endpoints de la API. Se puede abrir en https://editor.swagger.io.
- **Documentación interactiva:** https://proyecto-final-servidor-k6wl.onrender.com/api-docs

Todas las respuestas de error tienen la forma `{ "message": string, "errores"?: string[] }` y se manejan en un solo lugar: `src/app/shared/interceptors/error.interceptor.ts`.

### Endpoints que usa el cliente

| Método | Ruta | Auth | Uso en el cliente |
| --- | --- | --- | --- |
| POST | `/auth/register` | — | Registro |
| POST | `/auth/login` | — | Login |
| POST | `/auth/google` | — | Login con Google |
| GET | `/auth/me` | Bearer | Restaurar sesión al recargar |
| GET | `/auth/activate/:token` | — | Activar cuenta |
| POST | `/auth/resend-activation` | — | Reenviar correo de activación |
| GET | `/quizzes?q=&topic=&page=&limit=` | — | Explorar |
| GET | `/quizzes/mine?visibility=&page=&limit=` | Bearer | Mis quizzes |
| GET | `/quizzes/:id` | Opcional | Detalle y edición |
| POST | `/quizzes` | Bearer | Crear quiz |
| PUT | `/quizzes/:id` | Bearer (dueño) | Editar quiz |
| DELETE | `/quizzes/:id` | Bearer (dueño) | Eliminar quiz |
| POST | `/quizzes/:id/image` | Bearer (dueño) | Subir la portada (multipart, campo `image`) |
| POST | `/quizzes/:id/questions/:index/image` | Bearer (dueño) | Subir la imagen de una pregunta (multipart, campo `image`) |
| POST | `/quizzes/generate-questions` | Bearer | Preguntas con IA (sin guardar) |
| POST | `/quizzes/generate` | Bearer | Generar y guardar un quiz con IA (Nueva partida) |
| GET | `/matches/user/:userId` | — | Historial, y encontrar la partida de la sala cuando el host entra por link |
| GET | `/matches/rooms/:code/exists` | — | Unirse con código |
| POST | `/matches` | Bearer | Crear sala (Nueva partida); regresa el `roomCode` |
| PATCH | `/matches/:id/quiz` | Bearer (host) | Cambiar el quiz de la sala en el lobby |
| POST | `/matches/:id/generate-quiz` | Bearer (host) | Generar con IA (tema y número de preguntas) el quiz de la sala desde el lobby |

Los eventos de Socket.IO están en [docs/tiempo-real.md](./docs/tiempo-real.md#contrato-de-eventos).

### Modelos

Definidos en `src/app/shared/models/`:

- `QuizSummary`: tarjeta en listados, con `questionCount` y `totalSeconds` y sin preguntas.
- `Quiz`: quiz completo con `questions`.
- `Page<T>`: `{ data, total, page, limit, totalPages }`.
- `User` y `AuthResponse`: `{ token, user }`.
- `Match` y `MatchHistoryItem`: partida completa y la fila que ve el usuario en su historial.

### Errores

Todas las respuestas de error tienen la forma `{ "message": string, "errores"?: string[] }`.

| Status | Cuándo | Qué hace el cliente |
| --- | --- | --- |
| 400 | Validación o datos faltantes | Toast con `errores[0]` o `message` |
| 401 | Sin token, token inválido o vencido, o credenciales incorrectas | Con sesión abierta: cierra la sesión, avisa "Tu sesión expiró. Vuelve a iniciar sesión." y redirige a `/login?returnUrl=<ruta actual>` |
| 403 | No tienes permiso (por ejemplo, editar o eliminar un quiz que no es tuyo) | Toast de aviso con el mensaje de la API (o "No tienes permiso para realizar esta acción."); no cierra la sesión ni navega |
| 404 | Recurso no existe (o quiz privado ajeno) | Toast con el mensaje; la vista muestra el error con "Reintentar" |
| 500 | Error inesperado | "Ocurrió un error en el servidor" |
| 0 / 502–504 | Render dormido o caído | "No pudimos conectar con el servidor…" |

## Manejo de errores y estados de vista

- **Errores HTTP:** se manejan en un solo lugar, `src/app/shared/interceptors/error.interceptor.ts`. Normaliza el error a `ApiError` y muestra el toast; en un 401 cierra la sesión y redirige al login, y en un 403 avisa sin cerrar la sesión. Los componentes no muestran mensajes de error propios.
- **Estados de carga, error y vacío:** los resuelve el componente `<app-view-state>` sobre un `rxResource`. La página solo pinta el contenido cuando el estado es "listo", porque `resource.value()` lanza si el recurso está en error.
- **Peticiones HTTP:** solo viven en los servicios (`shared/services`); los componentes nunca usan `HttpClient`.

## Imágenes (portada y preguntas)

Las imágenes se suben a la API propia, que las guarda en Cloudinary. El cliente usa un solo componente, `<app-file-uploader>` (`shared/components/file-uploader`): se elige la imagen con clic o arrastrándola, se valida el tipo (JPG, PNG, WEBP o GIF) y el tamaño (máx. 5 MB) antes de enviarla, con un mensaje claro si no cumple, y se muestra una vista previa. Si sueltas un archivo fuera del recuadro, no pasa nada (el navegador no lo abre). Las peticiones viven en `QuizService` y llevan el token por el interceptor; el progreso sale de `HttpClient` con `reportProgress` y `observe: 'events'` (por eso `app.config.ts` no usa `withFetch()`, que no reporta el progreso de subida).

| Dónde | Cuándo se sube |
| --- | --- |
| Portada, al **editar** un quiz | Al pulsar *Subir imagen*, con barra de progreso y *Cancelar* |
| Portada, al **crear** un quiz | Se elige en el formulario y se sube justo después de guardar |
| Imagen de cada **pregunta** (crear o editar) | Se elige en la pregunta y se sube justo después de guardar |

**Por qué después de guardar:** la API asocia la imagen por el id del quiz y por el **número de la pregunta** (`/questions/:index/image`). Al crear, el quiz todavía no tiene id; y al editar, si mueves, duplicas o borras preguntas antes de guardar, el número cambia. Subiendo después de guardar, el orden de la API es el mismo que el del formulario. Mientras se suben, el formulario muestra "Subiendo la imagen de la pregunta 2 (1 de 3) · 45%" con *Cancelar subida*. Si cancelas o una falla, el quiz ya quedó guardado y se avisa qué faltó para agregarlo desde *Editar*.

### Ver, descargar y eliminar

Las imágenes se muestran junto al quiz al que pertenecen: la portada en las tarjetas (Explorar, Mis quizzes) y en el detalle, y la imagen de cada pregunta como miniatura en el detalle del quiz (`/quizzes/:id`). Al pulsar cualquiera se abre el visor (`ImageViewerService`) para verla en grande y **descargarla**.

| Acción | Quién | Cómo |
| --- | --- | --- |
| Ver y descargar | Cualquiera que pueda ver el quiz | Visor con *Descargar* |
| Eliminar la portada | Solo el dueño | *Eliminar* en el visor → confirmación → `PUT /quizzes/:id` con `coverImageUrl: ''` |
| Eliminar la imagen de una pregunta | Solo el dueño | *Eliminar* en el visor → confirmación → `PUT /quizzes/:id` con las preguntas, esa sin `imageUrl` (la API no tiene un DELETE para eso) |

El botón *Eliminar* solo aparece si eres el dueño, y la API lo vuelve a validar: si responde 403, el interceptor avisa y el detalle se recarga.

**Estados:** todas las imágenes subidas usan `<app-image-frame>` (`shared/components/image-frame`): muestra un esqueleto mientras carga y, si la imagen no carga (URL rota, archivo borrado o sin red), el aviso "No se pudo cargar la imagen" en lugar de un hueco vacío; en el visor además hay *Reintentar* y se oculta *Descargar*. Si el quiz no tiene portada se muestra el emoji de su categoría, y las preguntas sin imagen simplemente no muestran miniatura.

## Tiempo real (Socket.IO)

### Fuente elegida

Se usa el **canal Socket.IO de la API propia** (namespace `/matches`), no un BaaS ni un servidor de prueba. Por qué:

- El motor del juego (preguntas, temporizador, puntaje por velocidad, marcador) ya vive en el backend y es la fuente de verdad: el cliente no puede calcular puntos ni ver la respuesta correcta antes de tiempo. Con Supabase o Firebase habría que duplicar esa lógica o exponer datos que los jugadores no deben ver.
- El mismo JWT de la Entrega 3 autentica el socket, así que no hay un segundo sistema de sesión.
- Socket.IO ya resuelve la reconexión automática y el fallback a long-polling.

Como se usa el servidor real, **no hay `mock-server/`**: para probar basta con `npm start` (apunta a la API de Render). Si se quiere una API local, se levanta el backend (`npm run dev` en el repo de la API) y se cambian `apiUrl` y `socketUrl` en `environment.development.ts`.

### Contrato de eventos y funcionamiento

Todo el detalle está en **[docs/tiempo-real.md](./docs/tiempo-real.md)**. En resumen, el cliente mantiene **una sola conexión** de Socket.IO para toda la app (`SocketService`), que se abre al iniciar sesión con el JWT y se cierra al cerrarla. La partida en curso (`GameRoom`) escucha los eventos del servidor y actualiza la interfaz sin recargar: la lista de jugadores del lobby, las preguntas, la cuenta regresiva, el reveal, el marcador y los resultados. El documento incluye:

- Qué hace cada pieza (`SocketService`, `GameRoom`, `RoomSession`) y en qué archivo está.
- Cuándo se abre y se cierra la conexión, y cómo viaja el token.
- El indicador de conexión, la reconexión automática, la resincronización al reconectar y la limpieza de listeners.
- Cómo se usan `*appIsHost` y `*appIsPlayer` para restringir lo que ve cada rol.
- El flujo de una partida paso a paso.
- **Las tablas de eventos**: nombre, payload y si lo envía o lo recibe el cliente.
- Cómo probarlo con varios jugadores.

## Pruebas

### Unitarias y de componentes (Vitest)

Usan el builder `@angular/build:unit-test` con Vitest y jsdom. No hacen peticiones reales: las respuestas de la API se simulan con `HttpTestingController` o con mocks de los servicios.

```bash
npm test               # modo watch
npm run test:ci        # una sola vez
npm run test:coverage  # con cobertura (HTML en coverage/index.html)
```

### e2e contra la API real (Cypress)

Corren contra la **API real** (`https://proyecto-final-servidor-k6wl.onrender.com`), no contra mocks ni el servidor de prueba. `cy.intercept` solo se usa para **esperar y revisar** peticiones, nunca para reemplazar su respuesta.

**1. Variables.** Copia [`.env.e2e.example`](./.env.e2e.example) a `.env.e2e` (está en `.gitignore`, no se sube) y llénalo:

| Variable | Para qué |
| --- | --- |
| `E2E_BASE_URL` | URL del cliente que se prueba: `http://localhost:4200` (con `npm start` corriendo) o `https://ricoquiz.netlify.app` |
| `E2E_API_URL` | URL de la API real |
| `E2E_USER_EMAIL` / `E2E_USER_PASSWORD` | Cuenta A (ver [Usuarios de prueba](#usuarios-de-prueba)) |
| `E2E_USER2_EMAIL` / `E2E_USER2_PASSWORD` | Cuenta B, distinta de A, para el flujo de permisos |

**2. Datos previos.** Solo las dos cuentas de prueba, ya registradas y activadas en la API. Cada prueba crea sus propios quizzes con un título único (`E2E crud <timestamp>`, `E2E portada <timestamp>`…) y los borra por API al terminar (`afterEach`/`after`), aunque falle a la mitad. Por eso se pueden correr varias veces seguidas y en cualquier orden.

**3. Correr.**

```bash
npm run e2e        # sin interfaz; el reporte queda en la terminal
npm run e2e:open   # con la interfaz de Cypress
```

> La primera petición puede tardar hasta un minuto si Render está dormido; los timeouts de `cypress.config.ts` ya lo contemplan.

> Si Cypress dice *"No version of Cypress is installed"* (pasa si se instaló con `npm ci` y `CYPRESS_INSTALL_BINARY=0`, como en el CI), descarga la aplicación con `npx cypress install` y comprueba con `npx cypress verify`.

| Archivo | Flujo | Qué comprueba |
| --- | --- | --- |
| `cypress/e2e/crud-quiz.cy.ts` | CRUD completo | Login **por la interfaz**, crear un quiz, verlo en *Mis quizzes*, editarlo y eliminarlo con confirmación |
| `cypress/e2e/sesion-redireccion.cy.ts` | Sesión y redirección | Ruta privada sin sesión → `/login?returnUrl=…`; credenciales inválidas muestran el mensaje que regresa la API; al iniciar sesión por la interfaz regresa a la ruta original; al cerrar sesión la ruta vuelve a pedir login |
| `cypress/e2e/permisos-403.cy.ts` | Permisos | La cuenta B no ve *Editar*/*Eliminar* en el quiz de A, `/quizzes/:id/edit` la manda a `/403` y la API responde 403 |
| `cypress/e2e/archivos-portada.cy.ts` | Archivos | Un archivo que no es imagen se rechaza antes de enviarlo; subir una portada, verla en el detalle, descargarla (responde 200 con una imagen) y eliminarla con confirmación |

El login por la interfaz se prueba en el CRUD y en el flujo de sesión; las demás pruebas inician sesión por la API (`cy.session`) para ir más rápido. Para el cuarto flujo se eligió **archivos** y no tiempo real porque Cypress no abre dos navegadores en la misma prueba; los cuatro flujos corren contra la API real.

Las e2e no corren en el CI porque dependen de que la API esté despierta y de las credenciales; se corren localmente antes de fusionar.

## Despliegue

- **API:** Render, en https://proyecto-final-servidor-k6wl.onrender.com
- **Cliente:** Netlify, en https://ricoquiz.netlify.app. `netlify.toml` define el build (`npm run build`, carpeta `dist/RicoQuizPlusClient/browser`) y la regla que redirige todas las rutas a `index.html`, necesaria porque es una SPA.
- **Budget de estilos:** en `angular.json` el aviso de `anyComponentStyle` está en 6 kB (el valor por defecto es 4 kB) y el error sigue en 8 kB. Tres componentes (`lobby`, `quiz-form` y `question-editor`) pasan de 4 kB sin comprimir; su CSS va en chunks de carga diferida que solo se descargan en esas rutas, y comprimido la diferencia es de unos cientos de bytes, así que no afecta a la landing ni al detalle del quiz. Con esto el build de producción sale sin advertencias.

## Flujo de trabajo

1. Una rama por issue, desde `main` actualizado: `feature/n4-explorar-paginacion`.
2. Commits convencionales: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
3. Pull request hacia `main` usando la plantilla de `.github/pull_request_template.md`: qué cambia, issue que cierra (`Closes #NN`) y cómo probar.
4. El otro integrante revisa y aprueba antes del merge.
5. Si un cambio toca algo compartido (`QuizService`, modelos, `<app-view-state>`), se avisa antes para no pisarse.