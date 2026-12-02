import { Logo } from "./ui";

/** The original sign-in design, modernised: form card on the left, the food photo on the right. */
export default function AuthLayout({ title, subtitle, children, wide = false }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-4 sm:p-8">
      <div className="card grid w-full max-w-5xl overflow-hidden md:grid-cols-[1.1fr_0.9fr]">
        <div className={`flex flex-col px-6 py-8 sm:px-12 sm:py-12 ${wide ? "" : "justify-center"}`}>
          <Logo className="mb-10" />
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
        <div className="relative hidden bg-oat md:block">
          <img src="/img.png" alt="Granola crumble on a green leaf plate" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-x-6 bottom-6 rounded-2xl bg-white/85 p-5 backdrop-blur">
            <p className="font-display text-lg font-semibold text-leaf-900">Meals that fit your goals and your taste</p>
            <p className="mt-1 text-sm text-muted">
              500,000+ recipes, ranked for your calories, macros and the dishes you love.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
