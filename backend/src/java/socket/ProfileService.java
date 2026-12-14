package socket;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.Part;
import util.UploadStorage;

public class ProfileService {

    private static final String PROFILE_FILE_NAME = "profile1.png";
    
    public boolean saveProfileImage(int userId, HttpServletRequest request) throws IOException, ServletException{
        Part profileImage = request.getPart("profileImage");

   
        UploadStorage.init(request.getServletContext());
        File profileFolder = new File(UploadStorage.getProfileImagesDir(), String.valueOf(userId));
        if (!profileFolder.isDirectory() && !profileFolder.mkdirs() && !profileFolder.isDirectory()) {
            throw new IOException("Cannot create profile folder: " + profileFolder);
        }
        
        File file1 = new File(profileFolder, PROFILE_FILE_NAME);
        try (InputStream in = profileImage.getInputStream()) {
            Files.copy(in, file1.toPath(), StandardCopyOption.REPLACE_EXISTING);
        }

        return true;
    }

    //work with WebSocket
    public static String getProfileUrl(int userId) {
        try {
            // Checks the same folder the image was saved to. (No more HTTP HEAD
            // request to localhost:8080 per user, which also broke on other ports.)
            File image = new File(new File(UploadStorage.getProfileImagesDir(), String.valueOf(userId)), PROFILE_FILE_NAME);
            if (image.isFile()) {
                return ChatService.URL + "/ChatWave/profile-images/" + userId + "/" + PROFILE_FILE_NAME;
            }
            return "";
        } catch (IllegalStateException e) {
            System.err.println("getProfileUrl: " + e.getMessage());
            return "";
        }
    }
}
