package socket;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.Part;
import util.UploadStorage;

public class MediaService {
    
    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
    private static final long MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
    private static final long MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

   
    private static final Set<String> ALLOWED_TYPES =
            new HashSet<>(Arrays.asList("image", "video", "file", "document", "story"));
    private static final Pattern SAFE_EXTENSION = Pattern.compile("\\.[A-Za-z0-9]{1,10}");
    

    public static String uploadMedia(int userId, HttpServletRequest request, String fileType) 
            throws IOException, ServletException {
        
        try {
            if (fileType == null || !ALLOWED_TYPES.contains(fileType.toLowerCase())) {
                System.out.println("Invalid upload type: " + fileType);
                return null;
            }
            fileType = fileType.toLowerCase();

            Part filePart = request.getPart("file");
            
            if (filePart == null || filePart.getSize() == 0) {
                System.out.println("No file uploaded");
                return null;
            }
            
            // Validate file size
            if (!validateFileSize(filePart, fileType)) {
                System.out.println("File size exceeds limit");
                return null;
            }
            
            // Get file extension (must be a plain ".abc123"; it ends up in a file name)
            String fileName = getFileName(filePart);
            String extension = getFileExtension(fileName);
            if (!extension.isEmpty() && !SAFE_EXTENSION.matcher(extension).matches()) {
                System.out.println("Unsafe file extension: " + extension);
                return null;
            }
            
            // Validate file type
            if (!validateFileType(extension, fileType)) {
                System.out.println("Invalid file type");
                return null;
            }
            
            String uniqueFileName = UUID.randomUUID().toString() + extension;
            
        
            UploadStorage.init(request.getServletContext());
            File userMediaFolder = new File(UploadStorage.getMediaDir(),
                                            fileType + File.separator + userId);
            if (!userMediaFolder.isDirectory() && !userMediaFolder.mkdirs() && !userMediaFolder.isDirectory()) {
                System.out.println("Could not create upload folder: " + userMediaFolder);
                return null;
            }
            
            // Save file
            File savedFile = new File(userMediaFolder, uniqueFileName);
            try (java.io.InputStream in = filePart.getInputStream()) {
                Files.copy(in, savedFile.toPath(), StandardCopyOption.REPLACE_EXISTING);
            }
            
            String relativePath = "media/" + fileType + "/" + userId + "/" + uniqueFileName;
            
            System.out.println("Media saved, relative path: " + relativePath);
            return relativePath;
            
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }

    public static String uploadStoryMedia(int userId, HttpServletRequest request) 
            throws IOException, ServletException {
        return uploadMedia(userId, request, "story");
    }

    public static String uploadChatMedia(int userId, HttpServletRequest request, String mediaType) 
            throws IOException, ServletException {
        return uploadMedia(userId, request, mediaType);
    }

    public static boolean deleteMedia(String mediaUrl, HttpServletRequest request) {
        try {
            if (mediaUrl == null) {
                return false;
            }
            UploadStorage.init(request.getServletContext());

            // Accept either a stored relative path or a full URL
            String path = mediaUrl;
            int index = path.indexOf("/ChatWave/");
            if (index >= 0) {
                path = path.substring(index + "/ChatWave/".length());
            }
            if (!path.startsWith("media/")) {
                return false;
            }

            File file = UploadStorage.resolve(path);
            return file != null && file.isFile() && file.delete();
            
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    /**
     * Validate file size based on type
     */
    private static boolean validateFileSize(Part filePart, String fileType) {
        long fileSize = filePart.getSize();
        
        switch (fileType.toLowerCase()) {
            case "image":
            case "story":
                return fileSize <= MAX_IMAGE_SIZE;
            case "video":
                return fileSize <= MAX_VIDEO_SIZE;
            case "document":
                return fileSize <= MAX_FILE_SIZE;
            default:
                return fileSize <= MAX_FILE_SIZE;
        }
    }
 
    private static boolean validateFileType(String extension, String fileType) {
        extension = extension.toLowerCase();
        
        switch (fileType.toLowerCase()) {
            case "image":
            case "story":
                return extension.equals(".jpg") || extension.equals(".jpeg") || 
                       extension.equals(".png") || extension.equals(".gif") || 
                       extension.equals(".webp");
                       
            case "video":
                return extension.equals(".mp4") || extension.equals(".mov") || 
                       extension.equals(".avi") || extension.equals(".mkv") || 
                       extension.equals(".webm");
                       
            case "document":
                return extension.equals(".pdf") || extension.equals(".doc") || 
                       extension.equals(".docx") || extension.equals(".xls") || 
                       extension.equals(".xlsx") || extension.equals(".ppt") || 
                       extension.equals(".pptx") || extension.equals(".txt") || 
                       extension.equals(".zip") || extension.equals(".rar");
                       
            default:
                return true;
        }
    }
    

    private static String getFileExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }

    private static String getFileName(Part part) {
        String contentDisposition = part.getHeader("content-disposition");
        for (String content : contentDisposition.split(";")) {
            if (content.trim().startsWith("filename")) {
                return content.substring(content.indexOf("=") + 2, content.length() - 1);
            }
        }
        return "unknown";
    }

    public static String toFullUrl(String storedPath) {
        if (storedPath == null || storedPath.isEmpty()) return storedPath;
        if (storedPath.startsWith("http://") || storedPath.startsWith("https://")) {
            try {
                java.net.URL parsed = new java.net.URL(storedPath);
                String path = parsed.getPath();
                int idx = path.indexOf("/ChatWave/");
                if (idx >= 0) {
                    String relativePart = path.substring(idx + "/ChatWave/".length());
                    return ChatService.URL + "/ChatWave/" + relativePart;
                }
            } catch (Exception e) {}
            return storedPath;
        }
        return ChatService.URL + "/ChatWave/" + storedPath;
    }

    public static String getFileSizeString(long bytes) {
        if (bytes < 1024) {
            return bytes + " B";
        } else if (bytes < 1024 * 1024) {
            return String.format("%.2f KB", bytes / 1024.0);
        } else if (bytes < 1024 * 1024 * 1024) {
            return String.format("%.2f MB", bytes / (1024.0 * 1024.0));
        } else {
            return String.format("%.2f GB", bytes / (1024.0 * 1024.0 * 1024.0));
        }
    }
    
}