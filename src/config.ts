const publicAccountsSetting = import.meta.env.VITE_PUBLIC_ACCOUNTS_ENABLED;

export const publicAccountsEnabled =
  publicAccountsSetting === undefined
    ? import.meta.env.DEV
    : publicAccountsSetting === 'true';
