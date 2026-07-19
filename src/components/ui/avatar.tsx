import { initials } from '@/lib/utils'

export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const dimensions =
    size === 'lg'
      ? 'h-20 w-20 text-xl'
      : size === 'sm'
        ? 'h-9 w-9 text-xs'
        : 'h-11 w-11 text-sm'

  const ring = 'ring-2 ring-white dark:ring-[#1C1C19] ring-offset-1 ring-offset-transparent'
  const pixels = size === 'lg' ? 80 : size === 'sm' ? 36 : 44

  return src ? (
    <img
      src={src}
      alt={`Avatar de ${name}`}
      width={pixels}
      height={pixels}
      decoding="async"
      className={`${dimensions} rounded-full object-cover ${ring} transition-transform duration-300 hover:scale-105`}
      referrerPolicy="no-referrer"
    />
  ) : (
    <span
      aria-label={`Iniciales de ${name}`}
      className={`${dimensions} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-leaf to-[#3A5440] font-bold text-white ${ring} transition-transform duration-300 hover:scale-105`}
    >
      {initials(name)}
    </span>
  )
}
