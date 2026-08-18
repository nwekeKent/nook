import { Link, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';

export default function RootLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
          <Link
            to="/"
            className="font-semibold text-gray-900 transition-colors hover:text-indigo-600 [&.active]:text-indigo-600"
          >
            Home
          </Link>
          <Link
            to="/about"
            className="font-semibold text-gray-900 transition-colors hover:text-indigo-600 [&.active]:text-indigo-600"
          >
            About
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>

      <TanStackRouterDevtools />
    </div>
  );
}
