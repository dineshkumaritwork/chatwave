package controller;

import com.google.gson.JsonObject;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import socket.MediaService;

@MultipartConfig
@WebServlet(name = "MediaUploadServlet", urlPatterns = {"/MediaUploadServlet"})
public class MediaUploadServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        
        // Set response type to JSON
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        
        // Add CORS headers
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
        
        JsonObject responseJson = new JsonObject();
        
        try {
            String userIdStr = request.getParameter("userId");
            String type = request.getParameter("type");
        
            
            if (userIdStr == null || type == null) {
                responseJson.addProperty("success", false);
                responseJson.addProperty("message", "Missing userId or type parameter");
                response.getWriter().write(responseJson.toString());
                return;
            }
            
            int userId = Integer.parseInt(userIdStr);
            
            
            // Upload media using MediaService
            String mediaUrl = MediaService.uploadChatMedia(userId, request, type);
            
            if (mediaUrl != null && !mediaUrl.isEmpty()) {
                // Get file info
                javax.servlet.http.Part filePart = request.getPart("file");
                String fileName = getFileName(filePart);
                long fileSize = filePart.getSize();
                String fileSizeStr = MediaService.getFileSizeString(fileSize);
                
                responseJson.addProperty("success", true);
                responseJson.addProperty("mediaUrl", mediaUrl);
                responseJson.addProperty("fileName", fileName);
                responseJson.addProperty("fileSize", fileSizeStr);
                responseJson.addProperty("message", "Upload successful");
                
                System.out.println("✅ Upload successful: " + mediaUrl);
            } else {
                responseJson.addProperty("success", false);
                responseJson.addProperty("message", "Upload failed");
                
                System.out.println("❌ Upload failed");
            }
            
        } catch (Exception e) {
            e.printStackTrace();
            responseJson.addProperty("success", false);
            responseJson.addProperty("message", "Server error: " + e.getMessage());
        }
        
        response.getWriter().write(responseJson.toString());
    }
    
    @Override
    protected void doOptions(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        // Handle CORS preflight
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
        response.setStatus(HttpServletResponse.SC_OK);
    }
    
    private String getFileName(javax.servlet.http.Part part) {
        String contentDisposition = part.getHeader("content-disposition");
        for (String content : contentDisposition.split(";")) {
            if (content.trim().startsWith("filename")) {
                return content.substring(content.indexOf("=") + 2, content.length() - 1);
            }
        }
        return "unknown";
    }
}