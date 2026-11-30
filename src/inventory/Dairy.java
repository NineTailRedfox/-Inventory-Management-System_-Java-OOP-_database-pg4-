package inventory;

import java.time.LocalDate;

public class Dairy extends Product {
    private LocalDate expiryDate;

    public Dairy(String id, String name, double price, int quantity, int reorderLevel, LocalDate expiryDate) {
        super(id, name, price, quantity, reorderLevel);
        setExpiryDate(expiryDate);
    }

    public LocalDate getExpiryDate() { return expiryDate; }

    public void setExpiryDate(LocalDate expiryDate) {
        if (expiryDate == null) throw new IllegalArgumentException("Expiry date is required.");
        this.expiryDate = expiryDate;
    }

    public boolean isExpired() { return expiryDate.isBefore(LocalDate.now()); }

    @Override public String getType() { return "DAIRY"; }
    @Override protected String getExtra() { return expiryDate.toString(); }
    @Override public String getDetails() {
        return "Expires: " + expiryDate + (isExpired() ? " (EXPIRED)" : "");
    }
}
