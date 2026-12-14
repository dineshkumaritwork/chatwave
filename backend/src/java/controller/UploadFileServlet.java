package controller;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import util.UploadStorage;

@WebServlet(name = "UploadFileServlet", urlPatterns = {"/media/*", "/profile-images/*"})
public class UploadFileServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        serve(request, response, true);
    }

    @Override
    protected void doHead(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        serve(request, response, false);
    }

    private void serve(HttpServletRequest request, HttpServletResponse response, boolean sendBody)
            throws IOException {

        UploadStorage.init(getServletContext());

        String relative = request.getServletPath()
                + (request.getPathInfo() == null ? "" : request.getPathInfo());
        while (relative.startsWith("/")) {
            relative = relative.substring(1);
        }

        File file = UploadStorage.resolve(relative);
        if (file == null || !file.isFile()) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        long lastModified = file.lastModified();
        try {
            long ifModifiedSince = request.getDateHeader("If-Modified-Since");
            if (ifModifiedSince != -1 && lastModified / 1000 <= ifModifiedSince / 1000) {
                response.setStatus(HttpServletResponse.SC_NOT_MODIFIED);
                return;
            }
        } catch (IllegalArgumentException ignored) {
            // unparsable date header: just send the file
        }

        String contentType = contentTypeFor(file.getName());
        response.setContentType(contentType);
        response.setDateHeader("Last-Modified", lastModified);
        response.setHeader("X-Content-Type-Options", "nosniff");
       
        response.setHeader("Cache-Control",
                relative.startsWith(UploadStorage.PROFILE_DIR_NAME + "/") ? "no-cache" : "public, max-age=86400");
        if (!isInlineSafe(contentType)) {
            response.setHeader("Content-Disposition",
                    "attachment; filename=\"" + file.getName().replaceAll("[^A-Za-z0-9._-]", "_") + "\"");
        }

        long length = file.length();
        long start = 0;
        long end = length - 1;
        boolean partial = false;

        String range = request.getHeader("Range");
        if (range != null && range.startsWith("bytes=") && length > 0) {
            String spec = range.substring("bytes=".length()).trim();
            int comma = spec.indexOf(',');
            if (comma >= 0) {
                spec = spec.substring(0, comma).trim(); // only the first range is honoured
            }
            int dash = spec.indexOf('-');
            try {
                long rangeStart;
                long rangeEnd = length - 1;
                if (dash == 0) {                       // "-N": last N bytes
                    long suffix = Long.parseLong(spec.substring(1));
                    if (suffix <= 0) {
                        throw new NumberFormatException();
                    }
                    rangeStart = Math.max(0, length - suffix);
                } else if (dash > 0) {                 // "N-" or "N-M"
                    rangeStart = Long.parseLong(spec.substring(0, dash));
                    if (dash < spec.length() - 1) {
                        rangeEnd = Math.min(Long.parseLong(spec.substring(dash + 1)), length - 1);
                    }
                } else {
                    throw new NumberFormatException();
                }
                if (rangeStart >= length) {
                    response.setHeader("Content-Range", "bytes */" + length);
                    response.sendError(HttpServletResponse.SC_REQUESTED_RANGE_NOT_SATISFIABLE);
                    return;
                }
                if (rangeEnd >= rangeStart) {
                    start = rangeStart;
                    end = rangeEnd;
                    partial = true;
                }
            } catch (NumberFormatException ignored) {
                // malformed Range header: ignore it and send the whole file
            }
        }

        response.setHeader("Accept-Ranges", "bytes");
        if (partial) {
            response.setStatus(HttpServletResponse.SC_PARTIAL_CONTENT);
            response.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + length);
        }
        long contentLength = length == 0 ? 0 : end - start + 1;
        response.setContentLengthLong(contentLength);

        if (!sendBody || contentLength == 0) {
            return;
        }

        try (InputStream in = new FileInputStream(file); OutputStream out = response.getOutputStream()) {
            long skipped = 0;
            while (skipped < start) {
                long n = in.skip(start - skipped);
                if (n <= 0) {
                    break;
                }
                skipped += n;
            }
            byte[] buffer = new byte[16 * 1024];
            long remaining = contentLength;
            while (remaining > 0) {
                int read = in.read(buffer, 0, (int) Math.min(buffer.length, remaining));
                if (read < 0) {
                    break;
                }
                out.write(buffer, 0, read);
                remaining -= read;
            }
        }
    }

    private String contentTypeFor(String name) {
        int dot = name.lastIndexOf('.');
        String ext = dot >= 0 ? name.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        switch (ext) {
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "png":  return "image/png";
            case "gif":  return "image/gif";
            case "webp": return "image/webp";
            case "mp4":  return "video/mp4";
            case "mov":  return "video/quicktime";
            case "webm": return "video/webm";
            case "mkv":  return "video/x-matroska";
            case "avi":  return "video/x-msvideo";
            case "3gp":  return "video/3gpp";
            case "pdf":  return "application/pdf";
            default:
                String detected = getServletContext().getMimeType(name);
                return detected != null ? detected : "application/octet-stream";
        }
    }

    /** Only plain media may render inline; everything else (html, svg, ...) is forced to download. */
    private static boolean isInlineSafe(String contentType) {
        if (contentType.contains("svg")) {
            return false;
        }
        return contentType.startsWith("image/") || contentType.startsWith("video/")
                || contentType.startsWith("audio/") || contentType.equals("application/pdf");
    }
}
