import Link from 'next/link';

export function Navbar() {
  return (
    <nav className="bg-neuro-900 border-b border-neuro-700 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-neuro-950 font-black text-sm">N</span>
            </div>
            <span className="font-bold text-lg tracking-tight">NEUROMARKET</span>
          </Link>
          <div className="hidden md:flex items-center gap-1">
            {[
              { href: '/tokens', label: 'Tokens' },
              { href: '/market/primary', label: 'Mercado Primario' },
              { href: '/market/secondary', label: 'Mercado Secundario' },
              { href: '/issuer/submit', label: 'Emitir Token' },
              { href: '/portfolio', label: 'Portfolio' },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-2 text-sm text-subtext hover:text-white rounded-lg hover:bg-neuro-800 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth" className="btn-primary text-sm">
            Iniciar sesión
          </Link>
        </div>
      </div>
    </nav>
  );
}
