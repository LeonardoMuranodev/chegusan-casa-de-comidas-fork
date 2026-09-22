# Implementación de Recuperación de Contraseña

Este documento detalla el plan técnico para incorporar el flujo de recuperación de contraseña en la aplicación `app-pizza`. 

## User Review Required

> [!IMPORTANT]
> **Enfoque de Recuperación:** El plan propone usar un **Enlace Mágico con un token único** en lugar de un código de 6 dígitos. Es más seguro, mejora la experiencia del usuario (no tiene que tipear códigos) y es un estándar de la industria. El enlace redirigirá directamente a la pantalla de nueva contraseña (`/reset-password?token=xyz`).
> ¿Estás de acuerdo con este enfoque o preferís obligatoriamente el código manual de 6 dígitos?

> [!WARNING]
> **Servicio de Mailing:** El sistema actual no tiene configurado un servicio de envío de correos. Propongo instalar `nodemailer` y usar una cuenta SMTP de prueba o de Gmail. Habrá que agregar variables de entorno (SMTP_USER, SMTP_PASS, SMTP_HOST) en el `.env`.

## Proposed Changes

---

### Base de Datos y Modelos

El modelo de `User` actual no contempla tokens de recuperación.

#### [MODIFY] `backend/src/models/User.ts`
- Agregar campos `reset_token` (string, nullable) y `reset_token_expiry` (date, nullable).

#### [NEW] `backend/src/migrations/XXXX-add-reset-password-fields-to-users.js`
- Crear una migración de Sequelize para añadir las columnas a la tabla `usuarios` sin perder datos.

---

### Backend (API & Lógica)

Se necesitan los endpoints que orquesten la generación del token y el reemplazo de la contraseña.

#### [MODIFY] `backend/src/routes/auth.routes.ts`
- Agregar `POST /api/auth/forgot-password` (recibe email).
- Agregar `POST /api/auth/reset-password` (recibe token y nueva contraseña).

#### [MODIFY] `backend/src/controllers/auth.controller.ts`
- `forgotPassword`: Verifica existencia del email. Si existe, genera un token criptográfico (hex), lo guarda con 1 hora de expiración, y despacha un correo.
- `resetPassword`: Verifica el token y que no esté expirado, encripta la nueva contraseña, actualiza el usuario y borra el token.

#### [NEW] `backend/src/services/mailer.service.ts`
- Configuración de `nodemailer` y función genérica `sendPasswordRecoveryEmail(email, token)` para mandar el mail.

---

### Frontend (UI & Integración)

Se reutilizarán los componentes actuales de UI (`Input.tsx`) y los criterios estrictos de validación con `zod`.

#### [MODIFY] `frontend/src/pages/SignInPage.tsx`
- Se añadirá el enlace "¿Olvidaste tu contraseña?" debajo del botón de Ingresar, manteniendo el estilo actual. Redirige a `/forgot-password`.

#### [NEW] `frontend/src/pages/auth/ForgotPasswordPage.tsx`
- Pantalla simple con diseño consistente (fondo oscuro, estilo premium). 
- Formulario de un solo `Input` (Email) y botón para "Enviar correo de recuperación".

#### [NEW] `frontend/src/pages/auth/ResetPasswordPage.tsx`
- Formulario para capturar la nueva contraseña.
- Contendrá dos componentes `Input` idénticos: `password` y `confirmPassword`.
- **Validación**: Utilizará el esquema estricto (mínimo 5 caracteres y al menos una minúscula) y la lógica de coincidencia (match `password === confirmPassword`) usando Zod y `react-hook-form`.
- Lee el token desde los parámetros de la URL (`?token=...`).

#### [MODIFY] `frontend/src/App.tsx` (o Router)
- Agregar las rutas correspondientes: `/forgot-password` y `/reset-password`.

#### [MODIFY] `frontend/src/services/auth.ts`
- Agregar funciones Axios para conectar la UI con `POST /forgot-password` y `POST /reset-password`.

## Verification Plan

### Automated Tests / Endpoints
- Hacer peticiones manuales con Insomnia/Postman a los nuevos endpoints de `auth.controller.ts` para verificar la generación de tokens y la validación en BDD.

### Manual Verification
1. Ingresar a `/login`, clickear "¿Olvidaste tu contraseña?".
2. Ingresar el email. Comprobar que llega el correo con el enlace (visualizado por consola en desarrollo o en bandeja de entrada).
3. Entrar al enlace. Comprobar que el formulario exija las mismas reglas de seguridad de contraseñas de la web y coincidencia estricta.
4. Enviar el formulario y posteriormente probar iniciar sesión con la nueva contraseña generada.
