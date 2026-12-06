import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/lib/apiClient';
import { CHAT_COUNTER_THRESHOLD, MAX_CHAT_CHARS, chatCounterLabel } from '../../src/lib/chatLimits';

describe('chatCounterLabel', () => {
  it('no devuelve nada mientras el mensaje esta lejos del tope', () => {
    expect(chatCounterLabel(0)).toBeNull();
    expect(chatCounterLabel(CHAT_COUNTER_THRESHOLD - 1)).toBeNull();
  });

  it('muestra cuanto queda al acercarse al tope', () => {
    expect(chatCounterLabel(CHAT_COUNTER_THRESHOLD)).toBe(
      `${CHAT_COUNTER_THRESHOLD} de ${MAX_CHAT_CHARS} caracteres`,
    );
  });

  it('al llegar al tope dice que hacer, no solo que se llego', () => {
    const label = chatCounterLabel(MAX_CHAT_CHARS);
    expect(label).toMatch(/Llegaste al maximo/i);
    expect(label).toMatch(/en partes/i);
  });
});

describe('ApiError.userMessage', () => {
  it('sin detalles devuelve el mensaje tal cual', () => {
    expect(new ApiError('El email ya esta registrado', 409).userMessage).toBe(
      'El email ya esta registrado',
    );
  });

  it('con detalles devuelve el motivo real en vez del "Datos invalidos" generico', () => {
    // El backend responde siempre "Datos invalidos" en un 400 de validacion
    // y manda el motivo en `details` (ver common/middlewares/validate.js).
    const error = new ApiError('Datos invalidos', 400, [
      { field: 'instruction', message: 'La instruccion es demasiado larga' },
    ]);
    expect(error.userMessage).toBe('La instruccion es demasiado larga');
  });

  it('junta varios detalles en una sola linea', () => {
    const error = new ApiError('Datos invalidos', 400, [
      { field: 'name', message: 'El nombre es requerido' },
      { field: 'instruction', message: 'La instruccion es demasiado corta' },
    ]);
    expect(error.userMessage).toBe('El nombre es requerido. La instruccion es demasiado corta');
  });
});
