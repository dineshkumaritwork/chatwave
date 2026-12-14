package util;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

public final class AppConfig {

    private static final String PREFIX = "chatwave.";
    private static final Properties FILE = loadFile();

    private AppConfig() {
    }

    // ---- typed accessors -------------------------------

    public static String dbUrl() {
        return get("db.url", "jdbc:mysql://localhost:3306/hey_chat?useSSL=false&allowPublicKeyRetrieval=true");
    }

    public static String dbUser() {
        return get("db.user", "root");
    }

    public static String dbPassword() {
        return get("db.password", "");
    }

 
    public static String publicBaseUrl() {
        String url = get("public.base.url", "").trim();
        while (url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }
        return url;
    }

    public static String notifyUserId() {
        return get("notify.user.id", "");
    }

    public static String notifyApiKey() {
        return get("notify.api.key", "");
    }

    public static String notifySenderId() {
        return get("notify.sender.id", "NotifyDEMO");
    }

    // ---- lookup ----------------------------------------------------------

    private static String get(String key, String defaultValue) {
        String fullKey = PREFIX + key;

        String value = System.getProperty(fullKey);
        if (isBlank(value)) {
            value = System.getenv(fullKey.toUpperCase().replace('.', '_'));
        }
        if (isBlank(value)) {
            value = FILE.getProperty(fullKey);
        }
        return isBlank(value) ? defaultValue : value.trim();
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static Properties loadFile() {
        Properties props = new Properties();

        String explicit = System.getProperty("chatwave.config");
        if (isBlank(explicit)) {
            explicit = System.getenv("CHATWAVE_CONFIG");
        }
        File file = !isBlank(explicit)
                ? new File(explicit.trim())
                : new File(System.getProperty("user.home"), ".chatwave" + File.separator + "chatwave.properties");

        if (file.isFile()) {
            try (InputStream in = new FileInputStream(file)) {
                props.load(in);
                System.out.println("[AppConfig] Loaded settings from " + file.getAbsolutePath());
            } catch (IOException e) {
                System.err.println("[AppConfig] Could not read " + file.getAbsolutePath() + ": " + e.getMessage());
            }
        } else {
            System.out.println("[AppConfig] No config file at " + file.getAbsolutePath()
                    + " - using JVM options, environment variables and defaults.");
        }
        return props;
    }
}
