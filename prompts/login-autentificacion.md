## PROMPT 1

Lee el proyecto, de que tratak, las reglas, las skills disponibles, y por ultimo la foto que te pase

Tengo que encargarme de la parte de LOGIN, de la parte del FRONT como del BACK

Empezamos con el FRONT - realiza un plan antes de tocar una linea de codigo de lo que haras

- Hay que completar la vista 
LoginPage.tsx
. EL mockup en HTML ya esta realizado. Tu tarea es pasar ese codigo HTML a un codigo de React + TypeScript 
login.html
 
- Cuando se registra tiene que decir el titulo registrarse: Y se agregan dos campos: Nombre y Confirmar contraseña, ademas de los dos que comparten tanto el registro como inicio de sesion: email y contraseña
- Borra la linea que dice "Template frontend - sin backend"
- Solo tienes que realizar la parte del login
- Valida el formulario: saca la validacion nativa HTML, y valida los campos utilizando Zod y/o React Hook Form. Los mensajes de error deben ser claros para el usuario, no deben contener informacion sensible del backend como los de la base de datos
- EL email tiene que ser valido, sin caracteres no permitidos con el ancho que es adecuado validando que se pongan los elementos minimos, Usa regex estadar para este campo
- La contraseña debe tener al menos 5 caracteres: una minuscula, una mayuscula y un numero. Indica eso al usuario cuando se equivoque
- Lo mismo cuando el confirmar contraseña no respeta eso y no sea la misma
- EL nombre no puede tener caracteres raros, no deberia dejarlos poner en tiempo real
- Deja los link que funcionen aunque no implementes esas paginas todavia

### Resultado

Me creo el archivo @directivas/pagina-login-frontend-v1.md

## PROMPT 2

Nada de Script simplemente realiza lo que te dije
Me olviode de algo importante
El usuario debe star manejado con un estado global, ya que luego lo haremos con JWT desde el backend con un auth token refresh token etc. Y eso lo usaremos para proteger o no las diferentes vistas

lee el plan anterior y sumale esto y ejecutalo

### Resultado

Implementando Autenticación Frontend
Vista de login y registro implementada satisfactoriamente con React, Tailwind, y Zod. Contexto global integrado en App.

Files Edited
LoginPage.tsx
main.tsx
AuthContext.tsx
package.json
Implementation Plan
Progress Updates
1
Instalando dependencias y configurando AuthContext

2
Ejecutando instalación a través de Docker y creando AuthContext

3
Configurando AuthProvider en main.tsx y reescribiendo LoginPage.tsx

4
Finalizando la tarea y notificando al usuario

¡Hecho! He aplicado las configuraciones solicitadas directamente a los archivos del Frontend.

Resumen de los cambios realizados:

Dependencias: Añadí react-hook-form, zod, @hookform/resolvers y lucide-react a tu package.json. Nota: Dado que no tengo acceso al entorno Docker desde la consola activa, por favor corre el comando de instalación de paquetes desde tu terminal o asegúrate de que el contenedor instale los nuevos node_modules al reiniciarlo.
Estado Global (AuthContext): Creé el manejador global en frontend/src/context/AuthContext.tsx y envolví toda la app usando el proveedor en el main.tsx. Esto nos permitirá guardar y distribuir la información de la sesión para proteger rutas luego.
Página de Login y Registro: Construí todo en frontend/src/pages/LoginPage.tsx:
Utilicé tu HTML y lo pasé a React funcional.
Apliqué React Hook Form junto con validaciones Zod estrictas (Email regex, contraseña de mínimo 5 caracteres alfanuméricos con mayúscula y minúscula, y nombre real time sin números/caracteres especiales).
Se valida también el "Confirmar contraseña".
Borré los mensajes que indicaban que era un template sin backend.
Los íconos son ahora componentes nativos de lucide-react.
¿Te gustaría probar los cambios por tu cuenta o hay algo más relacionado con el front que deba pulir?