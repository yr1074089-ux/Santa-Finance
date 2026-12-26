package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.KycStatus;
import com.santafinance.model.Role;
import com.santafinance.model.User;
import com.santafinance.repo.LoanAccountRepository;
import com.santafinance.repo.UserRepository;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfileService {
    private final UserRepository users;
    private final LoanAccountRepository accounts;
    private final PasswordEncoder encoder;

    @Transactional(readOnly = true)
    public ProfileView view(String email) {
        return toView(find(email));
    }

    @Transactional
    public ProfileView update(String email, ProfileUpdate r) {
        User u = find(email);
        if (r.phone() != null && !r.phone().equals(u.getPhone()) && users.existsByPhone(r.phone())) {
            throw new ApiException(HttpStatus.CONFLICT, "This mobile number is already registered");
        }
        u.setFullName(r.fullName().trim());
        u.setPhone(r.phone());
        return toView(u);
    }

    @Transactional
    public ProfileView submitKyc(String email, KycRequest r) {
        User u = find(email);
        if (u.getKycStatus() == KycStatus.VERIFIED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your KYC is already verified");
        }
        u.setPan(r.pan());
        u.setDob(r.dob());
        u.setAddress(r.address().trim());
        u.setCity(r.city().trim());
        u.setPincode(r.pincode());
        u.setKycStatus(KycStatus.PENDING);
        u.setKycRemarks(null);
        if (u.getCreditScore() == null) {
            // Sample score for the demo. A real lender would call a credit bureau here.
            u.setCreditScore(650 + Math.abs(r.pan().hashCode()) % 250);
        }
        return toView(u);
    }

    @Transactional
    public void changePassword(String email, ChangePassword r) {
        User u = find(email);
        if (!encoder.matches(r.current(), u.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your current password is incorrect");
        }
        u.setPassword(encoder.encode(r.newPassword()));
    }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public List<CustomerView> customers() {
        return users.findByRoleOrderByCreatedAtDesc(Role.CUSTOMER).stream()
                .map(u -> new CustomerView(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), status(u), u.getPan(),
                        u.getDob(), u.getAddress(), u.getCity(), u.getPincode(), accounts.countByUserId(u.getId()),
                        u.getCreatedAt()))
                .toList();
    }

    @Transactional
    public CustomerView decideKyc(Long userId, KycDecision r) {
        if (r.status() != KycStatus.VERIFIED && r.status() != KycStatus.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Choose verify or reject");
        }
        if (r.status() == KycStatus.REJECTED && (r.remarks() == null || r.remarks().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Add a reason when rejecting KYC");
        }
        User u = users.findById(userId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found"));
        if (u.getKycStatus() != KycStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This customer has no KYC waiting for review");
        }
        u.setKycStatus(r.status());
        u.setKycRemarks(r.remarks());
        return new CustomerView(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getKycStatus(), u.getPan(),
                u.getDob(), u.getAddress(), u.getCity(), u.getPincode(), accounts.countByUserId(u.getId()), u.getCreatedAt());
    }

    private User find(String email) {
        return users.findByEmail(email).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sign in again"));
    }

    private static KycStatus status(User u) {
        return u.getKycStatus() == null ? KycStatus.NOT_SUBMITTED : u.getKycStatus();
    }

    private ProfileView toView(User u) {
        String pan = u.getPan();
        String masked = pan == null ? null : pan.substring(0, 2) + "*****" + pan.substring(7);
        return new ProfileView(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole().name(), u.getAddress(),
                u.getCity(), u.getPincode(), u.getDob(), masked, status(u), u.getKycRemarks(), u.getCreditScore());
    }
}
