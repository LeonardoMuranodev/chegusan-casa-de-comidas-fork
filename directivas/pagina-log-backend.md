Plan de Implementación: Autenticación Segura y RBAC
Este enfoque garantizará el estándar máximo de seguridad OWASP al retirar la gestión explícita de tokens del cliente utilizando Cookies HttpOnly.

1. BASE DE DATOS Y AUTENTICACIÓN (Backend)
Estructura de la Tabla usuarios
Utilizaremos el ORM residente para definir el modelo Usuario con los campos obligatorios: 
id
 (UUID), first_name, last_name, phone, email (único, validado al guardar), password (alojará bcrypt hash), y 
rol
 (opciones: usuario, administrador).
Módulo JSON Web Token
Nos basaremos en la librería jsonwebtoken junto a las claves secretas guardadas localmente en el 
.env
.
Configuraremos dos piezas criptográficas:
Access Token: JWT regular con ciclo de vida muy corto (15 min).
Refresh Token: JWT de larga duración (7 días) utilizado exclusivamente en el endpoint de refresco.
Endpoints (APIs)
POST /api/auth/login: Endpoint receptor de credenciales. Las validará, generará ambos tokens y los colocará en la respuesta haciendo uso de los headers Set-Cookie. Las cookies serán configuradas con HttpOnly, Secure (si hay https configurado) y SameSite: strict. Solo retornará {id, nombre, email, rol}.
GET /api/auth/me: Lee los headers y el JWT proveniente de la cookie segura; devuelve los datos actuales del usuario.
POST /api/auth/logout: Vencerá las cookies inmediatamente para truncar la sesión en el navegador.
POST /api/auth/refresh: Utilizado silenciosamente para renovar la sesión en caso de que el access expire, leyendo la cookie del refresh token y generando un access token nuevo.
Middlewares de Seguridad
requireAuth: Validará la presencia física de la cookie y desencriptará el JWT antes de avanzar next().
requireRole(["admin", "usuario"]): Evaluará la matriz del token para asegurar permisos. Por diseño temprano, por defecto compartirán permisos iniciales hasta su segregación, pero funcionarán como guardias activos.
2. GESTIÓN DE SESIÓN Y VISTAS (Frontend)
Store de Autenticación Intrafacial
El 
AuthContext
 actual no pasará cerca de las palabras "Token". Únicamente se ocupará del objeto { id, first_name, email, rol }.
Interceptor Silencioso (Axios/Fetch)
Construiremos un axios.interceptors.response o interceptor de fetch a nivel global que:
Escucha respuestas de todos los endpoints.
Si la respuesta explota con 401 Unauthorized (señal de access expirado), pausablemente frena la cola de peticiones.
Ejecuta una llamada post("/api/auth/refresh") (la cookie va sola).
Si obtiene éxito, re-ejecuta la llamada original sin molestar al usuario.
Si falla el refresh (caducaron ambos tokens), redirige forzosamente al Login.
Elementos de Interfaz
Header: Sumaremos un Dropdown o texto que evidencie "[first_name] - [rol]", más el botón rojo/negro de cierre de cesión.
Modal Confirmación Logout: Implementado con Tailwind que posea Cerrar sesión (acción drástica que apaga store y golpea al bk) y Cancelar (acción inofensiva de cierre).
NOTE

Este es el plan de acción técnico antes de escribir código. Todas las piezas se orquestarán mediante TypeScript tanto en Backend como Frontend para proteger los contratos (Interfaces) del payload enviado/recibido. Una vez aprobado, se comenzará la ejecución sin dilación.