package inventory;

import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Scanner;

/** Console menu only. All business rules live in InventoryManager. */
public class Main {
    private static final Scanner in = new Scanner(System.in);
    private static final InventoryManager manager =
            new InventoryManager("data/inventory.csv", "data/transactions.csv");

    public static void main(String[] args) {
        try {
            System.out.println("Loaded " + manager.load() + " products from data/inventory.csv");
        } catch (IOException e) {
            System.out.println("Could not read data files: " + e.getMessage());
        }
        try {
            boolean running = true;
            while (running) {
                printMenu();
                switch (readInt("Choose an option: ", 0, 12)) {
                    case 1: addProduct(); break;
                    case 2: printTable(manager.getProducts()); break;
                    case 3: searchProduct(); break;
                    case 4: updateProduct(); break;
                    case 5: deleteProduct(); break;
                    case 6: stockIn(); break;
                    case 7: stockOut(); break;
                    case 8: System.out.printf(Locale.US, "Total inventory value: $%.2f%n", manager.totalValue()); break;
                    case 9: lowStockAlert(); break;
                    case 10: history(); break;
                    case 11: System.out.print(manager.stockReport()); break;
                    case 12: supplierMenu(); break;
                    default: running = false;
                }
            }
        } catch (NoSuchElementException e) {
            System.out.println("\nInput closed.");
        }
        save();
        System.out.println("Goodbye!");
    }

    private static void printMenu() {
        System.out.println("\n===== BREW & BEANS INVENTORY =====");
        System.out.println(" 1. Add New Product         6. Stock In");
        System.out.println(" 2. View Product List       7. Stock Out");
        System.out.println(" 3. Search Product          8. Calculate Inventory Value");
        System.out.println(" 4. Update Product          9. Low Stock Alert");
        System.out.println(" 5. Delete Product         10. Transaction History");
        System.out.println("11. Stock Report             12. Supplier Management");
        System.out.println(" 0. Save and Exit");
    }

    // ---------- Menu actions ----------
    private static void addProduct() {
        System.out.println("Type: 1) Coffee Bean  2) Dairy  3) Packaging");
        int type = readInt("Choose type: ", 1, 3);
        String id = readText("Product ID: ");
        if (manager.findById(id) != null) {
            System.out.println("Error: that ID already exists.");
            return;
        }
        String name = readText("Name: ");
        double price = readDouble("Price ($): ", 0);
        int qty = readInt("Quantity: ", 0, Integer.MAX_VALUE);
        int reorder = readInt("Reorder level: ", 0, Integer.MAX_VALUE);
        try {
            Product p;
            if (type == 1) p = new CoffeeBean(id, name, price, qty, reorder, readText("Roast level: "));
            else if (type == 2) p = new Dairy(id, name, price, qty, reorder, readDate("Expiry date (yyyy-MM-dd): "));
            else p = new Packaging(id, name, price, qty, reorder, readText("Size: "));
            manager.addProduct(p);
            save();
            System.out.println("Added: " + p);
        } catch (IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }

    private static void searchProduct() {
        List<Product> found = manager.search(readText("Enter ID or name keyword: "));
        if (found.isEmpty()) System.out.println("No product found.");
        else printTable(found);
    }

    private static void updateProduct() {
        Product p = manager.findById(readText("Product ID to update: "));
        if (p == null) {
            System.out.println("No product found.");
            return;
        }
        System.out.println("Current: " + p);
        System.out.println("(press Enter to keep the current value)");
        try {
            String name = readOptional("New name: ");
            if (!name.isEmpty()) p.setName(name);
            String price = readOptional("New price: ");
            if (!price.isEmpty()) p.setPrice(Double.parseDouble(price));
            String reorder = readOptional("New reorder level: ");
            if (!reorder.isEmpty()) p.setReorderLevel(Integer.parseInt(reorder));
            save();
            System.out.println("Updated: " + p);
        } catch (NumberFormatException e) {
            System.out.println("Error: please enter a valid number.");
        } catch (IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }

    private static void deleteProduct() {
        String id = readText("Product ID to delete: ");
        Product p = manager.findById(id);
        if (p == null) {
            System.out.println("No product found.");
            return;
        }
        if (readOptional("Delete " + p.getName() + "? (y/n): ").equalsIgnoreCase("y")) {
            manager.deleteProduct(id);
            save();
            System.out.println("Deleted.");
        } else {
            System.out.println("Cancelled.");
        }
    }

    private static void stockIn() {
        String id = readText("Product ID: ");
        int qty = readInt("Quantity to add: ", 1, Integer.MAX_VALUE);
        String note = readOptional("Note (optional): ");
        String supplierId = readOptional("Supplier ID (press Enter to skip): ");
        try {
            if (supplierId.isEmpty()) manager.stockIn(id, qty, note);
            else manager.stockIn(id, qty, note, supplierId);
            save();
            System.out.println("Stock In recorded. New quantity: " + manager.findById(id).getQuantity());
        } catch (IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }

    private static void supplierMenu() {
        while (true) {
            System.out.println("\n--- Supplier Management ---");
            System.out.println("1. List suppliers  2. Add supplier  3. Update supplier  4. Delete supplier  0. Back");
            int c = readInt("Choose: ", 0, 4);
            if (c == 0) return;
            try {
                if (c == 1) {
                    if (manager.getSuppliers().isEmpty()) System.out.println("No suppliers yet.");
                    for (Supplier s : manager.getSuppliers()) System.out.println(s);
                } else if (c == 2) {
                    manager.addSupplier(new Supplier(readText("Supplier ID: "), readText("Name: "),
                            readOptional("Phone (optional): "), readOptional("Email (optional): ")));
                    save();
                    System.out.println("Supplier added.");
                } else if (c == 3) {
                    Supplier s = manager.findSupplier(readText("Supplier ID to update: "));
                    if (s == null) { System.out.println("No supplier found."); continue; }
                    System.out.println("Current: " + s + "\n(press Enter to keep the current value)");
                    String name = readOptional("New name: ");
                    if (!name.isEmpty()) s.setName(name);
                    String phone = readOptional("New phone: ");
                    if (!phone.isEmpty()) s.setPhone(phone);
                    String email = readOptional("New email: ");
                    if (!email.isEmpty()) s.setEmail(email);
                    save();
                    System.out.println("Updated: " + s);
                } else {
                    String id = readText("Supplier ID to delete: ");
                    if (manager.findSupplier(id) == null) System.out.println("No supplier found.");
                    else if (readOptional("Delete supplier " + id + "? (y/n): ").equalsIgnoreCase("y")) {
                        manager.deleteSupplier(id);
                        save();
                        System.out.println("Deleted.");
                    }
                }
            } catch (IllegalArgumentException e) {
                System.out.println("Error: " + e.getMessage());
            }
        }
    }

    private static void stockOut() {
        String id = readText("Product ID: ");
        int qty = readInt("Quantity to remove: ", 1, Integer.MAX_VALUE);
        String note = readOptional("Note (optional): ");
        try {
            manager.stockOut(id, qty, note);
            save();
            System.out.println("Stock Out recorded. New quantity: " + manager.findById(id).getQuantity());
        } catch (InsufficientStockException | IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }

    private static void lowStockAlert() {
        List<Product> low = manager.lowStockList();
        if (low.isEmpty()) {
            System.out.println("All items are above their reorder level.");
        } else {
            System.out.println("*** LOW STOCK ALERT ***");
            printTable(low);
        }
    }

    private static void history() {
        if (manager.getTransactions().isEmpty()) {
            System.out.println("No transactions yet.");
            return;
        }
        System.out.println("DATE             ID      TYPE QTY    NOTE");
        for (StockTransaction t : manager.getTransactions()) System.out.println(t);
    }

    // ---------- Display ----------
    private static void printTable(List<Product> list) {
        if (list.isEmpty()) {
            System.out.println("No products.");
            return;
        }
        System.out.printf("%-6s %-22s %-10s %5s %8s %7s %9s  %-4s %s%n",
                "ID", "NAME", "TYPE", "QTY", "PRICE", "REORDER", "VALUE", "STAT", "DETAILS");
        for (Product p : list) {
            System.out.printf(Locale.US, "%-6s %-22s %-10s %5d %8.2f %7d %9.2f  %-4s %s%n",
                    p.getId(), p.getName(), p.getType(), p.getQuantity(), p.getPrice(),
                    p.getReorderLevel(), p.value(), p.isLowStock() ? "LOW" : "OK", p.getDetails());
        }
    }

    private static void save() {
        try {
            manager.save();
        } catch (IOException e) {
            System.out.println("Warning: could not save data: " + e.getMessage());
        }
    }

    // ---------- Validated input helpers ----------
    private static String readOptional(String prompt) {
        System.out.print(prompt);
        return in.nextLine().trim();
    }

    private static String readText(String prompt) {
        while (true) {
            String s = readOptional(prompt);
            if (s.isEmpty()) System.out.println("Input cannot be empty.");
            else if (s.contains(",")) System.out.println("Please do not use commas.");
            else return s;
        }
    }

    private static int readInt(String prompt, int min, int max) {
        while (true) {
            try {
                int v = Integer.parseInt(readOptional(prompt));
                if (v >= min && v <= max) return v;
                System.out.println("Enter a number from " + min + (max == Integer.MAX_VALUE ? " up." : " to " + max + "."));
            } catch (NumberFormatException e) {
                System.out.println("Invalid number. Try again.");
            }
        }
    }

    private static double readDouble(String prompt, double min) {
        while (true) {
            try {
                double v = Double.parseDouble(readOptional(prompt));
                if (v >= min) return v;
                System.out.println("Value cannot be below " + min + ".");
            } catch (NumberFormatException e) {
                System.out.println("Invalid number. Try again.");
            }
        }
    }

    private static LocalDate readDate(String prompt) {
        while (true) {
            try {
                return LocalDate.parse(readOptional(prompt));
            } catch (DateTimeParseException e) {
                System.out.println("Invalid date. Use yyyy-MM-dd, for example 2027-01-15.");
            }
        }
    }
}