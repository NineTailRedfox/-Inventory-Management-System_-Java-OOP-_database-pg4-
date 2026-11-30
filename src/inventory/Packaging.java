package inventory;

public class Packaging extends Product {
    private String size;

    public Packaging(String id, String name, double price, int quantity, int reorderLevel, String size) {
        super(id, name, price, quantity, reorderLevel);
        setSize(size);
    }

    public String getSize() { return size; }

    public void setSize(String size) {
        if (size == null || size.trim().isEmpty() || size.contains(","))
            throw new IllegalArgumentException("Size must not be empty or contain a comma.");
        this.size = size.trim();
    }

    @Override public String getType() { return "PACKAGING"; }
    @Override protected String getExtra() { return size; }
    @Override public String getDetails() { return "Size: " + size; }
}
