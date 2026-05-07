import { useEffect, useState, FormEvent } from 'react';
import { User } from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  doc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  orderBy,
  limit,
  Timestamp
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { 
  Activity, 
  Plus, 
  Users, 
  MessageSquare, 
  Send,
  Loader2,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';

interface GroupsProps {
  user: User;
}

export function Groups({ user }: GroupsProps) {
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'groups'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        createdAt: d.data().createdAt as Timestamp
      }));
      // Sort client-side to avoid index requirement
      docs.sort((a, b) => {
        const dateA = a.createdAt?.toMillis() || 0;
        const dateB = b.createdAt?.toMillis() || 0;
        return dateB - dateA;
      });
      setGroups(docs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'groups');
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;

    const q = query(
      collection(db, `groups/${selectedGroup.id}/messages`)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        timestamp: d.data().timestamp as Timestamp
      }));
      // Sort client-side
      docs.sort((a, b) => {
        const dateA = a.timestamp?.toMillis() || 0;
        const dateB = b.timestamp?.toMillis() || 0;
        return dateA - dateB; // chronological
      });
      setMessages(docs.slice(-50));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `groups/${selectedGroup.id}/messages`);
    });

    return () => unsubscribe();
  }, [selectedGroup?.id]);

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setLoading(true);

    try {
      await addDoc(collection(db, 'groups'), {
        name: newGroupName,
        description: newGroupDesc,
        creatorId: user.uid,
        members: [user.uid],
        createdAt: serverTimestamp()
      });
      setIsCreating(false);
      setNewGroupName('');
      setNewGroupDesc('');
    } catch (error) {
      console.error('Error creating group:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedGroup) return;

    try {
      await addDoc(collection(db, `groups/${selectedGroup.id}/messages`), {
        groupId: selectedGroup.id,
        senderId: user.uid,
        senderName: user.displayName,
        text: newMessage,
        timestamp: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const toggleJoinGroup = async (group: any) => {
    const isMember = group.members.includes(user.uid);
    const groupRef = doc(db, 'groups', group.id);
    
    try {
      await updateDoc(groupRef, {
        members: isMember ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
    } catch (error) {
      console.error('Error joining/leaving group:', error);
    }
  };

  if (selectedGroup) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col max-w-4xl mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => setSelectedGroup(null)}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h1 className="text-2xl font-black tracking-tight">{selectedGroup.name}</h1>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">{selectedGroup.members.length} Members</p>
          </div>
        </header>

        <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-4">
              {messages.map((msg) => {
                const isMe = msg.senderId === user.uid;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-2xl ${
                      isMe ? 'bg-lime-400 text-zinc-950 rounded-tr-none' : 'bg-zinc-800 text-white rounded-tl-none'
                    }`}>
                      {!isMe && <p className="text-[10px] font-black uppercase mb-1 opacity-50">{msg.senderName}</p>}
                      <p className="text-sm">{msg.text}</p>
                    </div>
                    <span className="text-[10px] text-zinc-600 mt-1">
                      {msg.timestamp ? format(msg.timestamp.toDate(), 'h:mm a') : '...'}
                    </span>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          <form onSubmit={handleSendMessage} className="p-4 bg-zinc-950 border-t border-zinc-800 flex gap-2">
            <Input 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="bg-zinc-900 border-zinc-800 rounded-xl h-12"
            />
            <Button type="submit" className="bg-lime-400 text-zinc-950 hover:bg-lime-500 h-12 w-12 rounded-xl">
              <Send className="h-5 w-5" />
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
            <Activity className="h-10 w-10 text-lime-400" />
            Groups
          </h1>
          <p className="text-zinc-500">Join a community to stay motivated.</p>
        </div>
        <Button 
          onClick={() => setIsCreating(true)}
          className="bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold rounded-xl gap-2 h-12 px-6"
        >
          <Plus className="h-5 w-5" />
          Create Group
        </Button>
      </header>

      <AnimatePresence>
        {isCreating && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-6">
                <form onSubmit={handleCreateGroup} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-zinc-500">Group Name</label>
                    <Input 
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="e.g. Morning Runners"
                      className="bg-zinc-800 border-zinc-700 rounded-xl h-12"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-zinc-500">Description</label>
                    <Input 
                      value={newGroupDesc}
                      onChange={(e) => setNewGroupDesc(e.target.value)}
                      placeholder="What is this group about?"
                      className="bg-zinc-800 border-zinc-700 rounded-xl h-12"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="ghost" onClick={() => setIsCreating(false)} className="flex-1 rounded-xl">Cancel</Button>
                    <Button type="submit" disabled={loading} className="flex-1 bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold rounded-xl">
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Group'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {groups.map((group) => {
          const isMember = group.members.includes(user.uid);
          return (
            <Card key={group.id} className="bg-zinc-900 border-zinc-800 group hover:border-lime-400/50 transition-all overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-xl font-black tracking-tight">{group.name}</span>
                  <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">
                    <Users className="h-3 w-3 mr-1" />
                    {group.members.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-zinc-500 line-clamp-2 min-h-[40px]">
                  {group.description || "No description provided."}
                </p>
                <div className="flex gap-2">
                  {isMember ? (
                    <>
                      <Button 
                        onClick={() => setSelectedGroup(group)}
                        className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl gap-2"
                      >
                        <MessageSquare className="h-4 w-4" />
                        Chat
                      </Button>
                      <Button 
                        variant="ghost"
                        onClick={() => toggleJoinGroup(group)}
                        className="text-zinc-600 hover:text-red-400 hover:bg-red-400/10 rounded-xl"
                      >
                        Leave
                      </Button>
                    </>
                  ) : (
                    <Button 
                      onClick={() => toggleJoinGroup(group)}
                      className="w-full bg-lime-400 text-zinc-950 hover:bg-lime-500 font-bold rounded-xl"
                    >
                      Join Group
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
