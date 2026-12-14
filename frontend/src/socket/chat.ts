export interface User {
  id: number;
  firstName: string;
  lastName: string;
  countryCode: string;
  contactNo: string;
  profileImage?: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  verification?: string;
  displayName?: string; // name, the current user saved this contact as
}

export interface Chat {
  id: number | string; 
  friendId: number;
  friendName: string;
  friendFirstName: string;
  lastMessage: string;
  lastTimeStamp: string;
  unreadCount: number;
  profileImage: string;
  from: User;
  to: User;
  createdAt: string;
  updatedAt: string;
  status: "SENT" | "DELIVERED" | "READ" | "SENDING"; 
  message: string;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  duration?: number; 
  mediaType?: "image" | "video" | "file" | "document" | ""; 
  isLocal?: boolean; 
  tempId?: string; 
}

export interface Story {
  id: number;
  userId: number;
  contentText?: string;
  contentType: "TEXT" | "IMAGE" | "VIDEO";
  mediaUrl?: string;
  duration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user?: User;
}

export interface FriendList {
  id: number;
  displayName: string;
  userStatus: "ONLINE" | "OFFLINE";
  friendId: number;
  userId: number;
  friend?: User;
  user?: User;
}

export interface WSRequest {
  type: string;
  fromUserId?: number;
  toUserId?: number;
  friendId?: number;
  message?: string;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  duration?: number;
  mediaType?: string; 
  user?: User;
}

export interface WSResponse {
  type: string;
  payload: any;
}