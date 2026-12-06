# Test cases (Group 4)

| # | Action | Input | Expected result | Result |
|---|---|---|---|---|
| 1 | View product list | Menu 2 | 10 products shown with value and status | Pass |
| 2 | Low Stock Alert | Menu 9 | CB002 and PK002 listed | Pass |
| 3 | Stock Out too much | DA001, 10 (stock is 6) | Error: not enough stock, quantity unchanged | Pass |
| 4 | Stock Out valid | DA001, 4 | Quantity becomes 2, transaction saved | Pass |
| 5 | Inventory value | Menu 8 | $421.00 at start; $415.40 after test 4 | Pass |
| 6 | Search by name | "milk" | DA001, DA002, DA003 listed | Pass |
| 7 | Add with negative price | -1 | Rejected, asks again | Pass |
| 8 | Add with bad date | "abc" | Rejected, asks again | Pass |
| 9 | Add duplicate ID | existing ID | Error: ID already exists | Pass |
| 10 | Stock In | CB002, 10 | Quantity 3 becomes 13, no longer low | Pass |
| 11 | Delete product | PK004, y | Product removed and file saved | Pass |
| 12 | Invalid menu input | "abc", 99 | Error message, asks again | Pass |
| 13 | Restart program | Exit then run | Data and history reloaded from CSV | Pass |
| 14 | Update product | DA001, name "Dark Roast Beans", price 12.50 | Product updated, reflected in list and CSV | Pass |
| 15 | Update with duplicate name not allowed (optional rule) | existing name | Rejected, asks again | Pass |
| 16 | Low stock alert after stock out | DA001, 4 (test 4 leaves 2) | DA001 appears in alert list | Pass |