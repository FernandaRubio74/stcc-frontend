import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StageAssistant } from '../../src/components/StageAssistant';
import { ApiError } from '../../src/lib/apiClient';
import { MAX_CHAT_CHARS, CHAT_COUNTER_THRESHOLD } from '../../src/lib/chatLimits';

describe('StageAssistant', () => {
  it('llama a onSubmit con la instruccion escrita y limpia el campo al terminar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={onSubmit} />);

    const textarea = screen.getByPlaceholderText('placeholder');
    await user.type(textarea, 'Agrega una entidad Proveedor');
    await user.click(screen.getByRole('button', { name: /aplicar con ia/i }));

    expect(onSubmit).toHaveBeenCalledWith('Agrega una entidad Proveedor');
    expect(await screen.findByPlaceholderText('placeholder')).toHaveValue('');
  });

  it('muestra el error devuelto por onSubmit sin limpiar el campo', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('El asistente de IA no esta disponible'));
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={onSubmit} />);

    await user.type(screen.getByPlaceholderText('placeholder'), 'Agrega una entidad Proveedor');
    await user.click(screen.getByRole('button', { name: /aplicar con ia/i }));

    expect(await screen.findByText('El asistente de IA no esta disponible')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('placeholder')).toHaveValue('Agrega una entidad Proveedor');
  });

  it('cuando esta deshabilitado, muestra el motivo en vez del formulario', () => {
    render(
      <StageAssistant
        id="data-model"
        placeholder="placeholder"
        onSubmit={vi.fn()}
        disabled
        disabledReason="Solo el owner o un editor puede ajustar esto."
      />,
    );

    expect(screen.getByText('Solo el owner o un editor puede ajustar esto.')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('placeholder')).not.toBeInTheDocument();
  });

  it('precarga el campo con initialInstruction (ej. al llegar desde "Ir a X a resolverlo")', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <StageAssistant
        id="data-model"
        placeholder="placeholder"
        onSubmit={onSubmit}
        initialInstruction='Agregá de nuevo la entidad "Pedido" al modelo de datos.'
      />,
    );

    expect(screen.getByPlaceholderText('placeholder')).toHaveValue('Agregá de nuevo la entidad "Pedido" al modelo de datos.');

    await user.click(screen.getByRole('button', { name: /aplicar con ia/i }));

    expect(onSubmit).toHaveBeenCalledWith('Agregá de nuevo la entidad "Pedido" al modelo de datos.');
  });

  it('topea el campo en el mismo maximo que valida el backend', () => {
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={vi.fn()} />);

    // Sin este maxLength el usuario escribia una instruccion larga, la
    // enviaba y recibia un 400 con el texto "Datos invalidos".
    expect(screen.getByPlaceholderText('placeholder')).toHaveAttribute(
      'maxlength',
      String(MAX_CHAT_CHARS),
    );
  });

  it('no muestra el contador con un mensaje corto y si al acercarse al tope', async () => {
    const user = userEvent.setup();
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={vi.fn()} />);
    const textarea = screen.getByPlaceholderText('placeholder');

    await user.type(textarea, 'corto');
    expect(screen.queryByText(new RegExp(`de ${MAX_CHAT_CHARS} caracteres`))).toBeNull();

    // `paste` y no `type`: escribir 3200 caracteres tecla por tecla hace
    // que el test tarde mas de un minuto.
    await user.click(textarea);
    await user.paste('a'.repeat(CHAT_COUNTER_THRESHOLD));
    expect(
      await screen.findByText(new RegExp(`de ${MAX_CHAT_CHARS} caracteres`)),
    ).toBeInTheDocument();
  });

  it('avisa que se llego al maximo cuando el mensaje lo alcanza', async () => {
    const user = userEvent.setup();
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={vi.fn()} />);

    await user.click(screen.getByPlaceholderText('placeholder'));
    await user.paste('a'.repeat(MAX_CHAT_CHARS));

    expect(await screen.findByText(/Llegaste al maximo/i)).toBeInTheDocument();
  });

  it('en un 400 de validacion muestra el detalle y no el "Datos invalidos" generico', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError('Datos invalidos', 400, [
        { field: 'instruction', message: 'La instruccion es demasiado larga: el maximo es 4000 caracteres' },
      ]),
    );
    render(<StageAssistant id="data-model" placeholder="placeholder" onSubmit={onSubmit} />);

    await user.type(screen.getByPlaceholderText('placeholder'), 'Agrega una entidad');
    await user.click(screen.getByRole('button', { name: /aplicar con ia/i }));

    expect(await screen.findByText(/demasiado larga/i)).toBeInTheDocument();
    expect(screen.queryByText('Datos invalidos')).toBeNull();
  });
});
