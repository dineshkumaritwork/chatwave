package controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import entity.User;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Criteria;
import org.hibernate.Session;
import org.hibernate.criterion.Restrictions;
import util.HibernateUtil;

@WebServlet(name = "SignInController", urlPatterns = {"/SignInController"})
public class SignInController extends HttpServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        
        String countryCode = request.getParameter("countryCode");
        String contactNo = request.getParameter("contactNo");

        if (countryCode != null) {
            countryCode = countryCode.trim();
        }
        if (contactNo != null) {
            contactNo = contactNo.trim().replaceAll("\\s+", "").replaceAll("[^0-9]", "");
        }

        System.out.println("=== Sign In Attempt ===");
        System.out.println("Country Code: '" + countryCode + "'");
        System.out.println("Contact No: '" + contactNo + "'");
        System.out.println("======================");

        JsonObject responseObject = new JsonObject();
        responseObject.addProperty("status", false);

        if (countryCode == null || countryCode.isEmpty()) {
            responseObject.addProperty("message", "Country code is required");
        } else if (contactNo == null || contactNo.isEmpty()) {
            responseObject.addProperty("message", "Contact number is required");
        } else {
            Session s = null;
            try {
                s = HibernateUtil.getSessionFactory().openSession();

                Criteria c = s.createCriteria(User.class);
                c.add(Restrictions.eq("countryCode", countryCode));
                c.add(Restrictions.eq("contactNo", contactNo));
                User user = (User) c.uniqueResult();

                if (user == null) {
                    responseObject.addProperty("message", 
                        "Account not found. Please sign up first.");
                } else if (!"Verified".equals(user.getVerification())) {
                    responseObject.addProperty("message", 
                        "Phone number not verified. Please complete registration.");
                } else {
                    responseObject.addProperty("status", true);
                    responseObject.addProperty("userId", user.getId());
                    responseObject.addProperty("message", "Sign in successful");
                    
                    // Optionally include user details
                    JsonObject userObject = new JsonObject();
                    userObject.addProperty("id", user.getId());
                    userObject.addProperty("firstName", user.getFirstName());
                    userObject.addProperty("lastName", user.getLastName());
                    userObject.addProperty("countryCode", user.getCountryCode());
                    userObject.addProperty("contactNo", user.getContactNo());
                    responseObject.add("user", userObject);
                }

            } catch (Exception e) {
                e.printStackTrace();
                responseObject.addProperty("message", "Server error: " + e.getMessage());
            } finally {
                if (s != null && s.isOpen()) {
                    s.close();
                }
            }
        }
        try {
            String jsonResponse = gson.toJson(responseObject);
            response.getWriter().write(jsonResponse);
            response.getWriter().flush();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}