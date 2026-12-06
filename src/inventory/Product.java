package inventory;

import java.util.Locale;

/** Abstract base class for every item in the coffee shop stock. */
public abstract class Product {
    private String id;
    private String name;
    private double price;
    private int quantity;
    private int reorderLevel;

    protected Product(String id, String name, double price, int quantity, int reorderLevel) {
        setId(id);
        setName(name);
        setPrice(price);
        setQuantity(quantity);
        setReorderLevel(reorderLevel);
    }

    // ---- Getters ----
    public String getId() { return id; }
    public String getName() { return name; }
    public double getPrice() { return price; }
    public int getQuantity() { return quantity; }
    public int getReorderLevel() { return reorderLevel; }

    // ---- Setters with input validation (Encapsulation) ----
    public void setId(String id) {
        if (id == null || id.trim().isEmpty() || id.contains(","))
            throw new IllegalArgumentException("Product ID must not be empty or contain a comma.");
        this.id = id.trim().toUpperCase();
    }

    public void setName(String name) {
        if (name == null || name.trim().isEmpty() || name.contains(","))
            throw new IllegalArgumentException("Name must not be empty or contain a comma.");
        this.name = name.trim();
    }

    public void setPrice(double price) {
        if (price < 0) throw new IllegalArgumentException("Price cannot be negative.");
        this.price = price;
    }

    public void setQuantity(int quantity) {
        if (quantity < 0) throw new IllegalArgumentException("Quantity cannot be negative.");
        this.quantity = quantity;
    }

    public void setReorderLevel(int reorderLevel) {
        if (reorderLevel < 0) throw new IllegalArgumentException("Reorder level cannot be negative.");
        this.reorderLevel = reorderLevel;
    }

    // ---- Shared behaviour ----
    public boolean isLowStock() { return quantity <= reorderLevel; }

    public double value() { return quantity * price; }

    // ---- Overridden by each subclass (Polymorphism) ----
    public abstract String getType();
    protected abstract String getExtra();
    public abstract String getDetails();

    /** Category object for this product (links Product to Category). */
    public Category getCategory() {
        for (Category c : Category.all()) if (c.getCode().equals(getType())) return c;
        return null;
    }

    public String toCsv() {
        return String.join(",", getType(), id, name,
                String.format(Locale.US, "%.2f", price),
                String.valueOf(quantity), String.valueOf(reorderLevel), getExtra());
    }

    @Override
    public String toString() {
        return String.format(Locale.US, "%s | %s | %s | qty %d | $%.2f | reorder at %d | %s",
                id, name, getType(), quantity, price, reorderLevel, getDetails());
    }
}