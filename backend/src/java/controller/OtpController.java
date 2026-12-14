package controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import entity.User;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Random;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Criteria;
import org.hibernate.Session;
import org.hibernate.criterion.Restrictions;
import util.HibernateUtil;

@WebServlet(name = "OtpController", urlPatterns = {"/OtpController"})
public class OtpController extends HttpServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException {
        String action = request.getParameter("action");
        String countryCode = request.getParameter("countryCode");
        String contactNo = request.getParameter("contactNo");
        String otpInput = request.getParameter("otp");

        if (countryCode != null) {
            countryCode = countryCode.trim();
        }
        if (contactNo != null) {
            contactNo = contactNo.trim().replaceAll("\\s+", "").replaceAll("[^0-9]", "");
        }

        System.out.println("Action: " + action);
        System.out.println("Country Code received: '" + countryCode + "'");
        System.out.println("Contact No received: '" + contactNo + "'");
        System.out.println("OTP Input: '" + otpInput + "'");
        System.out.println("===========================");

        JsonObject responseObject = new JsonObject();
        responseObject.addProperty("status", false);

        Session s = null;
        try {
            s = HibernateUtil.getSessionFactory().openSession();
            
            Criteria c = s.createCriteria(User.class);
            c.add(Restrictions.eq("countryCode", countryCode));
            c.add(Restrictions.eq("contactNo", contactNo));
            User user = (User) c.uniqueResult();

            if (user == null) {
                System.out.println("User NOT found with these credentials!");
                
                // Debug: Show all users in database
                List<User> allUsers = s.createCriteria(User.class).list();
                System.out.println("Total users in DB: " + allUsers.size());
                for (User u : allUsers) {
                    System.out.println("  User ID " + u.getId() + 
                        ": country='" + u.getCountryCode() + 
                        "', contact='" + u.getContactNo() + "'");
                }
                
                responseObject.addProperty("message", "User not found with phone: " + countryCode + " " + contactNo);
            } else {
                System.out.println("User found! ID: " + user.getId());
                
                if ("send".equals(action)) {
                    // Generate 4-digit OTP
                    String otp = String.format("%04d", new Random().nextInt(10000));
                    System.out.println("Generated OTP: " + otp);
                    
                    user.setVerification(otp);

                    String fullNumber = countryCode.replace("+", "") + contactNo;
                    System.out.println("Formatted number for SMS: " + fullNumber);
                    boolean sent = sendOtpViaNotify(fullNumber, otp);

                    if (sent) {
                        s.beginTransaction();
                        s.update(user);
                        s.getTransaction().commit();
                        System.out.println("✅ OTP sent and saved successfully");
                        responseObject.addProperty("status", true);
                        responseObject.addProperty("message", "OTP sent successfully");
                    } else {
                        System.out.println("❌ Failed to send OTP via Notify.lk");
                        responseObject.addProperty("message", "Failed to send OTP");
                    }

                } else if ("verify".equals(action)) {
                    System.out.println("Verifying OTP. Stored: '" + user.getVerification() + "', Input: '" + otpInput + "'");
                    
                    if (user.getVerification() != null && user.getVerification().equals(otpInput)) {
                        user.setVerification("Verified");
                        s.beginTransaction();
                        s.update(user);
                        s.getTransaction().commit();
                        System.out.println("OTP verified successfully !!");
                        responseObject.addProperty("status", true);
                        responseObject.addProperty("message", "OTP verified successfully");
                    } else {
                        System.out.println("Invalid OTP !!");
                        responseObject.addProperty("message", "Invalid OTP");
                    }
                } else {
                    responseObject.addProperty("message", "Invalid action: " + action);
                }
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

        try {
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(gson.toJson(responseObject));
            response.getWriter().flush();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private boolean sendOtpViaNotify(String to, String otp) {
        String apiUrl = "https://app.notify.lk/api/v1/send";
        String userId = util.AppConfig.notifyUserId();
        String apiKey = util.AppConfig.notifyApiKey();
        String senderId = util.AppConfig.notifySenderId();

        if (userId.isEmpty() || apiKey.isEmpty()) {
            System.err.println("Notify.lk credentials are not configured "
                    + "(chatwave.notify.user.id / chatwave.notify.api.key). SMS not sent.");
            return false;
        }

        try {
            String message = "Your OTP code is: " + otp;
            String params = "user_id=" + userId +
                            "&api_key=" + apiKey +
                            "&sender_id=" + senderId +
                            "&to=" + to +
                            "&message=" + java.net.URLEncoder.encode(message, StandardCharsets.UTF_8.toString());

            System.out.println("Sending SMS to: " + to);

            URL url = new URL(apiUrl);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setDoOutput(true);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");

            try (OutputStream os = conn.getOutputStream()) {
                os.write(params.getBytes(StandardCharsets.UTF_8));
            }

            int responseCode = conn.getResponseCode();
            System.out.println("Notify.lk Response Code: " + responseCode);
            
            if (responseCode == HttpURLConnection.HTTP_OK) {
                BufferedReader in = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder responseBody = new StringBuilder();
                String line;
                while ((line = in.readLine()) != null) responseBody.append(line);
                in.close();
                System.out.println("Notify.lk Response: " + responseBody);
                return true;
            } else {
                BufferedReader in = new BufferedReader(new InputStreamReader(conn.getErrorStream()));
                StringBuilder responseBody = new StringBuilder();
                String line;
                while ((line = in.readLine()) != null) responseBody.append(line);
                in.close();
                System.out.println("Notify.lk error: " + responseBody);
                return false;
            }

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
}