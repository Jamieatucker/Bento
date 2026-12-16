import bentoLogoUrl from '../../favicon.svg'

/** Wordmark for the bento tray. */
export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <img
        src={bentoLogoUrl}
        alt=""
        width={44}
        height={44}
        className="size-11 shrink-0 rounded-xl"
        aria-hidden="true"
      />
      <div>
        <p className="font-body text-base font-semibold tracking-wide text-wood">
          Local-first · stays on this device
        </p>
        <h1 className="font-display text-3xl font-bold tracking-wide text-shu sm:text-4xl">Bento</h1>
      </div>
    </div>
  )
}
