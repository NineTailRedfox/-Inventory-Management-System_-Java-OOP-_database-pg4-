# Brew & Beans Inventory Management System (Group 4)

Java console application for a coffee shop stock inventory, plus an optional web screen.

## Folder layout
```
InventoryManagementSystem/
  .project, .classpath      Eclipse project files
  src/inventory/*.java      Java source code (8 files)
  data/                     inventory.csv and transactions.csv (sample data is fictional)
  web/                      index.html, style.css, app.js (keep these 3 together)
  run-java.bat              Windows: compile and run the Java program
  open-web.bat              Windows: open the web screen
  README.md, TEST_CASES.md
```

## Run the Java program
- Easiest (Windows): double-click `run-java.bat`.
- VS Code terminal, opened in this folder:
  `javac -d bin src/inventory/*.java` then `java -cp bin inventory.Main`
- Eclipse: File > Import > Existing Projects into Workspace > select this folder, then run `Main.java`.

Always start from this folder so `data/inventory.csv` is found.

## Open the web screen
Double-click `open-web.bat` or `web/index.html`. It stores its data in the browser and is not connected to the Java program. Export CSV and Import CSV use the same format as `data/inventory.csv`.

## Java files
| File | Role |
|---|---|
| `Main.java` | Console menu and validated input only |
| `InventoryManager.java` | All business logic, ArrayLists, CSV load/save |
| `Product.java` | Abstract base class (encapsulation, validation) |
| `CoffeeBean.java`, `Dairy.java`, `Packaging.java` | Subclasses overriding `getDetails()` (inheritance, polymorphism) |
| `StockTransaction.java` | Stock In / Stock Out record |
| `InsufficientStockException.java` | Custom exception for Stock Out |

## Menu
1 Add, 2 View, 3 Search, 4 Update, 5 Delete, 6 Stock In, 7 Stock Out, 8 Inventory Value, 9 Low Stock Alert, 10 Transaction History, 0 Save and Exit.
