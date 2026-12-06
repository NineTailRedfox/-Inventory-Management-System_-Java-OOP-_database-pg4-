# Brew & Beans Inventory Management System (Group 4)

A dual-platform Inventory Management System for a coffee shop. Features a Java OOP
console app with CSV data persistence, and a responsive Web UI built with HTML/CSS/JS
featuring role-based login, stock tracking, and local storage. Built for Group 4,
Angkor University — Java Programming course.

## Folder layout

```
├── open-web.bat / run-java.bat
├── src/inventory/   Product (abstract), CoffeeBean, Dairy, Packaging, Category,
│                    StockTransaction, InsufficientStockException, InventoryManager, Main
├── data/            inventory.csv, transactions.csv
└── web/
    ├── store.js         shared data layer (ONE place for totals, stock moves, user log)
    ├── auth.js          login, roles, sidebar
    ├── login.html  panel.html (Dashboard)  index.html (Inventory)
    ├── stock-in.html  stock-out.html  stock.js
    ├── reports.html     Stock Report (by product / category / low stock / expiry / movements)
    ├── user-log.html    User activity log + per-user report (admin only)
    └── users.html       Manage users / my account
```

## How to run

### Java console app
1. Install JDK 8+ and add it to PATH.
2. Double-click `run-java.bat` (Windows) or run:
   javac -d bin src/inventory/*.java
   java -cp bin inventory.Main

### Web UI
Double-click `open-web.bat` — opens `web/index.html` in your default browser.
Login: `admin` / `admin123` (admin) or `staff` / `staff123` (staff).

## Features

| Feature | Java | Web |
|---|---|---|
| Add / View / Search / Update / Delete product | ✅ | ✅ |
| Stock In / Stock Out with validation | ✅ | ✅ |
| Inventory value calculation | ✅ | ✅ |
| Low stock alert | ✅ | ✅ |
| CSV persistence | ✅ | localStorage |
| Role-based login | — | ✅ |
| Stock Report | ✅ (menu 11) | ✅ (Stock Report page) |
| Dedicated Stock In / Stock Out pages | — | ✅ |
| User activity log + report (admin) | — | ✅ |

## OOP concepts applied

- **Encapsulation** — private fields in `Product`, `Category`, `StockTransaction`
  exposed only through getters/setters.
- **Inheritance** — `Category` is the parent class; `Product` and `StockTransaction`
  reference it, and the class hierarchy is documented in the Class Diagram.
- **Polymorphism** — `Product.toString()` and `StockTransaction.toString()` are
  overridden to produce CSV-friendly and display-friendly output; `Main` calls
  them polymorphically through the `Object` reference during printing.
- **ArrayList** — `InventoryManager` stores `ArrayList<Product>` and
  `ArrayList<StockTransaction>`.
- **Exception handling** — `NumberFormatException` and invalid-input cases are
  caught in `InventoryManager` input helpers; the program never crashes on bad input.
- **Input validation** — every numeric/text prompt re-asks on invalid input
  (see `InventoryManager.readInt`, `readNonEmptyString`).

## Data files

- `data/inventory.csv`    — `id,name,category,price,quantity,minStock,lastUpdated`
- `data/transactions.csv` — `txId,productId,type,quantity,date,note`

CSV is reloaded on startup; every mutation is written back immediately.