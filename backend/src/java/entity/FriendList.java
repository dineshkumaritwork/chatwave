package entity;

import javax.persistence.*;

@Entity
@Table(name = "friend_list")
public class FriendList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User userId;

    @ManyToOne
    @JoinColumn(name = "friend_id")
    private User friendId;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Status userStatus = Status.ACTIVE;

    @Column(length = 100, nullable = true)
    private String displayName;

    public FriendList() {}

    public FriendList(User userId, User friendId) {
        this.userId = userId;
        this.friendId = friendId;
    }

    public FriendList(User userId, User friendId, String displayName) {
        this.userId = userId;
        this.friendId = friendId;
        this.displayName = displayName;
    }


    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public User getUserId() {
        return userId;
    }

    public void setUserId(User userId) {
        this.userId = userId;
    }

    public User getFriendId() {
        return friendId;
    }

    public void setFriendId(User friendId) {
        this.friendId = friendId;
    }

    public Status getUserStatus() {
        return userStatus;
    }

    public void setUserStatus(Status userStatus) {
        this.userStatus = userStatus;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }
}
