package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService auth;

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest r) { return auth.register(r); }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) { return auth.login(r); }

    @PostMapping("/otp/request")
    public Map<String, String> otpRequest(@Valid @RequestBody OtpRequest r) { return auth.requestOtp(r); }

    @PostMapping("/otp/verify")
    public AuthResponse otpVerify(@Valid @RequestBody OtpVerify r) { return auth.verifyOtp(r); }
}
