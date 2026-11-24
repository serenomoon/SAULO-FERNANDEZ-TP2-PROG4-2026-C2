# SAULO-FERNANDEZ-TP2-PROG4-2026-C2

Trabajo Práctico #2 - Red Social (**Fingolface**)  
**Materia:** Programación IV  
**Institución:** Tecnicatura Universitaria en Programación - UTN Avellaneda  
**Alumno:** Saulo Fernandez  

---

## 🌐 Enlaces de Despliegue
- **Frontend (Angular - Vercel):** https://saulo-fernandez-tp-2-prog-4-2026-c2.vercel.app
- **Backend (NestJS - Render):** https://saulo-fernandez-tp2-prog4-2026-c2.onrender.com

---

## 🛠️ Tecnologías Utilizadas
- **Frontend:** Angular 22 (Standalone Components, Signals, Reactive Forms, SCSS)
- **Backend:** NestJS (Node.js, TypeScript, Mongoose, Multer, Cloudinary, Bcrypt, Class-Validator)
- **Base de Datos:** MongoDB Atlas
- **Almacenamiento de Imágenes:** Cloudinary
- **Control de Versiones:** Git & GitHub

---

## 📋 Estructura del Repositorio
- `/client`: Aplicación frontend SPA desarrollada en Angular 22.
- `/server`: API REST modular desarrollada en NestJS.

---

## 🚀 Resumen de Sprints
- **Sprint #1:** Configuración inicial, módulos base de usuarios, publicaciones y auth en NestJS, registro de usuarios con hash bcrypt y subida de avatar a Cloudinary con Multer, login con validación de credenciales (usuario o correo) y navegación libre entre las 4 pantallas base en Angular (`Login`, `Registro`, `Publicaciones`, `Mi Perfil`) con modales propios y estética temática *Fingolface*.
- **Sprint #2:** Feed de publicaciones, componentes individuales, creación y baja lógica de posts, sistema de "me gusta" y vista de perfil con publicaciones recientes.
- **Sprint #3:** Vista detallada de publicación, sistema de comentarios con paginación y edición, autenticación con JWT (expiración a 15 min), pantalla de carga con validación de token y modal de renovación de sesión a los 10 minutos.
- **Sprint #4:** Panel de administración, gestión y baja lógica de usuarios, métricas con gráficos estadísticos, soporte PWA, 3 pipes personalizadas y 3 directivas personalizadas.

---

## 🏛️ Decisiones de Arquitectura

### 1. Almacenamiento del JWT (`localStorage` vs Cookies)
- Se optó por almacenar el JWT en `localStorage` y enviarlo automáticamente en cada petición mediante el interceptor HTTP de Angular (`Authorization: Bearer <token>`).
- **Motivo:** el frontend (Vercel) y el backend (Render) operan en dominios distintos (*cross-origin*). Con cookies `HttpOnly`, los navegadores modernos restringen el envío de cookies de terceros (`SameSite=None; Secure`), generando bloqueos frecuentes en modo incógnito o Safari/Brave. Usar `Authorization: Bearer` garantiza compatibilidad total en producción y facilita las pruebas con herramientas como Postman.
- **Mitigación de riesgo:** el token tiene una vida útil corta (**15 minutos**), el payload nunca incluye datos sensibles (como contraseñas), el backend acepta igualmente tokens por header, body o cookie, y ante cualquier error `401` el interceptor limpia el almacenamiento y redirige a `/login`.

### 2. Ciclo de vida, verificación y renovación del token
- **Emisión:** al registrarse (`POST /auth/registro`, `201 Created`) o iniciar sesión (`POST /auth/login`, `200 OK`), el backend firma un JWT con `@nestjs/jwt` usando la variable de entorno `JWT_SECRET` y expiración de `15m`.
- **Validación inicial:** al abrir la aplicación (`/`), `CargandoComponent` envía el token a `POST /auth/autorizar`. El servidor verifica la firma y expiración con `jwtService.verifyAsync(token)` y además consulta MongoDB para comprobar que el usuario siga habilitado (`activo: true`), evitando que una cuenta recién deshabilitada continúe operando con un token previo.
- **Temporizador resistente a recargas (F5):** el frontend decodifica el campo `exp` del payload (en segundos) y calcula `exp * 1000 - Date.now()` para conocer el tiempo restante real aunque el usuario recargue la página.
- **Renovación:** cuando faltan **5 minutos** para el vencimiento (a los 10 minutos de sesión), se muestra un modal de confirmación. Si el usuario acepta, el frontend llama a `POST /auth/refrescar` (`200 OK`), el backend valida el token vigente y emite uno nuevo con 15 minutos frescos, y el cliente reinicia sus temporizadores limpiando previamente los anteriores (`clearTimeout` / `clearInterval`).

### 3. Autorización, Códigos HTTP y Rendimiento
- **Control de acceso en capas:** en el backend, las rutas administrativas (`/usuarios` y `/estadisticas`) están protegidas con `@UseGuards(JwtAuthGuard, AdminGuard)`, devolviendo `401 Unauthorized` ante tokens ausentes/inválidos y `403 Forbidden` si el usuario no posee rol `administrador`. En el frontend, `authGuard` restringe el acceso a usuarios autenticados y `adminGuard` protege los paneles de administración.
- **Códigos HTTP consistentes:** `201` exclusivamente en creación de recursos (`POST /auth/registro`, `POST /usuarios`, `POST /publicaciones`, `POST /comentarios`), `200` en lecturas y acciones no creacionales (`login`, `autorizar`, `refrescar`, `habilitar`, `DELETE`), `400` en validaciones o rangos inválidos, `401` en autenticación, `403` en permisos y `404` en recursos inexistentes.
- **Lazy Loading y PWA:** los paneles `/dashboard/usuarios` y `/dashboard/estadisticas` (con Chart.js) se cargan bajo demanda con `loadComponent`, manteniendo el bundle inicial liviano junto con soporte PWA (`@angular/service-worker` + `manifest.webmanifest`).
