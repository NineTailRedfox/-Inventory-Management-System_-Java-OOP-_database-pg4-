package inventory;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;

/**
 * Tiny web server (JDK only, no libraries).
 *  1. Serves the files in the web/ folder.
 *  2. Keeps ONE copy of the web app data in PostgreSQL  (GET/POST /api/state).
 * Every browser tab and every address (file:// or localhost) now reads the same data,
 * so Dashboard, Inventory and Reports can never show different numbers.
 */
public class WebServer {
    private static final List<String> KEYS = Arrays.asList("ims_items", "ims_tx", "ims_log", "ims_users", "ims_suppliers");
    private static final Object LOCK = new Object();
    private static final int MAX_BODY = 5 * 1024 * 1024;

    private static Path webRoot;
    private static Path dataDir;

    public static void main(String[] args) throws IOException {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        webRoot = Paths.get("web").toAbsolutePath().normalize();
        dataDir = Paths.get("data", "web").toAbsolutePath().normalize();
        if (!Files.isDirectory(webRoot)) {
            System.out.println("Cannot find the web folder: " + webRoot);
            System.out.println("Run this program from the project root (the folder that contains web/ and src/).");
            return;
        }
        Files.createDirectories(dataDir);

        try {
            Db.init(dataDir, KEYS);
            System.out.println("Connected to PostgreSQL.");
        } catch (Exception e) {
            System.out.println("Cannot connect to PostgreSQL: " + e.getMessage());
            System.out.println("Check db.properties (url, user, password) and that PostgreSQL is running.");
            return;
        }

        HttpServer server = HttpServer.create(new InetSocketAddress(java.net.InetAddress.getLoopbackAddress(), port), 0);
        server.createContext("/", WebServer::handle);
        server.start();

        String url = "http://localhost:" + port + "/login.html";
        System.out.println("Brew & Beans web server is running.");
        System.out.println("Open:  " + url);
        System.out.println("Data:  PostgreSQL");
        System.out.println("Keep this window open. Press Ctrl+C to stop.");
        try {
            java.awt.Desktop.getDesktop().browse(URI.create(url));
        } catch (Exception e) {
            // no desktop available: the user can open the URL manually
        }
    }

    private static void handle(HttpExchange ex) throws IOException {
        try {
            ex.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            ex.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            ex.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");
            ex.getResponseHeaders().add("Access-Control-Allow-Private-Network", "true");
            ex.getResponseHeaders().add("Cache-Control", "no-store");

            String method = ex.getRequestMethod();
            String path = ex.getRequestURI().getPath();

            if (method.equals("OPTIONS")) {
                send(ex, 204, "text/plain", new byte[0]);
            } else if (path.equals("/api/state")) {
                if (method.equals("GET")) getState(ex);
                else if (method.equals("POST")) postState(ex);
                else send(ex, 405, "text/plain", "Method not allowed".getBytes(StandardCharsets.UTF_8));
            } else if (method.equals("GET")) {
                serveFile(ex, path);
            } else {
                send(ex, 405, "text/plain", "Method not allowed".getBytes(StandardCharsets.UTF_8));
            }
        } catch (RuntimeException e) {
            send(ex, 500, "text/plain", ("Server error: " + e.getMessage()).getBytes(StandardCharsets.UTF_8));
        }
    }

    // ---------- /api/state ----------
    private static void getState(HttpExchange ex) throws IOException {
        StringBuilder sb = new StringBuilder("{");
        synchronized (LOCK) {
            boolean first = true;
            for (String k : KEYS) {
                String raw = Db.get(k);
                if (raw == null || raw.trim().isEmpty()) continue;
                if (!first) sb.append(',');
                sb.append('"').append(k).append("\":").append(raw);
                first = false;
            }
        }
        sb.append('}');
        send(ex, 200, "application/json; charset=utf-8", sb.toString().getBytes(StandardCharsets.UTF_8));
    }

    private static void postState(HttpExchange ex) throws IOException {
        String query = ex.getRequestURI().getQuery();
        String key = null;
        if (query != null && query.startsWith("key=")) key = query.substring(4);
        if (key == null || !KEYS.contains(key)) {
            send(ex, 400, "text/plain", "Unknown key".getBytes(StandardCharsets.UTF_8));
            return;
        }
        byte[] body = readBody(ex.getRequestBody());
        synchronized (LOCK) {
            Db.save(key, new String(body, StandardCharsets.UTF_8));
        }
        send(ex, 200, "text/plain", "ok".getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] readBody(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > MAX_BODY) throw new IOException("Body too large");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    // ---------- static files ----------
    private static void serveFile(HttpExchange ex, String path) throws IOException {
        if (path.equals("/")) path = "/login.html";
        Path file = webRoot.resolve(path.substring(1)).normalize();
        if (!file.startsWith(webRoot) || !Files.isRegularFile(file)) {
            send(ex, 404, "text/plain", "Not found".getBytes(StandardCharsets.UTF_8));
            return;
        }
        send(ex, 200, contentType(file.getFileName().toString()), Files.readAllBytes(file));
    }

    private static String contentType(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".html")) return "text/html; charset=utf-8";
        if (n.endsWith(".js")) return "text/javascript; charset=utf-8";
        if (n.endsWith(".css")) return "text/css; charset=utf-8";
        if (n.endsWith(".json")) return "application/json; charset=utf-8";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".csv")) return "text/csv; charset=utf-8";
        return "application/octet-stream";
    }

    private static void send(HttpExchange ex, int code, String type, byte[] body) throws IOException {
        ex.getResponseHeaders().set("Content-Type", type);
        if (code == 204) {
            ex.sendResponseHeaders(204, -1);
        } else {
            ex.sendResponseHeaders(code, body.length);
            try (OutputStream os = ex.getResponseBody()) {
                os.write(body);
            }
        }
        ex.close();
    }
}
