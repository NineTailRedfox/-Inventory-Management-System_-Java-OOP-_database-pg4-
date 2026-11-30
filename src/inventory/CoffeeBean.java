package inventory;

public class CoffeeBean extends Product {
    private String roastLevel;

    public CoffeeBean(String id, String name, double price, int quantity, int reorderLevel, String roastLevel) {
        super(id, name, price, quantity, reorderLevel);
        setRoastLevel(roastLevel);
    }

    public String getRoastLevel() { return roastLevel; }

    public void setRoastLevel(String roastLevel) {
        if (roastLevel == null || roastLevel.trim().isEmpty() || roastLevel.contains(","))
            throw new IllegalArgumentException("Roast level must not be empty or contain a comma.");
        this.roastLevel = roastLevel.trim();
    }

    @Override public String getType() { return "COFFEE"; }
    @Override protected String getExtra() { return roastLevel; }
    @Override public String getDetails() { return "Roast: " + roastLevel; }
}
