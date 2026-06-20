import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, KeyboardAvoidingView, Platform, Image, TouchableOpacity } from 'react-native';
import { auth, db } from '../config/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';

export default function ChatRoomScreen({ route }: any) {
  const { chatRoomId, friendName } = route.params;
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [avatars, setAvatars] = useState<{ [key: string]: string }>({});
  const currentUid = auth.currentUser?.uid;

  useEffect(() => {
    const loadAvatars = async () => {
      const cache: { [key: string]: string } = {};
      try {
        if (currentUid) {
          const mySnap = await getDoc(doc(db, 'users', currentUid));
          if (mySnap.exists()) cache[currentUid] = mySnap.data().avatarUrl;
        }
        const friendUid = chatRoomId.split('_').find((id: string) => id !== currentUid);
        if (friendUid) {
          const fSnap = await getDoc(doc(db, 'users', friendUid));
          if (fSnap.exists()) cache[friendUid] = fSnap.data().avatarUrl;
        }
        setAvatars(cache);
      } catch (e) {
        console.log("載入頭像失敗", e);
      }
    };
    loadAvatars();

    // 💡【已讀核心機制 1】：一進入聊天室，立刻在資料庫標記「我已經看過最後一則訊息了」
    const markAsRead = async () => {
      if (!currentUid) return;
      try {
        await updateDoc(doc(db, 'chatRooms', chatRoomId), {
          lastSeenBy: currentUid // 記錄目前是誰看過了
        });
      } catch (e) {
        console.log("更新已讀失敗:", e);
      }
    };
    markAsRead();

    const q = query(
      collection(db, 'chatRooms', chatRoomId, 'messages'),
      orderBy('timestamp', 'desc')
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    });

    return unsub;
  }, [chatRoomId, currentUid]);

  const handleSend = async () => {
    if (!text.trim() || !currentUid) return;

    const messageData = {
      senderId: currentUid,
      text: text.trim(),
      timestamp: serverTimestamp(),
    };

    setText('');

    await addDoc(collection(db, 'chatRooms', chatRoomId, 'messages'), messageData);

    // 💡【已讀核心機制 2】：發送新訊息時，把最後看過的人(lastSeenBy)也設為自己，這樣對方的未讀紅點才會亮起！
    await updateDoc(doc(db, 'chatRooms', chatRoomId), {
      lastMessage: text.trim(),
      lastMessageTime: serverTimestamp(),
      lastSenderId: currentUid,
      lastSeenBy: currentUid 
    });
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={messages}
        inverted
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 10 }}
        renderItem={({ item }) => {
          const isMe = item.senderId === currentUid;
          const senderAvatar = avatars[item.senderId] || `https://api.dicebear.com/7.x/bottts/fallback.png?seed=${item.senderId}`;

          return (
            <View style={[styles.msgContainer, isMe ? styles.myContainer : styles.otherContainer]}>
              {!isMe && <Image source={{ uri: senderAvatar }} style={styles.chatAvatar} />}
              
              <View style={styles.msgRow}>
                {!isMe && <Text style={styles.timeText}>{formatTime(item.timestamp)}</Text>}
                
                <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                  <Text selectable style={[styles.bubbleText, isMe ? styles.myText : styles.otherText]}>
                    {item.text}
                  </Text>
                </View>

                {isMe && <Text style={styles.timeText}>{formatTime(item.timestamp)}</Text>}
              </View>
            </View>
          );
        }}
      />
      
      <View style={styles.inputContainer}>
        <TextInput 
          style={styles.input} 
          placeholder="請輸入訊息..." 
          value={text} 
          onChangeText={setText}
          multiline={true}
          blurOnSubmit={false}
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Text style={styles.sendButtonText}>發送</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  msgContainer: { flexDirection: 'row', alignItems: 'flex-end', marginVertical: 6, paddingHorizontal: 12 },
  myContainer: { justifyContent: 'flex-end' },
  otherContainer: { justifyContent: 'flex-start' },
  chatAvatar: { width: 36, height: 36, borderRadius: 18, marginRight: 8, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, maxWidth: '70%' },
  myBubble: { backgroundColor: '#007AFF', borderBottomRightRadius: 2 },
  otherBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 2, borderWidth: 1, borderColor: '#E5E5EA' },
  bubbleText: { fontSize: 15, lineHeight: 20 },
  myText: { color: '#fff', ...Platform.select({ web: { whiteSpace: 'pre-wrap' as any } }) },
  otherText: { color: '#1c1c1e', ...Platform.select({ web: { whiteSpace: 'pre-wrap' as any } }) },
  timeText: { color: '#8e8e93', fontSize: 10, marginHorizontal: 4, marginBottom: 2 },
  inputContainer: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#E5E5EA' },
  input: { flex: 1, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginRight: 10, maxHeight: 80, backgroundColor: '#f8f9fa', fontSize: 15 },
  sendButton: { backgroundColor: '#007AFF', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, justifyContent: 'center', alignItems: 'center' },
  sendButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }
});