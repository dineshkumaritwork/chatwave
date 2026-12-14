package socket;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import entity.Chat;
import entity.FriendList;
import entity.Status;
import entity.User;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import javax.websocket.Session;
import org.hibernate.Criteria;
import org.hibernate.Transaction;
import org.hibernate.criterion.Criterion;
import org.hibernate.criterion.Order;
import org.hibernate.criterion.Restrictions;
import util.HibernateUtil;

public class ChatService {

    private static final ConcurrentHashMap<Integer, Session> SESSIONS = new ConcurrentHashMap<>();
    private static final Gson GSON = new GsonBuilder()
            .setDateFormat("yyyy-MM-dd'T'HH:mm:ss")
            .create();
    /** Public base URL (no "/ChatWave"); configured via chatwave.public.base.url, see util.AppConfig. */
    public static final String URL = util.AppConfig.publicBaseUrl();

    public static void register(int userId, Session session) {
        SESSIONS.put(userId, session);
        System.out.println("✅ User " + userId + " registered");
    }

    public static void unregister(int userId) {
        SESSIONS.remove(userId);
        System.out.println("❌ User " + userId + " unregistered");
    }

    /**
     * Returns true if the user has an active, open WebSocket session.
     * Used to decide whether a live push to the user can succeed.
     */
    public static boolean isUserOnline(int userId) {
        Session ws = SESSIONS.get(userId);
        return ws != null && ws.isOpen();
    }

    public static void sendToUser(int userId, Object payload) {
        Session ws = SESSIONS.get(userId);
        if (ws != null && ws.isOpen()) {
            try {
                String json = GSON.toJson(payload);
                System.out.println("📤 Sending to user " + userId + ": " + json.substring(0, Math.min(200, json.length())));
                ws.getBasicRemote().sendText(json);
            } catch (IOException e) {
                e.printStackTrace();
            }
        } else {
            System.out.println("User " + userId + " session not found or closed");
        }
    }

    // FIXED: Much better null checking and error handling
    public static List<Map<String, Object>> getFriendChatsForUser(int userId) {
        org.hibernate.Session session = HibernateUtil.getSessionFactory().openSession();
        try {
            Criteria friendListCriteria = session.createCriteria(FriendList.class);
            friendListCriteria.add(Restrictions.eq("userId.id", userId));
            friendListCriteria.add(Restrictions.eq("userStatus", Status.ACTIVE));
            List<FriendList> friendList = friendListCriteria.list();

            System.out.println("Found " + friendList.size() + " friends for user " + userId);

            Map<Integer, Map<String, Object>> chatMap = new LinkedHashMap<>();
            
            for (FriendList fl : friendList) {
                try {
                    // CRITICAL FIX: Skip if friend is null
                    User myFriend = fl.getFriendId();
                    if (myFriend == null) {
                        System.err.println("⚠️ Skipping null friend for user " + userId);
                        continue;
                    }
                    
                    Criteria chatCriteria = session.createCriteria(Chat.class);
                    Criterion sent = Restrictions.and(
                        Restrictions.eq("from.id", userId),
                        Restrictions.eq("to.id", myFriend.getId())
                    );
                    Criterion received = Restrictions.and(
                        Restrictions.eq("from.id", myFriend.getId()),
                        Restrictions.eq("to.id", userId)
                    );
                    chatCriteria.add(Restrictions.or(sent, received));
                    chatCriteria.addOrder(Order.desc("updatedAt"));

                    List<Chat> chats = chatCriteria.list();

                    if (!chats.isEmpty()) {
                        Chat lastChat = chats.get(0);
                        
                        // CRITICAL FIX: Skip if from or to is null
                        if (lastChat.getFrom() == null || lastChat.getTo() == null) {
                            System.err.println("⚠️ Skipping chat " + lastChat.getId() + " with null users");
                            continue;
                        }
                        
                        int unread = 0;
                        for (Chat c : chats) {
                            if (c.getFrom() != null && c.getTo() != null &&
                                c.getFrom().getId() == myFriend.getId() &&
                                c.getTo().getId() == userId &&
                                c.getStatus() != null && c.getStatus().equals(Status.DELIVERED)) {
                                unread++;
                            }
                        }

                        Map<String, Object> chatSummary = new HashMap<>();
                        chatSummary.put("friendId", myFriend.getId());
                        chatSummary.put("friendFirstName", safeString(myFriend.getFirstName()));
                        chatSummary.put("friendName", 
                            safeString(myFriend.getFirstName()) + " " + safeString(myFriend.getLastName()));
                        
                        // Handle media messages in last message display
                        String displayMessage = lastChat.getMessage();
                        if ((displayMessage == null || displayMessage.trim().isEmpty()) && 
                            lastChat.getMediaUrl() != null && !lastChat.getMediaUrl().trim().isEmpty()) {
                            
                            String mediaType = safeString(lastChat.getMediaType()).toLowerCase();
                            if ("image".equals(mediaType)) {
                                displayMessage = "Photo";
                            } else if ("video".equals(mediaType)) {
                                displayMessage = "Video";
                            } else if ("file".equals(mediaType) || "document".equals(mediaType)) {
                                displayMessage = "" + safeString(lastChat.getFileName());
                            } else {
                                displayMessage = "Media";
                            }
                        }
                        chatSummary.put("lastMessage", safeString(displayMessage));
                        
                        chatSummary.put("lastTimeStamp", lastChat.getUpdatedAt() != null ? lastChat.getUpdatedAt() : new Date());
                        chatSummary.put("unreadCount", unread);
                        
                        String profileUrl = ProfileService.getProfileUrl(myFriend.getId());
                        chatSummary.put("profileImage", profileUrl);
                        
                        chatSummary.put("mediaUrl", MediaService.toFullUrl(safeString(lastChat.getMediaUrl())));
                        chatSummary.put("fileName", safeString(lastChat.getFileName()));
                        chatSummary.put("from", serializeUser(lastChat.getFrom()));
                        chatSummary.put("to", serializeUser(lastChat.getTo()));
                        
                        chatMap.put(myFriend.getId(), chatSummary);
                    }
                } catch (Exception e) {
                    System.err.println("❌ Error processing friend: " + e.getMessage());
                    e.printStackTrace();
                    // Continue with next friend
                }
            }

            System.out.println("✅ Returning " + chatMap.size() + " chat summaries");
            return new ArrayList<>(chatMap.values());
        } catch (Exception e) {
            System.err.println("❌ Error in getFriendChatsForUser: " + e.getMessage());
            e.printStackTrace();
            return new ArrayList<>();
        } finally {
            session.close();
        }
    }

    public static Map<String, Object> friendListEnvelope(List<Map<String, Object>> list) {
        Map<String, Object> envelope = new HashMap<>();
        envelope.put("type", "friend_list");
        envelope.put("payload", list);
        return envelope;
    }

    // FIXED: Better null handling in chat history
    public static List<Map<String, Object>> getChatHistory(int userId, int friendId) {
        org.hibernate.Session session = HibernateUtil.getSessionFactory().openSession();
        try {
            Criteria c = session.createCriteria(Chat.class);
            c.add(Restrictions.or(
                Restrictions.and(
                    Restrictions.eq("from.id", userId),
                    Restrictions.eq("to.id", friendId)
                ),
                Restrictions.and(
                    Restrictions.eq("from.id", friendId),
                    Restrictions.eq("to.id", userId)
                )
            ));
            c.addOrder(Order.desc("createdAt"));
            List<Chat> chats = c.list();

            System.out.println("Found " + chats.size() + " messages between " + userId + " and " + friendId);

            // Mark messages as read
            Transaction tr = session.beginTransaction();
            for (Chat chat : chats) {
                if (chat.getFrom() != null && chat.getTo() != null &&
                    chat.getFrom().getId() == friendId &&
                    chat.getTo().getId() == userId &&
                    chat.getStatus() != null && chat.getStatus().equals(Status.DELIVERED)) {
                    chat.setStatus(Status.READ);
                    session.update(chat);
                }
            }
            tr.commit();

            List<Map<String, Object>> serializedChats = new ArrayList<>();
            for (Chat chat : chats) {
                try {
                    // CRITICAL: Skip if users are null
                    if (chat.getFrom() == null || chat.getTo() == null) {
                        System.err.println("Skipping chat " + chat.getId() + " with null users");
                        continue;
                    }
                    
                   
                    String message = safeString(chat.getMessage());
                    String mediaUrl = safeString(chat.getMediaUrl());
                    
                    if (message.isEmpty() && mediaUrl.isEmpty()) {
                        System.err.println("Skipping empty chat " + chat.getId());
                        continue;
                    }
                    
                    Map<String, Object> chatData = new HashMap<>();
                    chatData.put("id", chat.getId());
                    chatData.put("message", message);
                    chatData.put("mediaUrl", MediaService.toFullUrl(mediaUrl));
                    chatData.put("fileName", safeString(chat.getFileName()));
                    
                    // FIXED: Better file size handling
                    Long fileSize = chat.getFileSize();
                    chatData.put("fileSize", fileSize != null ? fileSize : 0L);
                    
                    chatData.put("duration", chat.getDuration() != null ? chat.getDuration() : 0);
                    chatData.put("mediaType", safeString(chat.getMediaType()));
                    chatData.put("status", chat.getStatus() != null ? chat.getStatus().toString() : "DELIVERED");
                    chatData.put("createdAt", chat.getCreatedAt() != null ? chat.getCreatedAt() : new Date());
                    chatData.put("updatedAt", chat.getUpdatedAt() != null ? chat.getUpdatedAt() : new Date());
                    chatData.put("from", serializeUser(chat.getFrom()));
                    chatData.put("to", serializeUser(chat.getTo()));
                    
                    serializedChats.add(chatData);
                } catch (Exception e) {
                    System.err.println("❌ Error serializing chat " + chat.getId() + ": " + e.getMessage());
                    // Continue with next message
                }
            }

            return serializedChats;
        } catch (Exception e) {
            System.err.println("❌ Error in getChatHistory: " + e.getMessage());
            e.printStackTrace();
            return new ArrayList<>();
        } finally {
            session.close();
        }
    }

    public static Map<String, Object> singleChatEnvelope(List<Map<String, Object>> chats) {
        Map<String, Object> envelope = new HashMap<>();
        envelope.put("type", "single_chat");
        envelope.put("payload", chats);
        return envelope;
    }

    public static void sendSingleChatData(int userId, int friendId) {
        List<Map<String, Object>> chatHistory = getChatHistory(userId, friendId);
        Map<String, Object> envelope = singleChatEnvelope(chatHistory);
        sendToUser(userId, envelope);
        
        sendToUser(userId, friendListEnvelope(getFriendChatsForUser(userId)));

       
        if (isUserOnline(friendId)) {
            sendToUser(friendId, friendListEnvelope(getFriendChatsForUser(friendId)));
        }
    }

    public static void saveAndSendMessage(int fromUserId, int toUserId, String message,
                                         String mediaUrl, String fileName, Long fileSize, 
                                         Integer duration, String mediaType) {
        org.hibernate.Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        
        try {
            tr = s.beginTransaction();
            
            User fromUser = (User) s.get(User.class, fromUserId);
            User toUser = (User) s.get(User.class, toUserId);

            if (fromUser == null || toUser == null) {
                System.err.println("❌ User not found: from=" + fromUserId + ", to=" + toUserId);
                if (tr != null) tr.rollback();
                return;
            }

            System.out.println("✅ Users found: " + fromUser.getFirstName() + " -> " + toUser.getFirstName());

            ensureFriendship(s, fromUser, toUser);

            String chatMessage = safeString(message);
            String chatMediaUrl = safeString(mediaUrl);
            
            if (chatMessage.isEmpty() && chatMediaUrl.isEmpty()) {
                System.err.println("❌ Cannot save empty message");
                if (tr != null) tr.rollback();
                return;
            }

            Chat chat = new Chat();
            chat.setFrom(fromUser);
            chat.setTo(toUser);
            chat.setMessage(chatMessage);
            chat.setMediaUrl(chatMediaUrl);
            chat.setFileName(safeString(fileName));
            chat.setFileSize(fileSize != null ? fileSize : 0L);
            chat.setDuration(duration != null ? duration : 0);
            chat.setMediaType(safeString(mediaType));
            chat.setCreatedAt(new Date());
            chat.setUpdatedAt(new Date());
            chat.setStatus(Status.DELIVERED);

            s.save(chat);
            s.flush();
            
            tr.commit();

            System.out.println("✅ Message saved: ID=" + chat.getId());
            if (!chatMediaUrl.isEmpty()) {
                System.out.println("   📎 Media: " + chatMediaUrl + " (Type: " + mediaType + ")");
            }

            // Serialize chat with full data
            Map<String, Object> chatData = new HashMap<>();
            chatData.put("id", chat.getId());
            chatData.put("message", chat.getMessage());
            chatData.put("mediaUrl", MediaService.toFullUrl(safeString(chat.getMediaUrl())));
            chatData.put("fileName", chat.getFileName());
            chatData.put("fileSize", chat.getFileSize());
            chatData.put("duration", chat.getDuration());
            chatData.put("mediaType", chat.getMediaType());
            chatData.put("status", chat.getStatus().toString());
            chatData.put("createdAt", chat.getCreatedAt());
            chatData.put("updatedAt", chat.getUpdatedAt());
            chatData.put("from", serializeUser(fromUser));
            chatData.put("to", serializeUser(toUser));

            Map<String, Object> envelope = new HashMap<>();
            envelope.put("type", "new_message");
            envelope.put("payload", chatData);

            sendToUser(fromUserId, envelope);
            sendToUser(toUserId, envelope);

            // Send updated friend lists
            sendToUser(fromUserId, friendListEnvelope(getFriendChatsForUser(fromUserId)));
            sendToUser(toUserId, friendListEnvelope(getFriendChatsForUser(toUserId)));

        } catch (Exception e) {
            if (tr != null) {
                tr.rollback();
            }
            e.printStackTrace();
            System.err.println("❌ Failed to save message: " + e.getMessage());
        } finally {
            s.close();
        }
    }

    private static void ensureFriendship(org.hibernate.Session s, User user1, User user2) {
        try {
            // Check for friendship user1 -> user2
            Criteria c1 = s.createCriteria(FriendList.class);
            c1.add(Restrictions.and(
                Restrictions.eq("userId", user1),
                Restrictions.eq("friendId", user2)
            ));
            c1.setMaxResults(1);
            
            FriendList fl1 = (FriendList) c1.uniqueResult();
            
            if (fl1 == null) {
                FriendList newFriend = new FriendList();
                newFriend.setUserId(user1);
                newFriend.setFriendId(user2);
                newFriend.setDisplayName(safeString(user2.getFirstName()) + " " + 
                                         safeString(user2.getLastName()));
                newFriend.setUserStatus(Status.ACTIVE);
                s.save(newFriend);
                System.out.println("👥 Created friendship: " + user1.getId() + " -> " + user2.getId());
            }

            // Check for friendship user2 -> user1
            Criteria c2 = s.createCriteria(FriendList.class);
            c2.add(Restrictions.and(
                Restrictions.eq("userId", user2),
                Restrictions.eq("friendId", user1)
            ));
            c2.setMaxResults(1);
            
            FriendList fl2 = (FriendList) c2.uniqueResult();
            
            if (fl2 == null) {
                FriendList newFriend = new FriendList();
                newFriend.setUserId(user2);
                newFriend.setFriendId(user1);
                newFriend.setDisplayName(safeString(user1.getFirstName()) + " " + 
                                         safeString(user1.getLastName()));
                newFriend.setUserStatus(Status.ACTIVE);
                s.save(newFriend);
                System.out.println("Created friendship: " + user2.getId() + " -> " + user1.getId());
            }
        } catch (Exception e) {
            System.err.println("❌ Error creating friendship: " + e.getMessage());
            e.printStackTrace();
        }
    }

    // FIXED: Better user serialization with null safety
    private static Map<String, Object> serializeUser(User user) {
        if (user == null) {
            System.err.println("Attempted to serialize null user");
            Map<String, Object> emptyUser = new HashMap<>();
            emptyUser.put("id", 0);
            emptyUser.put("firstName", "");
            emptyUser.put("lastName", "");
            emptyUser.put("countryCode", "");
            emptyUser.put("contactNo", "");
            emptyUser.put("profileImage", "");
            emptyUser.put("status", "OFFLINE");
            emptyUser.put("createdAt", new Date());
            emptyUser.put("updatedAt", new Date());
            emptyUser.put("verification", "");
            return emptyUser;
        }
        
        Map<String, Object> userData = new HashMap<>();
        userData.put("id", user.getId());
        userData.put("firstName", safeString(user.getFirstName()));
        userData.put("lastName", safeString(user.getLastName()));
        userData.put("countryCode", safeString(user.getCountryCode()));
        userData.put("contactNo", safeString(user.getContactNo()));
        userData.put("profileImage", ProfileService.getProfileUrl(user.getId()));
        userData.put("status", user.getStatus() != null ? user.getStatus().toString() : "OFFLINE");
        userData.put("createdAt", user.getCreatedAt() != null ? user.getCreatedAt() : new Date());
        userData.put("updatedAt", user.getUpdatedAt() != null ? user.getUpdatedAt() : new Date());
        userData.put("verification", safeString(user.getVerification()));
        return userData;
    }
    
    private static String safeString(String value) {
        if (value == null || "null".equals(value)) {
            return "";
        }
        return value.trim();
    }
}