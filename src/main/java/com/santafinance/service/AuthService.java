package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.KycStatus;
import com.santafinance.model.Role;
import com.santafinance.model.User;
import com.santafinance.repo.UserRepository;
import com.santafinance.security.JwtService;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final long OTP_TTL_MILLIS = 5 * 60 * 1000L;
    private static final int OTP_MAX_ATTEMPTS = 5;

    private static class Otp {
        final String code;
        final long expires;
        int attempts;
        Otp(String code, long expires) { this.code = code; this.expires = expires; }
    }

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Map<String, Otp> otps = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    /** In demo mode the OTP is returned in the response because no SMS provider is connected. */
    @Value("${santa.otp.demo:true}")
    private boolean otpDemo;

    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (users.existsByPhone(r.phone())) {
            throw new ApiException(HttpStatus.CONFLICT, "This mobile number is already registered");
        }
        User u = new User();
        u.setFullName(r.fullName().trim());
        u.setEmail(email);
        u.setPhone(r.phone());
        u.setPassword(encoder.encode(r.password()));
        u.setRole(Role.CUSTOMER);
        u.setKycStatus(KycStatus.NOT_SUBMITTED);
        users.save(u);
        return response(u);
    }

    public AuthResponse login(LoginRequest r) {
        User u = users.findByEmail(r.email().trim().toLowerCase())
                .filter(x -> encoder.matches(r.password(), x.getPassword()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Incorrect email or password"));
        return response(u);
    }

    public Map<String, String> requestOtp(OtpRequest r) {
        users.findFirstByPhone(r.phone())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found for this mobile number"));
        String code = String.format("%06d", random.nextInt(1_000_000));
        otps.put(r.phone(), new Otp(code, System.currentTimeMillis() + OTP_TTL_MILLIS));
        Map<String, String> out = new LinkedHashMap<>();
        out.put("message", otpDemo ? "Demo mode: your OTP is shown below" : "OTP sent to your mobile number");
        if (otpDemo) out.put("demoOtp", code);
        return out;
    }

    public AuthResponse verifyOtp(OtpVerify r) {
        Otp o = otps.get(r.phone());
        if (o == null || o.expires < System.currentTimeMillis()) {
            otps.remove(r.phone());
            throw new ApiException(HttpStatus.BAD_REQUEST, "This OTP has expired. Request a new one");
        }
        if (!o.code.equals(r.otp())) {
            if (++o.attempts >= OTP_MAX_ATTEMPTS) otps.remove(r.phone());
            throw new ApiException(HttpStatus.BAD_REQUEST, "Incorrect OTP");
        }
        otps.remove(r.phone());
        User u = users.findFirstByPhone(r.phone())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found for this mobile number"));
        return response(u);
    }

    private AuthResponse response(User u) {
        return new AuthResponse(jwt.generate(u.getEmail(), u.getRole().name()),
                u.getFullName(), u.getEmail(), u.getRole().name());
    }
}
