// filterBtn.ts  ·  helper stile pulsanti filtro (token theme-aware)
function filterBtn(active: boolean) {
  return {
    border: '1px solid ' + (active ? 'var(--sb-primary-soft-border)' : 'var(--sb-line-strong)'),
    borderRadius: 999,
    background: active ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
    color: active ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
    cursor: 'pointer',
    fontWeight: active ? 800 : 600,
    fontSize: 11,
    padding: '5px 12px',
    transition: 'all var(--t-fast)',
  };
}

export default filterBtn;
