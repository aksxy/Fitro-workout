import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Button } from './ui/button';
import { Activity, Chrome } from 'lucide-react';
import { motion } from 'motion/react';

export function Auth() {
  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Error signing in with Google:', error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-lime-400/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-lime-400/5 blur-[120px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center space-y-8 relative z-10"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="bg-lime-400 p-4 rounded-2xl shadow-[0_0_40px_rgba(163,230,53,0.3)]">
            <Activity className="h-12 w-12 text-zinc-950" />
          </div>
          <h1 className="text-5xl font-black tracking-tighter text-white italic">
            FITPULSE
          </h1>
          <p className="text-zinc-400 text-lg max-w-[280px]">
            The social network for the consistent and the strong.
          </p>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-3xl backdrop-blur-xl">
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Welcome Back</h2>
              <p className="text-zinc-500 text-sm">Sign in to track your progress and connect with friends.</p>
            </div>
            
            <Button 
              onClick={handleGoogleSignIn}
              className="w-full h-14 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-lg rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
            >
              <Chrome className="h-6 w-6" />
              Continue with Google
            </Button>

            <p className="text-xs text-zinc-600">
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Consistency', value: 'Tracked' },
            { label: 'Community', value: 'Global' },
            { label: 'Ranking', value: 'Real-time' }
          ].map((stat) => (
            <div key={stat.label} className="p-3 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
              <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">{stat.label}</div>
              <div className="text-sm font-bold text-lime-400">{stat.value}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
