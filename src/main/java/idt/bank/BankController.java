package idt.bank;

import jakarta.servlet.http.*;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = { "http://localhost:5171", "http://127.0.0.1:5171" }, allowCredentials = "true")
class BankController {

    private final BankService bank;

    BankController(BankService bank) {
        this.bank = bank;
    }

    record Login(String account) {}

    record Confirmation(String otp) {}

    @GetMapping("/session")
    Map<String, Boolean> session(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return Map.of("signedIn", s != null && Boolean.TRUE.equals(s.getAttribute("demo")));
    }

    @PostMapping("/session")
    Map<String, Boolean> login(@RequestBody Login login, HttpServletRequest req) {
        if (!"SA-2481".equals(login.account())) throw new BankError("LOGIN", "Choose the sample account.");
        req.getSession().setAttribute("demo", true);
        return Map.of("signedIn", true);
    }

    @DeleteMapping("/session")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s != null) s.invalidate();
    }

    private String requireDemo(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s == null || !Boolean.TRUE.equals(s.getAttribute("demo"))) throw new BankError(
            "LOGIN",
            "Open the demo account first.",
            401
        );
        return s.getId();
    }

    @GetMapping("/account")
    BankService.Overview account(HttpServletRequest req) {
        requireDemo(req);
        return bank.overview();
    }

    @GetMapping("/balance")
    Map<String, Object> balance(HttpServletRequest req) {
        requireDemo(req);
        return Map.of("balance", bank.balance());
    }

    @GetMapping("/beneficiaries")
    Object beneficiaries(HttpServletRequest req) {
        requireDemo(req);
        return bank.beneficiaries();
    }

    @PostMapping("/beneficiaries")
    @ResponseStatus(HttpStatus.CREATED)
    Beneficiary add(@RequestBody BankService.NewPerson person, HttpServletRequest req) {
        requireDemo(req);
        return bank.add(person);
    }

    @DeleteMapping("/beneficiaries/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable long id, HttpServletRequest req) {
        requireDemo(req);
        bank.remove(id);
    }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    BankService.Code prepare(@RequestBody BankService.Draft draft, HttpServletRequest req) {
        return bank.prepare(requireDemo(req), draft);
    }

    @PostMapping("/payments/{id}/confirm")
    Payment confirm(@PathVariable String id, @RequestBody Confirmation input, HttpServletRequest req) {
        return bank.confirm(requireDemo(req), id, input.otp());
    }

    @GetMapping("/transactions")
    Object history(HttpServletRequest req) {
        requireDemo(req);
        return bank.history();
    }

    @GetMapping("/transactions/{id}")
    Payment receipt(@PathVariable String id, HttpServletRequest req) {
        requireDemo(req);
        return bank.receipt(id);
    }
}
