/**
 * Shows the whole product without cropping. A blurred copy of the same photo
 * fills the leftover space, so portrait and landscape uploads both look right.
 * The parent needs `relative`, `overflow-hidden` and a height.
 */
export function ProductPhoto({ src, alt }: { src: string; alt: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-contain"
      />
    </>
  );
}
