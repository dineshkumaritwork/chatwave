package controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import entity.User;
import java.io.IOException;
import java.util.Date;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.Part;
import org.hibernate.Criteria;
import org.hibernate.Session;
import org.hibernate.criterion.Restrictions;
import socket.ProfileService;
import util.HibernateUtil;

@MultipartConfig
@WebServlet(name = "UserController", urlPatterns = {"/UserController"})
public class UserController extends HttpServlet {
    
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        
        String action = request.getParameter("action");
        Gson gson = new Gson();
        JsonObject responseObject = new JsonObject();
        responseObject.addProperty("status", false);
        
        // Handle initial user creation (without profile image)
        if (action == null || action.isEmpty()) {
            handleUserCreation(request, response, responseObject, gson);
        } 
        // Handle profile image upload after verification
        else if ("uploadProfile".equals(action)) {
            handleProfileUpload(request, response, responseObject, gson);
        }
    }
    
    private void handleUserCreation(HttpServletRequest request, HttpServletResponse response, 
                                    JsonObject responseObject, Gson gson) throws IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        
        String firstName = request.getParameter("firstName");
        String lastName = request.getParameter("lastName");
        String countryCode = request.getParameter("countryCode");
        String contactNo = request.getParameter("contactNo");
        
        if (countryCode != null) {
            countryCode = countryCode.trim();
        }
        if (contactNo != null) {
            contactNo = contactNo.trim().replaceAll("\\s+", "").replaceAll("[^0-9]", "");
        }
        
        System.out.println("=== Creating User ===");
        System.out.println("FirstName: " + firstName);
        System.out.println("LastName: " + lastName);
        System.out.println("CountryCode: " + countryCode);
        System.out.println("ContactNo: " + contactNo);
        System.out.println("====================");
        
        if (firstName == null || firstName.isEmpty()) {
            responseObject.addProperty("message", "First name is required");
        } else if (lastName == null || lastName.isEmpty()) {
            responseObject.addProperty("message", "Last name is required");
        } else if (countryCode == null || countryCode.isEmpty()) {
            responseObject.addProperty("message", "Country code is required");
        } else if (contactNo == null || contactNo.isEmpty()) {
            responseObject.addProperty("message", "Contact number is required");
        } else {
            Session s = null;
            try {
                s = HibernateUtil.getSessionFactory().openSession();
                
                Criteria c1 = s.createCriteria(User.class);
                c1.add(Restrictions.eq("countryCode", countryCode));
                c1.add(Restrictions.eq("contactNo", contactNo));
                User existingUser = (User) c1.uniqueResult();
                
                if (existingUser != null && "Verified".equals(existingUser.getVerification())) {
                    System.out.println("User already registered with ID: " + existingUser.getId());
                    responseObject.addProperty("message",
                            "This number is already registered. Please sign in instead.");
                } else {
              
                    boolean reuse = existingUser != null;
                    User user = reuse ? existingUser : new User();
                    user.setFirstName(firstName);
                    user.setLastName(lastName);
                    user.setCountryCode(countryCode);
                    user.setContactNo(contactNo);
                    if (!reuse) {
                        user.setCreatedAt(new Date());
                    }
                    user.setUpdatedAt(new Date());

                    s.beginTransaction();
                    int id;
                    if (reuse) {
                        s.update(user);
                        id = user.getId();
                    } else {
                        id = (int) s.save(user);
                    }
                    s.getTransaction().commit();
                    
                    System.out.println("User created successfully with ID: " + id);
                    
                    responseObject.addProperty("status", true);
                    responseObject.addProperty("userId", id);
                    responseObject.addProperty("message", "User created successfully");
                }
            } catch (Exception e) {
                e.printStackTrace();
                responseObject.addProperty("message", "Server error: " + e.getMessage());
                if (s != null && s.getTransaction() != null && s.getTransaction().isActive()) {
                    s.getTransaction().rollback();
                }
            } finally {
                if (s != null) {
                    s.close();
                }
            }
        }   
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(gson.toJson(responseObject));
        response.getWriter().flush();
    }
    
    private void handleProfileUpload(HttpServletRequest request, HttpServletResponse response,
                                    JsonObject responseObject, Gson gson) throws IOException, ServletException {
        String userIdStr = request.getParameter("userId");
        Part profileImage = request.getPart("profileImage");
        
        System.out.println("=== Uploading Profile ===");
        System.out.println("UserID: " + userIdStr);
        System.out.println("Has Image: " + (profileImage != null));
        System.out.println("========================");
        
        if (userIdStr == null || userIdStr.isEmpty()) {
            responseObject.addProperty("message", "User ID is required");
        } else if (profileImage == null) {
            responseObject.addProperty("message", "Select a profile image");
        } else {
            Session s = null;
            try {
                int userId = Integer.parseInt(userIdStr);
                s = HibernateUtil.getSessionFactory().openSession();
                
                User user = (User) s.get(User.class, userId);
                
                if (user == null) {
                    responseObject.addProperty("message", "User not found");
                } else if (!"Verified".equals(user.getVerification())) {
                    responseObject.addProperty("message", "Phone number not verified");
                } else {
                    // Save profile image
                    new ProfileService().saveProfileImage(userId, request);
                    
                    user.setUpdatedAt(new Date());
                    s.beginTransaction();
                    s.update(user);
                    s.getTransaction().commit();
                    
                    System.out.println("Profile updated for user: " + userId);
                    
                    responseObject.addProperty("status", true);
                    responseObject.addProperty("message", "Profile updated successfully");
                    responseObject.add("user", gson.toJsonTree(user));
                }
            } catch (NumberFormatException e) {
                responseObject.addProperty("message", "Invalid user ID");
            } catch (Exception e) {
                e.printStackTrace();
                responseObject.addProperty("message", "Server error: " + e.getMessage());
                if (s != null && s.getTransaction() != null && s.getTransaction().isActive()) {
                    s.getTransaction().rollback();
                }
            } finally {
                if (s != null) {
                    s.close();
                }
            }
        }
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(gson.toJson(responseObject));
        response.getWriter().flush();
    }
}