import React, { useEffect, useState, FormEvent } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  deleteDoc,
  getDocs,
  setDoc,
  Timestamp
} from 'firebase/firestore';
import { Routes, Route, useNavigate, Link, useParams } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { exerciseService, Exercise, SearchExercise } from '../services/exerciseService';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { 
  Plus, 
  Search, 
  ChevronRight, 
  Trash2, 
  Dumbbell, 
  Play, 
  Info,
  Loader2,
  Filter,
  Check,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

interface WorkoutPlansProps {
  user: User;
}

export function WorkoutPlans({ user }: WorkoutPlansProps) {
  return (
    <Routes>
      <Route path="/" element={<PlanList user={user} />} />
      <Route path="/new" element={<CreatePlan user={user} />} />
      <Route path="/:planId" element={<EditPlan user={user} />} />
      <Route path="/:planId/add-exercise" element={<ExerciseLibrary user={user} />} />
    </Routes>
  );
}

function PlanList({ user }: { user: User }) {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setError(null);
    // Removing orderBy to avoid index requirement for demo
    const q = query(
      collection(db, 'workoutPlans'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const plansData = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        createdAt: d.data().createdAt as Timestamp 
      }));
      // Sort client-side
      plansData.sort((a, b) => {
        const dateA = a.createdAt?.toMillis() || 0;
        const dateB = b.createdAt?.toMillis() || 0;
        return dateB - dateA;
      });
      setPlans(plansData);
      setLoading(false);
    }, (err) => {
      setLoading(false);
      setError('Failed to load workout plans. Please check your connection.');
      handleFirestoreError(err, OperationType.LIST, 'workoutPlans');
    });

    return () => unsubscribe();
  }, [user.uid]);

  const deletePlan = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this plan?')) return;
    try {
      await deleteDoc(doc(db, 'workoutPlans', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workoutPlans/${id}`);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-lime-400" /></div>;

  if (error) {
    return (
      <div className="text-center py-20 bg-red-900/10 border border-red-900/20 rounded-3xl space-y-4">
        <p className="text-red-400">{error}</p>
        <Button onClick={() => window.location.reload()} variant="outline" className="border-red-900/30 text-red-400 hover:bg-red-900/20">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">My Workout Plans</h1>
          <p className="text-zinc-500 text-lg">Create and manage your training routines.</p>
        </div>
        <Button 
          onClick={() => navigate('new')}
          className="bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold h-12 rounded-xl px-6 gap-2"
        >
          <Plus className="h-5 w-5" />
          New Plan
        </Button>
      </header>

      {plans.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 border border-dashed border-zinc-800 rounded-3xl space-y-4">
          <p className="text-zinc-500">You haven't created any workout plans yet.</p>
          <Button onClick={() => navigate('new')} variant="outline" className="border-zinc-800">
            Let's build your first routine
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <Card 
              key={plan.id} 
              className="bg-zinc-900 border-zinc-800 hover:border-lime-400/50 transition-all cursor-pointer group"
              onClick={() => navigate(plan.id)}
            >
              <CardHeader className="flex flex-row items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-2xl font-bold tracking-tight">{plan.name}</CardTitle>
                  <CardDescription className="text-zinc-500">{plan.description || 'No description'}</CardDescription>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => deletePlan(plan.id, e)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-4 border-t border-zinc-800/50">
                <div className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-lime-400" />
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{format(plan.createdAt.toDate(), 'MMM d, yyyy')}</span>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-700 group-hover:text-lime-400 transition-colors" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function CreatePlan({ user }: { user: User }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const docRef = await addDoc(collection(db, 'workoutPlans'), {
        userId: user.uid,
        name,
        description,
        createdAt: serverTimestamp()
      });
      navigate(`../${docRef.id}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'workoutPlans');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-black tracking-tighter">Create New Plan</h1>
        <p className="text-zinc-500">Define your workout focus and goals.</p>
      </header>

      <form onSubmit={handleCreate} className="space-y-6 bg-zinc-900 p-8 rounded-3xl border border-zinc-800">
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Plan Name</label>
          <Input 
            placeholder="e.g., Push Day, Full Body A" 
            value={name}
            onChange={e => setName(e.target.value)}
            className="bg-zinc-800 border-zinc-700 rounded-xl h-12"
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Description (Optional)</label>
          <textarea 
            placeholder="What's the goal of this plan?" 
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full bg-zinc-800 border-zinc-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-lime-400 outline-none min-h-[100px]"
          />
        </div>
        <div className="flex gap-4 pt-4">
          <Button type="button" variant="ghost" onClick={() => navigate('..')} className="flex-1 rounded-xl h-12">Cancel</Button>
          <Button type="submit" disabled={loading} className="flex-1 bg-lime-400 text-zinc-950 font-bold rounded-xl h-12">
            {loading ? <Loader2 className="animate-spin" /> : 'Create Plan'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function EditPlan({ user }: { user: User }) {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<any>(null);
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!planId) return;
    const unsubPlan = onSnapshot(doc(db, 'workoutPlans', planId), (d) => {
      if (d.exists()) setPlan({ id: d.id, ...d.data() });
      else setLoading(false);
      setLoading(false);
    }, (err) => {
      setLoading(false);
      handleFirestoreError(err, OperationType.GET, `workoutPlans/${planId}`);
    });

    const q = query(collection(db, 'workoutPlans', planId, 'exercises'));
    const unsubExercises = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      docs.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
      setExercises(docs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `workoutPlans/${planId}/exercises`);
    });

    return () => {
      unsubPlan();
      unsubExercises();
    };
  }, [planId]);

  const removeExercise = async (id: string) => {
    if (!planId) return;
    try {
      await deleteDoc(doc(db, 'workoutPlans', planId, 'exercises', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workoutPlans/${planId}/exercises/${id}`);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin" /></div>;
  if (!plan) return <div>Plan not found</div>;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('..')} className="h-8 px-2 text-zinc-500">
              Back to Plans
            </Button>
          </div>
          <h1 className="text-4xl font-black tracking-tighter">{plan.name}</h1>
          <p className="text-zinc-500">{plan.description}</p>
        </div>
        <Button 
          onClick={() => navigate('add-exercise')}
          className="bg-zinc-100 text-zinc-950 hover:bg-white font-bold h-12 rounded-xl px-6 gap-2"
        >
          <Plus className="h-5 w-5" />
          Add Exercise
        </Button>
      </header>

      <section className="space-y-4">
        <h3 className="text-xl font-bold flex items-center gap-2 text-zinc-300">
          <Activity className="h-5 w-5 text-lime-400" />
          Exercises
        </h3>

        {exercises.length === 0 ? (
          <div className="p-12 text-center bg-zinc-900/30 border border-dashed border-zinc-800 rounded-3xl">
            <p className="text-zinc-500 mb-4">No exercises added to this plan yet.</p>
            <Button onClick={() => navigate('add-exercise')} variant="outline" className="border-zinc-800">
              Browse Exercise Library
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {exercises.map((ex, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={ex.id} 
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center gap-4 group"
              >
                <div className="h-16 w-16 bg-zinc-800 rounded-xl overflow-hidden flex-shrink-0 border border-zinc-700">
                  <img src={ex.gifUrl} alt={ex.name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-white capitalize truncate">{ex.name}</h4>
                  <div className="flex gap-4 mt-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Sets</span>
                      <span className="text-sm font-black text-lime-400">{ex.sets}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Reps</span>
                      <span className="text-sm font-black text-lime-400">{ex.reps}</span>
                    </div>
                    {ex.weight && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Weight</span>
                        <span className="text-sm font-black text-zinc-100">{ex.weight}</span>
                      </div>
                    )}
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="text-zinc-600 hover:text-red-400"
                  onClick={() => removeExercise(ex.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ExerciseLibrary({ user }: { user: User }) {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEx, setSelectedEx] = useState<Exercise | null>(null);
  
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('12');
  const [weight, setWeight] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;
    setLoading(true);
    try {
      const res = await exerciseService.fetchExercises({ name: searchTerm });
      setExercises(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch of some exercises
    const init = async () => {
      setLoading(true);
      try {
        const res = await exerciseService.fetchExercises({ limit: 12 });
        setExercises(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const addExerciseToPlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEx || !planId) return;
    setSubmitting(true);
    try {
      // Get current exercise count for ordering
      const colRef = collection(db, 'workoutPlans', planId, 'exercises');
      const snap = await getDocs(colRef);
      const order = snap.size;

      await setDoc(doc(colRef, selectedEx.exerciseId), {
        exerciseId: selectedEx.exerciseId,
        name: selectedEx.name,
        gifUrl: selectedEx.gifUrl,
        sets: parseInt(sets),
        reps,
        weight,
        order
      });
      setSelectedEx(null);
      // Maybe show a success toast?
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workoutPlans/${planId}/exercises/${selectedEx.exerciseId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('..')} className="h-8 px-2 text-zinc-500">
              Back to Plan
            </Button>
          </div>
          <h1 className="text-3xl font-black tracking-tighter">Exercise Library</h1>
          <p className="text-zinc-500">Discover exercises from over 1,500 options.</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input 
              placeholder="Search exercise..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 bg-zinc-900 border-zinc-800 rounded-xl"
            />
          </div>
          <Button type="submit" size="icon" className="bg-zinc-800 hover:bg-zinc-700 h-10 w-10">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </form>
      </header>

      {loading ? (
        <div className="flex justify-center p-20"><Loader2 className="h-10 w-10 animate-spin text-lime-400" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {exercises.map((ex) => (
            <Card key={ex.exerciseId} className="bg-zinc-900 border-zinc-800 overflow-hidden group hover:border-lime-400/50 transition-all flex flex-col">
              <div className="aspect-video relative overflow-hidden bg-white">
                <img src={ex.gifUrl} alt={ex.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              </div>
              <CardHeader className="p-4 space-y-1 flex-1">
                <CardTitle className="text-lg font-bold capitalize truncate">{ex.name}</CardTitle>
                <CardDescription className="flex flex-wrap gap-1">
                  <Badge variant="secondary" className="bg-zinc-800 text-[10px] px-1.5 py-0">{ex.bodyParts[0]}</Badge>
                  <Badge variant="secondary" className="bg-zinc-800 text-[10px] px-1.5 py-0">{ex.equipments[0]}</Badge>
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Button 
                  onClick={() => setSelectedEx(ex)}
                  className="w-full bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold h-10 rounded-xl gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add to Plan
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Goal Setting Dialog */}
      <AnimatePresence>
        {selectedEx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEx(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="aspect-video bg-white">
                <img src={selectedEx.gifUrl} alt={selectedEx.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
              <div className="p-8 space-y-6">
                <div>
                  <h3 className="text-2xl font-black tracking-tight capitalize">{selectedEx.name}</h3>
                  <p className="text-zinc-500 text-sm">Set your goals for this exercise.</p>
                </div>

                <form onSubmit={addExerciseToPlan} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Sets</label>
                      <Input type="number" value={sets} onChange={e => setSets(e.target.value)} className="bg-zinc-800 border-zinc-700 h-12" required />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Reps</label>
                      <Input value={reps} onChange={e => setReps(e.target.value)} className="bg-zinc-800 border-zinc-700 h-12" required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Weight (Optional)</label>
                    <Input value={weight} onChange={e => setWeight(e.target.value)} placeholder="e.g. 50kg, bodyweight" className="bg-zinc-800 border-zinc-700 h-12" />
                  </div>
                  
                  <div className="flex gap-4 pt-4">
                    <Button type="button" variant="ghost" onClick={() => setSelectedEx(null)} className="flex-1 h-12 rounded-xl">Cancel</Button>
                    <Button type="submit" disabled={submitting} className="flex-1 bg-lime-400 text-zinc-950 font-bold h-12 rounded-xl">
                      {submitting ? <Loader2 className="animate-spin" /> : 'Confirm Add'}
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
