import Brand from '../common/Brand';
import Orb from '../common/Orb';
import ThemeToggle from '../common/ThemeToggle';

// Sign in and sign up: the brand on the mint frame, the form on the work surface
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-dvh bg-mint-200 lg:grid lg:grid-cols-[5fr_7fr]">
      <div className="p-4 lg:p-10 flex flex-col">
        <div className="flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </div>
        <div className="hidden lg:flex flex-1 flex-col justify-center">
          <Orb className="w-44 h-44 xl:w-56 xl:h-56" />
          <p className="mt-10 text-3xl xl:text-4xl font-normal tracking-tight leading-tight max-w-md">
            Every step explained, not just the answer.
          </p>
        </div>
      </div>

      <main className="bg-mint-50 rounded-t-3xl lg:rounded-3xl lg:my-3 lg:mr-3 px-5 py-10 sm:px-12 flex items-center justify-center">
        <div className="w-full max-w-lg">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight">{title}</h1>
          <p className="mt-2 mb-8 text-ink-600">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
