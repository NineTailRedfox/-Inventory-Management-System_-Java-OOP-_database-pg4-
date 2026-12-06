package inventory;

/** A product category (Coffee Bean, Dairy, Packaging). Each Product belongs to one. */
public class Category {
    private final String code;          // matches Product.getType(): COFFEE, DAIRY, PACKAGING
    private final String displayName;

    public static final Category COFFEE = new Category("COFFEE", "Coffee Bean");
    public static final Category DAIRY = new Category("DAIRY", "Dairy");
    public static final Category PACKAGING = new Category("PACKAGING", "Packaging");

    private Category(String code, String displayName) {
        this.code = code;
        this.displayName = displayName;
    }

    public String getCode() { return code; }
    public String getDisplayName() { return displayName; }

    public static Category[] all() { return new Category[] { COFFEE, DAIRY, PACKAGING }; }

    @Override
    public String toString() { return displayName; }
}