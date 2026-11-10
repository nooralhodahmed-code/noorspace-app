'use client'
import { createClient } from '@/utils/supabase/client'

interface GoogleSignInProps {
  className?: string;
}

export default function GoogleSignIn({ className = "" }: GoogleSignInProps) {
  const supabase = createClient()

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <button
      onClick={handleLogin}
      className={`flex items-center gap-3 px-8 py-3 border border-slate-200 rounded-xl transition-all shadow-sm font-bold text-lg ${className || 'btn-secondary bg-white text-slate-text hover:bg-slate-50'}`}
    >
      {/* Google serves this mark as a 24px favicon, so optimisation would not help it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
      Google
    </button>
  )
}