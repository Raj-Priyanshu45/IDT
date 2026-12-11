package idt.bank;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

class BankError extends RuntimeException {

    final String code;
    final int status;

    BankError(String code, String message) {
        this(code, message, 400);
    }

    BankError(String code, String message, int status) {
        super(message);
        this.code = code;
        this.status = status;
    }
}

@RestControllerAdvice
class BankErrors {

    @ExceptionHandler(BankError.class)
    ResponseEntity<?> handle(BankError error) {
        return ResponseEntity.status(error.status).body(
            Map.of("code", error.code, "message", error.getMessage())
        );
    }
}
