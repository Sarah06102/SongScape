import { Link, useNavigate } from 'react-router-dom'

type NavbarProps = {
    variant: 'home' | 'dashboard'
    avatarUrl?: string
}

export default function Navbar({ variant, avatarUrl }: NavbarProps) {
    const isDashboard = variant === 'dashboard'
    const navigate = useNavigate()

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        navigate('/', { replace: true })
    }

    return (
        <header className={`flex items-center justify-between px-6 py-6 sm:px-12 ${ isDashboard ? 'border-b border-[#D8BDD3]/25' : '' }`}>

            <Link to={isDashboard ? '/dashboard' : '/'} className="font-[Playfair] text-2xl font-bold text-[#FFF2E3]">SongScape</Link>

            {isDashboard && (
                <div className="flex items-center gap-4">
                    {avatarUrl && (
                        <img src={avatarUrl} alt="Your Spotify profile" className="size-9 rounded-full object-cover" />
                    )}
                    <button type="button" onClick={handleLogout} className="cursor-pointer text-sm text-[#D8BDD3] hover:text-[#FFF2E3]">
                        Log out
                    </button>
                </div>
            )}
        </header>
    )
}