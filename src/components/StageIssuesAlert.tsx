import { Alert } from './Alert';

/**
 * Aviso de "esto falta antes de aprobar", compartido por las etapas.
 *
 * Existe porque el borrador ahora SE GUARDA aunque tenga problemas. Antes la
 * generacion se descartaba entera: el usuario pedia un ajuste, recibia un
 * error y se quedaba con el borrador anterior - o sin ninguno - sin forma de
 * ver que habia cambiado ni como arreglarlo salvo regenerar todo y pagar
 * otra llamada a la IA.
 *
 * Las dos cosas que este aviso tiene que dejar claras, y que son el motivo
 * de que exista:
 *
 * 1. Que el trabajo NO se perdio ("quedo guardado igual").
 * 2. Que se puede seguir trabajando y que lo unico bloqueado es aprobar.
 *
 * Sin eso, un aviso de problemas se lee como un fallo y el usuario no sabe
 * si su cambio se aplico.
 */

export interface StageIssueGroup {
  /** Que falta, en lenguaje del usuario. */
  label: string;
  items: string[];
}

interface Props {
  /** Grupos con al menos un item; los vacios se ignoran. */
  groups: StageIssueGroup[];
  /** Que se puede hacer para resolverlo. */
  hint?: string;
}

export function StageIssuesAlert({ groups, hint }: Props) {
  const conItems = groups.filter((group) => group.items.length > 0);
  if (conItems.length === 0) return null;

  return (
    <Alert tone="warning">
      <h3 className="font-semibold">Falta resolver esto antes de aprobar</h3>
      <ul className="mt-1 list-inside list-disc space-y-1">
        {conItems.map((group) => (
          <li key={group.label}>
            {group.label}: {group.items.join(', ')}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-label-sm text-on-surface-variant">
        {/* Lo mas importante del aviso: que el trabajo no se perdio. */}
        Lo generado quedó guardado igual.{hint ? ` ${hint}` : ' Pedile al chat de abajo que lo corrija.'}
      </p>
    </Alert>
  );
}
