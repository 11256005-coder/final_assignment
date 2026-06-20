import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Platform, Image, ScrollView } from 'react-native';
import { auth, db } from '../config/firebase';
import { signOut, updatePassword } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

export default function SettingsTab() {
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const currentUid = auth.currentUser?.uid;

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') alert(`${title}\n${message}`);
    else Alert.alert(title, message);
  };

  useEffect(() => {
    const loadUserData = async () => {
      if (!currentUid) return;
      const userSnap = await getDoc(doc(db, 'users', currentUid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        setName(data.name || '');
        setAvatarUrl(data.avatarUrl || '');
      }
    };
    loadUserData();
  }, [currentUid]);

  const handleSaveProfile = async () => {
    if (!name.trim() || !currentUid) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', currentUid), {
        name: name.trim(),
        avatarUrl: avatarUrl.trim()
      });
      showAlert('成功', '個人資料更新成功！');
    } catch (err: any) {
      showAlert('錯誤', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      showAlert('提示', '密碼長度至少需要 6 碼！');
      return;
    }
    setLoading(true);
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
        showAlert('成功', '密碼修改成功！');
        setNewPassword('');
      }
    } catch (err: any) {
      showAlert('錯誤', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container}>
      <View style={styles.avatarSection}>
        <Image 
          source={{ uri: avatarUrl || `https://api.dicebear.com/7.x/bottts/fallback.png?seed=${currentUid || 'default'}` }} 
          style={styles.bigAvatar} 
        />
        <Text style={styles.userEmail}>{auth.currentUser?.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>基本資料設定</Text>
        
        <Text style={styles.inputLabel}>用戶暱稱：</Text>
        <TextInput style={styles.input} placeholder="修改您的暱稱" value={name} onChangeText={setName} />
        
        <Text style={styles.inputLabel}>頭像圖片網址 (請在 Chrome 複製圖片位址貼上)：</Text>
        <TextInput 
          style={styles.input} 
          placeholder="https://example.com/image.png" 
          value={avatarUrl} 
          onChangeText={setAvatarUrl} 
          autoCapitalize="none" 
        />
        
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveProfile} disabled={loading}>
          <Text style={styles.btnText}>儲存基本資料</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>安全與密碼修改</Text>
        <Text style={styles.inputLabel}>新密碼：</Text>
        <TextInput style={styles.input} placeholder="輸入新密碼 (至少6位)" value={newPassword} onChangeText={setNewPassword} secureTextEntry autoCapitalize="none" />
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#34C759' }]} onPress={handleChangePassword} disabled={loading}>
          <Text style={styles.btnText}>修改新密碼</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={() => signOut(auth)}>
        <Text style={styles.logoutBtnText}>登出此帳號</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { flex: 1, backgroundColor: '#f0f2f5' },
  container: { padding: 20, paddingBottom: 60, maxWidth: 600, width: '100%', alignSelf: 'center' },
  avatarSection: { alignItems: 'center', marginVertical: 15 },
  bigAvatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#fff', backgroundColor: '#eee' },
  userEmail: { marginTop: 8, color: '#666', fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#1c1c1e', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', paddingBottom: 8 },
  inputLabel: { fontSize: 13, color: '#666', marginBottom: 6, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 8, padding: 12, marginBottom: 15, fontSize: 14, backgroundColor: '#fafafa', width: '100%' },
  primaryBtn: { backgroundColor: '#007AFF', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 5 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  logoutBtn: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#FF3B30', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  logoutBtnText: { color: '#FF3B30', fontWeight: 'bold', fontSize: 14 }
});