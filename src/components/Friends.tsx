import { useEffect, useState, FormEvent } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  updateDoc, 
  doc, 
  arrayUnion, 
  arrayRemove,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  UserPlus, 
  UserMinus, 
  Search, 
  Users,
  Loader2,
  Check
} from 'lucide-react';
import { motion } from 'motion/react';

interface FriendsProps {
  user: User;
}

export function Friends({ user }: FriendsProps) {
  const [friends, setFriends] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [myProfile, setMyProfile] = useState<any>(null);

  useEffect(() => {
    // Listen to my profile for friends list
    const unsubMe = onSnapshot(doc(db, 'users', user.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setMyProfile(data);
        
        // Fetch friend details
        if (data.friends && data.friends.length > 0) {
          const q = query(collection(db, 'users'), where('uid', 'in', data.friends));
          getDocs(q).then(snap => {
            setFriends(snap.docs.map(d => d.data()));
          });
        } else {
          setFriends([]);
        }
      }
    });

    return () => unsubMe();
  }, [user.uid]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setLoading(true);

    try {
      const q = query(
        collection(db, 'users'), 
        where('email', '==', searchTerm.trim())
      );
      const snap = await getDocs(q);
      setSearchResults(snap.docs.map(d => d.data()).filter(u => u.uid !== user.uid));
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFriend = async (targetUid: string, isFriend: boolean) => {
    const myRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(myRef, {
        friends: isFriend ? arrayRemove(targetUid) : arrayUnion(targetUid)
      });
    } catch (error) {
      console.error('Error toggling friend:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <header className="space-y-4">
        <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
          <Users className="h-10 w-10 text-lime-400" />
          Community
        </h1>
        
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input 
              placeholder="Search by email..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-zinc-900 border-zinc-800 rounded-xl h-12"
            />
          </div>
          <Button type="submit" disabled={loading} className="h-12 bg-zinc-100 text-zinc-950 hover:bg-white font-bold rounded-xl px-8">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Search'}
          </Button>
        </form>
      </header>

      {searchResults.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Search Results</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {searchResults.map(u => {
              const isFriend = myProfile?.friends?.includes(u.uid);
              return (
                <div key={u.uid} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={u.photoURL} />
                      <AvatarFallback>{u.displayName?.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold">{u.displayName}</p>
                      <p className="text-xs text-zinc-500">{u.email}</p>
                    </div>
                  </div>
                  <Button 
                    variant={isFriend ? "outline" : "default"}
                    onClick={() => toggleFriend(u.uid, isFriend)}
                    className={isFriend ? "border-zinc-700 text-zinc-400" : "bg-lime-400 text-zinc-950 hover:bg-lime-500"}
                  >
                    {isFriend ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          Your Friends
          <span className="bg-zinc-800 text-zinc-400 text-xs px-2 py-0.5 rounded-full">{friends.length}</span>
        </h2>
        
        {friends.length === 0 ? (
          <div className="text-center py-20 bg-zinc-900/50 border border-dashed border-zinc-800 rounded-3xl">
            <p className="text-zinc-500">You haven't added any friends yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {friends.map((friend, i) => (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                key={friend.uid} 
                className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 group hover:border-lime-400/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <Avatar className="h-14 w-14 border-2 border-zinc-800">
                    <AvatarImage src={friend.photoURL} />
                    <AvatarFallback>{friend.displayName?.substring(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-bold text-lg">{friend.displayName}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500 font-bold uppercase tracking-tighter">Score</span>
                      <span className="text-sm font-black text-lime-400">{(friend.consistencyScore || 0).toFixed(0)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-1 text-zinc-500">
                    <Check className="h-3 w-3" />
                    <span className="text-[10px] font-bold uppercase">Connected</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => toggleFriend(friend.uid, true)}
                    className="text-zinc-600 hover:text-red-400 hover:bg-red-400/10 h-8"
                  >
                    Unfollow
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
