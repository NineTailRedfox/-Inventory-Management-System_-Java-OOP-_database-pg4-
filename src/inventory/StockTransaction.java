package inventory;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/** One Stock In or Stock Out record. */
public class StockTransaction {
    public enum Type { IN, OUT }

    private final String productId;
    private final Type type;
    private final int quantity;
    private final LocalDateTime dateTime;
    private final String note;

    public StockTransaction(String productId, Type type, int quantity, LocalDateTime dateTime, String note) {
        this.productId = productId;
        this.type = type;
        this.quantity = quantity;
        this.dateTime = dateTime;
        this.note = note == null ? "" : note.replace(",", ";").trim();
    }

    public String getProductId() { return productId; }
    public Type getType() { return type; }
    public int getQuantity() { return quantity; }
    public LocalDateTime getDateTime() { return dateTime; }
    public String getNote() { return note; }

    public String toCsv() {
        return String.join(",", dateTime.toString(), productId, type.name(), String.valueOf(quantity), note);
    }

    public static StockTransaction fromCsv(String line) {
        String[] p = line.split(",", -1);
        if (p.length < 5) throw new IllegalArgumentException("Bad transaction line: " + line);
        return new StockTransaction(p[1], Type.valueOf(p[2]), Integer.parseInt(p[3]),
                LocalDateTime.parse(p[0]), p[4]);
    }

    @Override
    public String toString() {
        return String.format("%s  %-7s %-4s x%-5d %s",
                dateTime.format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")), productId, type, quantity, note);
    }
}
