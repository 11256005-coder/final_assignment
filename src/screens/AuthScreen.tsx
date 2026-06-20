import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity, Platform, ScrollView } from 'react-native';
import { auth, db } from '../config/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

// 🔒 注入導航功能（接收 navigation prop）
export default function AuthScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(''); // 💡 新增：管理註冊時輸入的頭像網址
  const [isLogin, setIsLogin] = useState(true);

  // 💡 自動判斷：在手機用 Alert，在電腦網頁用內建 alert()
  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      alert(`${title}\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleSubmit = async () => {
    if (!email || !password || (!isLogin && !name)) {
      showAlert('錯誤', '請填寫必要欄位');
      return;
    }
    try {
      if (isLogin) {
        // 1. 登入
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showAlert('成功', '登入成功！');
        navigation.replace('Home'); // 🏃‍♂️ 登入成功後，立刻跳轉到主畫面
      } else {
        // 2. 註冊
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const uid = userCredential.user.uid;
        
        // 💡 如果沒填頭像網址，就留空（系統會自動啟動超萌機器人防呆），如果有填就用使用者的網址
        const finalAvatar = avatarUrl.trim() !== '' ? avatarUrl.trim() : '';

        await setDoc(doc(db, 'users', uid), {
          uid,
          email: email.trim().toLowerCase(),
          name: name.trim(),
          avatarUrl: finalAvatar,
          friends: [],
        });
        showAlert('成功', '註冊成功！');
        navigation.replace('Home'); // 🏃‍♂️ 註冊成功後，立刻跳轉到主畫面
      }
    } catch (error: any) {
      // 💡 當 Firebase 報錯（例如密碼太短、信箱重複）時，能正確在網頁上跳出中文提示
      let errorMsg = error.message;
      if (error.code === 'auth/weak-password') errorMsg = '密碼長度太短，必須至少要 6 位數以上！';
      if (error.code === 'auth/email-already-in-use') errorMsg = '這個 Email 帳號已經被註冊過囉！';
      if (error.code === 'auth/invalid-email') errorMsg = 'Email 格式不正確！';
      if (error.code === 'auth/invalid-credential') errorMsg = '帳號或密碼輸入錯誤！';

      showAlert('身分驗證失敗', errorMsg);
    }
  };

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{isLogin ? '歡迎登入' : '註冊新帳號'}</Text>
      
      {!isLogin && (
        <>
          <Text style={styles.label}>暱稱（必填）：</Text>
          <TextInput style={styles.input} placeholder="請輸入您的姓名或暱稱" value={name} onChangeText={setName} />
          
          <Text style={styles.label}>頭像網址（選填，可至 Chrome 複製圖片位址）：</Text>
          <TextInput 
            style={styles.input} 
            placeholder="https://example.com/avatar.png (留空享專屬機器人)" 
            value={avatarUrl} 
            onChangeText={setAvatarUrl} 
            autoCapitalize="none"
          />
        </>
      )}
      
      <Text style={styles.label}>Email 帳號：</Text>
      <TextInput style={styles.input} placeholder="請輸入 Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      
      <Text style={styles.label}>密碼：</Text>
      <TextInput style={styles.input} placeholder="請輸入密碼" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
      
      <View style={styles.btnWrapper}>
        <Button title={isLogin ? '登入' : '註冊帳號'} onPress={handleSubmit} />
      </View>
      
      <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
        <Text style={styles.switchText}>
          {isLogin ? '沒有帳號？前往註冊' : '已有帳號？前往登入'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { flex: 1, backgroundColor: '#fff' },
  container: { justifyContent: 'center', padding: 20, paddingVertical: 40, maxWidth: 400, alignSelf: 'center', width: '100%' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 25, textAlign: 'center', color: '#1c1c1e' },
  label: { fontSize: 13, color: '#666', marginBottom: 5, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, marginBottom: 18, borderRadius: 8, fontSize: 15, backgroundColor: '#fafafa' },
  btnWrapper: { marginTop: 10, borderRadius: 8, overflow: 'hidden' },
  switchText: { marginTop: 20, color: '#007AFF', textAlign: 'center', fontWeight: '500', fontSize: 14 },
});