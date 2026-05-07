import { Link, useLocation } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { 
  LayoutDashboard, 
  Dumbbell, 
  Users, 
  Trophy, 
  LogOut, 
  Activity,
  Library
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Dumbbell, label: 'Workouts', path: '/workouts' },
  { icon: Library, label: 'Plans', path: '/plans' },
  { icon: Trophy, label: 'Leaderboard', path: '/leaderboard' },
  { icon: Users, label: 'Friends', path: '/friends' },
  { icon: Activity, label: 'Groups', path: '/groups' },
];

export function Navbar() {
  const location = useLocation();

  return (
    <nav className="w-full md:w-64 bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col p-4">
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-lime-400 p-2 rounded-lg">
          <Activity className="text-zinc-950 h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tighter">FITPULSE</h1>
      </div>

      <div className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 group",
                isActive 
                  ? "bg-lime-400 text-zinc-950 font-medium" 
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive ? "text-zinc-950" : "text-zinc-500 group-hover:text-zinc-300")} />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-auto pt-4 border-t border-zinc-800">
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 text-zinc-400 hover:text-red-400 hover:bg-red-400/10"
          onClick={() => auth.signOut()}
        >
          <LogOut className="h-5 w-5" />
          Sign Out
        </Button>
      </div>
    </nav>
  );
}
