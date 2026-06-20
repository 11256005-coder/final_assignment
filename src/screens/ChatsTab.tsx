import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { auth, db } from '../config/firebase';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';

export default function ChatsTab({ navigation }: any) {
  const [chatRooms, setChatRooms] = useState<any[]>([]);
  const currentUid = auth.currentUser?.uid;

  useEffect(() => {
    if (!currentUid) return;

    console.log("當前登入 UID:", currentUid);

    const q = query(
      collection(db, 'chatRooms'),
      where('members', 'array-contains', currentUid)
    );

    const unsub = onSnapshot(q, async (snapshot) => {
      try {
        console.log("成功監聽到聊天室，數量為:", snapshot.docs.length);
        
        const roomsPromises = snapshot.docs.map(async (roomDoc) => {
          const data = roomDoc.data();
          const friendUid = data.members?.find((id: string) => id !== currentUid);
          
          let name = '未知用戶';
          let avatar = `https://api.dicebear.com/7.x/bottts/fallback.png?seed=${friendUid || 'default'}`;

          if (friendUid) {
            const friendSnap = await getDoc(doc(db, 'users', friendUid));
            if (friendSnap.exists()) {
              const friendInfo = friendSnap.data();
              name = friendInfo?.name || '用戶';
              
              // 終極防呆頭像過濾
              const rawAvatar = friendInfo?.avatarUrl || '';
              if (rawAvatar && rawAvatar.includes('http')) {
                avatar = rawAvatar;
              } else {
                avatar = `https://api.dicebear.com/7.x/bottts/fallback.png?seed=${encodeURIComponent(name)}`;
              }
            }
          }

          // 💡【已讀核心判斷】：
          // 條件A：最後一則訊息存在
          // 條件B：最後發訊息的人「不是」我自己
          // 條件C：最後看過這個房間的人「不是」我自己
          // 同時符合以上三點，才代表這是一則我「從未點開過」的新訊息，才亮紅點！
          const isUnread = data.lastMessage && data.lastSenderId !== currentUid && data.lastSeenBy !== currentUid;

          return {
            id: roomDoc.id,
            friendName: name,
            friendAvatar: avatar,
            lastMessage: data.lastMessage || '點擊開始聊天...',
            lastMessageTime: data.lastMessageTime,
            isUnread: isUnread
          };
        });

        const roomsData = await Promise.all(roomsPromises);
        
        // 按照時間排序
        roomsData.sort((a, b) => {
          const t1 = a.lastMessageTime?.toDate ? a.lastMessageTime.toDate() : new Date(a.lastMessageTime || 0);
          const t2 = b.lastMessageTime?.toDate ? b.lastMessageTime.toDate() : new Date(b.lastMessageTime || 0);
          return t2 - t1;
        });

        setChatRooms(roomsData);
      } catch (err) {
        console.log("處理聊天列表資料時發生錯誤:", err);
      }
    }, (error) => {
      console.log("對話監聽錯誤:", error);
    });

    return unsub;
  }, [currentUid]);

  const formatLastTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  return (
    <View style={styles.container}>
      {chatRooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>還沒有任何聊天對話喔，快去好友名單點擊聊天吧！</Text>
        </View>
      ) : (
        <FlatList
          data={chatRooms}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.roomItem}
              onPress={() => navigation.navigate('ChatRoom', { chatRoomId: item.id, friendName: item.friendName })}
            >
              <Image source={{ uri: item.friendAvatar }} style={styles.avatar} />
              
              <View style={styles.middleColumn}>
                <Text style={styles.name}>{item.friendName}</Text>
                <Text style={[styles.lastMsg, item.isUnread && styles.unreadText]} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
              </View>
              
              <View style={styles.rightColumn}>
                <Text style={styles.time}>{formatLastTime(item.lastMessageTime)}</Text>
                {/* 💡 當 item.isUnread 為 true 才會出現紅點，只要一進聊天室已讀，這裡就會即時感應並消失 */}
                {item.isUnread && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>1</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { color: '#8e8e93', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  roomItem: { flexDirection: 'row', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  avatar: { width: 52, height: 52, borderRadius: 26, marginRight: 15, borderWidth: 1, borderColor: '#E5E5EA', backgroundColor: '#fff' },
  middleColumn: { flex: 1, justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1c1c1e', marginBottom: 4 },
  lastMsg: { color: '#8e8e93', fontSize: 14 },
  unreadText: { color: '#000000', fontWeight: 'bold' },
  rightColumn: { alignItems: 'flex-end', justifyContent: 'center', minWidth: 60 },
  time: { color: '#aeaeae', fontSize: 12, marginBottom: 5 },
  badge: { 
    backgroundColor: '#FF3B30', 
    borderRadius: 10, 
    minWidth: 18, 
    height: 18, 
    justifyContent: 'center', 
    alignItems: 'center',
    paddingHorizontal: 5
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' }
});