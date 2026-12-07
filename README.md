# RicoQuiz+ Client

**URL pública:** https://ricoquiz.netlify.app

**API (Render):** https://proyecto-final-servidor-k6wl.onrender.com

## Integrantes

- Andrés Juárez
- Adán Juárez

## Usuarios de prueba

Sin sesión eres **invitado**; con cualquiera de estas cuentas eres **usuario**. Además, solo el dueño de un quiz puede editarlo o eliminarlo (ver [Roles y permisos](#roles-y-permisos)).

| Rol | Cuenta | Contraseña | Qué se puede probar |
| --- | --- | --- | --- |
| Invitado | (sin sesión) | — | Explorar quizzes, ver detalle y unirse a una partida con código. Crear quiz, Mis quizzes e Historial redirigen al login |
| Usuario (dueño) | `test@test.com` | `12345678` | Dueño de "Quiz Ejemplo Ciencia": crear, editar y eliminar quizzes, subir imágenes y crear partidas (host) |
| Usuario (no dueño) | `test2@test.com` | `12345678` | No ve *Editar* ni *Eliminar* en los quizzes de A; `/quizzes/6af28de1e75af1cc127fe9db/edit` lleva a `/403`. Sirve como segundo jugador en tiempo real |

## Resumen de la documentación

| Tema | Resumen | Sección |
| --- | --- | --- |
| Correr el proyecto | Node 22.22.3+, `npm install` y `npm start` (abre `http://localhost:4200`). Build de producción con `npm run build` | [Puesta en marcha local](#puesta-en-marcha-local) |
| Pruebas | `npm run test:ci` / `npm run test:coverage` (Vitest, unitarias y de componentes) y `npm run e2e` (Cypress contra la URL de producción y la API real; requiere `.env.e2e`) | [Pruebas](#pruebas) |
| Variables de entorno | `src/environments/environment.ts` (producción) y `environment.development.ts` (desarrollo): `apiUrl`, `socketUrl`, `socketNamespace` y `googleClientId`. Solo valores públicos; los secretos viven en la API en Render | [Variables de entorno](#variables-de-entorno) y [Variables de entorno y secretos](#variables-de-entorno-y-secretos) |
| Roles y permisos | `invitado` y `user` salen de la sesión (`AuthService.role()`); permiso por recurso: solo el dueño edita o elimina. Guardias `authGuard`/`guestGuard`, directiva `*appHasRole` y vistas 403/404. En la partida, `host` y `player` los asigna el servidor | [Autenticación y permisos](#autenticación-y-permisos) |
| Contrato de eventos | Socket.IO de la API propia, namespace `/matches`, una sola conexión autenticada con el JWT. Tablas de eventos en [docs/tiempo-real.md](./docs/tiempo-real.md) | [Tiempo real](#tiempo-real-socketio) |
| Despliegue | Netlify con integración de Git: cada merge a `main` se despliega solo. `main` está protegida y solo acepta PRs con el CI en verde, así que solo se despliega lo que pasó lint, build y pruebas | [Despliegue](#despliegue) |
| Problemas conocidos | Cobertura de servicios debajo del 60%, la API de Render se duerme, sin e2e de tiempo real y aviso de COOP al iniciar sesión con Google | [Problemas conocidos](#problemas-conocidos) |

## Descripción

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
| Despliegue del cliente en Netlify, automático desde `main` y condicionado al CI | Listo (ver [Despliegue](#despliegue)) |
| ESLint y CI (GitHub Actions: lint, build y pruebas en cada PR) | Listo (ver [Integración continua](#integración-continua)) |
| Pruebas unitarias, de componentes y e2e contra la API real | Listo (ver [Pruebas](#pruebas)) |
| Optimización, Lighthouse, accesibilidad y diseño responsivo | Listo (ver [Optimización](#optimización) y [Lighthouse y accesibilidad](#lighthouse-y-accesibilidad)) |

## Por qué una API propia

- Ya existía un backend funcional, probado y desplegado de la materia anterior; esta entrega reconstruye solo el cliente.
- El juego necesita un motor en tiempo real (Socket.io), autenticación con JWT y login con Google; una API pública de terceros no ofrece nada de eso.
- Las preguntas se generan con IA (Gemini), las imágenes se guardan en Cloudinary y el correo de activación sale por Brevo; todo eso ya vive en el backend.

## Stack

- Angular 22, TypeScript y SCSS
- Angular CDK (diálogos), RxJS y Signals (`rxResource`, `input()`, `computed`)
- Vitest (con jsdom) para las pruebas unitarias y de componentes, y Cypress para las e2e
- ESLint (angular-eslint) y GitHub Actions para la integración continua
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
| `npm run lint` | ESLint sobre `src/` (`ng lint`) |
| `npm test` | Pruebas unitarias y de componentes con Vitest, en modo watch (`ng test`) |
| `npm run test:ci` | Las mismas pruebas, una sola vez (sin watch) |
| `npm run test:coverage` | Las pruebas una vez, con el reporte de cobertura en `coverage/` |
| `npm run e2e` | Pruebas e2e con Cypress contra la API real, sin ventana (requiere `.env.e2e`) |
| `npm run e2e:open` | Abre Cypress para correr las e2e viendo el navegador |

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

### Cuentas para probar los permisos

Son las de [Usuarios de prueba](#usuarios-de-prueba), al inicio: la cuenta A es `test@test.com` (dueña de "Quiz Ejemplo Ciencia") y la cuenta B es `test2@test.com`.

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

Hay tres niveles de pruebas. Las unitarias y de componentes **no hacen peticiones reales**: usan `HttpTestingController` o servicios falsos (`TestBed` con `useValue`). Las e2e corren **contra la API real** de Render, sin simular respuestas.

> **Anotación para Sevilla como me dijo en la última clase.** Por el tiempo de la entrega se acordó que cada integrante hiciera al menos una prueba unitaria, una de componente y dos e2e por integrante, y que las unitarias que ya teníamos de entregas anteriores eran suficientes. Por eso no todos los servicios tienen prueba propia (ver [Problemas conocidos](#problemas-conocidos)).

### Unitarias y de componentes (Vitest)

```bash
npm test               # modo watch
npm run test:ci        # una sola vez (lo que corre la CI)
npm run test:coverage  # una sola vez, con cobertura en coverage/
```

Corren con el builder de Angular (`@angular/build:unit-test`, vía `ng test`) sobre **Vitest + jsdom**; no necesitan navegador ni la API. Los archivos `*.spec.ts` viven junto al código que prueban.

| Tipo | Archivo | Qué comprueba |
| --- | --- | --- |
| Interceptor | `shared/interceptors/error.interceptor.spec.ts` | Mensajes de 4xx y validación, servidor dormido (0/503), 500 sin detalles internos; **403** avisa sin cerrar sesión; **401** con sesión cierra la sesión y manda al login |
| Guardia | `shared/guards/owner.guard.spec.ts` | Deja pasar al dueño, manda a `/403` a quien no lo es, y los casos de error y sin sesión |
| Validador de formulario | `shared/validators/unique-options.validator.spec.ts` | Opciones repetidas (sin importar mayúsculas, acentos ni espacios), vacías y recálculo |
| Validación de archivos | `shared/components/file-uploader/file-uploader.spec.ts` | Acepta una imagen válida y rechaza tipos no permitidos y archivos de más de 5 MB |
| Utilidades | `shared/utils/image-url.spec.ts`, `shared/services/answer-storage.service.spec.ts` | URLs optimizadas de Cloudinary y guardado de respuestas de la partida |
| **Componente: formulario** | `pages/login/login.spec.ts` | Errores por campo, botón deshabilitado si es inválido y **mientras se procesa** ("Entrando…"), mensaje de la API al fallar y navegación al dashboard |
| **Componente: permisos** | `shared/directives/has-role.spec.ts`, `room-role.directive.spec.ts` | `*appHasRole` muestra u oculta el bloque según el rol y se actualiza al cambiar de sesión; `*appIsHost` / `*appIsPlayer` en la partida |
| **Componente: estados de una vista** | `shared/components/view-state/view-state.spec.ts` | Esqueleto de **carga**, estado **vacío**, **error** con el mensaje de la API y *Reintentar*, y contenido listo |
| Otros componentes | `image-frame`, `match-row`, `topic-picker`, `auth-card`, `question`, `room-qr`, `question-editor` | Estados de imagen (carga, error, reintentar), filas del historial, selector de tema, etc. |

**Cobertura** (`npm run test:coverage`, reporte HTML en `coverage/RicoQuizPlusClient/index.html`):

| Carpeta | Statements |
| --- | --- |
| Todo el proyecto | 61% |
| `shared/directives` | 100% |
| `shared/guards` | 100% |
| `shared/interceptors` | 85% |
| `shared/validators` | 96% |
| `shared/services` | 35% |

El reporte solo cuenta los archivos que cargan las pruebas: en `shared/guards` aparece únicamente `ownerGuard` (100%); `authGuard` y `guestGuard` no tienen prueba unitaria propia. Juntando servicios, guardias e interceptores, la cobertura es de **48%**.

### E2E contra la API real (Cypress)

Se usa **Cypress**. Para el cuarto flujo se eligió **archivos** y no tiempo real, porque Cypress no abre dos navegadores en la misma prueba.

**Qué API usan:** la API real de RicoQuiz+ en Render (`https://proyecto-final-servidor-k6wl.onrender.com`), la misma que usa la app desplegada. No hay mocks ni servidor de prueba: todos los flujos, incluido el de archivos, corren contra la API real. `cy.intercept` solo se usa para **esperar y revisar** peticiones (`cy.wait('@createQuiz').its('response.statusCode')`), nunca para reemplazar la respuesta.

**Cómo correrlas:**

1. Copia la plantilla [`.env.e2e.example`](./.env.e2e.example) a `.env.e2e` y llénala (el `.env.e2e` está en `.gitignore`, no se sube):

   ```bash
   cp .env.e2e.example .env.e2e
   ```

   | Variable | Qué es |
   | --- | --- |
   | `E2E_BASE_URL` | URL del cliente que se prueba: `https://ricoquiz.netlify.app` o `http://localhost:4200` (con `npm start` corriendo) |
   | `E2E_API_URL` | URL de la API real |
   | `E2E_USER_EMAIL`, `E2E_USER_PASSWORD` | Usuario de prueba A |
   | `E2E_USER2_EMAIL`, `E2E_USER2_PASSWORD` | Usuario de prueba B (para los permisos) |

2. Corre las pruebas:

   ```bash
   npm run e2e        # sin interfaz; el reporte queda en la terminal
   npm run e2e:open   # con la interfaz de Cypress
   ```

   Si Cypress dice *"No version of Cypress is installed"* (pasa si se instaló con `npm ci` y `CYPRESS_INSTALL_BINARY=0`, como en el CI), descarga la aplicación con `npx cypress install` y comprueba con `npx cypress verify`.

**Datos previos:** solo se necesitan las **dos cuentas de prueba** ya registradas y activadas, con correo y contraseña (las de [Usuarios de prueba](#usuarios-de-prueba)). No hace falta ningún quiz previo: cada prueba crea los suyos.

> La API de Render se duerme tras un rato sin uso. La configuración da hasta 60 s a las peticiones y reintenta una vez cada prueba en `cypress run`; aun así, conviene abrir la app una vez antes de correrlas para despertarla.

**Reglas que siguen las pruebas:**

- Cada prueba **crea sus propios datos** con un nombre único (`E2E crud <timestamp>`, `E2E portada <timestamp>`…) y los **borra al terminar** por la API (`afterEach` / `after` con `cy.cleanupQuizzes`). La limpieza borra todos los quizzes de esa cuenta con el prefijo del flujo, así que también se lleva los restos de una corrida que haya fallado. Por eso se pueden correr varias veces seguidas y en cualquier orden.
- El **login por la interfaz** se prueba en el CRUD y en el flujo de sesión. En las demás pruebas se inicia sesión por la API (`cy.loginByApi`, guardado con `cy.session`) para que corran más rápido.
- Las URLs y las credenciales salen de variables de entorno (`cypress.config.ts` falla con un mensaje claro si falta alguna).

**Flujos:**

| Archivo | Flujo | Qué comprueba |
| --- | --- | --- |
| `cypress/e2e/crud-quiz.cy.ts` | CRUD completo | Login por la UI, crear un quiz, verlo en *Mis quizzes*, editarlo y eliminarlo con confirmación (revisa el 201/200 de la API) |
| `cypress/e2e/sesion-redireccion.cy.ts` | Sesión y redirección | Ruta privada sin sesión → login con `returnUrl`; credenciales inválidas muestran el mensaje que regresa la API; al iniciar sesión regresa a la ruta original; tras cerrar sesión vuelve a pedir login |
| `cypress/e2e/permisos-403.cy.ts` | Permisos | Con el usuario B no aparecen *Editar* ni *Eliminar* en el quiz de A, `/quizzes/:id/edit` muestra la vista 403 y la API responde 403; el dueño sí ve las acciones |
| `cypress/e2e/archivos-portada.cy.ts` | Archivos | Rechaza un archivo que no es imagen antes de enviarlo; sube la portada, se ve en el detalle, se descarga (responde 200 con una imagen) y se elimina con confirmación |

## Integración continua

`.github/workflows/ci.yml` corre en **cada PR hacia `main`** y en cada push a `main`. El job se llama **Lint, build y pruebas**:

1. `npm ci`
2. `npm run lint`
3. `npm run build` (producción)
4. `npm run test:coverage` (unitarias y de componentes) y sube el reporte de cobertura como artefacto

Ese check es **obligatorio** para fusionar a `main` (ver [Protección de `main`](#protección-de-main-despliegue-condicionado-al-ci)): un PR con el workflow en rojo no se puede fusionar y, por lo tanto, no se despliega. Las e2e **no** corren en la CI porque dependen de que la API de Render esté despierta y de las credenciales; se corren con `npm run e2e` contra la URL de producción (ver [E2E contra la API real](#e2e-contra-la-api-real-cypress)).

## Optimización

Todas las mediciones son con el build de producción (`npm run build`).

| # | Qué se hizo | Por qué | Antes | Después |
| --- | --- | --- | --- | --- |
| 1 | **Carga diferida de rutas** con `loadComponent` en todas las páginas (`app.routes.ts`) | Que la primera visita solo descargue el código de la página que se abre | Desde el inicio lo desarrollamos así | Bundle inicial de **437 kB** (119 kB comprimido); cada página es un chunk aparte |
| 2 | **Imágenes**: logo en WebP al tamaño en que se muestra, y las imágenes de Cloudinary se piden con `f_auto,q_auto,c_limit,w_N` (`shared/utils/image-url.ts`): 480 px en tarjetas y miniaturas, 800 px en la portada del detalle y 1600 px en el visor. La portada del detalle se pide con `fetchpriority="high"` y las demás con `loading="lazy"` | Lighthouse marcaba "Improve image delivery" (~230 KiB de ahorro en las dos vistas) | Logo PNG de **143 KB**; portada de ejemplo PNG de **139 KB** | Logo WebP de **16.7 KB**; la misma portada en WebP pesa **53 KB** a 800 px y **26 KB** a 480 px. *Descargar* sigue dando el archivo original |
| 3 | **Fuente sin bloquear el render**: la hoja de Google Fonts se carga con `media="print"` y cambia a `all` al cargar; mientras tanto se usa la fuente del sistema | Era un recurso que bloqueaba el primer render (First Contentful Paint de 4.0 s en la landing) | Landing: FCP **4.0 s**, LCP **4.1 s** | Landing: FCP **2.3 s**, LCP **3.1 s** (ver [Lighthouse](#lighthouse-y-accesibilidad)) |
| 4 | **Renderizado**: `ChangeDetectionStrategy.OnPush` en los componentes de presentación que solo dependen de `input()` y signals (`image-frame`, `view-state`, `quiz-card`, `match-row`, `avatar`, `auth-card`, `topic-picker`, `paginator`, `connection-status`). Las listas de datos ya usaban `track` por id en sus `@for` (`quiz._id`, `match.matchId`, `p.socketId`) | Angular ya no revisa estos componentes en cada ciclo de detección de cambios, solo cuando cambia un input o un signal que leen; con `track` por id, al recargar una lista solo se vuelven a crear los elementos que cambiaron | — | Mismo comportamiento; las pruebas siguen pasando |

**Sobre la carga diferida:** desde la primera entrega todas las rutas se definieron con `loadComponent`, así que no existe un "antes" sin carga diferida que medir. Lo acordamos con el profesor y se explica en el documento de entrega.

## Lighthouse y accesibilidad

Reportes en [`docs/lighthouse/`](./docs/lighthouse/), en **modo móvil** (Moto G Power emulado, 4G lenta) sobre el build de producción desplegado en Netlify. Vistas: la landing (`/`) y el detalle de un quiz (`/quizzes/:id`).

| Vista | Versión | Reporte | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| --- | --- | --- | --- | --- | --- | --- |
| Landing | Antes | [landing-antes.pdf](./docs/lighthouse/landing-antes.pdf) | 77 | 96 | 100 | 83 |
| Landing | **Después** | [landing-despues.pdf](./docs/lighthouse/landing-despues.pdf) | **89** | **96** | **100** | **100** |
| Detalle de quiz | Antes | [detalle-quiz-antes.pdf](./docs/lighthouse/detalle-quiz-antes.pdf) | 75 | 95 | 100 | 83 |
| Detalle de quiz | **Después** | [detalle-quiz-despues.pdf](./docs/lighthouse/detalle-quiz-despues.pdf) | **83** | **95** | **100** | **100** |

**Meta: Accesibilidad ≥ 90 y Rendimiento ≥ 80. Las dos vistas la cumplen en la versión final.**

Métricas de rendimiento (antes → después):

| Métrica | Landing | Detalle de quiz |
| --- | --- | --- |
| First Contentful Paint | 4.0 s → **2.3 s** | 2.4 s → 2.5 s |
| Largest Contentful Paint | 4.1 s → **3.1 s** | 4.8 s → **4.0 s** |
| Cumulative Layout Shift | 0.026 → **0** | 0.137 → **0** |
| Total Blocking Time | 50 ms → 170 ms | 50 ms → 90 ms |
| Speed Index | 4.0 s → **2.3 s** | 2.5 s → 2.8 s |

- En la **landing** la mejora viene sobre todo de cargar la fuente sin bloquear el render: el primer contenido aparece 1.7 s antes.
- En el **detalle**, el LCP es la portada del quiz; bajó 0.8 s porque ahora se pide en WebP, al ancho necesario y con prioridad alta.
- El **SEO** pasó de 83 a 100 en las dos vistas por la meta description y el `robots.txt`.
- El Total Blocking Time subió un poco. Lighthouse varía entre corridas, y el reporte "después" de la landing se tomó **con sesión iniciada** (el "antes" fue sin sesión): con sesión se abre la conexión de Socket.IO y se pinta el panel del usuario, lo que agrega trabajo al hilo principal.
- **Lo que queda:** Lighthouse todavía marca un elemento con contraste insuficiente en cada vista. Revisamos todas las vistas públicas con un script de contraste (WCAG 4.5:1) y no encontramos ninguno. La accesibilidad se mantiene en 95–96, arriba de la meta. En el detalle también marca "Reduce unused JavaScript" (~115 KiB): es código del bundle inicial que esa vista no usa. Reducirlo es el siguiente paso si se quiere subir más el rendimiento. También hay veces que el puntaje de rendimiento es menor a 80, pero repetimos las pruebas en modo incógnito mientras hacíamos cambios hasta alcanzar la meta.

**Qué marcaba Lighthouse "antes" y qué se hizo:**

| Hallazgo | Cambio |
| --- | --- |
| Contraste insuficiente | `--text-dim` pasó de `#6f6c9c` a `#8f8cc2`; los placeholders usan `--text-muted`; los números de "¿Cómo se juega?" usan un fondo sólido; los botones de la 404 usan texto oscuro. Ninguna vista pública queda debajo de 4.5:1 |
| Render bloqueado por la fuente | Carga asíncrona de Google Fonts (optimización 3) |
| Entrega de imágenes | Logo WebP y transformaciones de Cloudinary (optimización 2) |
| Sin meta description | Se agregó en `index.html`, con `lang="es"` (antes decía `en`) y el título "RicoQuiz+" |
| `robots.txt` inválido | Netlify regresaba el `index.html` en esa ruta; se agregó `public/robots.txt` |

**Revisión de accesibilidad:**

| Punto | Estado |
| --- | --- |
| Etiquetas en los campos | Todos los campos tienen `<label for>` o `aria-label` (el buscador de Explorar); los grupos de opciones usan `<fieldset>` y `<legend>` |
| Texto alternativo | El logo tiene `alt="RicoQuiz+"`, las portadas usan el título del quiz y las imágenes de preguntas "Imagen de la pregunta N"; los emojis decorativos llevan `aria-hidden` |
| Contraste | Ver la tabla anterior |
| Teclado y foco visible | Todo se usa con Tab, Enter y Espacio; `:focus-visible` dibuja un contorno de 2 px en todos los elementos interactivos; los diálogos (CDK) atrapan y regresan el foco |
| Lectores de pantalla (`aria-live`) | Los toasts están en un contenedor `role="status"` (y `role="alert"` para errores); los errores de formulario y de la API usan `role="alert"`; los cambios de la partida en tiempo real y el indicador de conexión se anuncian con `aria-live` |
| Ancho de 375 px | Se revisaron `/`, `/explore`, `/login`, `/register`, `/quizzes/:id`, `/403`, la 404 y `/play/:code` a 375 px: ninguna tiene scroll horizontal (se corrigió `/explore`, que medía 409 px por el buscador) |

## Problemas conocidos

- **Cobertura de servicios y guardias:** `shared/services` tiene 35% de cobertura y, junto con guardias e interceptores, 48% (debajo del 60% del enunciado). `AuthService`, `QuizService`, `SocketService`, `GameRoom`, `authGuard` y `guestGuard` no tienen prueba unitaria propia; fue el alcance acordado con el profesor (ver [Pruebas](#pruebas)). Su comportamiento sí se cubre en las e2e contra la API real: login, sesión y redirección, y permisos.
- **API dormida:** la primera petición después de un rato sin uso puede tardar hasta un minuto porque Render apaga el servidor gratuito. La app muestra "Despertando el servidor…" y las e2e tienen tiempos de espera largos por eso.
- **Tiempo real en e2e:** el flujo de dos sesiones simultáneas no tiene prueba e2e; se eligió el flujo de archivos. Se prueba a mano como se explica en [docs/tiempo-real.md](./docs/tiempo-real.md).
- **Aviso de COOP al iniciar sesión con Google:** solo al iniciar sesión con Google, la consola puede mostrar `Cross-Origin-Opener-Policy policy would block the window.postMessage call` (`client:397`). Lo imprime el script de Google (`accounts.google.com/gsi/client`) al comunicarse con su ventana emergente de inicio de sesión, no nuestro código, y **no afecta el login**: la sesión se inicia normalmente. Netlify ya sirve la cabecera `Cross-Origin-Opener-Policy: same-origin-allow-popups` que recomienda Google para este flujo, pero el aviso sigue. La alternativa sería activar FedCM en el botón (`use_fedcm_for_button`), que cambia el flujo de login; decidimos no hacerlo antes de la presentación porque la alcanzamos a probar bien y nos cambiaría mucho para antes de presentar

## Despliegue

| Pieza | Dónde | URL |
| --- | --- | --- |
| Cliente (esta SPA) | Netlify | https://ricoquiz.netlify.app |
| API REST y Socket.IO | Render | https://proyecto-final-servidor-k6wl.onrender.com |

### Por qué Netlify

- Sirve sitios estáticos con **HTTPS** y CDN sin configurar certificados ni buckets.
- La redirección de la SPA y las cabeceras se declaran en un archivo del repo (`netlify.toml`), versionado junto con el código.
- Se conecta directo al repo de GitHub (integración de Git): cada push a `main` dispara el build y la publicación, sin tokens ni secretos que guardar en el repo o en GitHub.
- Da una liga de vista previa (*Deploy Preview*) por cada PR.
- El plan gratuito alcanza para el proyecto y el cliente ya estaba publicado ahí desde la segunda entrega.

### Cómo está configurado

- **Build de producción, no servidor de desarrollo:** se publica la carpeta `dist/RicoQuizPlusClient/browser` que genera `npm run build` (configuración `production`, que usa `environment.ts`).
- **Rutas al recargar:** `netlify.toml` tiene la regla `/* → /index.html` con código **200**. Así `/quizzes/mine`, `/quizzes/:id/edit` o `/play/:code` funcionan al recargar o al abrir la liga directa: Netlify entrega `index.html` y el router de Angular resuelve la ruta. Sin la regla, Netlify regresaría 404.
- **Cabecera COOP:** `netlify.toml` también manda `Cross-Origin-Opener-Policy: same-origin-allow-popups` en todas las rutas, como pide Google para el login con ventana emergente (ver [Problemas conocidos](#problemas-conocidos)).
- **Build en Netlify:** `netlify.toml` define el comando (`npm run build`), la carpeta que se publica y `NODE_VERSION = 22` (Angular 22 pide Node `^22.22.3 || ^24.15.0`).

### Despliegue automático desde `main`

El sitio está conectado al repo con la **integración de Git de Netlify** (rama de producción: `main`):

1. Cada merge (push) a `main` hace que Netlify clone el repo, corra `npm run build` y publique `dist/RicoQuizPlusClient/browser` en https://ricoquiz.netlify.app.
2. Cada PR hacia `main` genera además una liga de vista previa (*Deploy Preview*) para revisar el cambio antes de fusionarlo.
3. Si el build de Netlify falla, el despliegue no se publica y producción se queda con la versión anterior.

### Protección de `main` (despliegue condicionado al CI)

Netlify despliega todo lo que llega a `main`, así que la condición se pone en la entrada a `main`: **nada llega a `main` sin que pase el workflow**. En GitHub hay un **Ruleset** llamado `CI` (*Settings → Rules → Rulesets*), activo sobre la rama por defecto (`main`), con estas reglas:

| Opción | Para qué |
| --- | --- |
| *Require a pull request before merging* | No se puede hacer push directo a `main`; todo entra por PR |
| *Require status checks to pass* → **Lint, build y pruebas** | El PR no se puede fusionar si lint, build o pruebas fallan |
| *Require branches to be up to date before merging* | El check corre sobre el código que realmente se va a fusionar, no sobre una base vieja |
| *Restrict deletions* y *Block force pushes* | Nadie puede borrar `main` ni reescribir su historial |
| *Bypass list* vacía | Las reglas aplican también a los administradores del repo (nosotros) |

Con esto, el único camino a producción es: PR → CI en verde → merge a `main` → despliegue automático de Netlify.

### Configuración por ambiente y secretos

| Archivo | Cuándo se usa | `apiUrl` / `socketUrl` |
| --- | --- | --- |
| `src/environments/environment.ts` | `npm run build` (producción, lo que se despliega) | API de Render |
| `src/environments/environment.development.ts` | `npm start` (`ng serve`) | API de Render (o una API local, cambiando `apiUrl` y `socketUrl`) |

`angular.json` cambia un archivo por otro según la configuración (`fileReplacements`). **Todo lo que está en el cliente es público**, así que en estos archivos solo hay valores públicos: la URL de la API, la del Socket.IO, el namespace y el **client ID** de Google (que es público por diseño). No hay llaves ni secretos en el cliente. Los secretos reales (`JWT_SECRET`, URI de MongoDB, llaves de Gemini, Cloudinary y Brevo) están en las variables de entorno de la API en Render,. El despliegue no necesita tokens: Netlify se conecta al repo con su integración de Git.

### CORS y redirecciones de autenticación

Para que el dominio de producción funcione con la API y con Google se configuró:

| Servicio | Qué se configuró |
| --- | --- |
| API en Render | La variable `CORS_ORIGIN` incluye `https://ricoquiz.netlify.app` (además de `http://localhost:4200` para desarrollo). Con eso el navegador acepta las respuestas de la API REST y del Socket.IO desde el dominio de producción |
| Google Cloud Console (cliente OAuth de Google Identity Services) | `https://ricoquiz.netlify.app` y `http://localhost:4200` en **Orígenes de JavaScript autorizados**. El login usa ventana emergente (`ux_mode: 'popup'`), así que no se necesita URI de redirección |
| Correo de activación (Brevo, desde la API) | La liga del correo apunta a `/activate/:token` del cliente de producción. Al abrirla directo funciona gracias a la regla de la SPA |

### Verificación en producción

Las e2e de Cypress corren **contra la URL de producción** por defecto (`E2E_BASE_URL=https://ricoquiz.netlify.app` en `cypress.config.ts`) y contra la API real. Las capturas de la corrida (sesión y redirección, CRUD, permisos y archivos) están en el documento del proyecto (`documentación.pdf`).

### Otros ajustes del build

- **Budget de estilos:** en `angular.json` el aviso de `anyComponentStyle` está en 6 kB (el valor por defecto es 4 kB) y el error sigue en 8 kB. Tres componentes (`lobby`, `quiz-form` y `question-editor`) pasan de 4 kB sin comprimir; su CSS va en chunks de carga diferida que solo se descargan en esas rutas, y comprimido la diferencia es de unos cientos de bytes, así que no afecta a la landing ni al detalle del quiz. Con esto el build de producción sale sin advertencias.

## Flujo de trabajo

1. Una rama por issue, desde `main` actualizado: `feature/n4-explorar-paginacion`.
2. Commits convencionales: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
3. Pull request hacia `main` usando la plantilla de `.github/pull_request_template.md`: qué cambia, issue que cierra (`Closes #NN`) y cómo probar.
4. El otro integrante revisa y aprueba antes del merge.
5. Si un cambio toca algo compartido (`QuizService`, modelos, `<app-view-state>`), se avisa antes para no pisarse.