package util;

import java.io.File;
import java.io.IOException;
import javax.servlet.ServletContext;
import javax.servlet.ServletContextEvent;
import javax.servlet.ServletContextListener;
import javax.servlet.annotation.WebListener;

@WebListener
public class UploadStorage implements ServletContextListener {

    public static final String MEDIA_DIR_NAME = "media";
    public static final String PROFILE_DIR_NAME = "profile-images";

    private static volatile File baseDir;

    @Override
    public void contextInitialized(ServletContextEvent sce) {
        init(sce.getServletContext());
    }

    @Override
    public void contextDestroyed(ServletContextEvent sce) {
        // nothing to release
    }

    /** Idempotent. Safe to call from any request; the first call decides the directory. */
    public static File init(ServletContext context) {
        File dir = baseDir;
        if (dir != null) {
            return dir;
        }
        synchronized (UploadStorage.class) {
            if (baseDir == null) {
                File resolved = resolveBaseDir(context);
                resolved.mkdirs();
                baseDir = resolved;
                System.out.println("[UploadStorage] Upload directory: " + resolved.getAbsolutePath());
            }
            return baseDir;
        }
    }

    private static File resolveBaseDir(ServletContext context) {
        String configured = System.getProperty("chatwave.upload.dir");
        if (configured == null || configured.trim().isEmpty()) {
            configured = System.getenv("CHATWAVE_UPLOAD_DIR");
        }
        if (configured != null && !configured.trim().isEmpty()) {
            return new File(configured.trim());
        }

        String appPath = context != null ? context.getRealPath("") : null;
        if (appPath != null) {
            String marker = File.separator + "build" + File.separator + "web";
            int index = appPath.indexOf(marker);
            if (index >= 0) {
                return new File(appPath.substring(0, index) + File.separator + "web");
            }
        }
        return new File(System.getProperty("user.home"), "chatwave-uploads");
    }

    private static File requireBase() {
        File dir = baseDir;
        if (dir == null) {
            throw new IllegalStateException("UploadStorage has not been initialised yet");
        }
        return dir;
    }

    public static File getMediaDir() {
        return new File(requireBase(), MEDIA_DIR_NAME);
    }

    public static File getProfileImagesDir() {
        return new File(requireBase(), PROFILE_DIR_NAME);
    }

   
    public static File resolve(String relativePath) {
        if (relativePath == null || relativePath.isEmpty() || relativePath.indexOf('\0') >= 0) {
            return null;
        }
        try {
            File base = requireBase().getCanonicalFile();
            File file = new File(base, relativePath).getCanonicalFile();
            return file.getPath().startsWith(base.getPath() + File.separator) ? file : null;
        } catch (IOException | IllegalStateException e) {
            return null;
        }
    }
}
