import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-espresso"
      aria-label="brew.it.again(), inicio"
    >
      <svg
        className="h-7 w-7 text-caramel shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 2c.4 .7 .2 1.5-.2 2.2s-.2 1.5 .2 2.2" />
        <path d="M11 1.5c.4 .7 .2 1.5-.2 2.2s-.2 1.5 .2 2.2" />
        <path d="M4 7h12a1 1 0 0 1 1 1v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8a1 1 0 0 1 1-1Z" />
        <path d="M17 9h1.5a2.2 2.2 0 0 1 0 4.4H17" />
      </svg>
      <span className="font-mono text-[17px] font-bold">
        brew.it.again<span className="text-caramel">()</span>
      </span>
    </Link>
  )
}
