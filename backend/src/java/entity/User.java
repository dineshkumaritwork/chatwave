package entity;

import java.util.List;
import javax.persistence.*;
import org.hibernate.annotations.Cascade;
import org.hibernate.annotations.CascadeType;

@Entity
@Table(name = "user")
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @Column(name = "first_name", length = 45, nullable = false)
    private String firstName;

    @Column(name = "last_name", length = 45, nullable = false)
    private String lastName;

    @Column(name = "country_code", length = 5, nullable = false)
    private String countryCode;

    @Column(name = "contact_no", length = 45, nullable = false, unique = true)
    private String contactNo;

    @Enumerated(EnumType.STRING)
    @Column(length = 45)
    private Status status = Status.ONLINE;

    @Column(length = 20)
    private String verification; // For OTP

    // Optional convenience lists
    @OneToMany(mappedBy = "user", orphanRemoval = true)
    @Cascade(CascadeType.ALL)
    private List<StatusStory> stories;

    @OneToMany(mappedBy = "userId", orphanRemoval = true)
    @Cascade(CascadeType.ALL)
    private List<FriendList> friends;

    // Hibernate-required no-arg constructor
    public User() {}

    // Parameterized constructor
    public User(String firstName, String lastName, String countryCode, String contactNo) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.countryCode = countryCode;
        this.contactNo = contactNo;
    }

    // Getters & setters...
    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public String getContactNo() { return contactNo; }
    public void setContactNo(String contactNo) { this.contactNo = contactNo; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getVerification() { return verification; }
    public void setVerification(String verification) { this.verification = verification; }
    public List<StatusStory> getStories() { return stories; }
    public void setStories(List<StatusStory> stories) { this.stories = stories; }
    public List<FriendList> getFriends() { return friends; }
    public void setFriends(List<FriendList> friends) { this.friends = friends; }
}
