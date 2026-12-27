(() => {
  const systemAppearance = window.matchMedia('(prefers-color-scheme: dark)');
  const applyAppearance = () => {
    const appearance = document.cookie.match(/(?:^|;\s*)readerAppearance=([^;]+)/)?.[1];
    const dark = appearance === 'dark' || (appearance === 'system' && systemAppearance.matches);
    document.documentElement.dataset.readerTheme = dark ? 'dark' : 'light';
  };

  applyAppearance();
  systemAppearance.addEventListener('change', applyAppearance);
  window.addEventListener('pageshow', applyAppearance);
})();
