## **Desarrollo de aplicaciones \- 2do cuatrimestre 2026** 

## **Ficha de principio de sprint**

| Grupo 6 \- Proyecto casa de comida rápida “Che Gusán\!” |
| :---- |

| Nro de sprint | Fecha de comienzo | Fecha de fin |
| :---- | :---- | :---- |
| Sprint 3 | 24 de septiembre 2026  |  8 de Octubre 2026 |

## **Objetivo del sprint**

Termina funcionalidades bases del sistema, para poder enfocarnos en la implementación de la extensión de “Stock” en el próximo sprint.

## **Funcionalidades a tener disponibles al finalizar el sprint**

**Usuarios**

* Implementar promociones de los productos.(**Juan**)  
* Los usuarios deben poder administrar sus direcciones(**Leo**).

**Seguimiento de pedidos**

* Cada pedido atravesará diferentes estados (Pendiente, Confirmado, En preparación, Listo para entregar, En camino, Entregado, Cancelado). (Tomas)  
* Mostrar tiempo estimado de entrega. Definir cómo calcular dicho tiempo.(Tomas)  
* Cuando el cliente realiza un nuevo pedido, el administrador puede recibir una notificación en tiempo real, sin tener que actualizar manualmente la página. (nuevo)

**Reportes**  
El sistema administrativo deberá ofrecer, al menos, las siguientes consultas y estadísticas.

* Productos. (preguntar)   
* Productos más vendidos.(Tomas)  
* Productos menos vendidos.(Tomas)  
* Productos sin stock.(**Juan**)  
* Productos con mayor facturación.(**Juan)**

**Detalle producto**

* Definir si algunos productos pueden tener configuraciones especiales, a tener en cuenta al realizar pedidos. Adicionales ingredientes adicionales, eliminación de ingredientes, tamaños, sabores, promociones. (Leo)  
* Agregar factura del pedido virtual  descargable o que les llegue por mail al cliente luego de realizar una compra.(**Juan**)  

**Geolocalización**

* Cada cliente podrá registrar una o varias direcciones. Además de la dirección textual  deberá almacenarse la ubicación geográfica. (Ubicación geográfica supongo que es latitud y longitud, preguntar) (**matias**)  
* La aplicación utilizará dicha información para determinar desde qué sucursal preparar el pedido.  
* Deberá mostrar al cliente las sucursales disponibles para su ubicación. (**matias**)  
* Funcionalidad optativa: podrá mostrarse un mapa con: ubicación del cliente, sucursal asignada, recorrido estimado. (**matias** (si da el tiempo))

**Historial de pedidos**

* Un cliente debe poder repetir pedidos anteriores. **(Rodri)**

**Sistema Administrativo**

* Stock. (frontend+backend)  
* Estados generales. (frontend+backend) (preguntar)  
* Parámetros del sistema. (frontend+backend) (preguntar)

**Infraestructura**

* Implementar sistema de logs estructurados en backend. (Leo)

**Correcciones**

* Separar el rol de administrador del rol de cliente. (frontend) **(Rodri)**  
* Mejorar accesibilidad y ux/ui. **(Rodri)**


