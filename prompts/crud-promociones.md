# CRUD de Promociones — Prompts

## PROMPT 1 — (Modo Plan) Validar rol al loguearse (backend)

Necesito crear la página del panel administrativo que sea visible solo para los
usuarios administradores. Primero verifica si se está validando de forma
correcta cuando se loguea un usuario, si es admin. El admin puede visualizar la
página normal como cualquier usuario, además de poder acceder al dashboard del
panel administrativo. Hace un plan para verificar el rol del usuario que se
loguea y, en caso de ser admin, que muestre la pestaña dashboard además de la
página común; sino, que muestre la página normal.

## PROMPT 2 — (Modo Plan) Alta de nuevos administradores desde el panel (frontend+backend)

Ahora que el usuario admin ya está validado, quiero que empecemos con el backend
para que el administrador pueda registrar un nuevo usuario y asignarle el rol de
admin y delivery, también se deben poder agregar nuevos roles al sistema. El
admin también debe poder modificar, consultar los usuarios registrados en el
sistema y borrarlos. Cada usuario registrado debe tener un estado (activo o
inactivo) que muestre si está logueado o no, también debe mostrar la sucursal
donde está logueado (todavía no tenemos las sucursales pero para más adelante).
Para registrar al usuario se le debe pedir el nombre, apellido, email, teléfono,
asignarle un rol y una contraseña. Hace un plan para crear estos endpoints, y no
olvides de revisar los parámetros de desarrollo que estamos usando.

## PROMPT 3 — (Modo Plan) CRUD de promociones asociadas a productos o categorías (frontend+backend)

Gestión de promociones donde se van a poder ver las promociones creadas en forma
de card. Estas promociones pueden estar activas o desactivadas, deben poder
editarse y además debe haber un botón que se llame "nueva promoción", que te
lleve a otra sección para crear una nueva promoción. Esta sección va a constar
de un formulario para crear la nueva promo, que tendrá los campos: "nombre de la
promoción", el "tipo" que será un desplegable (2x1, 15% de descuento, Happy
Hour o un combo, que se conformará de varios productos y tendrán un descuento
del 20% del total); otro campo de "validez", que serán los días; y otro campo
"horario", que serán la franja horaria en la que será válida la promo. Al lado
debe haber una vista previa que muestre cómo quedará la promoción visible en la
página de gestión de promociones; ahí estará la opción para seleccionar si la
promo está activa o no y para subir una foto. Quiero que armes un plan de
ejecución para crear la sección de promociones analizando si es conveniente
crear una nueva tabla en la Base de Datos que se llame promociones; revisá el
MER, el DER y el diagrama de clases para hacer las relaciones pertinentes con
las tablas existentes. Vamos a tener que conectar con los productos para que las
promociones se apliquen a los productos seleccionados; por ejemplo, si la promo
es 2x1, debemos seleccionar de los productos existentes en la base de datos
cuáles serán los que entren en esta promoción. Para que tengas una guía visual,
revisá el archivo que está una carpeta atrás, en Desarrollo de aplicaciones; la
carpeta se llama prototipo-dashboard, tiene una carpeta promociones y un html
promociones. Tomate tu tiempo y cualquier cosa pregúntame.

## PROMPT 4 — (Nota) Dividir el plan en commits incrementales

Si incluí los extras, dividí el plan de forma que pueda ir commiteando a medida
que avanzamos, así quedan más prolijos y claros los commits.

## PROMPT 5 — (Modo Plan) Promociones llamativas y dinámicas en la página principal

Me gustaría que las promociones se muestren en forma llamativa y dinámica en la
página principal; además, que los productos que estén afectados por estas
promociones tengan un cartelito o etiqueta que indique que están en promoción,
siempre y cuando sea el día y horario. Hace un plan para aplicar la vista de las
promociones y que la aplicación tenga conocimiento del día y horario para que
las promociones estén activas o no. O sea, que la etiqueta en el menú solo se
mostrará si están en día y horario; sino, no.

## PROMPT 6 — (Modo Plan) Dashboard solo para administradores + generar crud-promociones.md

Crear página Dashboard solamente accesible para administradores. Quiero que me
generes un archivo .md con estos prompts que usé para que hagas la sección de
Promociones de la página, que se llame "crud-promociones".
