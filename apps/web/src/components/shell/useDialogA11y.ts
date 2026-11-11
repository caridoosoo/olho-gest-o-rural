import { useEffect, useRef } from 'react';

const SELETOR_FOCAVEIS =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Acessibilidade de diálogos e gavetas: foco inicial, armadilha de Tab, Esc para fechar,
 * bloqueio de rolagem do fundo e devolução do foco ao elemento que abriu o diálogo.
 */
export function useDialogA11y<T extends HTMLElement>(aberto: boolean, onFechar: () => void) {
  const raizRef = useRef<T>(null);
  const fecharRef = useRef(onFechar);

  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto) return undefined;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    const listarFocaveis = (): HTMLElement[] =>
      raizRef.current
        ? Array.from(raizRef.current.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS))
        : [];

    listarFocaveis()[0]?.focus();

    function aoPressionarTecla(ev: KeyboardEvent) {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        fecharRef.current();
        return;
      }
      if (ev.key !== 'Tab') return;
      const lista = listarFocaveis();
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (!primeiro || !ultimo) return;
      if (ev.shiftKey && document.activeElement === primeiro) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primeiro.focus();
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', aoPressionarTecla);
      document.body.style.overflow = overflowAnterior;
      elementoAnterior?.focus?.();
    };
  }, [aberto]);

  return raizRef;
}
