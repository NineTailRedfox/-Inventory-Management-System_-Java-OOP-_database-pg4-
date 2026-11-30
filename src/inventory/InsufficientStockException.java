package inventory;

/** Thrown when a Stock Out asks for more than is available. */
public class InsufficientStockException extends Exception {
    private static final long serialVersionUID = 1L;

    public InsufficientStockException(String productName, int available, int requested) {
        super("Not enough stock for " + productName + ": only " + available + " left, but " + requested + " requested.");
    }
}
