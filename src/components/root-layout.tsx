import { Outlet } from '@tanstack/react-router';

export default function RootLayout() {
  return (
    <div className="bg-background h-dvh overflow-hidden">
      <main className="h-full">
        <Outlet />
      </main>
    </div>
  );
}
