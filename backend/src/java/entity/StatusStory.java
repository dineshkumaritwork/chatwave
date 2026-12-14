package entity;

import java.util.Date;
import javax.persistence.*;

@Entity
@Table(name = "status_story")
public class StatusStory extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @Column(length = 20)
    private String contentType; // text, image, video

    @Column(length = 500)
    private String contentText;

    @Column(length = 500)
    private String mediaUrl;

    @Column
    private Integer duration;

    @Column
    private Boolean isActive = true;

    public StatusStory() {}

    public StatusStory(User user, String contentType, String contentText, String mediaUrl, Integer duration) {
        this.user = user;
        this.contentType = contentType;
        this.contentText = contentText;
        this.mediaUrl = mediaUrl;
        this.duration = duration;
    }

   
    public int getId() {
        return id;
    }
    public void setId(int id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public String getContentText() {
        return contentText;
    }

    public void setContentText(String contentText) {
        this.contentText = contentText;
    }

    public String getMediaUrl() {
        return mediaUrl;
    }

    public void setMediaUrl(String mediaUrl) {
        this.mediaUrl = mediaUrl;
    }
    public Integer getDuration() {
        return duration;
    }

    public void setDuration(Integer duration) {
        this.duration = duration;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
}
