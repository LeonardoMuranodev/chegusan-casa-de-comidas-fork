import { describe, expect, it } from 'vitest';
import { geocodeReverseQuerySchema, geocodeSearchQuerySchema } from '../schemas/geocode.schema';
import { createOrderSchema } from '../schemas/order.schema';

describe('Geocode validation', () => {
  it('rechaza búsquedas muy cortas', () => {
    expect(geocodeSearchQuerySchema.safeParse({ q: 'ab' }).success).toBe(false);
  });

  it('acepta búsqueda válida con límite por defecto', () => {
    const parsed = geocodeSearchQuerySchema.safeParse({ q: 'Av. Corrientes 1234' });
    expect(parsed.success).toBe(true);
  });

  it('rechaza coordenadas fuera de rango', () => {
    expect(geocodeReverseQuerySchema.safeParse({ lat: 200, lon: 0 }).success).toBe(false);
  });

  it('acepta coordenadas de CABA', () => {
    const parsed = geocodeReverseQuerySchema.safeParse({ lat: -34.6037, lon: -58.3816 });
    expect(parsed.success).toBe(true);
  });
});

describe('Order coords', () => {
  it('acepta pedido con coordenadas del mapa', () => {
    const parsed = createOrderSchema.safeParse({
      items: [{ productId: '123e4567-e89b-12d3-a456-426614174000', quantity: 1 }],
      deliveryAddress: 'Av. Corrientes 1234, CABA',
      latitude: -34.6037,
      longitude: -58.3816,
    });
    expect(parsed.success).toBe(true);
  });

  it('rechaza latitud inválida', () => {
    const parsed = createOrderSchema.safeParse({
      items: [{ productId: '123e4567-e89b-12d3-a456-426614174000', quantity: 1 }],
      latitude: 200,
      longitude: 0,
    });
    expect(parsed.success).toBe(false);
  });

  it('sigue aceptando pedido sin coordenadas (fallback por texto)', () => {
    const parsed = createOrderSchema.safeParse({
      items: [{ productId: '123e4567-e89b-12d3-a456-426614174000', quantity: 1 }],
      deliveryAddress: 'Av. Corrientes 1234, CABA',
    });
    expect(parsed.success).toBe(true);
  });
});
