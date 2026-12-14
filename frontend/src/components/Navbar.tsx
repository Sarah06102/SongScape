import { Link } from 'react-router-dom'

type NavbarProps = {
    variant: 'home' | 'dashboard'
    avatarUrl?: string
}

export default function Navbar({ variant, avatarUrl }: NavbarProps) {
  const isDashboard = variant === 'dashboard'

    return (
        <header className={`flex items-center justify-between px-6 py-6 sm:px-12 ${ isDashboard ? 'border-b border-[#D8BDD3]/25' : '' }`}>

            <Link to={isDashboard ? '/dashboard' : '/'} className="font-[Playfair] text-4xl font-bold text-[#FFF2E3]">SongScape</Link>

            {isDashboard && avatarUrl && (
                <img src={avatarUrl} alt="Your Spotify profile" className="size-9 rounded-full object-cover" />
            )}
        </header>
    )
}