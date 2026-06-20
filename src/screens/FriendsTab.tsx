import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, Alert, TouchableOpacity, Image, Platform } from 'react-native';
import { auth, db } from '../config/firebase';
import { doc, onSnapshot, collection, query, where, getDocs, updateDoc, arrayUnion, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

export default function FriendsTab({ navigation }: any) {
  const [searchEmail, setSearchEmail] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const currentUid = auth.currentUser?.uid;

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') alert(`${title}\n${message}`);
    else Alert.alert(title, message);
  };

  useEffect(() => {
    if (!currentUid) return;
    const unsub = onSnapshot(doc(db, 'users', currentUid), async (snapshot) => {
      if (snapshot.exists()) {
        const friendsUids = snapshot.data().friends || [];
        const friendsData: any[] = [];
        
        for (const uid of friendsUids) {
          const userSnap = await getDoc(doc(db, 'users', uid));
          if (userSnap.exists()) {
            friendsData.push({ uid, ...userSnap.data() });
          }
        }
        setFriends(friendsData);
      }
    });
    return unsub;
  }, [currentUid]);

  const handleAddFriend = async () => {
    if (!searchEmail.trim() || !currentUid) return;
    if (searchEmail.trim() === auth.currentUser?.email) {
      showAlert('提示', '不能加自己為好友');
      return;
    }

    try {
      const q = query(collection(db, 'users'), where('email', '==', searchEmail.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        showAlert('提示', '找不到該用戶');
        return;
      }

      const targetUser = querySnapshot.docs[0].data();
      const targetUid = targetUser.uid;

      await updateDoc(doc(db, 'users', currentUid), { friends: arrayUnion(targetUid) });
      await updateDoc(doc(db, 'users', targetUid), { friends: arrayUnion(currentUid) });

      const chatRoomId = currentUid < targetUid ? `${currentUid}_${targetUid}` : `${targetUid}_${currentUid}`;
      
      await setDoc(doc(db, 'chatRooms', chatRoomId), {
        chatRoomId,
        members: [currentUid, targetUid],
        lastMessage: '我們已經成為好友了，開始聊天吧！',
        lastMessageTime: serverTimestamp(),
      }, { merge: true });

      showAlert('成功', '已互相加為好友！');
      setSearchEmail('');
    } catch (e: any) {
      showAlert('錯誤', e.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput style={styles.input} placeholder="輸入好友 Email" value={searchEmail} onChangeText={setSearchEmail} autoCapitalize="none" />
        <Button title="新增" onPress={handleAddFriend} />
      </View>
      <FlatList
        data={friends}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => {
          const fallbackAvatar = `https://api.dicebear.com/7.x/bottts/fallback.png?seed=${item.uid}`;
          return (
            <TouchableOpacity 
              style={styles.friendItem} 
              onPress={() => {
                const roomId = currentUid! < item.uid ? `${currentUid}_${item.uid}` : `${item.uid}_${currentUid}`;
                navigation.navigate('ChatRoom', { chatRoomId: roomId, friendName: item.name || '好友' });
              }}
            >
              <Image source={{ uri: item.avatarUrl || fallbackAvatar }} style={styles.avatar} />
              <View>
                <Text style={styles.name}>{item.name || '用戶'}</Text>
                <Text style={styles.email}>{item.email}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#fff' },
  searchRow: { flexDirection: 'row', marginBottom: 15 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', marginRight: 10, padding: 8, borderRadius: 5 },
  friendItem: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 15, backgroundColor: '#eee' },
  name: { fontSize: 16, fontWeight: 'bold' },
  email: { color: '#666', fontSize: 12 }
});