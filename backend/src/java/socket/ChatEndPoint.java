package socket;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.internal.LinkedTreeMap;
import entity.User;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import javax.websocket.OnClose;
import javax.websocket.OnError;
import javax.websocket.OnMessage;
import javax.websocket.OnOpen;
import javax.websocket.Session;
import javax.websocket.server.ServerEndpoint;

@ServerEndpoint(value = "/chat")
public class ChatEndPoint {

    private static final Gson GSON = new Gson();
    private int userId;

  
    private static final ScheduledExecutorService STORY_CLEANUP_SCHEDULER =
            Executors.newSingleThreadScheduledExecutor();

    static {
        STORY_CLEANUP_SCHEDULER.scheduleAtFixedRate(
                () -> {
                    try {
                        System.out.println("Running scheduled story cleanup...");
                        StoryService.cleanupOldStories();
                    } catch (Exception e) {
                        System.err.println("❌ Story cleanup error: " + e.getMessage());
                    }
                },
                1, 60, TimeUnit.MINUTES
        );
    }

    @OnOpen
    public void onOpen(Session session) {
        String query = session.getQueryString();
        if (query != null && query.startsWith("userId=")) {
            userId = Integer.parseInt(query.substring("userId=".length()));
            ChatService.register(userId, session);
            UserService.updateLogInStatus(userId);
            UserService.updateFriendChatStatus(userId);
            System.out.println("User " + userId + " connected");
        }
    }

    @OnClose
    public void onClose(Session session) {
        if (userId > 0) {
            ChatService.unregister(userId);
            UserService.updateLogOutStatus(userId);
            System.out.println("User " + userId + " disconnected");
        }
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        if (userId > 0) {
            UserService.updateLogOutStatus(userId);
            System.err.println("Error for user " + userId + ": " + throwable.getMessage());
        }
        throwable.printStackTrace();
    }

    @OnMessage
    public void onMessage(String message, Session session) {
        try {
            Map<String, Object> map = ChatEndPoint.GSON.fromJson(message, Map.class);
            String type = (String) map.get("type");

            System.out.println("Received message type: " + type + " from user: " + userId);

            switch (type) {
                case "PING": {
                    JsonObject responseObject = new JsonObject();
                    responseObject.addProperty("type", "PONG");
                    ChatService.sendToUser(userId, responseObject);
                    break;
                }

                case "get_chat_list": {
                    ChatService.sendToUser(userId,
                            ChatService.friendListEnvelope(ChatService.getFriendChatsForUser(userId)));
                    break;
                }

                case "get_single_chat": {
                    int friendId = (int) ((double) map.get("friendId"));
                    ChatService.sendSingleChatData(userId, friendId);
                    break;
                }

                case "send_message": {
                    int toUserId = (int) ((double) map.get("toUserId"));
                    String chatMessage = map.get("message") != null ? String.valueOf(map.get("message")) : "";
                    String mediaUrl = map.get("mediaUrl") != null ? String.valueOf(map.get("mediaUrl")) : null;
                    String fileName = map.get("fileName") != null ? String.valueOf(map.get("fileName")) : null;
                    String mediaType = map.get("mediaType") != null ? String.valueOf(map.get("mediaType")) : null;

                    String fileSizeStr = map.get("fileSize") != null ? String.valueOf(map.get("fileSize")) : null;
                    Long fileSizeLong = null;
                    if (fileSizeStr != null && !fileSizeStr.equals("null")) {
                        fileSizeLong = parseFileSizeToBytes(fileSizeStr);
                    }

                    Integer duration = map.get("duration") != null ? ((Double) map.get("duration")).intValue() : null;

                    System.out.println("Saving message from " + userId + " to " + toUserId);

                    ChatService.saveAndSendMessage(userId, toUserId, chatMessage, mediaUrl, fileName, fileSizeLong, duration, mediaType);
                    break;
                }

                case "get_friend_data": {
                    int friendId = (int) ((double) map.get("friendId"));
                    Map<String, Object> envelope = UserService.getFriendData(friendId);
                    ChatService.sendToUser(userId, envelope);
                    break;
                }

                case "get_all_users": {
                    Map<String, Object> envelope = UserService.getAllUsers(userId);
                    ChatService.sendToUser(userId, envelope);
                    break;
                }

                case "save_new_contact": {
                    LinkedTreeMap userObject = (LinkedTreeMap) map.get("user");
                    User user = new User(
                            String.valueOf(userObject.get("firstName")),
                            String.valueOf(userObject.get("lastName")),
                            String.valueOf(userObject.get("countryCode")),
                            String.valueOf(userObject.get("contactNo"))
                    );

                    Map<String, Object> envelope = UserService.saveNewContact(userId, user);
                    ChatService.sendToUser(userId, envelope);

                    Map<String, Object> e = UserService.getAllUsers(userId);
                    ChatService.sendToUser(userId, e);
                    break;
                }

                case "get_stories": {
                    Map<String, Object> envelope = StoryService.getAllActiveStories(userId);
                    ChatService.sendToUser(userId, envelope);
                    break;
                }

                case "upload_story": {
                    String contentType = String.valueOf(map.get("contentType"));
                    String contentText = map.get("contentText") != null ? String.valueOf(map.get("contentText")) : null;
                    String mediaUrl = map.get("mediaUrl") != null ? String.valueOf(map.get("mediaUrl")) : null;
                    // FIX: clamp duration to sensible range (1–30 seconds)
                    int duration = map.get("duration") != null ? ((Double) map.get("duration")).intValue() : 5;
                    duration = Math.max(1, Math.min(30, duration));

                    System.out.println("Uploading story for user " + userId + ", type: " + contentType);

                    Map<String, Object> envelope = StoryService.uploadStory(userId, contentType, contentText, mediaUrl, duration);
                    ChatService.sendToUser(userId, envelope);

                    // Only notify friends if the upload succeeded
                    if (envelope.containsKey("payload")) {
                        Object payload = envelope.get("payload");
                        if (payload instanceof com.google.gson.JsonObject) {
                            com.google.gson.JsonObject jo = (com.google.gson.JsonObject) payload;
                            if (jo.has("success") && jo.get("success").getAsBoolean()) {
                                StoryService.notifyFriendsAboutNewStory(userId);
                            }
                        }
                    }
                    break;
                }

                case "delete_story": {
                    int storyId = (int) ((double) map.get("storyId"));
                    Map<String, Object> envelope = StoryService.deleteStory(userId, storyId);
                    ChatService.sendToUser(userId, envelope);
                    break;
                }

                case "set_user_profile": {
                    Map<String, Object> envelope = UserService.getMyProfileData(userId);
                    ChatService.sendToUser(userId, envelope);
                    System.out.println("Profile update request received for user " + userId);
                    break;
                }

                default: {
                    System.out.println("Ignored unknown message type: " + type);
                    Map<String, Object> errorResponse = new java.util.HashMap<>();
                    errorResponse.put("type", "error");
                    errorResponse.put("payload", "Unknown message type: " + type);
                    ChatService.sendToUser(userId, errorResponse);
                }
            }
        } catch (Exception e) {
            System.err.println("Error processing message from user " + userId);
            e.printStackTrace();

            try {
                Map<String, Object> errorResponse = new java.util.HashMap<>();
                errorResponse.put("type", "error");
                errorResponse.put("payload", "Error processing message: " + e.getMessage());
                ChatService.sendToUser(userId, errorResponse);
            } catch (Exception ex) {
                ex.printStackTrace();
            }
        }
    }

    private Long parseFileSizeToBytes(String fileSizeStr) {
        try {
            fileSizeStr = fileSizeStr.trim().toUpperCase();

            if (fileSizeStr.endsWith("KB")) {
                return (long) (Double.parseDouble(fileSizeStr.replace("KB", "").trim()) * 1024);
            } else if (fileSizeStr.endsWith("MB")) {
                return (long) (Double.parseDouble(fileSizeStr.replace("MB", "").trim()) * 1024 * 1024);
            } else if (fileSizeStr.endsWith("GB")) {
                return (long) (Double.parseDouble(fileSizeStr.replace("GB", "").trim()) * 1024 * 1024 * 1024);
            } else if (fileSizeStr.endsWith("B")) {
                return Long.parseLong(fileSizeStr.replace("B", "").trim());
            } else {
                return Long.parseLong(fileSizeStr);
            }
        } catch (Exception e) {
            System.err.println("Failed to parse file size: " + fileSizeStr);
            return 0L;
        }
    }
}
