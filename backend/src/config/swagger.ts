import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.OAS3Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Che Gusan App API',
      version: '1.0.0',
      description: 'API REST de la plataforma de delivery Che Gusan App',
    },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Autenticación, registro, perfil y recuperación de contraseña' },
      { name: 'Products', description: 'Gestión del catálogo de productos y recetas' },
      { name: 'Categories', description: 'Gestión de categorías del menú' },
      { name: 'Ingredients', description: 'Gestión de ingredientes del sistema' },
      { name: 'Promotions', description: 'Gestión de promociones automáticas y combos' },
      { name: 'Coupons', description: 'Cupones de descuento y validación en checkout' },
      { name: 'Orders', description: 'Creación, historial, seguimiento y gestión de pedidos' },
      { name: 'OrderStatuses', description: 'Catálogo de estados de pedido y transiciones' },
      { name: 'Branches', description: 'Gestión de sucursales, horarios y turnos de atención' },
      { name: 'Stock', description: 'Control de existencias de productos e ingredientes por sucursal' },
      { name: 'Users', description: 'Gestión de usuarios y asignación de administradores' },
      { name: 'Roles', description: 'Listado de roles del sistema' },
      { name: 'Addresses', description: 'Libreta de direcciones de clientes con geolocalización' },
      { name: 'Claims', description: 'Atención de reclamos y libro de quejas' },
      { name: 'Notifications', description: 'Notificaciones en tiempo real para usuarios' },
      { name: 'Settings', description: 'Parámetros operativos y configuración general de la tienda' },
      { name: 'Routes', description: 'Ruteo y cálculo de tiempo de entrega con OSRM' },
      { name: 'Geocode', description: 'Búsqueda y geocodificación de direcciones' },
      { name: 'Uploads', description: 'Subida de imágenes a Supabase Storage' },
      { name: 'Reports', description: 'Reportes administrativos, ventas y métricas' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/schemas/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);