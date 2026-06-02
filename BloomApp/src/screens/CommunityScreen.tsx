// BloomApp/src/screens/CommunityScreen.tsx
// Global community feed with category filter, posts, likes, and threaded comments

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable, Modal,
  StyleSheet, ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { CATEGORIES } from '../constants';
import { formatTimestamp } from '../utils';
import {
  subscribeToPostsByCategory, createPost, likePost, deletePost,
  subscribeToComments, addComment,
  sendLikeNotification, sendCommentNotification,
} from '../firebase/firestore';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import type { Post, Comment, Category } from '../types';

// ─── Comment Thread ───────────────────────────────────────────────────────────

function CommentThread({ postId, userId, username }: { postId: string; userId: string; username: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return subscribeToComments(postId, setComments);
  }, [postId]);

  const handleAddComment = async (parentId?: string) => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await addComment(postId, userId, username, text.trim(), parentId);
      // Best-effort notification to post author
      try {
        const snap = await getDoc(doc(db, 'posts', postId));
        if (snap.exists() && snap.data().userId !== userId) {
          await sendCommentNotification(snap.data().userId, username);
        }
      } catch (_) {}
      setText('');
      setReplyTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  const topLevel = comments.filter(c => !c.parentId);
  const repliesFor = (id: string) => comments.filter(c => c.parentId === id);

  return (
    <View style={cs.thread}>
      {topLevel.map(c => (
        <View key={c.commentId}>
          <View style={cs.commentRow}>
            <View style={cs.avatarSm}>
              <Text style={cs.avatarSmText}>{(c.username || 'U')[0].toUpperCase()}</Text>
            </View>
            <View style={cs.commentBubble}>
              <Text style={cs.commentAuthor}>{c.username}</Text>
              <Text style={cs.commentText}>{c.comment}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => setReplyTo(replyTo === c.commentId ? null : c.commentId)}
            style={{ marginLeft: 38, marginTop: 2, marginBottom: 4 }}
          >
            <Text style={cs.replyLink}>Reply</Text>
          </Pressable>

          {/* Replies */}
          {repliesFor(c.commentId).map(r => (
            <View key={r.commentId} style={cs.replyRow}>
              <Ionicons name="return-down-forward-outline" size={12} color={THEME.colors.gray300} />
              <View style={cs.avatarXs}>
                <Text style={cs.avatarXsText}>{(r.username || 'U')[0].toUpperCase()}</Text>
              </View>
              <View style={cs.commentBubble}>
                <Text style={cs.commentAuthor}>{r.username}</Text>
                <Text style={cs.commentText}>{r.comment}</Text>
              </View>
            </View>
          ))}

          {/* Reply input */}
          {replyTo === c.commentId && (
            <View style={cs.replyInput}>
              <TextInput
                style={cs.inputField}
                placeholder="Write a reply..."
                placeholderTextColor={THEME.colors.gray400}
                value={text}
                onChangeText={setText}
              />
              <Pressable onPress={() => handleAddComment(c.commentId)} style={cs.sendBtn} disabled={submitting}>
                <Ionicons name="send" size={14} color="#fff" />
              </Pressable>
            </View>
          )}
        </View>
      ))}

      {/* Top-level comment input */}
      {!replyTo && (
        <View style={cs.commentInput}>
          <TextInput
            style={cs.inputField}
            placeholder="Add a comment..."
            placeholderTextColor={THEME.colors.gray400}
            value={text}
            onChangeText={setText}
          />
          <Pressable onPress={() => handleAddComment()} style={cs.sendBtn} disabled={submitting}>
            <Ionicons name="send" size={14} color="#fff" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────

function PostCard({ post, userId, username }: { post: Post; userId: string; username: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLiked = post.likedBy?.includes(userId);

  const handleLike = async () => {
    await likePost(post.id, userId, post.likesCount, post.likedBy ?? []);
    if (!isLiked && post.userId !== userId) {
      try { await sendLikeNotification(post.userId, username); } catch (_) {}
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Post', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePost(post.id) },
    ]);
  };

  return (
    <View style={ps.card}>
      {/* Author row */}
      <View style={ps.authorRow}>
        <View style={ps.avatar}>
          <Text style={ps.avatarText}>{(post.username || 'U')[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ps.authorName}>{post.username}</Text>
          <Text style={ps.timestamp}>{formatTimestamp(post.createdAt)}</Text>
        </View>
        {post.userId === userId && (
          <Pressable onPress={handleDelete} style={ps.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={THEME.colors.gray300} />
          </Pressable>
        )}
      </View>

      <Text style={ps.content}>{post.content}</Text>

      {/* Actions */}
      <View style={ps.actions}>
        <Pressable style={ps.actionBtn} onPress={handleLike}>
          <Ionicons
            name={isLiked ? 'heart' : 'heart-outline'}
            size={16}
            color={isLiked ? THEME.colors.rose : THEME.colors.gray400}
          />
          <Text style={[ps.actionText, isLiked && { color: THEME.colors.rose }]}>
            {post.likesCount ?? 0}
          </Text>
        </Pressable>
        <Pressable style={ps.actionBtn} onPress={() => setExpanded(e => !e)}>
          <Ionicons name="chatbubble-outline" size={16} color={THEME.colors.gray400} />
          <Text style={ps.actionText}>Comments</Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={12} color={THEME.colors.gray400} />
        </Pressable>
      </View>

      {expanded && (
        <CommentThread postId={post.id} userId={userId} username={username} />
      )}
    </View>
  );
}

// ─── Community Screen ─────────────────────────────────────────────────────────

export default function CommunityScreen() {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState<Category>('general');
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToPostsByCategory(activeCategory, (data) => {
      setPosts(data);
      setLoading(false);
    });
    return unsub;
  }, [activeCategory]);

  const handlePost = async () => {
    if (!newPost.trim() || !user) return;
    setPosting(true);
    try {
      await createPost(user.uid, user.displayName ?? 'Anonymous', newPost.trim(), activeCategory);
      setNewPost('');
    } finally {
      setPosting(false);
    }
  };

  if (!user) return null;

  return (
    <SafeAreaView style={ss.safe}>
      {/* Category pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={ss.pillsRow}
      >
        {CATEGORIES.map(cat => (
          <Pressable
            key={cat.id}
            onPress={() => setActiveCategory(cat.id)}
            style={[ss.pill, activeCategory === cat.id && ss.pillActive]}
          >
            <Text style={ss.pillEmoji}>{cat.emoji}</Text>
            <Text style={[ss.pillLabel, activeCategory === cat.id && ss.pillLabelActive]}>
              {cat.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Post composer */}
      <View style={ss.composer}>
        <View style={ss.composerAvatar}>
          <Text style={ss.composerAvatarText}>{(user.displayName || 'U')[0].toUpperCase()}</Text>
        </View>
        <TextInput
          style={ss.composerInput}
          placeholder={`Share something in ${CATEGORIES.find(c => c.id === activeCategory)?.label}...`}
          placeholderTextColor={THEME.colors.gray400}
          value={newPost}
          onChangeText={setNewPost}
          multiline
          numberOfLines={3}
        />
        <Pressable
          style={[ss.postBtn, (!newPost.trim() || posting) && ss.postBtnDisabled]}
          onPress={handlePost}
          disabled={!newPost.trim() || posting}
        >
          {posting
            ? <ActivityIndicator size="small" color="#fff" />
            : <Ionicons name="send" size={16} color="#fff" />
          }
        </Pressable>
      </View>

      {/* Posts */}
      {loading ? (
        <View style={ss.center}>
          <ActivityIndicator color={THEME.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              userId={user.uid}
              username={user.displayName ?? 'Anonymous'}
            />
          )}
          contentContainerStyle={ss.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={ss.empty}>
              <Ionicons name="chatbubbles-outline" size={40} color={THEME.colors.gray300} />
              <Text style={ss.emptyTitle}>No posts yet</Text>
              <Text style={ss.emptySubtitle}>Be the first to share something!</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

// ─── Comment Thread Styles ────────────────────────────────────────────────────
const cs = StyleSheet.create({
  thread: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: THEME.colors.borderLight },
  commentRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  avatarSm: { width: 28, height: 28, borderRadius: 14, backgroundColor: THEME.colors.gray200, alignItems: 'center', justifyContent: 'center' },
  avatarSmText: { fontSize: 11, fontWeight: '700', color: THEME.colors.gray600 },
  avatarXs: { width: 22, height: 22, borderRadius: 11, backgroundColor: THEME.colors.gray200, alignItems: 'center', justifyContent: 'center' },
  avatarXsText: { fontSize: 9, fontWeight: '700', color: THEME.colors.gray600 },
  commentBubble: { flex: 1, backgroundColor: THEME.colors.gray50, borderRadius: 12, padding: 8 },
  commentAuthor: { fontSize: 11, fontWeight: '700', color: THEME.colors.gray900 },
  commentText: { fontSize: 13, color: THEME.colors.gray700, lineHeight: 18 },
  replyLink: { fontSize: 11, fontWeight: '700', color: THEME.colors.gray400 },
  replyRow: { flexDirection: 'row', gap: 4, alignItems: 'flex-start', marginLeft: 32, marginBottom: 6 },
  replyInput: { flexDirection: 'row', gap: 8, marginLeft: 32, marginTop: 4, marginBottom: 4 },
  commentInput: { flexDirection: 'row', gap: 8, marginTop: 8 },
  inputField: { flex: 1, backgroundColor: THEME.colors.gray100, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: THEME.colors.gray800 },
  sendBtn: { width: 36, height: 36, backgroundColor: THEME.colors.gray900, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});

// ─── Post Card Styles ─────────────────────────────────────────────────────────
const ps = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, padding: 16, marginBottom: 12, ...THEME.shadows.small },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: THEME.colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  authorName: { fontSize: 13, fontWeight: '600', color: THEME.colors.gray900 },
  timestamp: { fontSize: 10, color: THEME.colors.gray400 },
  deleteBtn: { padding: 6 },
  content: { fontSize: 14, color: THEME.colors.gray700, lineHeight: 20, marginBottom: 12 },
  actions: { flexDirection: 'row', gap: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: THEME.colors.borderLight },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 13, fontWeight: '600', color: THEME.colors.gray400 },
});

// ─── Screen Styles ────────────────────────────────────────────────────────────
const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  pillsRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: THEME.borderRadius.pill, backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border },
  pillActive: { backgroundColor: THEME.colors.gray900, borderColor: THEME.colors.gray900 },
  pillEmoji: { fontSize: 14 },
  pillLabel: { fontSize: 13, fontWeight: '600', color: THEME.colors.gray600 },
  pillLabelActive: { color: '#fff' },

  composer: { flexDirection: 'row', gap: 10, padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  composerAvatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: THEME.colors.primary, alignItems: 'center', justifyContent: 'center' },
  composerAvatarText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  composerInput: { flex: 1, backgroundColor: THEME.colors.gray100, borderRadius: 16, padding: 10, fontSize: 13, color: THEME.colors.gray800, maxHeight: 100 },
  postBtn: { width: 40, height: 40, backgroundColor: THEME.colors.gray900, borderRadius: 12, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  postBtnDisabled: { opacity: 0.4 },

  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  empty: { alignItems: 'center', paddingVertical: 64 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: THEME.colors.gray500, marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: THEME.colors.gray400 },
});
