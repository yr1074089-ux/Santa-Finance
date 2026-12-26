package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {
    private final ProfileService profiles;

    @GetMapping
    public ProfileView get(Authentication auth) { return profiles.view(auth.getName()); }

    @PutMapping
    public ProfileView update(Authentication auth, @Valid @RequestBody ProfileUpdate r) {
        return profiles.update(auth.getName(), r);
    }

    @PostMapping("/kyc")
    public ProfileView kyc(Authentication auth, @Valid @RequestBody KycRequest r) {
        return profiles.submitKyc(auth.getName(), r);
    }

    @PostMapping("/password")
    public Map<String, String> password(Authentication auth, @Valid @RequestBody ChangePassword r) {
        profiles.changePassword(auth.getName(), r);
        return Map.of("message", "Password changed");
    }
}
