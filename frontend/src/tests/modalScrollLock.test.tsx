import { describe, it, expect, afterEach } from 'vitest';
import { useState, type ReactNode } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { useScrollLock } from '../hooks/useScrollLock';
import Modal from '../components/ui/Modal';

function Lock({ active = true }: { active?: boolean }) {
  useScrollLock(active);
  return null;
}

/** Overlay simple que bloquea el scroll mientras está montado. */
function Overlay({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(true);
  useScrollLock(open);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true">
      <button type="button" onClick={() => setOpen(false)}>
        Cerrar
      </button>
      {children}
    </div>
  );
}

describe('useScrollLock', () => {
  afterEach(() => {
    // Deja el documento limpio entre pruebas.
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  });

  it('bloquea el scroll del body y de <html> al activarse', () => {
    render(<Lock />);

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('no bloquea si active es false', () => {
    render(<Lock active={false} />);

    expect(document.body.style.overflow).not.toBe('hidden');
    expect(document.documentElement.style.overflow).not.toBe('hidden');
  });

  it('restaura el valor previo al desmontarse', () => {
    const { unmount } = render(<Lock />);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('conserva un overflow preexistente del body', () => {
    document.body.style.overflow = 'scroll';

    const { unmount } = render(<Lock />);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('scroll');
  });

  it('con dos overlays activos, el scroll queda bloqueado hasta cerrar el último', () => {
    // Primer overlay abierto.
    const first = render(<Overlay />);
    expect(document.body.style.overflow).toBe('hidden');

    // Se superpone un segundo overlay.
    const second = render(<Overlay />);
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    // Cierra el primero: el fondo sigue bloqueado.
    first.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    // Cierra el segundo: recién ahí se restaura.
    second.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('bloquea el scroll de un overlay con diálogo y lo restaura al cerrarlo', () => {
    render(<Overlay />);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('Modal — bloqueo de scroll', () => {
  afterEach(() => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  });

  it('bloquea el scroll del fondo mientras está abierto', () => {
    const { unmount } = render(
      <Modal title="Aviso" message="Mensaje" onClose={() => {}} />,
    );

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('bloquea el scroll al abrirse y lo restaura al cerrarse con Escape', () => {
    function Host() {
      const [open, setOpen] = useState(true);
      if (!open) return null;
      return (
        <Modal title="Aviso" message="Mensaje" onClose={() => setOpen(false)} />
      );
    }
    render(<Host />);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});
