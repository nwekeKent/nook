export default function About() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-gray-900">
        About This Starter
      </h1>

      <p className="max-w-lg text-lg text-gray-600">
        A modern React starter template powered by Vite, TypeScript, TanStack
        Router, Tailwind CSS, and Storybook.
      </p>

      <ul className="mt-4 space-y-2 text-left text-gray-600">
        <li className="flex items-center gap-2">
          <span className="text-indigo-600">⚡</span>
          <strong>Vite</strong> – Fast build tool and dev server
        </li>
        <li className="flex items-center gap-2">
          <span className="text-indigo-600">🧭</span>
          <strong>TanStack Router</strong> – Type-safe file-based routing
        </li>
        <li className="flex items-center gap-2">
          <span className="text-indigo-600">🎨</span>
          <strong>Tailwind CSS</strong> – Utility-first styling
        </li>
        <li className="flex items-center gap-2">
          <span className="text-indigo-600">📖</span>
          <strong>Storybook</strong> – Component-driven development and
          documentation
        </li>
      </ul>
    </div>
  );
}
