package idt.support;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

class SupportError extends RuntimeException {

    final int status;

    SupportError(String message, int status) {
        super(message);
        this.status = status;
    }

    static String text(String input, int limit) {
        if (input == null || input.isBlank() || input.strip().length() > limit) throw new SupportError(
            "Enter a message between 1 and " + limit + " characters.",
            400
        );
        return input.strip();
    }
}

@RestControllerAdvice
class ErrorHandler {

    @ExceptionHandler(SupportError.class)
    ResponseEntity<?> error(SupportError e) {
        return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
    }
}
