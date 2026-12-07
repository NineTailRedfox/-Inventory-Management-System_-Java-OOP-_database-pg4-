package inventory;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** All business logic: products, stock movements, reports and CSV storage. */
public class InventoryManager {
    private final ArrayList<Product> products = new ArrayList<>();
    private final ArrayList<StockTransaction> transactions = new ArrayList<>();
    private final ArrayList<Supplier> suppliers = new ArrayList<>();
    private final Path supplierFile;
    private final Path productFile;
    private final Path transactionFile;

    public InventoryManager(String productFile, String transactionFile) {
        this.productFile = Paths.get(productFile);
        this.transactionFile = Paths.get(transactionFile);
        this.supplierFile = this.productFile.resolveSibling("suppliers.csv");
    }

    // ---------- CRUD ----------
    public void addProduct(Product p) {
        if (findById(p.getId()) != null)
            throw new IllegalArgumentException("A product with ID " + p.getId() + " already exists.");
        products.add(p);
    }

    public Product findById(String id) {
        for (Product p : products)
            if (p.getId().equalsIgnoreCase(id.trim())) return p;
        return null;
    }

    /** Matches an exact ID or any name containing the keyword. */
    public List<Product> search(String keyword) {
        String k = keyword.trim().toLowerCase();
        List<Product> result = new ArrayList<>();
        for (Product p : products)
            if (p.getId().equalsIgnoreCase(k) || p.getName().toLowerCase().contains(k)) result.add(p);
        return result;
    }

    public boolean deleteProduct(String id) {
        Product p = findById(id);
        return p != null && products.remove(p);
    }

    // ---------- Suppliers ----------
    public void addSupplier(Supplier s) {
        if (findSupplier(s.getId()) != null)
            throw new IllegalArgumentException("A supplier with ID " + s.getId() + " already exists.");
        suppliers.add(s);
    }

    public Supplier findSupplier(String id) {
        for (Supplier s : suppliers)
            if (s.getId().equalsIgnoreCase(id.trim())) return s;
        return null;
    }

    public boolean deleteSupplier(String id) {
        Supplier s = findSupplier(id);
        return s != null && suppliers.remove(s);
    }

    public List<Supplier> getSuppliers() { return suppliers; }

    /** Stock In that also records which supplier delivered the goods (kept in the note). */
    public void stockIn(String id, int qty, String note, String supplierId) {
        Supplier s = findSupplier(supplierId);
        if (s == null) throw new IllegalArgumentException("No supplier with ID " + supplierId + ".");
        String extra = (note == null || note.trim().isEmpty()) ? "" : " - " + note.trim();
        stockIn(id, qty, "Supplier: " + s.getName() + extra);
    }

    // ---------- Stock movements ----------
    public void stockIn(String id, int qty, String note) {
        Product p = requireProduct(id);
        if (qty <= 0) throw new IllegalArgumentException("Quantity must be greater than 0.");
        p.setQuantity(p.getQuantity() + qty);
        transactions.add(new StockTransaction(p.getId(), StockTransaction.Type.IN, qty, LocalDateTime.now(), note));
    }

    public void stockOut(String id, int qty, String note) throws InsufficientStockException {
        Product p = requireProduct(id);
        if (qty <= 0) throw new IllegalArgumentException("Quantity must be greater than 0.");
        if (qty > p.getQuantity()) throw new InsufficientStockException(p.getName(), p.getQuantity(), qty);
        p.setQuantity(p.getQuantity() - qty);
        transactions.add(new StockTransaction(p.getId(), StockTransaction.Type.OUT, qty, LocalDateTime.now(), note));
    }

    private Product requireProduct(String id) {
        Product p = findById(id);
        if (p == null) throw new IllegalArgumentException("No product found with ID " + id.trim().toUpperCase() + ".");
        return p;
    }

    // ---------- Reports ----------
    public double totalValue() {
        double total = 0;
        for (Product p : products) total += p.value();
        return total;
    }

    public List<Product> lowStockList() {
        List<Product> low = new ArrayList<>();
        for (Product p : products) if (p.isLowStock()) low.add(p);
        return low;
    }

    /** Total units and value for one category. Returns {productCount, units, value}. */
    public double[] categoryTotals(Category c) {
        int n = 0, units = 0;
        double value = 0;
        for (Product p : products) {
            if (p.getCategory() == c) { n++; units += p.getQuantity(); value += p.value(); }
        }
        return new double[] { n, units, value };
    }

    /** Total quantity moved for a transaction type (IN or OUT). */
    public int totalMoved(StockTransaction.Type type) {
        int sum = 0;
        for (StockTransaction t : transactions) if (t.getType() == type) sum += t.getQuantity();
        return sum;
    }

    /** Printable Stock Report: summary by category, low stock and movement totals. */
    public String stockReport() {
        StringBuilder sb = new StringBuilder();
        sb.append("========== STOCK REPORT ==========\n");
        sb.append(String.format("%-14s %9s %7s %10s%n", "CATEGORY", "PRODUCTS", "UNITS", "VALUE"));
        for (Category c : Category.all()) {
            double[] t = categoryTotals(c);
            sb.append(String.format(java.util.Locale.US, "%-14s %9d %7d %10.2f%n", c.getDisplayName(), (int) t[0], (int) t[1], t[2]));
        }
        sb.append(String.format(java.util.Locale.US, "%-14s %9d %7d %10.2f%n", "TOTAL", products.size(), totalUnits(), totalValue()));
        sb.append(String.format("%nLow stock items : %d%n", lowStockList().size()));
        for (Product p : lowStockList())
            sb.append("  - " + p.getId() + " " + p.getName() + " (" + p.getQuantity() + " left, reorder at " + p.getReorderLevel() + ")\n");
        sb.append(String.format("Stock In  total : %d units%n", totalMoved(StockTransaction.Type.IN)));
        sb.append(String.format("Stock Out total : %d units%n", totalMoved(StockTransaction.Type.OUT)));
        return sb.toString();
    }

    public int totalUnits() {
        int units = 0;
        for (Product p : products) units += p.getQuantity();
        return units;
    }

    public List<Product> getProducts() { return products; }
    public List<StockTransaction> getTransactions() { return transactions; }

    // ---------- CSV storage ----------
    /** Loads both files if they exist. Returns the number of products loaded. */
    public int load() throws IOException {
        products.clear();
        transactions.clear();
        if (Files.exists(productFile)) {
            for (String line : Files.readAllLines(productFile, StandardCharsets.UTF_8)) {
                if (line.trim().isEmpty() || line.startsWith("#")) continue;
                try {
                    products.add(productFromCsv(line));
                } catch (RuntimeException e) {
                    System.out.println("Skipped bad product line: " + line);
                }
            }
        }
        suppliers.clear();
        if (Files.exists(supplierFile)) {
            for (String line : Files.readAllLines(supplierFile, StandardCharsets.UTF_8)) {
                if (line.trim().isEmpty() || line.startsWith("#")) continue;
                try {
                    suppliers.add(Supplier.fromCsv(line));
                } catch (RuntimeException e) {
                    System.out.println("Skipped bad supplier line: " + line);
                }
            }
        }
        if (Files.exists(transactionFile)) {
            for (String line : Files.readAllLines(transactionFile, StandardCharsets.UTF_8)) {
                if (line.trim().isEmpty() || line.startsWith("#")) continue;
                try {
                    transactions.add(StockTransaction.fromCsv(line));
                } catch (RuntimeException e) {
                    System.out.println("Skipped bad transaction line: " + line);
                }
            }
        }
        return products.size();
    }

    public void save() throws IOException {
        List<String> lines = new ArrayList<>();
        lines.add("# type,id,name,price,quantity,reorderLevel,extra");
        for (Product p : products) lines.add(p.toCsv());
        write(productFile, lines);

        List<String> tx = new ArrayList<>();
        tx.add("# dateTime,productId,type,quantity,note");
        for (StockTransaction t : transactions) tx.add(t.toCsv());
        write(transactionFile, tx);

        List<String> sup = new ArrayList<>();
        sup.add("# id,name,phone,email");
        for (Supplier s : suppliers) sup.add(s.toCsv());
        write(supplierFile, sup);
    }

    private void write(Path file, List<String> lines) throws IOException {
        if (file.getParent() != null) Files.createDirectories(file.getParent());
        Files.write(file, lines, StandardCharsets.UTF_8);
    }

    private Product productFromCsv(String line) {
        String[] p = line.split(",", -1);
        if (p.length < 7) throw new IllegalArgumentException("Too few fields");
        String id = p[1], name = p[2];
        double price = Double.parseDouble(p[3]);
        int qty = Integer.parseInt(p[4]);
        int reorder = Integer.parseInt(p[5]);
        switch (p[0]) {
            case "COFFEE":    return new CoffeeBean(id, name, price, qty, reorder, p[6]);
            case "DAIRY":     return new Dairy(id, name, price, qty, reorder, LocalDate.parse(p[6]));
            case "PACKAGING": return new Packaging(id, name, price, qty, reorder, p[6]);
            default: throw new IllegalArgumentException("Unknown type " + p[0]);
        }
    }
}