import React from 'react';

interface LogoOlhoProps {
  tamanho?: number;
  /** Cor principal da folha/olho (padrão: verde-floresta profundo p/ fundos claros). */
  corPrimaria?: string;
  /** Cor do traço interno/íris (padrão: branco puro). */
  corTraco?: string;
  corIris?: string;
}

/**
 * Insígnia botânica-ocular do OLHO (Gestão Rural):
 * olho em folha orgânica com arco superior, íris concêntrica e broto central.
 */
export function LogoOlho({
  tamanho = 36,
  corPrimaria = '#113821',
  corTraco = '#FFFFFF',
  corIris = '#1E6B3A',
}: LogoOlhoProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 48 48"
      role="img"
      aria-label="OLHO Gestão Rural"
      focusable="false"
    >
      {/* Arco botânico superior */}
      <path
        d="M7 19.5C13.2 10.8 21.5 7.2 31.5 8.6C24.8 10.5 16.5 13.8 7 19.5Z"
        fill={corPrimaria}
      />
      {/* Corpo amendoado do olho-folha */}
      <path
        d="M3.5 25.5C9.8 14.8 17.6 10.5 25 10.5C32.8 10.5 39.8 15.2 44.5 24.5C38.6 34.8 31.2 39 23.5 39C15.8 39 9.1 34.4 3.5 25.5Z"
        fill={corPrimaria}
      />
      {/* Contorno interno claro em amêndoa */}
      <path
        d="M9.5 25.2C14.2 17.8 19.6 14.6 24.6 14.6C29.8 14.6 35.1 17.9 39.2 24.8C34.6 31.8 29.4 35 24.2 35C19 35 13.9 31.7 9.5 25.2Z"
        fill="none"
        stroke={corTraco}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Íris circular */}
      <circle cx="24.5" cy="24.8" r="7.4" fill={corIris} stroke={corTraco} strokeWidth="2.2" />
      {/* Broto/folha na pupila central */}
      <path
        d="M24.5 20.2C26.9 21.6 27.6 24.5 25.8 27.4C24.5 28.9 22.8 28.6 22.2 26.8C21.6 24.4 22.5 21.7 24.5 20.2Z"
        fill={corTraco}
      />
    </svg>
  );
}
