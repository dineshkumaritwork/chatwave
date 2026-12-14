package controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import entity.User;
import java.io.File;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;
import org.hibernate.Transaction;
import util.HibernateUtil;
import util.UploadStorage;


@WebServlet(name = "DeleteAccountController", urlPatterns = {"/DeleteAccountController"})
public class DeleteAccountController extends HttpServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        JsonObject out = new JsonObject();
        out.addProperty("status", false);

        int userId;
        try {
            userId = Integer.parseInt(request.getParameter("userId"));
        } catch (NumberFormatException | NullPointerException e) {
            out.addProperty("message", "Invalid user id");
            response.getWriter().write(gson.toJson(out));
            return;
        }

        Session s = null;
        Transaction tx = null;
        try {
            s = HibernateUtil.getSessionFactory().openSession();
            tx = s.beginTransaction();

            User user = (User) s.get(User.class, userId);
            if (user == null) {
                tx.rollback();
                out.addProperty("message", "Account not found");
                response.getWriter().write(gson.toJson(out));
                return;
            }

            // Children first (foreign keys), then the user.
            s.createQuery("delete from Chat c where c.from.id = :id or c.to.id = :id")
                    .setParameter("id", userId).executeUpdate();
            s.createQuery("delete from FriendList f where f.userId.id = :id or f.friendId.id = :id")
                    .setParameter("id", userId).executeUpdate();
            s.createQuery("delete from StatusStory st where st.user.id = :id")
                    .setParameter("id", userId).executeUpdate();
            s.createQuery("delete from User u where u.id = :id")
                    .setParameter("id", userId).executeUpdate();

            tx.commit();

            // Files are removed only after the database delete succeeded.
            deleteUserFiles(userId);

            out.addProperty("status", true);
            out.addProperty("message", "Account deleted");
        } catch (Exception e) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            e.printStackTrace();
            out.addProperty("message", "Could not delete account");
        } finally {
            if (s != null) {
                s.close();
            }
        }
        response.getWriter().write(gson.toJson(out));
    }

    private void deleteUserFiles(int userId) {
        try {
            UploadStorage.init(getServletContext());
            String id = String.valueOf(userId);

            deleteRecursively(new File(UploadStorage.getProfileImagesDir(), id));

            File mediaDir = UploadStorage.getMediaDir();
            File[] kinds = mediaDir.listFiles(); // image, video, file, story
            if (kinds != null) {
                for (File kind : kinds) {
                    if (kind.isDirectory()) {
                        deleteRecursively(new File(kind, id));
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("[DeleteAccount] File cleanup failed: " + e.getMessage());
        }
    }

    private void deleteRecursively(File f) {
        if (f == null || !f.exists()) {
            return;
        }
        File[] children = f.listFiles();
        if (children != null) {
            for (File c : children) {
                deleteRecursively(c);
            }
        }
        f.delete();
    }
}
