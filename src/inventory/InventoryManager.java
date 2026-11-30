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
    private final Path productFile;
    private final Path transactionFile;

    public InventoryManager(String productFile, String transactionFile) {
        this.productFile = Paths.get(productFile);
        this.transactionFile = Paths.get(transactionFile);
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
