export interface UserData {
  uid: string;
  email: string;
  name: string;
  avatarUrl: string;
  friends: string[];
}

export interface ChatRoom {
  chatRoomId: string;
  members: string[];
  lastMessage: string;
  lastMessageTime: any;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: any;
}