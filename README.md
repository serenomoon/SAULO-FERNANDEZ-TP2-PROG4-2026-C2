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
