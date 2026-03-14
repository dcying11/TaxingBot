"use client";

import Image from "next/image";
import { useState } from "react";

type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className = "" }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={[
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#f1d7a8] bg-[#fff4df] text-[#7b5a2d]",
        "h-9 w-9 sm:h-10 sm:w-10",
        className,
      ].join(" ")}
      aria-label="她行 Logo"
    >
      {!failed ? (
        <Image
          src="/logo.png"
          alt="她行"
          fill
          sizes="40px"
          className="object-cover"
          onError={() => setFailed(true)}
          priority
        />
      ) : (
        <span className="text-xs font-semibold tracking-wide">她行</span>
      )}
      <span className="pointer-events-none absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#febd59]" />
    </div>
  );
}
