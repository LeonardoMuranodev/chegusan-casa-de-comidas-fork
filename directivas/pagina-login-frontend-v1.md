Plan de Implementación: Vistas de Autenticación (Login / Registro)
Este documento detalla el plan para pasar el mockup 
login.html
 a un componente funcional en React con TypeScript, incorporando las validaciones solicitadas.

Requerimientos y Reglas a Aplicar
Validación de Formularios:
Se utilizará react-hook-form combinado con @hookform/resolvers/zod y zod para validaciones seguras, declarativas y tipadas.
Transformación HTML a TSX:
Se reemplazarán las clases y SVG crudos por los componentes de Lucide-React (que ya están instalados pero deben integrarse correctamente).
Se eliminará la etiqueta "Template frontend — sin backend".
Casos de Uso (Login vs Registro):
Se implementará un estado interno en la página (isLogin) para alternar entre "Ingresar" y "Registrarse", o se reutilizará la lógica para que los campos Nombre y Confirmar Contraseña aparezcan dinámicamente si el usuario quiere registrarse.
Reglas de Negocio (Zod):
Email: Patrón estándar evitando inyecciones.
Contraseña: Mínimo 5 caracteres, 1 mayúscula, 1 minúscula, 1 número.
Confirmar Contraseña: Debe coincidir exactamente con la contraseña.
Nombre: Filtro en tiempo real para no permitir caracteres especiales, además de validarlo en el esquema.
Mensajes de Error: Amigables para el usuario, sin exponer información sensible.
IMPORTANT

Siguiendo el Bucle Central (SOPs), crearé primero la directiva directivas/desarrollo_login_SOP.md detallando las restricciones aprendidas del proceso de login. Debido a la regla estricta de no ejecutar lógica directamente ("Tú no ejecutas la lógica directamente. Delegas todo el trabajo pesado a Python"), generaré un script de Python scripts/desarrollo_login.py que se encargará de inyectar el código TSX en el archivo 
LoginPage.tsx
 y de ejecutar los comandos npm install correspondientes, a menos que prefieras que aplique los cambios directamente en el componente para mayor agilidad tratándose del Frontend.

Componentes a Modificar
frontend/src/pages/LoginPage.tsx
Se adaptará el layout base.
Integración de useForm de React Hook Form.
Dependencias a Instalar (Nuevas)
react-hook-form
zod
@hookform/resolvers
lucide-react (es recomendable instalar el paquete de íconos para React, aunque ya se esté usando el script crudo en HTML, para usar los componentes TSX de manera apropiada).
Plan de Verificación
Validar que al cambiar a modo "Registro", aparezcan los 2 campos extra y el título cambie.
Ingresar caracteres no válidos en nombre (verificar intercepción).
Evaluar reglas de contraseña y confirmar contraseña arrojando errores amigables.
Verificar que se mantengan los links requeridos funcionando.