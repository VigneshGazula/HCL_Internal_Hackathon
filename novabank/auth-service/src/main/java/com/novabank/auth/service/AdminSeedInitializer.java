package com.novabank.auth.service;

import com.novabank.auth.domain.KycStatus;
import com.novabank.auth.domain.NotificationPreferenceEntity;
import com.novabank.auth.domain.Role;
import com.novabank.auth.domain.UserEntity;
import com.novabank.auth.repository.NotificationPreferenceRepository;
import com.novabank.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;
import java.util.UUID;

@Component
public class AdminSeedInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeedInitializer.class);

    private final UserRepository userRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public AdminSeedInitializer(
            UserRepository userRepository,
            NotificationPreferenceRepository preferenceRepository,
            PasswordEncoder passwordEncoder,
            @Value("${novabank.auth.admin-email:admin@novabank.local}") String adminEmail,
            @Value("${novabank.auth.admin-password:Admin@12345!}") String adminPassword
    ) {
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmailIgnoreCase(adminEmail)) {
            return;
        }
        Instant now = Instant.now();
        UUID adminId = UUID.randomUUID();
        UserEntity admin = new UserEntity(
                adminId,
                adminEmail,
                passwordEncoder.encode(adminPassword),
                "NovaBank",
                "Administrator",
                "+18005550100",
                LocalDate.of(1990, 1, 1),
                Role.ADMIN,
                now
        );
        admin.markEmailVerified(now);
        admin.setKycStatus(KycStatus.VERIFIED, now);
        userRepository.save(admin);
        preferenceRepository.save(new NotificationPreferenceEntity(adminId, now));
        log.info("Seeded NovaBank admin account: {}", adminEmail);
    }
}
