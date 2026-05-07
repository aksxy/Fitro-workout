import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  doc,
  getDoc,
  Timestamp
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { 
  Flame, 
  TrendingUp, 
  Calendar, 
  Clock, 
  Activity,
  Award
} from 'lucide-react';
import { motion } from 'motion/react';
import { format, subDays, isSameDay } from 'date-fns';

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch user profile for streak and score
    const userRef = doc(db, 'users', user.uid);
    const unsubUser = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setStats(doc.data());
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    });

    // Fetch recent workouts
    const workoutsRef = collection(db, 'workouts');
    // Simplified query for client-side sorting
    const q = query(
      workoutsRef,
      where('userId', '==', user.uid)
    );

    const unsubWorkouts = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        timestamp: d.data().timestamp as Timestamp
      }));
      
      // Sort client-side
      docs.sort((a, b) => {
        const dateA = a.timestamp?.toMillis() || 0;
        const dateB = b.timestamp?.toMillis() || 0;
        return dateB - dateA;
      });

      setRecentWorkouts(docs.slice(0, 5));
      setLoading(false);
    }, (err) => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'workouts');
    });

    return () => {
      unsubUser();
      unsubWorkouts();
    };
  }, [user.uid]);

  const consistencyScore = stats?.consistencyScore || 0;
  const streak = stats?.streakCount || 0;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-lime-400 uppercase tracking-widest mb-1">Overview</h2>
          <h1 className="text-4xl font-black tracking-tighter">Welcome back, {user.displayName?.split(' ')[0]}</h1>
        </div>
        <div className="flex items-center gap-4 bg-zinc-900 p-2 rounded-2xl border border-zinc-800">
          <div className="flex items-center gap-2 px-4 py-2 bg-zinc-800 rounded-xl">
            <Flame className="h-5 w-5 text-orange-500 fill-orange-500" />
            <span className="font-bold text-xl">{streak}</span>
            <span className="text-xs text-zinc-500 font-medium uppercase">Day Streak</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Consistency Card */}
        <Card className="md:col-span-2 bg-zinc-900 border-zinc-800 overflow-hidden relative group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp className="h-32 w-32 text-lime-400" />
          </div>
          <CardHeader>
            <CardTitle className="text-zinc-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
              <Award className="h-4 w-4 text-lime-400" />
              Consistency Score
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-baseline gap-2">
              <span className="text-7xl font-black text-white tracking-tighter">{consistencyScore.toFixed(0)}</span>
              <span className="text-zinc-500 font-bold text-xl">/ 100</span>
            </div>
            <div className="space-y-2">
              <Progress value={consistencyScore} className="h-3 bg-zinc-800" />
              <p className="text-sm text-zinc-500">
                {consistencyScore > 80 ? "Elite consistency! You're in the top 5%." : 
                 consistencyScore > 50 ? "Great job! Keep the momentum going." : 
                 "Start logging workouts to boost your score."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="space-y-6">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="bg-blue-500/10 p-3 rounded-xl">
                <Calendar className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Last Workout</p>
                <p className="font-bold text-lg">
                  {stats?.lastWorkoutDate ? format(new Date(stats.lastWorkoutDate), 'MMM d, h:mm a') : 'No data'}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="bg-purple-500/10 p-3 rounded-xl">
                <Clock className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Active Minutes</p>
                <p className="font-bold text-lg">1,240 <span className="text-xs text-zinc-500 font-normal">this month</span></p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Activity className="h-5 w-5 text-lime-400" />
            Recent Activity
          </h3>
          <div className="space-y-3">
            {recentWorkouts.length === 0 ? (
              <div className="p-8 text-center bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl text-zinc-500">
                No workouts logged yet.
              </div>
            ) : (
              recentWorkouts.map((workout, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={workout.id} 
                  className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center justify-between group hover:border-lime-400/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-zinc-800 p-2 rounded-lg group-hover:bg-lime-400 transition-colors">
                      <Activity className="h-5 w-5 text-zinc-400 group-hover:text-zinc-950" />
                    </div>
                    <div>
                      <p className="font-bold">{workout.type}</p>
                      <p className="text-xs text-zinc-500">{format(workout.timestamp.toDate(), 'EEEE, h:mm a')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lime-400">{workout.duration} min</p>
                    <p className="text-[10px] text-zinc-600 uppercase font-bold tracking-tighter">{workout.intensity} Intensity</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </section>

        {/* Friends Activity (Mock for now) */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Activity className="h-5 w-5 text-lime-400" />
            Friends Feed
          </h3>
          <div className="space-y-3">
            <div className="p-8 text-center bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl text-zinc-500">
              Connect with friends to see their activity.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
