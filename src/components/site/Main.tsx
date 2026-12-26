/** The page's main content. The footer goes after it, never inside it. */
export function Main({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
      {children}
    </main>
  );
}
