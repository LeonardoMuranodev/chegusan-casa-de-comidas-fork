import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import CombosShowcase from '../components/combo/CombosShowcase';
import { usePublicPromotions } from '../services/promotions';
import type { PublicPromotion } from '../types/promotion';

vi.mock('../services/promotions', () => ({
  usePublicPromotions: vi.fn(),
}));

vi.mock('../components/combo/ComboCard', () => ({
  default: ({ promotion }: { promotion: PublicPromotion }) => (
    <div>{promotion.name}</div>
  ),
}));

const combo = (id: string, name: string, isLive: boolean): PublicPromotion => ({
  id,
  name,
  type: 'combo',
  description: null,
  discountPercent: 20,
  validDays: [0, 1, 2, 3, 4, 5, 6],
  startTime: '00:00',
  endTime: '23:59',
  imageUrl: null,
  isLive,
  products: [],
});

const mockPromotions = (data: PublicPromotion[]) => {
  vi.mocked(usePublicPromotions).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof usePublicPromotions>);
};

describe('CombosShowcase', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sólo muestra combos vigentes en el día y horario actual', () => {
    mockPromotions([
      combo('live', 'Combo Vigente', true),
      combo('scheduled', 'Combo Fuera de Horario', false),
    ]);

    render(<CombosShowcase />);

    expect(screen.getByText('Combo Vigente')).toBeInTheDocument();
    expect(screen.queryByText('Combo Fuera de Horario')).not.toBeInTheDocument();
  });

  it('no renderiza la sección si no hay combos vigentes', () => {
    mockPromotions([combo('scheduled', 'Combo Fuera de Horario', false)]);

    const { container } = render(<CombosShowcase />);

    expect(container).toBeEmptyDOMElement();
  });
});
