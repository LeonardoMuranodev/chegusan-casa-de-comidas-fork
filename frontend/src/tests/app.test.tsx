import { describe, it, expect } from 'vitest';
import {render, screen} from '@testing-library/react';
import HeroVideo from '../components/home/HeroVideo';
import { MemoryRouter } from 'react-router-dom';
import Header from '../components/Header';

describe('test', () => {
  it('Verifica que el CTA del hero renderiza de forma correcta', () => {
    render(<MemoryRouter><HeroVideo/></MemoryRouter>)

    expect(screen.getByRole('link', {name: /pedir ahora/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /sobre nosotros/i})).toBeVisible();

  });
});
