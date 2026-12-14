package socket;
import socket.MediaService;

import com.google.gson.JsonObject;
import entity.FriendList;
import entity.StatusStory;
import entity.User;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.hibernate.Criteria;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.criterion.Order;
import org.hibernate.criterion.Restrictions;
import util.HibernateUtil;

public class StoryService {

   
    private static String toIso(Date d) {
        if (d == null) return null;
        return new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX").format(d);
    }

    public static Map<String, Object> getAllActiveStories(int userId) {
        Session session = HibernateUtil.getSessionFactory().openSession();
        Map<String, Object> envelope = new HashMap<>();
        List<Map<String, Object>> storyList = new ArrayList<>();
        
        try {
            // Calculate 24 hours ago
            Calendar cal = Calendar.getInstance();
            cal.add(Calendar.HOUR_OF_DAY, -24);
            Date twentyFourHoursAgo = cal.getTime();
            
            System.out.println("📖 Getting stories for user " + userId);
            System.out.println("   Stories since: " + twentyFourHoursAgo);
            
           
            Criteria friendCriteria1 = session.createCriteria(FriendList.class);
            friendCriteria1.add(Restrictions.eq("userId.id", userId));
            List<FriendList> myContacts = friendCriteria1.list();

            Criteria friendCriteria2 = session.createCriteria(FriendList.class);
            friendCriteria2.add(Restrictions.eq("friendId.id", userId));
            List<FriendList> contactsWhoAddedMe = friendCriteria2.list();

            java.util.Set<Integer> friendIds = new java.util.HashSet<>();
            for (FriendList f : myContacts)       friendIds.add(f.getFriendId().getId());
            for (FriendList f : contactsWhoAddedMe) friendIds.add(f.getUserId().getId());

            System.out.println("   Found " + friendIds.size() + " unique friends (both directions)");

            // Get user's own stories
            addUserStories(session, userId, twentyFourHoursAgo, storyList);

            // Get friends' stories
            for (int friendId : friendIds) {
                addUserStories(session, friendId, twentyFourHoursAgo, storyList);
            }
            
            System.out.println("Total stories found: " + storyList.size());
            
            envelope.put("type", "stories_list");
            envelope.put("payload", storyList);
            
        } catch (Exception e) {
            e.printStackTrace();
            envelope.put("type", "stories_list");
            envelope.put("payload", new ArrayList<>());
        } finally {
            session.close();
        }
        
        return envelope;
    }
    
    private static void addUserStories(Session session, int userId, Date twentyFourHoursAgo, 
                                      List<Map<String, Object>> storyList) {
        try {
            Criteria storyCriteria = session.createCriteria(StatusStory.class);
            storyCriteria.add(Restrictions.eq("user.id", userId));
            storyCriteria.add(Restrictions.ge("createdAt", twentyFourHoursAgo));
            storyCriteria.add(Restrictions.eq("isActive", true));
            storyCriteria.addOrder(Order.desc("createdAt"));
            
            List<StatusStory> stories = storyCriteria.list();
            
            if (!stories.isEmpty()) {
                User user = (User) session.get(User.class, userId);
                
                for (StatusStory story : stories) {
                    Map<String, Object> storyData = new HashMap<>();
                    storyData.put("id", story.getId());
                    storyData.put("userId", story.getUser().getId());
                    storyData.put("contentType", story.getContentType());
                    storyData.put("contentText", story.getContentText());
                    storyData.put("mediaUrl", MediaService.toFullUrl(story.getMediaUrl()));
                    storyData.put("duration", story.getDuration());
                    storyData.put("isActive", story.getIsActive());
                    storyData.put("createdAt", toIso(story.getCreatedAt()));
                    storyData.put("updatedAt", toIso(story.getUpdatedAt() != null
                            ? story.getUpdatedAt() : story.getCreatedAt()));
                    
                    // Add user info
                    Map<String, Object> userData = new HashMap<>();
                    userData.put("id", user.getId());
                    userData.put("firstName", user.getFirstName());
                    userData.put("lastName", user.getLastName());
                    userData.put("profileImage", ProfileService.getProfileUrl(user.getId()));
                    storyData.put("user", userData);
                    
                    storyList.add(storyData);
                    
                    System.out.println("Story " + story.getId() + " by " + user.getFirstName());
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
    
    public static Map<String, Object> uploadStory(int userId, String contentType, 
                                                  String contentText, String mediaUrl, int duration) {
        Session session = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        Map<String, Object> envelope = new HashMap<>();
        JsonObject response = new JsonObject();
        
        try {
            tr = session.beginTransaction();
            
            User user = (User) session.get(User.class, userId);
            
            if (user == null) {
                response.addProperty("success", false);
                response.addProperty("message", "User not found");
                envelope.put("type", "story_upload_response");
                envelope.put("payload", response);
                return envelope;
            }
            
            System.out.println("Uploading story for user " + userId);
            System.out.println("Type: " + contentType);
            System.out.println("Text: " + contentText);
            System.out.println("MediaURL: " + mediaUrl);
            System.out.println("Duration: " + duration);
            
            StatusStory story = new StatusStory();
            story.setUser(user);
            story.setContentType(contentType);
            story.setContentText(contentText);
            story.setMediaUrl(mediaUrl);
            story.setDuration(duration);
            story.setIsActive(true);
            // Native Hibernate sessions do NOT run BaseEntity's @PrePersist callback, so the
            // timestamps must be set explicitly (same as UserController / ChatService).
            // Without created_at the 24-hour filter excludes the row: the story is saved
            // but never returned.
            Date now = new Date();
            story.setCreatedAt(now);
            story.setUpdatedAt(now);
            
            session.save(story);
            tr.commit();
            
            System.out.println("✅ Story uploaded successfully with ID: " + story.getId());
            
            response.addProperty("success", true);
            response.addProperty("message", "Story uploaded successfully");
            response.addProperty("storyId", story.getId());
            
            envelope.put("type", "story_upload_response");
            envelope.put("payload", response);
            
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            e.printStackTrace();
            response.addProperty("success", false);
            response.addProperty("message", "Failed to upload story: " + e.getMessage());
            envelope.put("type", "story_upload_response");
            envelope.put("payload", response);
        } finally {
            session.close();
        }
        
        return envelope;
    }
    
    public static Map<String, Object> deleteStory(int userId, int storyId) {
        Session session = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        Map<String, Object> envelope = new HashMap<>();
        JsonObject response = new JsonObject();
        
        try {
            tr = session.beginTransaction();
            
            StatusStory story = (StatusStory) session.get(StatusStory.class, storyId);
            
            if (story != null && story.getUser().getId() == userId) {
                story.setIsActive(false);
                story.setUpdatedAt(new Date());
                session.update(story);
                tr.commit();
                
                System.out.println("✅ Story " + storyId + " deleted by user " + userId);
                
                response.addProperty("success", true);
                response.addProperty("message", "Story deleted successfully");
                response.addProperty("storyId", storyId);
            } else {
                if (tr != null) tr.rollback();
                System.out.println("❌ Story not found or unauthorized: " + storyId);
                response.addProperty("success", false);
                response.addProperty("message", "Story not found or unauthorized");
            }
            
            envelope.put("type", "story_deleted");
            envelope.put("payload", response);
            
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            e.printStackTrace();
            response.addProperty("success", false);
            response.addProperty("message", "Failed to delete story: " + e.getMessage());
            envelope.put("type", "story_deleted");
            envelope.put("payload", response);
        } finally {
            session.close();
        }
        
        return envelope;
    }
    
    
    public static void notifyFriendsAboutNewStory(int userId) {
        Session session = HibernateUtil.getSessionFactory().openSession();
        
        try {
            System.out.println("Notifying friends about new story from user " + userId);
            
            // Get all friends (people who have this user in their friend list)
            Criteria friendCriteria = session.createCriteria(FriendList.class);
            friendCriteria.add(Restrictions.eq("friendId.id", userId));
            List<FriendList> friends = friendCriteria.list();
            
            System.out.println("   Found " + friends.size() + " friends to notify");
            
            // Notify each online friend
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "new_story_notification");
            notification.put("userId", userId);
            
            for (FriendList friend : friends) {
                int friendUserId = friend.getUserId().getId();
                ChatService.sendToUser(friendUserId, notification);
                System.out.println("   ✅ Notified user " + friendUserId);
            }
            
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            session.close();
        }
    }
    
    public static void cleanupOldStories() {
        Session session = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        
        try {
            tr = session.beginTransaction();
            
            Calendar cal = Calendar.getInstance();
            cal.add(Calendar.HOUR_OF_DAY, -24);
            Date twentyFourHoursAgo = cal.getTime();
            
            Criteria storyCriteria = session.createCriteria(StatusStory.class);
            storyCriteria.add(Restrictions.lt("createdAt", twentyFourHoursAgo));
            storyCriteria.add(Restrictions.eq("isActive", true));
            
            List<StatusStory> oldStories = storyCriteria.list();
            
            for (StatusStory story : oldStories) {
                story.setIsActive(false);
                session.update(story);
            }
            
            tr.commit();
            System.out.println("Cleaned up " + oldStories.size() + " old stories");
            
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            e.printStackTrace();
        } finally {
            session.close();
        }
    }
}