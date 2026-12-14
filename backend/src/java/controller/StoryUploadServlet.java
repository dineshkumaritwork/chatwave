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

@MultipartConfig(
    maxFileSize = 10485760,      // 10MB per file
    maxRequestSize = 20971520    // 20MB total
)
@WebServlet(name = "StoryUploadServlet", urlPatterns = {"/StoryUploadServlet"})
public class StoryUploadServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");

        JsonObject responseJson = new JsonObject();

        try {
            String userIdStr = request.getParameter("userId");
            String type = request.getParameter("type");

            System.out.println("StoryUploadServlet: userId=" + userIdStr + ", type=" + type);

            if (userIdStr == null || type == null) {
                responseJson.addProperty("success", false);
                responseJson.addProperty("message", "Missing userId or type parameter");
                response.getWriter().write(responseJson.toString());
                return;
            }

            int userId = Integer.parseInt(userIdStr);

         
            if (userId <= 0) {
                System.err.println("❌ Story upload rejected: invalid userId=" + userId);
                responseJson.addProperty("success", false);
                responseJson.addProperty("message", "Invalid user! please sign in again");
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.getWriter().write(responseJson.toString());
                return;
            }

            String mediaUrl = MediaService.uploadStoryMedia(userId, request);

            if (mediaUrl != null && !mediaUrl.isEmpty()) {
                javax.servlet.http.Part filePart = request.getPart("file");
                String fileName = getFileName(filePart);
                long fileSize = filePart.getSize();
                String fileSizeStr = MediaService.getFileSizeString(fileSize);

                responseJson.addProperty("success", true);
                responseJson.addProperty("mediaUrl", mediaUrl);
                responseJson.addProperty("fileName", fileName);
                responseJson.addProperty("fileSize", fileSizeStr);
                responseJson.addProperty("message", "Story media uploaded successfully");

                System.out.println("✅ Story upload successful for user " + userId + ": " + mediaUrl);
            } else {
                responseJson.addProperty("success", false);
                responseJson.addProperty("message",
                        "Upload failed — check file type (jpg/png/gif/webp) and size (max 10MB)");
            }

        } catch (NumberFormatException e) {
            e.printStackTrace();
            responseJson.addProperty("success", false);
            responseJson.addProperty("message", "Invalid userId parameter");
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
        return "story_" + System.currentTimeMillis();
    }
}
