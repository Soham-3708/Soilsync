import type { ReactNode } from 'react';

interface AuthShellProps {
  image: string;
  eyebrow: string;
  headline: string;
  subline: string;
  children: ReactNode;
}

export default function AuthShell({ image, eyebrow, headline, subline, children }: AuthShellProps) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-ink">
      <img src={image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/90 via-ink/50 to-ink/25" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/10 to-ink/60" />

      <div className="container-x relative my-auto w-full pb-8 pt-24 lg:pb-6">
        <div className="flex flex-col gap-9 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          <div className="max-w-[500px] text-cream">
            <span className="eyebrow eyebrow-light">{eyebrow}</span>
            <p className="mt-4 text-balance font-display text-[42px] leading-[1.05] sm:text-[52px] xl:text-[60px]">
              {headline}
            </p>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-cream/80">{subline}</p>
          </div>

          <div className="w-full max-w-[500px] rounded-[24px] border border-white/40 bg-cream/95 p-6 shadow-[0_32px_80px_-30px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-7 lg:ml-auto lg:shrink-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
