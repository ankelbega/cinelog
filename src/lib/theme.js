export const applyTheme = (theme) => {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

export const getStoredTheme = () => {
  return localStorage.getItem('cinelog-theme') || 'dark';
};

export const storeTheme = (theme) => {
  localStorage.setItem('cinelog-theme', theme);
};