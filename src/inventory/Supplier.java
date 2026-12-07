package inventory;

/** A supplier we buy stock from (beans, milk, cups ...). */
public class Supplier {
    private String id;
    private String name;
    private String phone;
    private String email;

    public Supplier(String id, String name, String phone, String email) {
        setId(id);
        setName(name);
        this.phone = clean(phone);
        this.email = clean(email);
    }

    private static String clean(String s) { return s == null ? "" : s.trim().replace(",", ";"); }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getPhone() { return phone; }
    public String getEmail() { return email; }

    public void setId(String id) {
        if (id == null || id.trim().isEmpty()) throw new IllegalArgumentException("Supplier ID must not be empty.");
        this.id = clean(id);
    }
    public void setName(String name) {
        if (name == null || name.trim().isEmpty()) throw new IllegalArgumentException("Supplier name must not be empty.");
        this.name = clean(name);
    }
    public void setPhone(String phone) { this.phone = clean(phone); }
    public void setEmail(String email) { this.email = clean(email); }

    public String toCsv() { return id + "," + name + "," + phone + "," + email; }

    public static Supplier fromCsv(String line) {
        String[] p = line.split(",", -1);
        if (p.length < 4) throw new IllegalArgumentException("Too few fields");
        return new Supplier(p[0], p[1], p[2], p[3]);
    }

    @Override
    public String toString() {
        return String.format("%-6s %-24s %-14s %s", id, name, phone, email);
    }
}