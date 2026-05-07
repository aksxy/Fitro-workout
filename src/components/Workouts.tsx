import { useState, FormEvent } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  doc, 
  getDoc, 
  updateDoc,
  query,
  where,
  getDocs,
  Timestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { 
  Dumbbell, 
  Plus, 
  Timer, 
  Zap, 
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isSameDay, subDays, differenceInDays } from 'date-fns';

interface WorkoutsProps {
  user: User;
}

const workoutTypes = ["Running", "Cycling", "Weightlifting", "Yoga", "Swimming", "Other"];
const intensities = ["Low", "Medium", "High"];

export function Workouts({ user }: WorkoutsProps) {
  const [isLogging, setIsLogging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [type, setType] = useState(workoutTypes[0]);
  const [duration, setDuration] = useState('30');
  const [intensity, setIntensity] = useState(intensities[1]);
  const [notes, setNotes] = useState('');

  const updateConsistencyStats = async () => {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return;

    const userData = userSnap.data();
    const now = new Date();
    const lastWorkoutDate = userData.lastWorkoutDate ? new Date(userData.lastWorkoutDate) : null;
    
    let newStreak = userData.streakCount || 0;
    
    if (!lastWorkoutDate) {
      newStreak = 1;
    } else {
      const diff = differenceInDays(now, lastWorkoutDate);
      if (diff === 0) {
        // Already worked out today, streak stays same
      } else if (diff === 1) {
        newStreak += 1;
      } else {
        newStreak = 1;
      }
    }

    // Calculate consistency score (last 30 days)
    const thirtyDaysAgo = subDays(now, 30);
    const workoutsRef = collection(db, 'workouts');
    // Fetch all user workouts and filter client-side to avoid composite index requirement
    const q = query(
      workoutsRef, 
      where('userId', '==', user.uid)
    );
    
    const snapshot = await getDocs(q);
    const workoutDates = new Set();
    
    snapshot.docs.forEach(d => {
      const ts = d.data().timestamp;
      if (ts && ts.toDate() >= thirtyDaysAgo) {
        workoutDates.add(format(ts.toDate(), 'yyyy-MM-dd'));
      }
    });
    
    // Add today's date since we just logged it
    workoutDates.add(format(now, 'yyyy-MM-dd'));
    
    const activeDays = workoutDates.size;
    const newScore = (activeDays / 30) * 100;

    await updateDoc(userRef, {
      streakCount: newStreak,
      consistencyScore: newScore,
      lastWorkoutDate: now.toISOString()
    });
  };

  const handleLogWorkout = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await addDoc(collection(db, 'workouts'), {
        userId: user.uid,
        type,
        duration: parseInt(duration),
        intensity,
        notes,
        timestamp: serverTimestamp()
      });

      await updateConsistencyStats();
      
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsLogging(false);
      }, 2000);
    } catch (error) {
      console.error('Error logging workout:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Workouts</h1>
          <p className="text-zinc-500">Log your daily activity to maintain your streak.</p>
        </div>
        <Button 
          onClick={() => setIsLogging(true)}
          className="bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold rounded-xl gap-2 h-12 px-6"
        >
          <Plus className="h-5 w-5" />
          Log Workout
        </Button>
      </header>

      <AnimatePresence>
        {isLogging && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className="bg-zinc-900 border-zinc-800 shadow-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Dumbbell className="h-5 w-5 text-lime-400" />
                  New Workout Session
                </CardTitle>
              </CardHeader>
              <CardContent>
                {success ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="bg-lime-400/20 p-4 rounded-full">
                      <CheckCircle2 className="h-12 w-12 text-lime-400" />
                    </div>
                    <h3 className="text-2xl font-bold">Workout Logged!</h3>
                    <p className="text-zinc-500">Your consistency score has been updated.</p>
                  </div>
                ) : (
                  <form onSubmit={handleLogWorkout} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-zinc-500">Activity Type</label>
                        <select 
                          value={type}
                          onChange={(e) => setType(e.target.value)}
                          className="w-full bg-zinc-800 border-zinc-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-lime-400 outline-none"
                        >
                          {workoutTypes.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-zinc-500">Duration (min)</label>
                        <div className="relative">
                          <Timer className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                          <Input 
                            type="number" 
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            className="pl-10 bg-zinc-800 border-zinc-700 rounded-xl h-12"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-zinc-500">Intensity</label>
                      <div className="flex gap-2">
                        {intensities.map(i => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setIntensity(i)}
                            className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${
                              intensity === i 
                                ? "bg-lime-400 text-zinc-950" 
                                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                            }`}
                          >
                            {i}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-zinc-500">Notes (Optional)</label>
                      <textarea 
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full bg-zinc-800 border-zinc-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-lime-400 outline-none min-h-[100px]"
                        placeholder="How did it feel?"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button 
                        type="button"
                        variant="ghost"
                        onClick={() => setIsLogging(false)}
                        className="flex-1 h-12 rounded-xl text-zinc-400 hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit"
                        disabled={loading}
                        className="flex-1 h-12 bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold rounded-xl"
                      >
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save Workout'}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="space-y-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Zap className="h-5 w-5 text-lime-400" />
          Consistency Tips
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <p className="text-sm font-medium">Don't break the chain. Even a 10-minute walk counts towards your streak!</p>
          </div>
          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <p className="text-sm font-medium">Connect with friends to stay accountable. Social pressure is a great motivator.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
