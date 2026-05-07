/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Workouts } from './components/Workouts';
import { Friends } from './components/Friends';
import { Groups } from './components/Groups';
import { Leaderboard } from './components/Leaderboard';
import { WorkoutPlans } from './components/WorkoutPlans';
import { Navbar } from './components/Navbar';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user document exists
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: user.displayName || 'Fitness Enthusiast',
            email: user.email,
            photoURL: user.photoURL || '',
            streakCount: 0,
            consistencyScore: 0,
            friends: [],
            createdAt: serverTimestamp(),
          });
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-zinc-950">
        <Loader2 className="h-12 w-12 animate-spin text-lime-400" />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-lime-400 selection:text-zinc-950">
        {!user ? (
          <Auth />
        ) : (
          <div className="flex flex-col md:flex-row min-h-screen">
            <Navbar />
            <main className="flex-1 p-4 md:p-8 overflow-y-auto">
              <Routes>
                <Route path="/" element={<Dashboard user={user} />} />
                <Route path="/workouts" element={<Workouts user={user} />} />
                <Route path="/friends" element={<Friends user={user} />} />
                <Route path="/groups" element={<Groups user={user} />} />
                <Route path="/leaderboard" element={<Leaderboard user={user} />} />
                <Route path="/plans/*" element={<WorkoutPlans user={user} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        )}
      </div>
    </Router>
  );
}

