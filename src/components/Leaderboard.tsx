import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { 
  Trophy, 
  Medal, 
  Flame, 
  TrendingUp,
  Search
} from 'lucide-react';
import { motion } from 'motion/react';
import { Input } from './ui/input';

interface LeaderboardProps {
  user: User;
}

export function Leaderboard({ user }: LeaderboardProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort client-side
      docs.sort((a, b) => (b.consistencyScore || 0) - (a.consistencyScore || 0));
      setUsers(docs.slice(0, 50));
      setLoading(false);
    }, (err) => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, []);

  const filteredUsers = users.filter(u => 
    u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
            <Trophy className="h-10 w-10 text-lime-400" />
            Hall of Fame
          </h1>
          <p className="text-zinc-500">The most consistent athletes in the community.</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input 
            placeholder="Search athletes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-zinc-900 border-zinc-800 rounded-xl h-11"
          />
        </div>
      </header>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
        <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 grid grid-cols-12 text-xs font-bold uppercase tracking-widest text-zinc-500">
          <div className="col-span-1 text-center">#</div>
          <div className="col-span-6 md:col-span-5">Athlete</div>
          <div className="col-span-3 md:col-span-2 text-center">Streak</div>
          <div className="col-span-2 md:col-span-4 text-right">Score</div>
        </div>

        <div className="divide-y divide-zinc-800">
          {filteredUsers.map((u, i) => {
            const isMe = u.uid === user.uid;
            const rank = i + 1;
            
            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={u.id} 
                className={`grid grid-cols-12 items-center p-4 transition-colors ${isMe ? 'bg-lime-400/5' : 'hover:bg-zinc-800/50'}`}
              >
                <div className="col-span-1 flex justify-center">
                  {rank === 1 ? <Medal className="h-6 w-6 text-yellow-500" /> :
                   rank === 2 ? <Medal className="h-6 w-6 text-zinc-400" /> :
                   rank === 3 ? <Medal className="h-6 w-6 text-amber-600" /> :
                   <span className="text-zinc-500 font-mono font-bold">{rank}</span>}
                </div>

                <div className="col-span-6 md:col-span-5 flex items-center gap-3">
                  <Avatar className="h-10 w-10 border-2 border-zinc-800">
                    <AvatarImage src={u.photoURL} />
                    <AvatarFallback className="bg-zinc-800 text-zinc-400">
                      {u.displayName?.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className={`font-bold truncate ${isMe ? 'text-lime-400' : 'text-white'}`}>
                      {u.displayName} {isMe && <span className="text-[10px] bg-lime-400 text-zinc-950 px-1.5 py-0.5 rounded ml-1">YOU</span>}
                    </p>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-tighter">Level {Math.floor((u.consistencyScore || 0) / 10) + 1}</p>
                  </div>
                </div>

                <div className="col-span-3 md:col-span-2 flex justify-center items-center gap-1">
                  <Flame className={`h-4 w-4 ${u.streakCount > 0 ? 'text-orange-500 fill-orange-500' : 'text-zinc-700'}`} />
                  <span className="font-bold text-sm">{u.streakCount || 0}</span>
                </div>

                <div className="col-span-2 md:col-span-4 flex items-center justify-end gap-3">
                  <div className="hidden md:block w-24 h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-lime-400" 
                      style={{ width: `${u.consistencyScore || 0}%` }}
                    />
                  </div>
                  <span className="font-black text-xl tracking-tighter text-white">
                    {(u.consistencyScore || 0).toFixed(0)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {filteredUsers.length === 0 && !loading && (
        <div className="text-center py-20 bg-zinc-900 border border-dashed border-zinc-800 rounded-3xl">
          <p className="text-zinc-500">No athletes found matching your search.</p>
        </div>
      )}
    </div>
  );
}
