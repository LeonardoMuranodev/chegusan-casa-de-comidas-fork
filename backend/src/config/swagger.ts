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
      { name: 'Products', description: 'Gestion del catalogo de productos' },
      { name: 'Orders', description: 'Gestion de pedidos e historial' },
      { name: 'Users', description: 'Gestion de usuarios (solo administradores)' },
      { name: 'Roles', description: 'Listado de roles disponibles (solo administradores)' },
      { name: 'Branches', description: 'Gestion de sucursales (solo administradores, listado público para catálogo)' },
      { name: 'Categories', description: 'Gestion de categorías (solo administradores, listado público para catálogo)' },
      { name: 'Promotions', description: 'Gestion de promociones (solo administradores)' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/schemas/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);