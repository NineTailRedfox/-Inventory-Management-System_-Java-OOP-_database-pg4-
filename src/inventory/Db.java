package inventory;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.Properties;

/**
 * PostgreSQL storage for the web app data (the 5 "ims_*" keys).
 * Connection settings are read from db.properties in the project root.
 */
public class Db {
    private static String url, user, password;

    /** Connect, create the table if needed, and import old data/web/*.json files once. */
    public static void init(Path jsonDir, List<String> keys) throws IOException {
        Properties p = new Properties();
        try (InputStream in = Files.newInputStream(Paths.get("db.properties"))) {
            p.load(in);
        }
        url = p.getProperty("db.url");
        user = p.getProperty("db.user");
        password = p.getProperty("db.password");

        try (Connection c = open(); Statement s = c.createStatement()) {
            s.execute("CREATE TABLE IF NOT EXISTS app_state ("
                    + "key VARCHAR(50) PRIMARY KEY, "
                    + "value JSONB NOT NULL, "
                    + "updated_at TIMESTAMP NOT NULL DEFAULT now())");
        } catch (SQLException e) {
            throw new IOException(e.getMessage(), e);
        }

        // First run: copy the old JSON files into the database
        for (String k : keys) {
            if (get(k) != null) continue;
            Path f = jsonDir.resolve(k + ".json");
            if (!Files.exists(f)) continue;
            String raw = new String(Files.readAllBytes(f), StandardCharsets.UTF_8).trim();
            if (!raw.isEmpty()) {
                save(k, raw);
                System.out.println("Imported " + f.getFileName() + " into PostgreSQL");
            }
        }
    }

    private static Connection open() throws SQLException {
        return DriverManager.getConnection(url, user, password);
    }

    /** Returns the JSON text for a key, or null if there is none. */
    public static String get(String key) throws IOException {
        try (Connection c = open();
             PreparedStatement ps = c.prepareStatement("SELECT value::text FROM app_state WHERE key = ?")) {
            ps.setString(1, key);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString(1) : null;
            }
        } catch (SQLException e) {
            throw new IOException(e.getMessage(), e);
        }
    }

    /** Insert or update the JSON text for a key. */
    public static void save(String key, String json) throws IOException {
        String sql = "INSERT INTO app_state (key, value, updated_at) VALUES (?, ?::jsonb, now()) "
                   + "ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()";
        try (Connection c = open(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, key);
            ps.setString(2, json);
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new IOException(e.getMessage(), e);
        }
    }
}
