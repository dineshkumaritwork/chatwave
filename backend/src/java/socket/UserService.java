package socket;

import com.google.gson.JsonObject;
import dto.UserDTO;
import entity.Chat;
import entity.FriendList;
import entity.Status;
import entity.User;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.hibernate.Criteria;
import org.hibernate.HibernateException;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.criterion.Criterion;
import org.hibernate.criterion.Restrictions;
import util.HibernateUtil;

public class UserService {

    // Call @OnOpen
    public static void updateLogInStatus(int userId) {
        updateStatus(userId, Status.ONLINE);
    }

    // Call @OnClose
    public static void updateLogOutStatus(int userId) {
        updateStatus(userId, Status.OFFLINE);
    }

    private static void updateStatus(int userId, Status status) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        try {
            tr = s.beginTransaction();
            User fromUser = (User) s.get(User.class, userId);
            if (fromUser != null) {
                fromUser.setStatus(status);
                fromUser.setUpdatedAt(new Date());
                s.update(fromUser);
                tr.commit();
                
                System.out.println("User " + userId + " status changed to: " + status);
                
                notifyFriendsAboutStatusChange(userId, status);
            } else {
                if (tr != null) tr.rollback();
            }
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            e.printStackTrace();
        } finally {
            s.close();
        }
    }
    
    private static void notifyFriendsAboutStatusChange(int userId, Status status) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            // Get all friends of this user
            Criteria c1 = s.createCriteria(FriendList.class);
            c1.add(Restrictions.eq("friendId.id", userId));
            List<FriendList> friendsWhoHaveMe = c1.list();
            
            // Create status update message
            Map<String, Object> statusUpdate = new HashMap<>();
            statusUpdate.put("type", "friend_status_update");
            Map<String, Object> payload = new HashMap<>();
            payload.put("userId", userId);
            payload.put("status", status.toString());
            statusUpdate.put("payload", payload);
            
            System.out.println("Notifying " + friendsWhoHaveMe.size() + " friends about status change");
            
            // Send to all friends who have me in their list
            for (FriendList friendRelation : friendsWhoHaveMe) {
                int friendUserId = friendRelation.getUserId().getId();
                ChatService.sendToUser(friendUserId, statusUpdate);
                System.out.println("Notified user " + friendUserId);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            s.close();
        }
    }

    public static void updateFriendChatStatus(int userId) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;
        try {
            tr = s.beginTransaction();
            
            Criteria c1 = s.createCriteria(FriendList.class);
            c1.add(Restrictions.eq("userId.id", userId));
            c1.add(Restrictions.eq("userStatus", Status.ACTIVE));
            List<FriendList> myFriends = c1.list();

            for (FriendList myFriend : myFriends) {
                User me = myFriend.getUserId();
                User friend = myFriend.getFriendId();

                if (me.getStatus().equals(Status.ONLINE)) {
                    Criteria c2 = s.createCriteria(Chat.class);
                    Criterion rest1 = Restrictions.and(
                        Restrictions.eq("from", friend),
                        Restrictions.eq("to", me), 
                        Restrictions.eq("status", Status.SENT)
                    );
                    c2.add(rest1);
                    List<Chat> chats = c2.list();
                    for (Chat chat : chats) {
                        chat.setStatus(Status.DELIVERED);
                        chat.setUpdatedAt(new Date());
                        s.update(chat);
                    }
                }
            }
            tr.commit();
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            e.printStackTrace();
        } finally {
            s.close();
        }
    }

    public static Map<String, Object> getFriendData(int friendId) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            User friend = (User) s.get(User.class, friendId);
            
            Map<String, Object> envelope = new HashMap<>();
            envelope.put("type", "friend_data");
            
            if (friend != null) {
                // FIX: Properly serialize ALL friend data
                Map<String, Object> friendData = new HashMap<>();
                friendData.put("id", friend.getId());
                friendData.put("firstName", friend.getFirstName());
                friendData.put("lastName", friend.getLastName());
                friendData.put("countryCode", friend.getCountryCode());
                friendData.put("contactNo", friend.getContactNo());
                friendData.put("profileImage", ProfileService.getProfileUrl(friend.getId()));
                friendData.put("status", friend.getStatus() != null ? friend.getStatus().toString() : "OFFLINE");
                friendData.put("createdAt", friend.getCreatedAt());
                friendData.put("updatedAt", friend.getUpdatedAt());
                friendData.put("verification", friend.getVerification());
                
                envelope.put("payload", friendData);
                
                System.out.println("Sending friend data for user " + friendId + ": " + friendData.get("firstName") + " " + friendData.get("lastName"));
            } else {
                envelope.put("payload", null);
                System.out.println("Friend not found: " + friendId);
            }
            
            return envelope;
        } finally {
            s.close();
        }
    }

    public static Map<String, Object> getAllUsers(int userId) {
        try {
            Session s = HibernateUtil.getSessionFactory().openSession();
            Map<String, Object> map = new HashMap<>();
            List<Map<String, Object>> userList = new ArrayList<>();
            
            Criteria c1 = s.createCriteria(FriendList.class);
            c1.add(Restrictions.eq("userId.id", userId));
            c1.add(Restrictions.eq("userStatus", Status.ACTIVE));
            List<FriendList> myFriends = c1.list();

            for (FriendList myFriend : myFriends) {
                User user = myFriend.getFriendId();
                
                // FIX: Return Map instead of DTO for better serialization
                Map<String, Object> userData = new HashMap<>();
                userData.put("id", user.getId());
                userData.put("firstName", user.getFirstName());
                userData.put("lastName", user.getLastName());
                userData.put("displayName", myFriend.getDisplayName());
                userData.put("countryCode", user.getCountryCode());
                userData.put("contactNo", user.getContactNo());
                userData.put("profileImage", ProfileService.getProfileUrl(user.getId()));
                userData.put("createdAt", user.getCreatedAt());
                userData.put("updatedAt", user.getUpdatedAt());
                userData.put("status", user.getStatus() != null ? user.getStatus().toString() : "OFFLINE");
                
                userList.add(userData);
            }

            map.put("type", "all_users");
            map.put("payload", userList);
            s.close();
            return map;
        } catch (HibernateException e) {
            throw new RuntimeException(e);
        }
    }

    public static Map<String, Object> saveNewContact(int myId, User user) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        Transaction tr = null;

        JsonObject responseObject = new JsonObject();
        responseObject.addProperty("responseStatus", Boolean.FALSE);

        try {
            tr = s.beginTransaction();
            
            Criteria c1 = s.createCriteria(User.class);
            c1.add(Restrictions.and(
                Restrictions.eq("countryCode", user.getCountryCode()),
                Restrictions.eq("contactNo", user.getContactNo())
            ));

            User u1 = (User) c1.uniqueResult();
            
            if (u1 == null) {
                responseObject.addProperty("message", "This user is not on ChatWave");
            } else {
                User me = (User) s.get(User.class, myId);

                Criteria c2 = s.createCriteria(FriendList.class);
                c2.add(Restrictions.and(
                    Restrictions.eq("userId", me),
                    Restrictions.eq("friendId", u1)
                ));
                
                FriendList friendList = (FriendList) c2.uniqueResult();
                responseObject.addProperty("responseStatus", true);
                
                if (friendList == null) {

                    FriendList fl = new FriendList();
                    fl.setUserId(me);
                    fl.setFriendId(u1);
                    fl.setDisplayName(user.getFirstName() + " " + user.getLastName());
                    fl.setUserStatus(Status.ACTIVE);
                    s.save(fl);

                    
                    Criteria reverseCheck = s.createCriteria(FriendList.class);
                    reverseCheck.add(Restrictions.and(
                        Restrictions.eq("userId", u1),
                        Restrictions.eq("friendId", me)
                    ));
                    FriendList reverseEntry = (FriendList) reverseCheck.uniqueResult();
                    if (reverseEntry == null) {
                        FriendList flReverse = new FriendList();
                        flReverse.setUserId(u1);
                        flReverse.setFriendId(me);
                        flReverse.setDisplayName(me.getFirstName() + " " + me.getLastName());
                        flReverse.setUserStatus(Status.ACTIVE);
                        s.save(flReverse);
                        System.out.println("✅ Reverse friendship created: " + u1.getId() + " → " + me.getId());
                    }

                    responseObject.addProperty("message", "User is added to the friend list");
                } else {
                    friendList.setDisplayName(user.getFirstName() + " " + user.getLastName());
                    s.update(friendList);
                    responseObject.addProperty("message", "User is already added to the friend list");
                }
            }
            
            tr.commit();
        } catch (Exception e) {
            if (tr != null) tr.rollback();
            responseObject.addProperty("message", "Error: " + e.getMessage());
            e.printStackTrace();
        } finally {
            s.close();
        }
        
        Map<String, Object> map = new HashMap<>();
        map.put("type", "new_contact_response_text");
        map.put("payload", responseObject);
        return map;
    }
    
    
    public static Map<String, Object> getMyProfileData(int userId) {
        Session s = HibernateUtil.getSessionFactory().openSession();
        User user = (User) s.get(User.class, userId);
        UserDTO dto = new UserDTO();
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setCountryCode(user.getCountryCode());
        dto.setContactNo(user.getContactNo());
        dto.setProfileImage(ProfileService.getProfileUrl(userId));

        s.close();
        Map<String, Object> map = new HashMap();
        map.put("type", "user_profile");
        map.put("payload", dto);
        return map;
    }
}