import { useState } from 'react';

export default function Home() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6 py-16 text-center">
      <div className="flex items-center gap-3">
        <span className="text-3xl">⚡</span>
        <span className="text-2xl font-bold text-gray-400">+</span>
        <span className="text-3xl">⚛️</span>
        <span className="text-2xl font-bold text-gray-400">+</span>
        <span className="text-3xl font-bold text-indigo-600">TanStack</span>
      </div>

      <h1 className="text-4xl font-bold tracking-tight text-gray-900">
        React + Vite + TanStack Router
      </h1>

      <p className="max-w-md text-lg text-gray-600">
        Edit{' '}
        <code className="rounded-md bg-gray-100 px-2 py-1 font-mono text-sm text-gray-800">
          src/routes/index.tsx
        </code>{' '}
        and save to test HMR.
      </p>

      <button
        type="button"
        onClick={() => setCount((c) => c + 1)}
        className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white transition-colors hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none"
      >
        Count is {count}
      </button>
    </div>
  );
}
