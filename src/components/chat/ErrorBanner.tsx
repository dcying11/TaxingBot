type ErrorBannerProps = {
  message: string;
};

export function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-2 sm:px-6">
      <div className="rounded-xl border border-[#f3d3ce] bg-[#fff4f2] px-3 py-2 text-sm text-[#8f4338]">
        {message}
      </div>
    </div>
  );
}
