// Shared loading markup: rendered by the CSR boundary on the server and by the app in the browser.
export default function ShowcaseSkeleton({ mode }: { mode: string }) {
  return (
    <div
      className="mode-skeleton"
      data-render-mode={mode}
      data-testid="mode-skeleton"
      aria-label="Загрузка витрины"
    >
      <div className="mode-skeleton__header" />{' '}
      <div className="mode-skeleton__body">
        <div className="mode-skeleton__filters" />
        <div className="mode-skeleton__grid">
          {Array.from({ length: 24 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
