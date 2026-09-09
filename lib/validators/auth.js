/**
 * OLHO Gestão Rural — Authentication Validation & Security Rules (CJS)
 * CJS de propósito: ver lib/constants/categories.js.
 * Scope: Modulo 11 Document Validation, 12-char Password Policy, Input Normalization
 */

const { validarCPF, validarCNPJ, validarDocumento } = require('../utils/validators.js');

/**
 * Calculates live password strength based on the 12-character enterprise policy.
 */
function calculatePasswordStrength(password) {
  const pwd = String(password || '');

  const criteria = [
    {
      id: 'length',
      label: 'Mínimo de 12 caracteres',
      met: pwd.length >= 12,
    },
    {
      id: 'uppercase',
      label: 'Ao menos uma letra maiúscula (A-Z)',
      met: /[A-Z]/.test(pwd),
    },
    {
      id: 'lowercase',
      label: 'Ao menos uma letra minúscula (a-z)',
      met: /[a-z]/.test(pwd),
    },
    {
      id: 'number',
      label: 'Ao menos um número (0-9)',
      met: /\d/.test(pwd),
    },
    {
      id: 'special',
      label: 'Ao menos um caractere especial (!@#$%^&*...)',
      met: /[^A-Za-z0-9]/.test(pwd),
    },
  ];

  const metCount = criteria.filter((c) => c.met).length;
  const isStrong = metCount === 5;

  let score = 0;
  let label = 'Muito fraca';
  let colorClass = 'bg-[var(--olho-clay-600)]';

  if (pwd.length === 0) {
    score = 0;
    label = 'Muito fraca';
    colorClass = 'bg-[var(--olho-line)]';
  } else if (metCount <= 2) {
    score = 1;
    label = 'Fraca';
    colorClass = 'bg-[var(--olho-clay-600)]';
  } else if (metCount <= 3) {
    score = 2;
    label = 'Média';
    colorClass = 'bg-[var(--olho-amber-500)]';
  } else if (metCount === 4) {
    score = 3;
    label = 'Boa';
    colorClass = 'bg-[var(--olho-sky-600)]';
  } else {
    score = 4;
    label = 'Forte';
    colorClass = 'bg-[var(--olho-pine-700)]';
  }

  const percentage = pwd.length === 0 ? 0 : Math.round((metCount / 5) * 100);

  return {
    score,
    percentage,
    label,
    colorClass,
    isStrong,
    criteria,
  };
}

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  // RFC 5322 standard email regex pattern
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validates Sign In input payload.
 */
function validateSignIn(data) {
  const errors = {};
  const email = String(data?.email || '').trim().toLowerCase();
  const password = String(data?.password || '');

  if (!email) {
    errors.email = 'E-mail é obrigatório.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Formato de e-mail inválido.';
  }

  if (!password) {
    errors.password = 'Senha é obrigatória.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedData: Object.keys(errors).length === 0 ? { email, password } : undefined,
  };
}

/**
 * Validates Sign Up input payload including CPF/CNPJ Modulo 11 and password complexity.
 */
function validateSignUp(data) {
  const errors = {};
  const fullName = String(data?.fullName || '').trim();
  const cpfCnpj = String(data?.cpfCnpj || '').replace(/\D/g, '');
  const farmName = String(data?.farmName || '').trim();
  const email = String(data?.email || '').trim().toLowerCase();
  const password = String(data?.password || '');
  const confirmPassword = String(data?.confirmPassword || '');
  const acceptTerms = Boolean(data?.acceptTerms);

  if (!fullName) {
    errors.fullName = 'Nome completo é obrigatório.';
  } else if (fullName.length < 3) {
    errors.fullName = 'Nome deve conter ao menos 3 caracteres.';
  }

  if (!cpfCnpj) {
    errors.cpfCnpj = 'CPF ou CNPJ é obrigatório.';
  } else if (!validarDocumento(cpfCnpj)) {
    errors.cpfCnpj = 'CPF ou CNPJ inválido (dígito verificador incorreto).';
  }

  if (!farmName) {
    errors.farmName = 'Nome da fazenda principal é obrigatório.';
  } else if (farmName.length < 2) {
    errors.farmName = 'Nome da fazenda deve conter ao menos 2 caracteres.';
  }

  if (!email) {
    errors.email = 'E-mail é obrigatório.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Formato de e-mail inválido.';
  }

  const strength = calculatePasswordStrength(password);
  if (!password) {
    errors.password = 'Senha é obrigatória.';
  } else if (!strength.isStrong) {
    const unmet = strength.criteria.filter((c) => !c.met).map((c) => c.label);
    errors.password = `Senha não cumpre os requisitos: ${unmet.join(', ')}.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirmação de senha é obrigatória.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'As senhas digitadas não coincidem.';
  }

  if (!acceptTerms) {
    errors.acceptTerms = 'É necessário concordar com os Termos de Uso e Política de Privacidade.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedData:
      Object.keys(errors).length === 0
        ? {
            fullName,
            cpfCnpj,
            farmName,
            email,
            password,
          }
        : undefined,
  };
}

/**
 * Validates Password Recovery request.
 */
function validatePasswordRecovery(data) {
  const errors = {};
  const email = String(data?.email || '').trim().toLowerCase();

  if (!email) {
    errors.email = 'E-mail é obrigatório.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Formato de e-mail inválido.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedData: Object.keys(errors).length === 0 ? { email } : undefined,
  };
}

/**
 * Validates Password Reset input.
 */
function validatePasswordReset(data) {
  const errors = {};
  const password = String(data?.password || '');
  const confirmPassword = String(data?.confirmPassword || '');

  const strength = calculatePasswordStrength(password);
  if (!password) {
    errors.password = 'Nova senha é obrigatória.';
  } else if (!strength.isStrong) {
    const unmet = strength.criteria.filter((c) => !c.met).map((c) => c.label);
    errors.password = `Senha não cumpre os requisitos: ${unmet.join(', ')}.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirmação de senha é obrigatória.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'As senhas digitadas não coincidem.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedData: Object.keys(errors).length === 0 ? { password } : undefined,
  };
}

module.exports = {
  calculatePasswordStrength,
  isValidEmail,
  validateSignIn,
  validateSignUp,
  validatePasswordRecovery,
  validatePasswordReset,
  validarCPF,
  validarCNPJ,
  validarDocumento,
};
