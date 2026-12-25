interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className = '' }: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-espresso text-ivory shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 4.5a2 2 0 1 1 2 2c0 1-1.2 1.4-2 2.2L4.5 14.8A1.5 1.5 0 0 0 5.6 17.3h12.8a1.5 1.5 0 0 0 1.1-2.5L12 8.7" />
        </svg>
      </span>
      {!compact && (
        <span className="font-editorial text-2xl font-semibold tracking-[0.06em] text-espresso">
          Mode<span className="italic font-medium text-terracotta">LLISA</span>
        </span>
      )}
    </div>
  );
}
