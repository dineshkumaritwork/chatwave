package util ;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

public class HibernateUtil {

    private static final SessionFactory sessionFactory;

    static {
        try {
            Configuration configure = new Configuration();
            configure.configure("hibernate.cfg.xml");
            // Credentials are NOT in hibernate.cfg.xml; they come from util.AppConfig
            configure.setProperty("hibernate.connection.url", AppConfig.dbUrl());
            configure.setProperty("hibernate.connection.username", AppConfig.dbUser());
            configure.setProperty("hibernate.connection.password", AppConfig.dbPassword());
            sessionFactory = configure.buildSessionFactory();
        } catch (Throwable ex) {
            System.err.println("Initial SessionFactory creation failed." + ex);
            throw new ExceptionInInitializerError(ex);
        }
    }

    public static SessionFactory getSessionFactory() {
        return sessionFactory;
    }

    public static void shutdown() {
        getSessionFactory().close();
    }
}
