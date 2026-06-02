// Feature 1: Community Posts + Comments — Global realtime feed

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, MessageCircle, Send, X, Image as ImageIcon,
  CornerDownRight, ChevronDown, ChevronUp, Trash2
} from 'lucide-react';
import {
  collection, query, orderBy, onSnapshot, addDoc, serverTimestamp,
  where, updateDoc, deleteDoc, doc, arrayUnion, arrayRemove,
  getDoc, limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { User } from 'firebase/auth';
import { Lang } from '../i18n';

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = 'general' | 'loneliness' | 'academic' | 'body-image' | 'relationships';

interface Post {
  id: string;
  userId: string;
  username: string;
  authorName?: string;
  authorUid?: string;
  content: string;
  category: Category;
  imageUrl?: string | null;
  createdAt: any;       // serverTimestamp — field name matches Firestore write
  likesCount: number;
  likedBy?: string[];
}

interface Comment {
  commentId: string;
  userId: string;
  username: string;
  comment: string;
  parentId?: string;    // optional — top-level comments omit this
  createdAt: any;
}

const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'general',       label: 'General',       emoji: '💬' },
  { id: 'loneliness',    label: 'Loneliness',    emoji: '🤝' },
  { id: 'academic',      label: 'Academic',      emoji: '📚' },
  { id: 'body-image',    label: 'Body Image',    emoji: '💪' },
  { id: 'relationships', label: 'Relationships', emoji: '❤️' },
];

// ─── Comment Thread ───────────────────────────────────────────────────────────

const CommentThread: React.FC<{ postId: string; user: User }> = ({ postId, user }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);

  useEffect(() => {
    // Subcollection: posts/{postId}/comments — global, no userId filter
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(
      q,
      snapshot => {
        console.log(`[Bloom] comments fetched for post ${postId}:`, snapshot.docs.length);
        setComments(snapshot.docs.map(d => ({ commentId: d.id, ...d.data() } as Comment)));
      },
      err => handleFirestoreError(err, OperationType.LIST, `posts/${postId}/comments`)
    );
    return unsub;
  }, [postId]);

  const addComment = async (parentId?: string) => {
    if (!text.trim()) return;
    await addDoc(collection(db, 'posts', postId, 'comments'), {
      userId: user.uid,
      username: user.displayName || 'Anonymous',
      comment: text.trim(),
      createdAt: serverTimestamp(),
      ...(parentId ? { parentId } : {}),
    });

    // Notify post author (best-effort)
    try {
      const postSnap = await getDoc(doc(db, 'posts', postId));
      if (postSnap.exists() && postSnap.data().userId !== user.uid) {
        await addDoc(collection(db, 'notifications'), {
          userId: postSnap.data().userId,
          type: 'comment',
          title: 'New Comment 💬',
          message: `${user.displayName} commented on your post`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    } catch (_) {}

    setText('');
    setReplyTo(null);
  };

  const topLevel = comments.filter(c => !c.parentId);
  const repliesFor = (id: string) => comments.filter(c => c.parentId === id);

  return (
    <div className="mt-4 pt-4 border-t border-stone-50 space-y-3">
      {topLevel.map(c => (
        <div key={c.commentId}>
          <div className="flex gap-2">
            <div className="w-7 h-7 bg-stone-100 rounded-full flex items-center justify-center text-xs font-bold text-stone-500 shrink-0">
              {(c.username || "U")[0]}
            </div>
            <div className="flex-1">
              <div className="bg-stone-50 px-3 py-2 rounded-2xl rounded-tl-none">
                <p className="text-xs font-bold text-stone-900">{c.username}</p>
                <p className="text-sm text-stone-700">{c.comment}</p>
              </div>
              <button
                onClick={() => setReplyTo(replyTo === c.commentId ? null : c.commentId)}
                className="text-[10px] font-bold text-stone-400 mt-1 ml-1 hover:text-stone-600"
              >
                Reply
              </button>
            </div>
          </div>

          {repliesFor(c.commentId).map(r => (
            <div key={r.commentId} className="flex gap-2 ml-9 mt-2">
              <CornerDownRight size={12} className="text-stone-300 mt-2 shrink-0" />
              <div className="w-6 h-6 bg-stone-100 rounded-full flex items-center justify-center text-[10px] font-bold text-stone-500 shrink-0">
                {(r.username || "U")[0]}
              </div>
              <div className="bg-stone-50 px-3 py-2 rounded-2xl rounded-tl-none flex-1">
                <p className="text-xs font-bold text-stone-900">{r.username}</p>
                <p className="text-sm text-stone-700">{r.comment}</p>
              </div>
            </div>
          ))}

          {replyTo === c.commentId && (
            <div className="ml-9 mt-2 flex gap-2">
              <input
                autoFocus
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addComment(c.commentId)}
                placeholder="Write a reply..."
                className="flex-1 text-sm bg-stone-50 rounded-xl px-3 py-2 border-none focus:ring-1 focus:ring-stone-200 focus:outline-none"
              />
              <button onClick={() => addComment(c.commentId)}
                className="px-3 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold">
                Reply
              </button>
              <button onClick={() => setReplyTo(null)} className="text-stone-400 hover:text-stone-600">
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      ))}

      {!replyTo && (
        <div className="flex gap-2">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addComment()}
            placeholder="Add a comment..."
            className="flex-1 text-sm bg-stone-50 rounded-xl px-3 py-2 border-none focus:ring-1 focus:ring-stone-200 focus:outline-none"
          />
          <button onClick={() => addComment()} className="p-2 bg-stone-900 text-white rounded-xl">
            <Send size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Post Card ────────────────────────────────────────────────────────────────

const PostCard: React.FC<{ post: Post; user: User }> = ({ post, user }) => {
  const [expanded, setExpanded] = useState(false);

  const handleLike = async () => {
    const liked = post.likedBy?.includes(user.uid);
    await updateDoc(doc(db, 'posts', post.id), {
      likesCount: liked ? post.likesCount - 1 : post.likesCount + 1,
      likedBy: liked ? arrayRemove(user.uid) : arrayUnion(user.uid),
    });
    if (!liked && post.userId !== user.uid) {
      await addDoc(collection(db, 'notifications'), {
        userId: post.userId,
        type: 'like',
        title: 'New Like ❤️',
        message: `${user.displayName} liked your post`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleDelete = async () => {
    if (post.userId !== user.uid) return;
    await deleteDoc(doc(db, 'posts', post.id));
  };

  const isLiked = post.likedBy?.includes(user.uid);
  const timeStr = post.createdAt?.toDate
    ? post.createdAt.toDate().toLocaleDateString(undefined, {
        month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      })
    : 'Just now';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white p-5 rounded-3xl border border-stone-100 shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center font-bold text-white text-sm">
            {(post.username || "U")[0].toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-stone-900 text-sm">{post.username}</p>
            <p className="text-[10px] text-stone-400">{timeStr}</p>
          </div>
        </div>
        {post.userId === user.uid && (
          <button onClick={handleDelete} className="p-2 text-stone-300 hover:text-red-400 transition-colors">
            <Trash2 size={15} />
          </button>
        )}
      </div>

      <p className="text-stone-700 text-sm leading-relaxed mb-3">{post.content}</p>

      {post.imageUrl && (
        <div className="mb-3 rounded-2xl overflow-hidden">
          <img src={post.imageUrl} alt="Post" className="w-full max-h-72 object-cover" />
        </div>
      )}

      <div className="flex items-center gap-5 pt-3 border-t border-stone-50">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm font-bold transition-all ${
            isLiked ? 'text-rose-500 scale-110' : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
          {post.likesCount || 0}
        </button>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1.5 text-sm font-bold text-stone-400 hover:text-stone-600 transition-colors"
        >
          <MessageCircle size={16} />
          Comments
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {expanded && <CommentThread postId={post.id} user={user} />}
    </motion.div>
  );
};

// ─── Community Screen ─────────────────────────────────────────────────────────

interface Props { user: User; lang: Lang; }

export const CommunityScreenFull: React.FC<Props> = ({ user }) => {
  const [activeCategory, setActiveCategory] = useState<Category>('general');
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    // GLOBAL feed: filter by category only, order by createdAt desc.
    // No userId filter — all authenticated users see all posts.
    // Single orderBy avoids composite index requirement.
    const q = query(
      collection(db, 'posts'),
      where('category', '==', activeCategory),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(
      q,
      snapshot => {
        console.log(`[Bloom] posts fetched (${activeCategory}):`, snapshot.docs.length, 'realtime update triggered');
        setPosts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post)));
      },
      err => {
        console.error('[Bloom] posts fetch error:', err);
        handleFirestoreError(err, OperationType.LIST, 'posts');
      }
    );

    return unsub;
  }, [activeCategory]);

  const handlePost = async () => {
    if (!newPost.trim() && !selectedImage) return;
    setPosting(true);
    try {
      const docRef = await addDoc(collection(db, 'posts'), {
        userId: user.uid,
        username: user.displayName || 'Anonymous',
        content: newPost.trim(),
        category: activeCategory,
        imageUrl: selectedImage || null,
        createdAt: serverTimestamp(),   // consistent field name used everywhere
        likesCount: 0,
        likedBy: [],
      });
      console.log('[Bloom] post created:', docRef.id);

      // Community broadcast (best-effort)
      await addDoc(collection(db, 'communityNotifications'), {
        authorName: user.displayName,
        category: activeCategory,
        preview: newPost.slice(0, 80),
        createdAt: serverTimestamp(),
      });

      setNewPost('');
      setSelectedImage(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'posts');
    } finally {
      setPosting(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setSelectedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-2xl mx-auto py-4 px-4">
      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-2">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              activeCategory === cat.id
                ? 'bg-stone-900 text-white shadow-md'
                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <span>{cat.emoji}</span> {cat.label}
          </button>
        ))}
      </div>

      {/* Post composer */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-stone-100 mb-5">
        <div className="flex gap-3 mb-3">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
            {(user.displayName || 'U')[0].toUpperCase()}
          </div>
          <textarea
            value={newPost}
            onChange={e => setNewPost(e.target.value)}
            placeholder={`Share something in ${CATEGORIES.find(c => c.id === activeCategory)?.label}...`}
            className="flex-1 bg-stone-50 rounded-2xl p-3 border-none focus:ring-2 focus:ring-stone-200 resize-none text-sm min-h-[80px] focus:outline-none"
          />
        </div>

        {selectedImage && (
          <div className="relative mb-3 rounded-2xl overflow-hidden group">
            <img src={selectedImage} alt="Selected" className="w-full max-h-48 object-cover" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-2 right-2 p-1.5 bg-stone-900/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex justify-between items-center">
          <label className="p-2 bg-stone-50 text-stone-400 rounded-xl cursor-pointer hover:bg-stone-100 transition-colors">
            <ImageIcon size={18} />
            <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
          </label>
          <button
            onClick={handlePost}
            disabled={posting || (!newPost.trim() && !selectedImage)}
            className="px-5 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold disabled:opacity-40 flex items-center gap-2 hover:bg-stone-800 transition-colors"
          >
            {posting ? 'Posting...' : 'Post'} <Send size={14} />
          </button>
        </div>
      </div>

      {/* Posts feed */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {posts.map(post => (
            <PostCard key={post.id} post={post} user={user} />
          ))}
        </AnimatePresence>

        {posts.length === 0 && (
          <div className="text-center py-16 text-stone-400">
            <MessageCircle size={40} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No posts yet</p>
            <p className="text-sm">Be the first to share something!</p>
          </div>
        )}
      </div>
    </div>
  );
};
