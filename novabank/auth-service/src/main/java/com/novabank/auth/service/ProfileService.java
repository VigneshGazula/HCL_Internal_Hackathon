package com.novabank.auth.service;

import com.novabank.auth.domain.KycStatus;
import com.novabank.auth.domain.NotificationPreferenceEntity;
import com.novabank.auth.domain.UserEntity;
import com.novabank.auth.dto.NotificationPreferencesDto;
import com.novabank.auth.dto.UpdateProfileRequest;
import com.novabank.auth.dto.UserProfileResponse;
import com.novabank.auth.exception.AuthDomainException;
import com.novabank.auth.repository.NotificationPreferenceRepository;
import com.novabank.auth.repository.UserRepository;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import com.novabank.shared.security.MaskingUtils;
import com.novabank.shared.validation.ValidationRules;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final AesGcmEncryptor encryptor;
    private final HmacHasher hmacHasher;

    public ProfileService(
            UserRepository userRepository,
            NotificationPreferenceRepository preferenceRepository,
            AesGcmEncryptor encryptor,
            HmacHasher hmacHasher
    ) {
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.encryptor = encryptor;
        this.hmacHasher = hmacHasher;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(UUID userId) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));
        return toResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, UpdateProfileRequest req) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));

        if (req.dateOfBirth() != null && !ValidationRules.isAdult(req.dateOfBirth())) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Date of birth must indicate age 18 or older");
        }

        Instant now = Instant.now();
        user.updateProfile(
                trimOrNull(req.firstName()),
                trimOrNull(req.lastName()),
                trimOrNull(req.phone()),
                req.dateOfBirth(),
                trimOrNull(req.addressLine1()),
                trimOrNull(req.addressLine2()),
                trimOrNull(req.city()),
                trimOrNull(req.state()),
                trimOrNull(req.postalCode()),
                trimOrNull(req.country()),
                trimOrNull(req.employerName()),
                trimOrNull(req.employmentType()),
                req.annualSalaryUsd(),
                now
        );

        if (req.identityDocType() != null && req.identityDocNumber() != null && !req.identityDocNumber().isBlank()) {
            if (user.getKycStatus() == KycStatus.VERIFIED) {
                throw new AuthDomainException(HttpStatus.CONFLICT, ErrorCode.CONFLICT, "Verified identity details are read-only");
            }
            String docType = req.identityDocType().trim().toUpperCase(Locale.ROOT);
            String docNum = req.identityDocNumber().trim().toUpperCase(Locale.ROOT);
            if (!ValidationRules.isValidIdentityDocument(docType, docNum)) {
                throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, ValidationRules.identityDocumentFormatHint(docType));
            }
            String hash = hmacHasher.hashNormalized(docType + ":" + docNum);
            if (userRepository.existsByIdentityDocHashAndIdNot(hash, userId)) {
                throw new AuthDomainException(HttpStatus.CONFLICT, ErrorCode.CONFLICT, "This identity document is already registered to another user");
            }
            user.setIdentityDocument(docType, encryptor.encrypt(docNum), hash, MaskingUtils.last4(docNum), now);
        }

        userRepository.save(user);
        return toResponse(user);
    }

    @Transactional
    public UserProfileResponse uploadPhoto(UUID userId, String photoDataUrl) {
        if (!photoDataUrl.startsWith("data:image/png;base64,")
                && !photoDataUrl.startsWith("data:image/jpeg;base64,")
                && !photoDataUrl.startsWith("data:image/webp;base64,")) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Photo must be a valid PNG, JPEG, or WebP image");
        }
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));
        user.setPhotoDataUrl(photoDataUrl, Instant.now());
        userRepository.save(user);
        return toResponse(user);
    }

    @Transactional
    public NotificationPreferencesDto getNotificationPreferences(UUID userId) {
        NotificationPreferenceEntity pref = preferenceRepository.findById(userId)
                .orElseGet(() -> preferenceRepository.save(new NotificationPreferenceEntity(userId, Instant.now())));
        return new NotificationPreferencesDto(
                pref.isEmailEnabled(),
                pref.isInAppEnabled(),
                pref.isSecurityAlerts(),
                pref.isStatementAlerts(),
                pref.isMarketingAlerts()
        );
    }

    @Transactional
    public NotificationPreferencesDto updateNotificationPreferences(UUID userId, NotificationPreferencesDto dto) {
        NotificationPreferenceEntity pref = preferenceRepository.findById(userId)
                .orElseGet(() -> new NotificationPreferenceEntity(userId, Instant.now()));
        pref.update(dto.emailEnabled(), dto.inAppEnabled(), dto.securityAlerts(), dto.statementAlerts(), dto.marketingAlerts(), Instant.now());
        preferenceRepository.save(pref);
        return dto;
    }

    @Transactional
    public void updateKycStatus(UUID userId, KycStatus status) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));
        user.setKycStatus(status, Instant.now());
        userRepository.save(user);
    }

    private UserProfileResponse toResponse(UserEntity u) {
        String maskedDoc = u.getIdentityDocLast4() == null ? null : "****-" + u.getIdentityDocLast4();
        return new UserProfileResponse(
                u.getId(),
                u.getEmail(),
                u.getFirstName(),
                u.getLastName(),
                u.getPhone(),
                u.getDateOfBirth(),
                u.getAddressLine1(),
                u.getAddressLine2(),
                u.getCity(),
                u.getState(),
                u.getPostalCode(),
                u.getCountry(),
                u.getEmployerName(),
                u.getEmploymentType(),
                u.getAnnualSalaryUsd(),
                u.getIdentityDocType(),
                maskedDoc,
                u.getKycStatus().name(),
                u.getPhotoDataUrl(),
                u.getRole().name(),
                u.isEmailVerified(),
                u.getCreatedAt()
        );
    }

    private String trimOrNull(String val) {
        if (val == null) return null;
        String trimmed = val.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
