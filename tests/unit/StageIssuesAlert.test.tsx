import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StageIssuesAlert } from '../../src/components/StageIssuesAlert';

/**
 * Este aviso existe porque el borrador ahora SE GUARDA aunque tenga
 * problemas. Antes la generacion se descartaba entera: el usuario pedia un
 * ajuste, recibia un error y no sabia si su cambio se habia aplicado.
 *
 * Por eso el test mas importante es el del texto "quedo guardado": sin esa
 * frase, el aviso se lee como un fallo.
 */
describe('StageIssuesAlert', () => {
  it('lista los problemas agrupados', () => {
    render(
      <StageIssuesAlert
        groups={[
          { label: 'Roles sin pantalla', items: ['editor', 'viewer'] },
          { label: 'Referencias que no existen', items: ['Pago.monto'] },
        ]}
      />,
    );

    expect(screen.getByText(/Roles sin pantalla: editor, viewer/)).toBeInTheDocument();
    expect(screen.getByText(/Referencias que no existen: Pago.monto/)).toBeInTheDocument();
  });

  it('aclara que el trabajo no se perdio', () => {
    render(<StageIssuesAlert groups={[{ label: 'Algo', items: ['x'] }]} />);

    expect(screen.getByText(/quedó guardado igual/)).toBeInTheDocument();
  });

  it('dice que lo unico bloqueado es aprobar', () => {
    render(<StageIssuesAlert groups={[{ label: 'Algo', items: ['x'] }]} />);

    expect(screen.getByText(/antes de aprobar/)).toBeInTheDocument();
  });

  it('ignora los grupos vacios', () => {
    render(
      <StageIssuesAlert
        groups={[
          { label: 'Con items', items: ['uno'] },
          { label: 'Vacio', items: [] },
        ]}
      />,
    );

    expect(screen.getByText(/Con items: uno/)).toBeInTheDocument();
    expect(screen.queryByText(/Vacio/)).not.toBeInTheDocument();
  });

  // Sin problemas no ocupa espacio: el caso normal es que no haya ninguno.
  it('no renderiza nada si todos los grupos estan vacios', () => {
    const { container } = render(<StageIssuesAlert groups={[{ label: 'Vacio', items: [] }]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('permite un texto de ayuda propio de la etapa', () => {
    render(<StageIssuesAlert groups={[{ label: 'Algo', items: ['x'] }]} hint="Corregilo a mano arriba." />);

    expect(screen.getByText(/Corregilo a mano arriba./)).toBeInTheDocument();
  });
});
