// BloomApp/src/components/NotificationBell.tsx
// Notification bell with unread badge and dropdown

import React, { useState, useEffect } from 'react';
import {
  View, Text, Pressable, Modal, FlatList, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import {
  subscribeToNotifications, markNotificationRead,
} from '../firebase/firestore';
import type { AppNotification } from '../types';
import { formatTimestamp } from '../utils';

export default function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    return subscribeToNotifications(user.uid, setNotifications);
  }, [user?.uid]);

  const unread = notifications.filter(n => !n.read).length;

  const handlePress = async (notif: AppNotification) => {
    if (!notif.read) {
      await markNotificationRead(notif.id);
    }
  };

  const iconForType = (type: string): any => {
    if (type === 'like') return 'heart';
    if (type === 'achievement') return 'trophy';
    return 'chatbubble';
  };

  const colorForType = (type: string): string => {
    if (type === 'like') return THEME.colors.rose;
    if (type === 'achievement') return THEME.colors.amber;
    return THEME.colors.info;
  };

  return (
    <>
      <Pressable style={styles.bell} onPress={() => setOpen(true)}>
        <Ionicons name="notifications-outline" size={20} color={THEME.colors.gray700} />
        {unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.dropdown} onPress={e => e.stopPropagation()}>
            {/* Header */}
            <View style={styles.dropHeader}>
              <Text style={styles.dropTitle}>Notifications</Text>
              <Text style={styles.unreadCount}>{unread} new</Text>
            </View>

            {/* List */}
            <FlatList
              data={notifications}
              keyExtractor={item => item.id}
              style={styles.list}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.notifRow, !item.read && styles.notifRowUnread]}
                  onPress={() => handlePress(item)}
                >
                  <View style={[styles.notifIcon, { backgroundColor: colorForType(item.type) + '20' }]}>
                    <Ionicons name={iconForType(item.type)} size={14} color={colorForType(item.type)} />
                  </View>
                  <View style={styles.notifBody}>
                    <Text style={styles.notifTitle}>{item.title}</Text>
                    <Text style={styles.notifMsg} numberOfLines={2}>{item.message}</Text>
                    <Text style={styles.notifTime}>{formatTimestamp(item.createdAt)}</Text>
                  </View>
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Ionicons name="notifications-off-outline" size={32} color={THEME.colors.gray300} />
                  <Text style={styles.emptyText}>All caught up!</Text>
                </View>
              }
            />

            <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
              <Text style={styles.closeBtnText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: THEME.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.small,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: THEME.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#fff',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 80,
    paddingRight: 16,
  },
  dropdown: {
    width: 300,
    maxHeight: 420,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    ...THEME.shadows.large,
  },
  dropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  dropTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.gray900,
  },
  unreadCount: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.gray400,
    textTransform: 'uppercase',
  },
  list: {
    maxHeight: 300,
  },
  notifRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  notifRowUnread: {
    backgroundColor: THEME.colors.primaryLight + '40',
  },
  notifIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBody: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.gray900,
  },
  notifMsg: {
    fontSize: 11,
    color: THEME.colors.gray500,
    lineHeight: 16,
    marginTop: 1,
  },
  notifTime: {
    fontSize: 10,
    color: THEME.colors.gray400,
    marginTop: 2,
  },
  empty: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 13,
    color: THEME.colors.gray400,
    marginTop: 8,
  },
  closeBtn: {
    padding: 14,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.gray500,
  },
});
